// Run geometry and data-retention regression checks without browser or machine access.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,filename);
const {fromTemplate,unitDimensions}=require('../lib/quickDrawings.ts');
const {machiningPanels}=require('../lib/quickDrawMachining.ts');
const {cncXmlParts,createCncPanelXml,cncManufacturingPacket}=require('../lib/quickDrawCncXml.ts');
const unit={...fromTemplate('cabinet'),id:'fixture',name:'CNC regression',material:'Fixture MFC'};
const panels=machiningPanels(unit,unitDimensions(unit));
const left=panels.find(p=>p.label==='Left gable'),right=panels.find(p=>p.label==='Right gable'),door=panels.find(p=>p.label==='Left door');
assert.ok(left&&right&&door,'Fixture must have separate gables and doors');
const hole=(id,purpose,face,x,y,diameter,depth,through=false)=>({id,purpose,kind:'circle',face,x,y,diameter,depth,through,width:0,height:0,edged:false});
unit.panelMachining={
 [left.key]:{signature:left.signature,label:left.label,operations:[hole('shelf-1','Shelf support','A',100,40,5,9),hole('shelf-2','Shelf support','A',200,40,5,9),hole('screw-1','Screw hole','A',300,50,4,12),hole('through-1','Through screw hole','A',400,70,6,18.5,true)]},
 [door.key]:{signature:door.signature,label:door.label,operations:[hole('hinge-1','Hinge cup','B',22,100,35,12.5)]}
};
const parts=cncXmlParts(unit),options={sheetLength:2440,sheetWidth:1220,fallbackMaterial:'',materials:{}};
const g=parts.find(p=>p.panel.key===left.key),d=parts.find(p=>p.panel.key===door.key),other=parts.find(p=>p.panel.key===right.key);
assert.equal(g.panel.operations.length,4);assert.equal(other.panel.operations.length,0);
const xml=createCncPanelXml(g,options,unit.name);
assert.ok(xml.includes('<FACEDRILLING><QTY>3</QTY><QTYSERIALS>2</QTYSERIALS>'));
assert.ok(xml.includes('<STARTDIAM>5</STARTDIAM>')&&xml.includes('<LENGTH>9</LENGTH>'));
assert.ok(xml.includes('<STARTDIAM>4</STARTDIAM>')&&xml.includes('<LENGTH>12</LENGTH>'));
assert.ok(xml.includes('<BASE><X>100</X><Y>40</Y><Z>18.5</Z></BASE>'));
assert.ok(xml.includes('<BASE><X>200</X><Y>40</Y><Z>18.5</Z></BASE>'));
assert.ok(xml.includes('<BASE><X>300</X><Y>50</Y><Z>18.5</Z></BASE>'));
assert.ok(xml.includes('<NOTCH><QTY>1</QTY>'),'Through hole must be included as a cut-out');
assert.throws(()=>createCncPanelXml(d,options,unit.name),/face B/i,'Do not silently remove reverse-face hinge drilling');
const packet=cncManufacturingPacket(parts,options,unit.name);
assert.equal(packet.operationRecords.length,5);
const intent=packet.files.find(f=>f.name==='MACHINING-INTENT-REVIEW.xml').data;
assert.ok(intent.includes('<STATUS>REVIEW_ONLY_NOT_EXECUTABLE</STATUS>'));
assert.ok(intent.includes('<INTENT>THROUGH_FEATURE</INTENT>'));
assert.ok(intent.includes('<ID>hinge-1</ID><PURPOSE>Hinge cup</PURPOSE><INTENT>BLIND_ROUND_FEATURE</INTENT><FACE>B</FACE>'));
assert.ok(intent.includes('<DEPTH_FROM_FACE>12.5</DEPTH_FROM_FACE>'));
assert.ok(intent.includes('<REQUESTED_START>')&&intent.includes('<FINISHED_BOUNDARY>'));
assert.equal((intent.match(/<FEATURE>/g)||[]).length,5);
assert.ok(intent.includes('<PROCESSOR_MAPPING>REVIEW REQUIRED</PROCESSOR_MAPPING>'));
const hinge=packet.operationRecords.find(o=>o.operationId==='hinge-1');
assert.deepEqual([hinge.face,hinge.x,hinge.y,hinge.diameter,hinge.depth,hinge.xmlStatus],['B',22,100,35,12.5,'REVIEW REQUIRED']);
assert.ok(packet.files.find(f=>f.name==='MACHINING-SCHEDULE.csv').data.includes('Hinge cup'));
assert.equal(packet.records.find(r=>r.id===d.id).xmlIncluded,false);
assert.equal(packet.records.find(r=>r.id===g.id).xmlIncluded,true);
assert.throws(()=>cncXmlParts({...unit,height:'730'}),/review/i,'Changed geometry must not carry stale coordinates into XML');
console.log('CNC regression passed: individual panels, screw/shelf-support boring, through hole, reverse-face hinge preservation and stale-geometry blocking.');

// Synthetic dimensions verify the coordinate math; not a manufacturer template.
const {generateHardwareDrilling}=require('../lib/quickDrawHardwareDrilling.ts');
const {movingParts,doorMotion}=require('../lib/quickDrawMotion.ts');
const {fixingPoints}=require('../lib/quickDrawFixings.ts');
const {panelMachiningIssues}=require('../lib/quickDrawMachining.ts');
let hardware={...fromTemplate('cabinet'),id:'hardware-test',name:'Test only',material:'Fixture MFC',fixings:{shelves:'shelf-bracket'}};
let hs=unitDimensions(hardware);
const hingePattern={kind:'hinge',hardwareId:'standard',partNumber:'TEST ONLY',rows:[{x:22.5,y:0,diameter:35,depth:12.5},{x:32,y:24,diameter:5,depth:10},{x:32,y:-24,diameter:5,depth:10}]};
const hr=generateHardwareDrilling(hardware,hs,[],hingePattern);
hardware={...hardware,panelMachining:hr.map};
const doors=movingParts(hardware,hs).filter(p=>p.kind==='door'),hp=machiningPanels(hardware,hs).filter(p=>p.part.name==='Doors');
assert.equal(hr.count,12);
doors.forEach((door,i)=>{
 const p=hp[i],op=p.operations.find(o=>o.purpose==='Hinge 1 cup');
 assert.ok(op);assert.equal(op.face,'B');assert.equal(op.x,door.hingeSide==='right'?p.part.length-22.5:22.5);assert.equal(op.y,doorMotion(hardware,door).positions[0]);assert.equal(op.depth,12.5);
 assert.equal(p.operations.length,6);
 assert.equal(panelMachiningIssues(p).length,0);
});
const changed={...hardware,motion:{doors:{[doors[0].id]:{count:3}}}};
assert.ok(machiningPanels(changed,hs).find(p=>p.part.name==='Doors').operations.length);
assert.ok(panelMachiningIssues(machiningPanels(changed,hs).find(p=>p.part.name==='Doors')).some(s=>s.includes('Regenerate')));
const shelfPattern={kind:'shelf',hardwareId:'shelf-bracket',partNumber:'TEST ONLY',rows:[{x:-12,y:0,diameter:4,depth:9}]};
const sr=generateHardwareDrilling(hardware,hs,[],shelfPattern);
hardware={...hardware,panelMachining:sr.map};
const gables=machiningPanels(hardware,hs).filter(p=>p.key.startsWith('gable:'));
const fp=fixingPoints(hardware,hs).filter(p=>p.zone==='shelves');
assert.equal(sr.count,fp.length);assert.equal(sr.count,4);
for(const point of fp){
 const p=gables.find(g=>g.key===(point.direction[0]>0?'gable:1':'gable:2'));
 assert.ok(p.operations.some(o=>o.face==='A'&&o.diameter===4&&o.depth===9&&Math.abs(o.x-(point.position[1]-hs.legHeight-12))<1e-5&&o.y===point.position[2]));
}
assert.equal(generateHardwareDrilling(hardware,hs,[],shelfPattern).map['gable:1'].operations.length,2);
assert.throws(()=>generateHardwareDrilling(hardware,hs,[],{...hingePattern,rows:[{x:1,y:0,diameter:35,depth:12.5}]}),/fit/i);
assert.throws(()=>generateHardwareDrilling(hardware,hs,[],{...shelfPattern,partNumber:''}),/part number/i);
console.log('Hardware regression passed: mirrored door patterns, actual shelf support locations, no duplicate holes, stale patterns blocked and invalid dimensions rejected.');

const {hardwareReferencePositions}=require('../lib/quickDrawHardwareDrilling.ts');
const fresh={...fromTemplate('cabinet'),id:'auto-reference',fixings:{shelves:'shelf-bracket'}};
const fsizes=unitDimensions(fresh),freshPanels=machiningPanels(fresh,fsizes);
const refs=hardwareReferencePositions(fresh,fsizes,freshPanels);
assert.equal(Object.values(refs).flat().length,8);
assert.equal(refs['doors:1'].length,2);
assert.equal(refs['doors:2'].length,2);
assert.ok(refs['doors:1'].every(p=>p.face==='B'&&p.x===22&&p.diameter===35));
assert.ok(refs['doors:2'].every(p=>p.face==='B'&&p.x===freshPanels.find(p=>p.key==='doors:2').part.length-22));
assert.ok(refs['gable:1'].every(p=>p.face==='A'));
assert.ok(freshPanels.every(p=>p.operations.length===0),'Unconfirmed visual positions must not become executable holes');
const confirmedRefs=hardwareReferencePositions(hardware,hs,machiningPanels(hardware,hs));
assert.equal(Object.values(confirmedRefs).flat().length,0,'Confirmed holes replace automatic reference positions');
console.log('Automatic Dissect references passed: visible on opening, correct faces and mirrored positions, no unconfirmed machining export.');

// Centre dimensions are always derived from the same labelled reference face.
const {centreDimensions}=require('../lib/quickDrawMachining.ts');
const dimensions=centreDimensions(left,{x:200,y:40});
assert.deepEqual([dimensions.left,dimensions.right,dimensions.bottom,dimensions.top],[40,left.part.width-40,200,left.part.length-200]);
const socket=centreDimensions(door,{x:120,y:150});
assert.deepEqual([socket.left,socket.right,socket.bottom,socket.top],[120,door.part.length-120,150,door.part.width-150]);
const top=panels.find(p=>p.part.name==='Top panel');
const groove=centreDimensions(top,{x:top.part.length/2,y:41});
assert.equal(groove.nearLabel,'Front');assert.equal(groove.farLabel,'Back');assert.equal(groove.bottom,41);assert.equal(groove.top,top.part.width-41);
console.log('Centre dimension regression passed: upright gables, reverse-face doors, rectangular socket centres, front/back LED reference dimensions.');

// Real Three ray intersections, no browser or renderer needed.
const THREE=require('three');
const {createCornerMeasure}=require('../app/tools/quick-drawings/cornerMeasure.ts');
const scene=new THREE.Scene(),build=new THREE.Group(),camera=new THREE.OrthographicCamera(-200,200,200,-200,.1,1000);
scene.add(build);camera.position.set(0,0,500);camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
const geometry=new THREE.BoxGeometry(1,1,1),material=new THREE.MeshBasicMaterial();
const make=(unit,part,x,y=0)=>{const mesh=new THREE.Mesh(geometry,material);mesh.userData={measureUnit:unit,measurePart:part};mesh.scale.set(100,100,20);mesh.position.set(x,y,0);mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry),new THREE.LineBasicMaterial()));build.add(mesh);return mesh;};
const a=make(0,'panel',-70),b=make(1,'panel',70),roomFloor=make(-1,'room-floor',0,-110);
const savedPoints=[],updates=[];
const tool=createCornerMeasure(scene,camera,{},{
 add:(from,to)=>savedPoints.push({from,to}),update:(v,started)=>updates.push({v,started}),remove:()=>{}
});
tool.refresh(build,[]);
const at=(x,y)=>new THREE.Vector2(x/200,y/200);
const approx=(value,expected)=>assert.ok(Math.abs(value-expected)<1e-5,value+' != '+expected);
const first=tool.snap(at(-60,10),800,800,15,'free');
assert.ok(first);assert.equal(first.anchor.part,'panel');assert.equal(first.anchor.unit,0);assert.equal(first.anchor.vertex,-1);approx(first.point.x,-60);approx(first.point.y,10);approx(first.point.z,10);
assert.equal(tool.snap(at(-60,10),800,800,15,'corners'),undefined);
const edge=tool.snap(at(-22,0),800,800,15,'smart');assert.ok(edge);approx(edge.point.x,-20);
const corner=tool.snap(at(-21,49),800,800,15,'smart');assert.ok(corner&&corner.anchor.vertex>=0);
tool.pick(first);const second=tool.snap(at(60,30),800,800,15,'free');assert.ok(second);tool.hover(second);assert.equal(updates.at(-1).started,true);
approx(updates.at(-1).v.distance,Math.hypot(120,20));tool.pick(second);assert.equal(savedPoints.length,1);assert.equal(savedPoints[0].to.unit,1);approx(updates.at(-1).v.x,120);
const roomPoint=tool.snap(at(0,-110),800,800,15,'free');assert.equal(roomPoint.anchor.unit,-1);
tool.pick(tool.snap(at(-60,10),800,800,15,'free'));a.position.x+=10;tool.refresh(build,[]);tool.pick(tool.snap(at(60,30),800,800,15,'free'));approx(updates.at(-1).v.x,110);tool.dispose();
console.log('Measurement regression passed: free surface raycasts, edge/corner snap, cross-unit and room points, local anchors follow movement.');

// Veneer catalogue regression: retired colours must be absent from the picker,
// while existing drawings transparently use the exact same real material ID.
{
 const {drawingFinish,finishGroups,polyHavenVeneers}=require('../lib/quickDrawFinishes.ts');
 const listed=finishGroups.flatMap(group=>group.finishes);
 const real=listed.filter(f=>f.polyHavenAsset);
 assert.ok(real.length>=polyHavenVeneers.length);
 assert.equal(new Set(listed.map(f=>f.id)).size,listed.length,'Each finish appears exactly once');
 const groupOf=id=>finishGroups.find(g=>g.finishes.some(f=>f.id===id))?.label;
 assert.equal(groupOf('white-mfc'),'MFC / melamine-faced boards');assert.equal(groupOf('raw-mdf'),'MDF / painted and raw');assert.equal(groupOf('brushed-brass'),'Metal');
 assert.equal(groupOf('lino-cancun'),'MFC / melamine-faced boards');
 for(const [oldId,asset] of [['oak-veneer','oak_veneer_05'],['walnut-veneer','walnut_veneer'],['ash-veneer','ash_veneer']]){
  assert.ok(!listed.some(f=>f.id===oldId),'Legacy veneer must not be selectable');
  assert.equal(drawingFinish(oldId),drawingFinish('ph-'+asset),'Saved ID must resolve to the real finish');
 }
 assert.ok(listed.some(f=>f.id==='birch-ply'));
 assert.ok(listed.some(f=>f.id==='lissa-oak'));
 console.log('Veneer regression passed: old colours removed, saved IDs resolve to real Poly Haven finishes, board and FINSA retained.');
}

// Dressing and scale objects do not manufacture anything or cut openings.
{
 const {drawingCutParts}=require('../lib/quickDrawings.ts');
 const {roomOpening,roomObjectCorners}=require('../lib/quickDrawRoom.ts');
 const fixture=fromTemplate('cabinet');const person={id:'scale',kind:'person',width:480,height:1750,depth:280,x:1000,z:1000,elevation:0,angle:0};
 const room={visible:true,walls:[],objects:[person]};
 assert.deepEqual(drawingCutParts({...fixture,room},unitDimensions(fixture)),drawingCutParts(fixture,unitDimensions(fixture)));
 assert.equal(roomObjectCorners(room,person).length,4);assert.equal(roomOpening({id:'wall',length:3000,height:2400,x:0,z:0,angle:0,thickness:100},person),undefined);
 console.log('Room reference regression passed: cosmetics do not create manufactured panels or wall openings.');
}

// User-supplied CAD asset retains its mesh instances and physical dimensions.
{
 const {blumHingeCad}=require('../lib/blumHardware.ts');
 const file=fs.readFileSync(require('node:path').join(__dirname,'../public',blumHingeCad.url.slice(1)));
 assert.equal(file.readUInt32LE(0),0x46546c67);assert.equal(file.readUInt32LE(4),2);assert.equal(file.readUInt32LE(8),file.length);
 const gltf=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)).toString());
 assert.equal(gltf.meshes.length,6);assert.equal(gltf.nodes.length,blumHingeCad.instances);
 const triangles=gltf.nodes.reduce((sum,node)=>sum+gltf.meshes[node.mesh].primitives.reduce((n,p)=>n+gltf.accessors[p.indices].count/3,0),0);
 assert.equal(triangles,blumHingeCad.triangles);
 const fixture=fromTemplate('cabinet');const p=require('../lib/quickDrawMotion.ts').movingParts(fixture,unitDimensions(fixture)).find(p=>p.kind==='door');
 const withCad={...fixture,hardwareModels:{doors:{[p.id]:blumHingeCad.id}}};
 assert.deepEqual(machiningPanels(withCad,unitDimensions(withCad)),machiningPanels(fixture,unitDimensions(fixture)),'CAD visuals must not alter existing machining');
 console.log('Blum CAD regression passed: 6 meshes, 7 instances, 7052 triangles, machining unchanged.');
}


// Professional panel geometry: independently rounded ends, exact arc segments,
// rotated pockets, dimension calculations, and conservative overlap detection.
const tech=require('../lib/quickDrawMachining.ts'),precision=require('../lib/quickDrawPanelPrecision.ts');
const technicalDesign={...fromTemplate('panel'),id:'technical-fixture',name:'Technical geometry test',material:'Fixture MFC'};
const technicalSize=unitDimensions(technicalDesign),technicalPanel=machiningPanels(technicalDesign,technicalSize)[0];
const technicalGroove={id:'tech-groove',kind:'groove',face:'A',purpose:'LED channel',x:technicalPanel.part.length/2,y:technicalPanel.part.width/2,width:150,height:12,diameter:0,depth:9,through:false,angle:30,roundStart:true,roundEnd:true};
assert.equal(tech.validateFeature(technicalPanel,technicalGroove),null);
const capsule=tech.featureOutline(technicalGroove);
assert.equal(capsule.segments.filter(s=>s.kind==='arc').length,4);
assert.deepEqual(capsule.segments.at(-1).end,capsule.start);
assert.equal(tech.featureOutline({...technicalGroove,roundEnd:false}).segments.filter(s=>s.kind==='arc').length,2);
assert.equal(tech.featureOutline({...technicalGroove,roundStart:false,roundEnd:true}).segments.filter(s=>s.kind==='arc').length,2);
assert.equal(tech.featureOutline({...technicalGroove,roundStart:false,roundEnd:false}).segments.length,4);
const metrics=tech.featureAreaPerimeter(technicalGroove);
approx(metrics.area,(150-12)*12+Math.PI*36);approx(metrics.perimeter,2*(150-12)+Math.PI*12);
const endpoints=tech.grooveEndpoints(technicalGroove),reconstructed=precision.grooveFromEndpoints(endpoints.start,endpoints.end);
approx(reconstructed.x,technicalGroove.x);approx(reconstructed.y,technicalGroove.y);approx(reconstructed.width,150);approx(reconstructed.angle,30);
assert.ok(tech.validateFeature(technicalPanel,{...technicalGroove,radius:7}));
assert.ok(tech.validateFeature(technicalPanel,{...technicalGroove,radius:0}));
assert.ok(tech.featurePlacementIssue(technicalPanel,{...technicalGroove,id:'copy'},[technicalGroove]).includes('overlap'));
const roundedSocket={...technicalGroove,id:'tech-socket',kind:'rectangle',width:70,height:40,angle:17,radius:5,roundStart:false,roundEnd:false,through:true};
assert.equal(tech.validateFeature(technicalPanel,roundedSocket),null);
assert.equal(tech.featureOutline(roundedSocket).segments.filter(s=>s.kind==='arc').length,4);
const mirrored=precision.mirrorFeature(technicalPanel,technicalGroove,'horizontal');
approx(mirrored.angle,150);
assert.equal(mirrored.roundStart,true);
assert.deepEqual(precision.snapPanelPoint(technicalPanel,[21,39],2,'grid',10).point,[20,40]);
approx(precision.measurePoints([0,0],[3,4]).length,5);
approx(precision.measurePoints([1,0],[0,0],[0,1]).angle,90);
assert.ok(Number.isNaN(precision.measurePoints([0,0],[0,0],[1,1]).angle));
technicalDesign.panelMachining={[technicalPanel.key]:{signature:technicalPanel.signature,label:technicalPanel.label,operations:[technicalGroove]}};
const savedTechnical=machiningPanels(technicalDesign,technicalSize)[0];
assert.equal(precision.snapPanelPoint(savedTechnical,[technicalGroove.x+.1,technicalGroove.y+.2],2,'centre').label,'Feature centre');
const {buildMachinedBoard}=require('../app/tools/quick-drawings/machining3D.ts');
const board=buildMachinedBoard(savedTechnical,true);
assert.equal(board.references.length,0);
const positions=board.geometry.getAttribute('position');
assert.ok(Array.from({length:positions.count},(_,i)=>positions.getZ(i)).some(z=>Math.abs(z-(technicalPanel.part.thickness-9))<1e-5),'9 mm blind floor is represented');
board.geometry.dispose();
const {quickDrawDxf}=require('../lib/quickDrawDxf.ts');
assert.ok(quickDrawDxf(technicalDesign).includes('42\n'+(-Math.tan(Math.PI/8))));
const {quickDrawBpp}=require('../lib/quickDrawBpp.ts');
const bpp=quickDrawBpp(technicalDesign);
assert.ok(bpp.parts[0].content.includes('ARC_EPCE'));
const {assertBppValid}=require('../lib/quickDrawBppValidation.ts');
assertBppValid(bpp.parts[0].content);
const technicalParts=cncXmlParts(technicalDesign),technicalPacket=cncManufacturingPacket(technicalParts,options,technicalDesign.name);
assert.equal(technicalPacket.records[0].xmlIncluded,false);
assert.ok(technicalPacket.records[0].issues.some(s=>s.includes('rounded or rotated')));
assert.ok(technicalPacket.operationRecords[0].profile.segments.some(s=>s.kind==='arc'));
assert.equal(technicalPacket.operationRecords[0].depth,9);
assert.equal(technicalPacket.operationRecords[0].roundStart,true);
assert.equal(technicalPacket.operationRecords[0].roundEnd,true);
assert.ok(technicalPacket.files.find(f=>f.name==='MACHINING-SCHEDULE.csv').data.includes('Angle deg'));
console.log('Technical machining regression passed: 9 mm rounded-end groove geometry, exact arc/rotation exports, overlap and radius checks, snap and measurement math, advanced XML blocking.');

const {duplicateDrawingUnit,floorPlan:copyPlan}=require('../lib/quickDrawings.ts');
const original={...technicalDesign,id:'copy-test-original',componentName:'LED panel',room:{walls:[],visible:false},locked:true};
const copied=duplicateDrawingUnit(original,0,'copy-test-new');
assert.ok(copied);assert.equal(copied.index,1);
const copy=copied.design.adjacentUnits[0];
assert.equal(copy.id,'copy-test-new');assert.equal(copy.locked,false);assert.equal(copy.componentName,'LED panel (copy)');
assert.deepEqual(copy.panelMachining,original.panelMachining);
assert.notEqual(copy.panelMachining,original.panelMachining);
assert.equal(copy.room,undefined);assert.equal(copy.adjacentUnits,undefined);
const copyLayout=copyPlan(copied.design);
assert.ok(copyLayout.items[1].corners.every(p=>p[0]>=Math.max(...copyLayout.items[0].corners.map(q=>q[0]))+349.99));
assert.equal(copyLayout.collisions.length,0);
copy.panelMachining[technicalPanel.key].operations[0].depth=7;
assert.equal(original.panelMachining[technicalPanel.key].operations[0].depth,9);
assert.equal(duplicateDrawingUnit(original,0,original.id),null);
console.log('Duplicate regression defined: unique objects, independent machining, clear placement, no duplicated room or project state.');

// Verify the additional supplier files, original units, handed pair and visual-only settings.
{
 const {blumHingeCad,blumRunnerNegative,blumRunnerPositive,blumDrawerLock,blumRunnerPair,runnerCadFits}=require('../lib/blumHardware.ts');
 const path=require('node:path');
 for(const a of [blumRunnerNegative,blumRunnerPositive,blumDrawerLock]){
  const file=fs.readFileSync(path.join(__dirname,'../public',a.url.slice(1)));
  assert.equal(file.readUInt32LE(0),0x46546c67);assert.equal(file.readUInt32LE(4),2);assert.equal(file.readUInt32LE(8),file.length);
  const jl=file.readUInt32LE(12),gltf=JSON.parse(file.subarray(20,20+jl).toString());
  assert.equal(gltf.meshes.length,a.meshCount);assert.equal(gltf.nodes.length,a.instances);
  let triangles=0;const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const node of gltf.nodes)for(const primitive of gltf.meshes[node.mesh].primitives){
   triangles+=gltf.accessors[primitive.indices].count/3;
   const ac=gltf.accessors[primitive.attributes.POSITION],view=gltf.bufferViews[ac.bufferView],offset=28+jl+(view.byteOffset??0)+(ac.byteOffset??0),m=node.matrix;
   for(let i=0;i<ac.count;i++){
    const p=[file.readFloatLE(offset+i*12),file.readFloatLE(offset+i*12+4),file.readFloatLE(offset+i*12+8)];
    for(let k=0;k<3;k++){const n=(m[k]*p[0]+m[4+k]*p[1]+m[8+k]*p[2]+m[12+k])*1000;min[k]=Math.min(min[k],n);max[k]=Math.max(max[k],n);}
   }
  }
  assert.equal(triangles,a.triangles);
  [a.width,a.height,a.depth].forEach((n,i)=>assert.ok(Math.abs(n-(max[i]-min[i]))<.01,'CAD scale preserved'));
 }
 assert.ok(Math.abs(blumRunnerNegative.boundsMin[0]+blumRunnerPositive.boundsMax[0])<.01);
 assert.equal(runnerCadFits(500,100,300),true);assert.equal(runnerCadFits(500,100,200),false);
 const fixture=fromTemplate('cabinet');const cad={...fixture,hardwareModels:{doors:{'door-0':blumHingeCad.id},drawers:{'drawer-0':blumRunnerPair.id},locks:{'drawer-0':blumDrawerLock.id}}};
 assert.deepEqual(machiningPanels(cad,unitDimensions(cad)),machiningPanels(fixture,unitDimensions(fixture)));
 console.log('Blum hardware regression passed: both mirrored runners, locking device, actual millimetre dimensions, visual fit guard and unchanged machining.');
}

{
 const {buildToolGroups,contextTools,defaultContextTools,normalizeContextTools,contextPresets}=require('../lib/quickDrawTools.ts');
 const ids=contextTools.map(t=>t.id);
 assert.equal(new Set(ids).size,ids.length);
 assert.deepEqual(normalizeContextTools(['duplicate','unknown','duplicate','build:finishes']),['duplicate','build:finishes']);
 assert.deepEqual(normalizeContextTools([]),[]);
 assert.deepEqual(normalizeContextTools(undefined),defaultContextTools);
 for(const p of contextPresets)assert.deepEqual(normalizeContextTools([...p.ids]),[...p.ids]);
 for(const group of buildToolGroups)for(const [id] of group.tools)assert.ok(ids.includes('build:'+id));
 assert.ok(buildToolGroups.find(g=>g.title==='Construct').tools.some(([id])=>id==='doors'));
 assert.ok(buildToolGroups.find(g=>g.title==='Finishes').tools.some(([id])=>id==='handles'));
 console.log('Ribbon and context menu regression passed: stable tool IDs, complete build catalogue, unique ordered preferences and valid presets.');
}


// Hinge mounting regression: source flange underside, clearance, handed
// cup follows the existing door transform and the arm stays on the gable.
{
 const {blumHingeCad,blumHingePreviewGeometry}=require('../lib/blumHardware.ts');
 assert.equal(blumHingeCad.cupAnchor[2],38.2);
 assert.ok(blumHingeCad.cupClearance>=.2);
 const fixture=fromTemplate('cabinet'),size=unitDimensions(fixture);
 const {movingParts,doorPivotOffset,hingeCupOffset}=require('../lib/quickDrawMotion.ts');
 for(const p of movingParts(fixture,size).filter(p=>p.kind==='door')){
  const right=p.hingeSide==='right',pivotX=right?p.x+p.width:p.x,cupX=(right?-1:1)*hingeCupOffset(p);
  let fixed;
  for(const angle of [0,15,30,45,60,75,90]){
   const leafX=pivotX+doorPivotOffset(pivotX,size.width,size.thickness,right,angle);
   const v=blumHingePreviewGeometry({width:size.width,thickness:size.thickness,pivotX,cupX,leafX,frontZ:p.frontZ+size.thickness,angle,right});
   assert.ok(Number.isFinite(v.span)&&v.span>0);
   assert.ok(v.cupPin.every(Number.isFinite));
   assert.ok(v.fixedPin.every(Number.isFinite));
   if(fixed)assert.deepEqual(v.mount,fixed);else fixed=v.mount;
   const theta=(right?-1:1)*angle*Math.PI/180;
   assert.ok(Math.abs((v.cupPin[0]-v.cup[0])*Math.sin(theta)+(v.cupPin[1]-v.cup[1])*Math.cos(theta)-4)<1e-8);
   assert.ok(Math.abs(v.mount[0]-(right?size.width-size.thickness-.25:size.thickness+.25))<1e-8);
  }
 }
 console.log('Blum mounting regression passed: flange underside clearance, both door hands, fixed gable anchor and connected preview endpoints through 90 degrees.');
}

{
 const {resizeParametricUnit,drivingMeasurement,applyDrivingMeasurement}=require('../lib/quickDrawDimensionEdit.ts');
 const {floorPlan,unitDimensions,drawingCutParts}=require('../lib/quickDrawings.ts');
 const anchor=(part,vertex,unit=0)=>({unit,part,vertex});
 const cabinet={...fromTemplate('cabinet'),id:'driving-test',width:'1500',height:'900',depth:'600',thickness:'18.5',shelves:'2',backThickness:'9'};
 const span=(from,to,delta,id='measure')=>({id,from,to,delta,distance:Math.hypot(...delta),rectangular:true});
 const outer=span(anchor('left',0),anchor('right',4),[1500,0,0]);
 const withMeasurement={...cabinet,measurements:[{id:outer.id,from:outer.from,to:outer.to}]};
 const result=applyDrivingMeasurement(withMeasurement,outer,1000);
 assert.equal(result.ok,true,JSON.stringify(result));
 assert.equal(result.design.width,'1000');assert.equal(result.design.thickness,'18.5');assert.equal(result.design.backThickness,'9');
 const sizes=drawingCutParts(result.design,unitDimensions(result.design));
 assert.equal(sizes.find(p=>p.name==='Fixed shelves').length,963);
 assert.equal(sizes.find(p=>p.name==='Fixed shelves').thickness,18.5);
 assert.equal(sizes.find(p=>p.name==='Fixed shelves').width,586);
 assert.equal(result.design.measurements.length,1);
 const inner=span(anchor('shelf-0',0),anchor('shelf-0',4),[1463,0,0]);
 const innerResult=drivingMeasurement(floorPlan(cabinet),inner,1000);
 assert.ok(innerResult.ok,JSON.stringify(innerResult));assert.equal(innerResult.outer,1037);
 const depth=span(anchor('shelf-0',0),anchor('shelf-0',1),[0,0,586]);
 const depthResult=drivingMeasurement(floorPlan(cabinet),depth,400);
 assert.ok(depthResult.ok,JSON.stringify(depthResult));assert.equal(depthResult.outer,414);
 assert.equal(depthResult.unit.thickness,'18.5');
 const thickness=span(anchor('left',0),anchor('left',4),[18.5,0,0]);
 assert.equal(drivingMeasurement(floorPlan(cabinet),thickness,25).ok,false);
 assert.equal(drivingMeasurement(floorPlan(cabinet),span(anchor('left',0),anchor('right',6),[1500,900,0]),1000).ok,false);
 const turned={...cabinet,placement:{x:120,y:20,angle:1}};
 assert.ok(drivingMeasurement(floorPlan(turned),span(anchor('left',0),anchor('right',4),[0,0,1500]),1000).ok);
 const lockedResize=drivingMeasurement(floorPlan({...cabinet,locked:true}),outer,1000);
 assert.ok(lockedResize.ok,JSON.stringify(lockedResize));assert.equal(lockedResize.unit.locked,true);
 assert.equal(drivingMeasurement(floorPlan(cabinet),{...outer,to:anchor('right',4,1)},1000).ok,false);
 assert.equal(drivingMeasurement(floorPlan({...cabinet,width:'1490'}),outer,1000).ok,false);
 const manual={...cabinet,shelfHeights:['650','300']};
 const lower=resizeParametricUnit(manual,'height',600);
 assert.ok(lower);assert.equal(lower.thickness,'18.5');assert.ok(unitDimensions(lower));assert.notEqual(lower.shelfHeights[0],'650');
 const custom={...cabinet,custom:true,pieces:[
  {id:'divider',type:'divider',x:740.75,y:18.5,width:18.5,height:863},
  {id:'left-shelf',type:'shelf',x:18.5,y:300,width:722.25,height:18.5},
  {id:'right-shelf',type:'shelf',x:759.25,y:300,width:722.25,height:18.5},
 ]};
 const customResized=resizeParametricUnit(custom,'width',1000);
 assert.ok(customResized);
 const [divider,leftShelf,rightShelf]=customResized.pieces;
 approx(divider.width,18.5);approx(leftShelf.height,18.5);
 approx(leftShelf.x+leftShelf.width,divider.x);approx(divider.x+divider.width,rightShelf.x);approx(rightShelf.x+rightShelf.width,981.5);
 const worktop={...fromTemplate('worktop'),width:'1500',depth:'600',thickness:'38'};
 const worktopResult=drivingMeasurement(floorPlan(worktop),span(anchor('solid',0),anchor('solid',4),[1500,0,0]),1000);
 assert.ok(worktopResult.ok);assert.equal(worktopResult.unit.thickness,'38');
 assert.equal(resizeParametricUnit(worktop,'height',10),null);
 const neighbour={...fromTemplate('cabinet'),id:'neighbour',placement:{x:1800,y:0,angle:0}};
 const run={...withMeasurement,adjacentUnits:[neighbour]};
 const changed=applyDrivingMeasurement(run,outer,1000);assert.ok(changed.ok);
 assert.deepEqual(changed.design.adjacentUnits[0].placement,neighbour.placement);
 assert.equal(changed.design.adjacentUnits[0].width,neighbour.width);
 console.log('Driving dimension regression passed: exact external and clear shelf spans, fixed material thickness and recess, rotated datum, custom divider alignment, manual shelf reflow, independent units and invalid-measurement guards.');
}


// Precision calculator: precedence, decimals, parentheses, percent and saved history.
{
 const {calculateExpression,readCalculatorHistory,appendCalculatorHistory,calculatorHistoryLimit}=require('../lib/quickDrawCalculator.ts');
 assert.equal(calculateExpression('720 − 2 × 18.5'),'683');
 assert.equal(calculateExpression('(2400-100-2*18.5)/3'),'754.333333333333');
 assert.equal(calculateExpression('0.1+0.2'),'0.3');
 assert.equal(calculateExpression('−18.5+20'),'1.5');
 assert.equal(calculateExpression('1200*15%'),'180');
 assert.equal(calculateExpression('1e-7*10'),'0.000001');
 assert.equal(calculateExpression('18.5÷2'),'9.25');
 for(const bad of ['1/0','1+','()','(1+2','1abc','1;alert(1)','2(3)','1e999','2**3'])assert.throws(()=>calculateExpression(bad));
 const row={expression:'720-37',result:'683',time:1700000000000,project:'Test cabinet'};
 const rows=appendCalculatorHistory([],row);
 assert.deepEqual(readCalculatorHistory(JSON.stringify(rows)),[row]);
 assert.deepEqual(readCalculatorHistory('broken'),[]);
 assert.deepEqual(readCalculatorHistory('[{"expression":42}]'),[]);
 assert.equal(appendCalculatorHistory(Array.from({length:calculatorHistoryLimit},()=>row),row).length,calculatorHistoryLimit);
 console.log('Precision calculator regression passed: workshop arithmetic, safe expression parsing, history round-trip and retention.');
}

 // Multi-object driving dimensions: separate gables, shelves and worktops.
 {
  const {drivingMeasurement,applyDrivingMeasurement}=require('../lib/quickDrawDimensionEdit.ts');
  const {floorPlan,unitDimensions}=require('../lib/quickDrawings.ts');
  const panel=(id,x)=>({...fromTemplate('panel'),id,width:'500',height:'900',thickness:'18.5',placement:{x,y:0,angle:1}});
  const shelf={...fromTemplate('worktop'),id:'shelf',width:'1463',depth:'500',thickness:'18.5',elevation:'300',placement:{x:18.5,y:0,angle:0}};
  const top={...shelf,id:'top',width:'1500',thickness:'25',elevation:'900',placement:{x:0,y:0,angle:0}};
  const far={...shelf,id:'unrelated',width:'300',placement:{x:2500,y:1000,angle:0}};
  const a={unit:0,part:'solid',vertex:1},b={unit:1,part:'solid',vertex:0};
  const m={id:'assembly-width',from:a,to:b};
  const assembly={...panel('left',18.5),adjacentUnits:[panel('right',1500),shelf,top,far],measurements:[m]};
  const span={...m,delta:[1500,0,0],distance:1500,rectangular:true};
  const result=applyDrivingMeasurement(assembly,span,1000);
  assert.ok(result.ok,JSON.stringify(result));
  const parts=floorPlan(result.design).items;
  approx(parts[0].size.thickness,18.5);approx(parts[1].size.thickness,18.5);
  approx(parts[0].origin[0],18.5);approx(parts[1].origin[0],1000);
  approx(parts[2].size.width,963);approx(parts[2].size.thickness,18.5);
  approx(parts[3].size.width,1000);approx(parts[3].size.thickness,25);
  assert.deepEqual(parts[4].unit,far);
  const inner={id:'inner',from:{...a,vertex:0},to:{...b,vertex:1}};
  const ir=applyDrivingMeasurement({...assembly,measurements:[inner]},{...inner,delta:[1463,0,0],distance:1463,rectangular:true},1000);
  assert.ok(ir.ok,JSON.stringify(ir));approx(floorPlan(ir.design).items[2].size.width,1000);
  const h={id:'assembly-height',from:a,to:{unit:3,part:'solid',vertex:2}};
  const hr=applyDrivingMeasurement({...assembly,measurements:[h]},{...h,delta:[0,925,0],distance:925,rectangular:true},800);
  assert.ok(hr.ok,JSON.stringify(hr));
  const hp=floorPlan(hr.design).items;
  approx(hp[0].size.height,775);approx(hp[1].size.height,775);
  approx(hp[2].size.thickness,18.5);approx(hp[3].size.thickness,25);
  approx(hp[3].size.totalHeight,800);
  const tooSmall=applyDrivingMeasurement(assembly,span,25);
  assert.equal(tooSmall.ok,false);
  const locked={...assembly,adjacentUnits:[{...assembly.adjacentUnits[0],locked:true},...assembly.adjacentUnits.slice(1)]};
  const lockedResult=applyDrivingMeasurement(locked,span,1000);
  assert.ok(lockedResult.ok,JSON.stringify(lockedResult));assert.equal(lockedResult.design.adjacentUnits[0].locked,true);
  approx(floorPlan(lockedResult.design).items[1].origin[0],1000);
  const cab={...fromTemplate('cabinet'),id:'cab1',width:'750',height:'900',depth:'600',thickness:'18.5',shelves:'2'};
  const ca={unit:0,part:'left',vertex:0},cb={unit:1,part:'right',vertex:4},cm={id:'run-width',from:ca,to:cb};
  const run={...cab,adjacentUnits:[{...cab,id:'cab2'}],measurements:[cm]};
  const cr=applyDrivingMeasurement(run,{...cm,delta:[1500,0,0],distance:1500,rectangular:true},1000);
  assert.ok(cr.ok,JSON.stringify(cr));const cp=floorPlan(cr.design).items;
  approx(cp[0].size.width,500);approx(cp[1].size.width,500);approx(cp[1].origin[0],500);
  approx(cp[0].size.thickness,18.5);approx(cp[1].size.thickness,18.5);
  // Match a measured 1428 mm section next to an unmeasured connected section.
  const secondTop={...top,id:'second-top',width:'1428',thickness:'18.5',placement:{x:1500,y:0,angle:0}};
  const thirdGable=panel('third',2928);
  const secondShelf={...shelf,id:'second-shelf',width:'1391',placement:{x:1500+18.5,y:0,angle:0}};
  const {machiningPanels,assertMachiningReady}=require('../lib/quickDrawMachining.ts');
  const machinedBase={...secondTop,locked:true};
  const record=machiningPanels(machinedBase,unitDimensions(machinedBase))[0];
  const op={id:'hole',kind:'circle',face:'A',purpose:'Cable hole',x:200,y:250,diameter:20,width:20,height:20,through:false,depth:9};
  const machinedTop={...machinedBase,panelMachining:{[record.key]:{signature:record.signature,label:record.label,operations:[op]}}};
  const a2={unit:5,part:'solid',vertex:0},b2={unit:5,part:'solid',vertex:4},mm={id:'1428-mm',from:a2,to:b2};
  const actual={...assembly,adjacentUnits:[...assembly.adjacentUnits,machinedTop,thirdGable,secondShelf],measurements:[mm]};
  const mr=applyDrivingMeasurement(actual,{...mm,delta:[1428,0,0],distance:1428,rectangular:true},1000);
  assert.ok(mr.ok,JSON.stringify(mr));
  const mp=floorPlan(mr.design).items;
  approx(mp[3].size.width,1500);approx(mp[5].size.width,1000);approx(mp[5].size.thickness,18.5);
  assert.equal(mp[5].unit.locked,true);
  assert.deepEqual(mp[5].unit.panelMachining[record.key],machinedTop.panelMachining[record.key]);
  assert.throws(()=>assertMachiningReady(mr.design),/Review the features before export/);
  // A free-picked point stored on an old absolute-coordinate machining mesh
  // is converted to a normalized anchor, so it follows subsequent resizes.
  const oldFrom={unit:0,part:'solid',vertex:-1,local:[0,0,0]},oldTo={unit:0,part:'solid',vertex:-1,local:[1428,0,0]};
  const oldMeasure={id:'old-absolute',from:oldFrom,to:oldTo};
  const oldBoard={...machinedTop,placement:{x:0,y:0,angle:0},measurements:[oldMeasure]};
  const oldEdit=applyDrivingMeasurement(oldBoard,{...oldMeasure,delta:[1428,0,0],distance:1428,rectangular:true},1000);
  assert.ok(oldEdit.ok,JSON.stringify(oldEdit));
  assert.equal(oldEdit.design.width,'1000');assert.equal(oldEdit.design.measurements[0].to.boxLocal,true);
  assert.deepEqual(oldEdit.design.measurements[0].to.local,[.5,-.5,-.5]);
  assert.throws(()=>assertMachiningReady(oldEdit.design),/Review the features before export/);
  console.log('Assembly dimension regression passed: cross-object widths/heights, exact 1428 mm locked/machined span, fixed thickness, adjacent sections unchanged, normalized machining anchors and stale CNC guard.');
 }



// Calculator floating bounds and physical keyboard keypad mappings.
{
 const {clampCalculatorPosition,calculatorNumpadKey}=require('../lib/quickDrawCalculator.ts');
 const workspace={width:1000,height:700},panel={width:292,height:400};
 assert.deepEqual(clampCalculatorPosition({x:100,y:150},workspace,panel),{x:100,y:150});
 assert.deepEqual(clampCalculatorPosition({x:-500,y:-100},workspace,panel),{x:6,y:6});
 assert.deepEqual(clampCalculatorPosition({x:9000,y:9000},workspace,panel),{x:702,y:294});
 assert.deepEqual(clampCalculatorPosition({x:300,y:400},{width:290,height:300},panel),{x:0,y:0});
 assert.deepEqual(clampCalculatorPosition({x:NaN,y:Infinity},workspace,panel),{x:6,y:6});
 for(let i=0;i<10;i++)assert.equal(calculatorNumpadKey('Numpad'+i,String(i),3),String(i));
 for(const [code,key] of [['NumpadAdd','+'],['NumpadSubtract','−'],['NumpadMultiply','×'],['NumpadDivide','÷'],['NumpadDecimal','.'],['NumpadComma','.'],['NumpadEnter','='],['NumpadEqual','='],['NumpadBackspace','⌫'],['NumpadClear','AC']])assert.equal(calculatorNumpadKey(code,'Unidentified',3),key);
 assert.equal(calculatorNumpadKey('Numpad7','Home',3),'7');
 assert.equal(calculatorNumpadKey('','Enter',3),'=');
 assert.equal(calculatorNumpadKey('Digit7','7',0),undefined);
 assert.equal(calculatorNumpadKey('Enter','Enter',0),undefined);
 console.log('Calculator interaction regression passed: viewport clamping, numeric keypad digits, arithmetic operators and Enter, normal keys unaffected.');
}

 
// Fit measured group widths into the top row, preserving all controls and
// allowing any remaining small group to use the available space.
{
 const {buildToolGroups,ribbonOverflowGroups}=require('../lib/quickDrawTools.ts');
 const groups=[...buildToolGroups.map((g,i)=>({id:g.title,width:[520,176,298,132,205,158][i]})),{id:'Project',width:288},{id:'Precision',width:233},{id:'Personalise',width:85}];
 const gap=6;
 const total=groups.reduce((sum,g)=>sum+g.width+gap,0);
 assert.deepEqual(ribbonOverflowGroups(groups,total,gap),[]);
 assert.deepEqual(ribbonOverflowGroups(groups,total-1,gap),['Personalise']);
 const medium=ribbonOverflowGroups(groups,1780,gap);
 assert.ok(!medium.includes('Workspace'),'Workspace stays on top whenever it fits');
 assert.ok(!medium.includes('Production'),'Production stays on top whenever it fits');
 assert.deepEqual(ribbonOverflowGroups([{id:'A',width:80},{id:'B',width:180},{id:'C',width:40}],140,6),['B']);
 assert.deepEqual(ribbonOverflowGroups(groups,0,gap),groups.map(g=>g.id));
 for(const available of [0,100,360,760,980,1220,1480,1650,1920,3000]){
  const overflow=ribbonOverflowGroups(groups,available,gap);
  const used=groups.filter(g=>!overflow.includes(g.id)).reduce((sum,g)=>sum+Math.ceil(g.width)+gap,0);
  assert.ok(used<=available);
  assert.ok(groups.filter(g=>overflow.includes(g.id)).every(g=>Math.ceil(g.width)+gap>available-used));
 }
 console.log('Toolbar regression passed: actual-width top-first packing, smaller groups fill free space, overflow only when necessary.');
}

 // Assembly sticker identity and per-panel Dissect edging are independent of nesting.
 {
  const {floorPlan}=require('../lib/quickDrawings.ts');
  const {assignAssembly,assemblyPieces,assemblyLetter,moveAssembly,elevateAssembly,assemblyMembers}=require('../lib/quickDrawGroups.ts');
  const {sectionOptions,sectionIndices}=require('../lib/quickDrawReport.ts');
  const {optimize}=require('../lib/cuttingList.ts');
  const {panelLabels,workshopLabelLayout,validateLabelLayout,stickerEdging}=require('../lib/panelLabels.ts');
  assert.ok(validateLabelLayout(workshopLabelLayout));
  assert.equal(workshopLabelLayout.columns,3);assert.equal(workshopLabelLayout.rows,7);
  assert.ok(Math.abs(workshopLabelLayout.left+2.5*workshopLabelLayout.width-169.82)<.05);
  assert.deepEqual(stickerEdging(['top','right'],{top:{name:'Oak ABS',thickness:2,width:22},right:{name:'White ABS',thickness:1,width:37}}),{top:'Oak ABS 2 × 22 mm',right:'White ABS 1 × 37 mm'});
  const cabinet=(id,x)=>({...fromTemplate('cabinet'),id,shelves:'0',doors:'1',placement:{x,y:0,angle:0}});
  const plank=(id,x,elevation='0')=>({...fromTemplate('panel'),id,elevation,placement:{x,y:0,angle:0}});
  const leftEdge={thickness:2,width:22,name:'Oak ABS'},rightEdge={thickness:1,width:22,name:'White ABS'};
  const root={...cabinet('first',0),edging:{'Side panels / gables':{top:leftEdge}},panelEdging:{'gable:1':{left:rightEdge},'gable:2':{}},adjacentUnits:[cabinet('second',2000),plank('s1',4000),plank('separate',5000),plank('s2',4200,'100')]};
  const grouped=assignAssembly(root,[2,4],{id:'shelves',name:'Shelf units'}),plan=floorPlan(grouped);
  assert.ok(plan);
  const pieces=assemblyPieces(plan);
  assert.deepEqual(pieces.slice(0,6).map(p=>p.assemblyRef),['A1','A2','A3','A4','A5','A6']);
  assert.deepEqual(pieces.slice(6,12).map(p=>p.assemblyRef),['B1','B2','B3','B4','B5','B6']);
  assert.deepEqual(pieces.slice(12).map(p=>p.assemblyRef),['C1','C2','D1']);
  assert.equal(pieces[12].assemblyName,'Shelf units');assert.equal(pieces[13].item.index,4);
  assert.deepEqual(pieces[0].panel.part.edgingSizes,{left:rightEdge});
  assert.deepEqual(pieces[1].panel.part.edgingSizes,{});
  assert.equal(assemblyLetter(25),'Z');assert.equal(assemblyLetter(26),'AA');
  assert.deepEqual(assemblyMembers(plan.items.map(p=>p.unit),4),[2,4]);
  const moved=floorPlan(moveAssembly(grouped,plan,2,{x:150,y:250},undefined,false));
  assert.deepEqual(moved.items[2].origin,[4150,250]);assert.deepEqual(moved.items[4].origin,[4350,250]);assert.deepEqual(moved.items[3].origin,plan.items[3].origin);
  const rotated=floorPlan(moveAssembly(grouped,plan,2,{x:0,y:0},1,false));
  assert.equal(rotated.items[2].angle,1);assert.equal(rotated.items[4].angle,1);assert.equal(rotated.items[4].origin[1]-rotated.items[2].origin[1],200);
  const raised=floorPlan(elevateAssembly(grouped,plan,2,200));assert.equal(raised.items[2].size.elevation,200);assert.equal(raised.items[4].size.elevation,300);
  const units=plan.items.map(p=>p.unit);assert.ok(sectionOptions(units).some(s=>s.value==='group:shelves'));assert.deepEqual(sectionIndices(units,'group:shelves'),[2,4]);
  const settings={project:'Fixture',material:'18.5 mm MFC',length:'2440',width:'1220',trim:'5',kerf:'3.2'};
  const source=pieces.slice(0,3).map(({panel,assemblyRef},i)=>({id:'cut'+i,name:panel.label,length:String(panel.part.length),width:String(panel.part.width),qty:'1',grain:false,rotate:true,assemblyRef,edgingSides:Object.keys(panel.part.edgingSizes??{}),edgingSizes:panel.part.edgingSizes}));
  const nested=optimize(settings,source);assert.equal(nested.missing.length,0);
  const stickers=panelLabels(settings,nested.sheets);assert.deepEqual(stickers.map(p=>p.assemblyRef).sort(),['A1','A2','A3']);assert.equal(stickers.find(p=>p.assemblyRef==='A1').edging.left,'White ABS 1 × 22 mm');
  assert.deepEqual(stickers.find(p=>p.assemblyRef==='A2').edging,{});
  const restored=assignAssembly(grouped,[2,4]);assert.deepEqual(assemblyMembers([restored,...restored.adjacentUnits],4),[4]);
  console.log('Assembly regression passed: A/B/C numbering, grouped movement/rotation/elevation, independent Dissect edges and preserved nesting stickers.');
 }

 // In-drawing stock batches retain identity/edging and independent calibrated nesting.
 {
  const {floorPlan}=require('../lib/quickDrawings.ts');
  const {drawingCutBatches,drawingCutResult,drawingCutSignature}=require('../lib/drawingCuttingList.ts');
  const {panelLabels}=require('../lib/panelLabels.ts');
  const first={...fromTemplate('panel'),id:'cut-a',name:'Integrated cutting',width:'600',height:'500',material:'MDF',finishes:{body:'raw-mdf'},panelEdging:{'solid:1':{top:{name:'Oak ABS',thickness:2,width:22}}}};
  const second={...fromTemplate('panel'),id:'cut-b',width:'300',height:'400',material:'MDF',finishes:{body:'painted-9010'},placement:{x:1500,y:0,angle:0}};
  const third={...fromTemplate('panel'),id:'cut-c',width:'200',height:'400',material:'MDF',thickness:'37',placement:{x:2000,y:0,angle:0}};
  const project={...first,adjacentUnits:[second,third]},batches=drawingCutBatches(floorPlan(project));
  assert.equal(batches.length,3);assert.equal(batches.flatMap(b=>b.parts).length,3);
  assert.deepEqual(batches.flatMap(b=>b.parts.map(p=>p.assemblyRef)),['A1','B1','C1']);
  assert.equal(batches[1].parts[0].stickerFinish,'PAINTED');assert.equal(batches[0].parts[0].edgingSizes.top.name,'Oak ABS');
  const result=drawingCutResult(batches[0],project.name);assert.equal(result.automatic.missing.length,0);
  const placed=result.sheets[0][0],prefs=result.preferences;
  const setup={preferences:prefs,signature:result.signature,positions:{[placed.id]:{x:placed.x+100,y:placed.y+100,quarterTurns:0}}};
  const moved=drawingCutResult(batches[0],project.name,setup,result);assert.equal(moved.automatic,result.automatic);
  assert.equal(moved.sheets[0][0].x,placed.x+100);assert.equal(moved.sheets[0][0].y,placed.y+100);
  assert.equal(panelLabels(moved.settings,moved.sheets)[0].assemblyRef,'A1');
  const changed={...batches[0],parts:batches[0].parts.map(p=>({...p,length:'650'}))};
  const refreshed=drawingCutResult(changed,project.name,setup);assert.deepEqual(refreshed.positions,{});assert.notEqual(refreshed.signature,result.signature);
  assert.notEqual(drawingCutSignature(batches[0],{...prefs,kerf:'4'}),result.signature);
  const custom=drawingCutResult(batches[0],project.name,{...setup,preferences:{...prefs,length:'100',width:'100'}});
  assert.ok(custom.automatic.missing.length);assert.equal(custom.sheets.length,0);
  assert.equal(JSON.parse(JSON.stringify({...project,cuttingSetup:{[batches[0].id]:setup}})).cuttingSetup[batches[0].id].signature,setup.signature);
  console.log('Integrated cutting regression passed: finish/thickness batches, assembly refs, edging, cached nesting, manual layout and dimension invalidation.');
 }

// Display-name changes must preserve geometry, machining, assembly references and saved nesting.
{
 const {floorPlan}=require('../lib/quickDrawings.ts');
 const {machiningPanels,renameDrawingPanel}=require('../lib/quickDrawMachining.ts');
 const {drawingCutBatches,drawingCutResult}=require('../lib/drawingCuttingList.ts');
 const {assemblyPieces}=require('../lib/quickDrawGroups.ts');
 const {quickDrawBpp}=require('../lib/quickDrawBpp.ts');
 const {quickDrawDxf}=require('../lib/quickDrawDxf.ts');
 const {cncXmlParts}=require('../lib/quickDrawCncXml.ts');
 const {panelLabels}=require('../lib/panelLabels.ts');
 const project={...fromTemplate('cabinet'),id:'rename-a',name:'Rename regression'};
 const initial=floorPlan(project),before=assemblyPieces(initial),panel=before[0].panel;
 const batches=drawingCutBatches(initial),batch=batches.find(b=>b.parts.some(p=>p.panelKey===panel.key)),result=drawingCutResult(batch,project.name);
 const renamed=renameDrawingPanel(project,0,panel.key,'Reception left gable'),after=assemblyPieces(floorPlan(renamed));
 assert.equal(after[0].panel.label,'Reception left gable');assert.equal(after[0].assemblyRef,before[0].assemblyRef);assert.equal(after[0].panel.signature,panel.signature);
 assert.deepEqual(after.map(p=>p.panel.key),before.map(p=>p.panel.key));assert.equal(after[1].panel.label,before[1].panel.label);
 const next=drawingCutBatches(floorPlan(renamed)).find(b=>b.id===batch.id),same=drawingCutResult(next,project.name,{preferences:result.preferences,positions:result.positions,signature:result.signature},result);
 assert.equal(same.signature,result.signature);assert.equal(next.parts.find(p=>p.panelKey===panel.key).name,'Reception left gable');assert.ok(same.sheets.flat().some(p=>p.name==='Reception left gable'));
 assert.ok(panelLabels(same.settings,same.sheets).some(p=>p.name==='Reception left gable'));assert.ok(quickDrawBpp(renamed).parts.some(p=>p.label.includes('Reception left gable')));assert.ok(quickDrawDxf(renamed).includes('RECEPTION-LEFT-GABLE'));assert.ok(cncXmlParts(renamed).some(p=>p.name.includes('Reception left gable')));
 assert.equal(assemblyPieces(floorPlan(renameDrawingPanel(renamed,0,panel.key,'')))[0].panel.label,panel.label);
 assert.equal(JSON.parse(JSON.stringify(renamed)).panelNames[panel.key],'Reception left gable');
 console.log('Piece rename regression passed: individual names, unchanged geometry/assembly references, saved nesting, stickers, BPP, DXF and XML.');
}

// A continuous plinth is one physical board, not a row of overlapping duplicate parts.
{
 const {floorPlan,plinthGeometry,drawingCutParts}=require('../lib/quickDrawings.ts');
 const {legCentres}=require('../lib/quickDrawFixings.ts');
 const {drawingCutBatches}=require('../lib/drawingCuttingList.ts');
 const {assemblyPieces}=require('../lib/quickDrawGroups.ts');
 const {cncXmlParts}=require('../lib/quickDrawCncXml.ts');
 const first={...fromTemplate('cabinet'),id:'plinth-a',width:'600',legHeight:'100',material:'MDF',trim:{plinth:true,continuousPlinth:true,setback:50,plinthThickness:18.5}};
 const second={...fromTemplate('cabinet'),id:'plinth-b',width:'800',legHeight:'100',material:'MDF'};
 const third={...fromTemplate('cabinet'),id:'plinth-c',width:'400',legHeight:'100',material:'MDF'};
 const design={...first,adjacentUnits:[second,third]},plan=floorPlan(design);
 const span=plinthGeometry(plan.items[0].unit,plan.items[0].size);
 assert.equal(span.length,1800);assert.equal(span.draw,true);assert.equal(plinthGeometry(plan.items[1].unit,plan.items[1].size).draw,false);
 const parts=assemblyPieces(plan).filter(p=>p.panel.part.name==='Plinth');
 assert.equal(parts.length,1);assert.equal(parts[0].panel.part.length,1800);assert.equal(parts[0].panel.part.width,100);assert.equal(parts[0].panel.part.thickness,18.5);
 assert.equal(drawingCutBatches(plan).flatMap(b=>b.parts).filter(p=>p.name.includes('Plinth')).length,1);
 assert.equal(cncXmlParts(design).filter(p=>p.panel.part.name==='Plinth').length,1);
 assert.ok(legCentres(plan.items[1].unit,plan.items[1].size).every(([x,z])=>z>=98.5));
 const middle={...second,trim:first.trim},shifted=floorPlan({...first,trim:undefined,adjacentUnits:[middle,third]});
 assert.equal(plinthGeometry(shifted.items[1].unit,shifted.items[1].size).start,-600);
 const broken=floorPlan({...first,adjacentUnits:[{...second,placement:{x:650,y:0,angle:0}},third]});
 assert.equal(plinthGeometry(broken.items[0].unit,broken.items[0].size).length,600);
 const mismatch=floorPlan({...first,adjacentUnits:[{...second,legHeight:'120'},third]});
 assert.equal(plinthGeometry(mismatch.items[0].unit,mismatch.items[0].size).length,600);
 const separate=floorPlan({...first,trim:{...first.trim,continuousPlinth:false},adjacentUnits:[{...second,trim:{plinth:true}}]});
 assert.equal(assemblyPieces(separate).filter(p=>p.panel.part.name==='Plinth').length,2);
 const rotated=floorPlan({...first,placement:{x:200,y:100,angle:1},adjacentUnits:[{...second,placement:{x:200,y:700,angle:1}}]});
 assert.equal(plinthGeometry(rotated.items[0].unit,rotated.items[0].size).length,1400);
 assert.equal(JSON.parse(JSON.stringify(design)).trim.continuousPlinth,true);
 console.log('Continuous plinth regression passed: one shared board, matching leg clearance, owner offsets, rotation, gaps and separate fallback.');
}

// New internal drawer banks: actual side filler boards, narrower fronts, and
// two separate locking devices for each supplied Blum runner pair.
{
 const {internalDrawerBank,drawerFronts,floorPlan,drawingCutParts}=require('../lib/quickDrawings.ts');
 const {movingParts,drawerBoxGeometry,movingHardwareSchedule,updateMotion}=require('../lib/quickDrawMotion.ts');
 const {blumRunnerPair,blumDrawerLock}=require('../lib/blumHardware.ts');
 const {drawingCutBatches}=require('../lib/drawingCuttingList.ts');
 const {assemblyPieces}=require('../lib/quickDrawGroups.ts');
 const legacy={...fromTemplate('wardrobe'),id:'drawer-bank',width:'739',height:'2330',depth:'600',shelves:'0',doors:'2',drawers:'5',drawerMode:'internal',drawerZone:'600'};
 const unit={...legacy,internalDrawers:{}};
 const size=unitDimensions(unit),bank=internalDrawerBank(unit,size),fronts=drawerFronts(unit,size);
 assert.equal(bank.left,35);assert.equal(bank.right,35);assert.equal(bank.frontZ,50);assert.equal(bank.frontWidth,628);
 assert.equal(fronts.length,5);assert.equal(fronts[0].x,55.5);
 assert.equal(fronts[4].y+fronts[4].height, size.height-size.thickness-2);
 assert.equal(bank.fillers.length,2);assert.equal(bank.fillers[0].depth,531.5);
 assert.equal(bank.fillers[0].height,600);
 const papers=machiningPanels(unit,size),fillers=papers.filter(p=>p.part.name.includes('drawer hinge filler'));
 assert.equal(fillers.length,2);assert.deepEqual(fillers.map(p=>p.part.thickness),[35,35]);assert.ok(fillers.every(p=>p.operations.length===0));
 const plan=floorPlan(unit);
 assert.equal(assemblyPieces(plan).filter(p=>p.panel.part.name.includes('drawer hinge filler')).length,2);
 assert.equal(drawingCutBatches(plan).flatMap(b=>b.parts).filter(p=>/drawer hinge filler/i.test(p.name)).length,2);
 assert.equal(cncXmlParts(unit).filter(p=>p.panel.part.name.includes('drawer hinge filler')).length,2);
 const moving=movingParts(unit,size),drawers=moving.filter(p=>p.kind==='drawer');
 assert.equal(drawers.length,5);
 for(const p of drawers){
  const box=drawerBoxGeometry(unit,size,p);
  assert.equal(box.runner,blumRunnerPair.id);assert.equal(box.lock,blumDrawerLock.id);
  assert.ok(box.realRunner&&box.realLock);
  assert.ok(box.base>=blumRunnerPair.height&&box.boxW<p.width&&box.boxH+box.base<p.height);
 }
 const schedule=movingHardwareSchedule(unit,size);
 assert.equal(schedule.filter(r=>r.label.includes('CAD 44449735')).reduce((n,r)=>n+r.quantity,0),5);
 assert.equal(schedule.filter(r=>r.label.includes('locking devices')).reduce((n,r)=>n+r.quantity,0),10);
 const opened=updateMotion(unit,moving,drawers[0],100);
 assert.equal(opened.motion.drawers['drawer-0'].extension,100);
 assert.equal(opened.motion.doors['door-0'].angle,90);
 const shut=updateMotion(opened,moving,moving[0],0);
 assert.equal(shut.motion.drawers['drawer-0'].extension,0);
 const asymmetric={...unit,internalDrawers:{leftFiller:'45',rightFiller:'18.5'}};
 assert.equal(internalDrawerBank(asymmetric,size).frontWidth,634.5);
 assert.equal(drawerFronts(asymmetric,size)[0].x,65.5);
 const one={...unit,doors:'1'};
 assert.equal(internalDrawerBank(one,unitDimensions(one)).right,0);
 assert.equal(internalDrawerBank(one,unitDimensions(one)).left,35);
 const other={...one,doorHandles:['left']};
 assert.equal(internalDrawerBank(other,unitDimensions(other)).left,0);
 assert.equal(internalDrawerBank(other,unitDimensions(other)).right,35);
 assert.equal(internalDrawerBank(legacy,size),null);
 assert.equal(drawerFronts(legacy,size)[0].width,702);
 assert.equal(drawingCutParts(legacy,size).filter(p=>p.name.includes('drawer hinge filler')).length,0);
 const external={...unit,drawerMode:'external'};
 assert.equal(internalDrawerBank(external,unitDimensions(external)),null);
 assert.equal(drawerFronts(external,unitDimensions(external))[0].width,734);
 assert.equal(internalDrawerBank({...unit,internalDrawers:{leftFiller:'900'}},size).valid,false);
 assert.equal(drawerFronts({...unit,internalDrawers:{leftFiller:'900'}},size).length,0);
 assert.throws(()=>cncXmlParts({...unit,internalDrawers:{leftFiller:'900'}}),/do not fit/);
 assert.throws(()=>drawingCutBatches(floorPlan({...unit,internalDrawers:{leftFiller:'900'}})),/do not fit/);
 const intersecting={...unit,shelves:'1',shelfHeights:['300']};
 assert.equal(internalDrawerBank(intersecting,unitDimensions(intersecting)).shelfConflict,true);
 assert.throws(()=>cncXmlParts(intersecting),/shelf crosses/);
 assert.throws(()=>drawingCutBatches(floorPlan(intersecting)),/shelf crosses/);
 assert.deepEqual(JSON.parse(JSON.stringify(asymmetric)).internalDrawers,asymmetric.internalDrawers);
 const shallow={...unit,depth:'200'},shallowSize=unitDimensions(shallow);
 assert.equal(drawerBoxGeometry(shallow,shallowSize,movingParts(shallow,shallowSize).find(p=>p.kind==='drawer')).realRunner,false);
 console.log('Internal drawer bank regression passed: filler cut geometry, handed clearance, imported runner and lock quantities, motion, existing layouts and CAD fit checks.');
}

// Draft-first drawer designer: validate before placement; keep the individual
// fronts, deeper mounting setback, machining and moving hardware in sync.
{
 const {drawerFronts,internalDrawerBank,floorPlan}=require('../lib/quickDrawings.ts');
 const {drawerStackPlacement,drawerStackHeight,applyDrawerStack,initialDrawerStack,drawerOpenings}=require('../lib/quickDrawDrawerBank.ts');
 const {movingParts,drawerBoxGeometry,updateMotion,drawerMotion}=require('../lib/quickDrawMotion.ts');
 const {drawingCutBatches}=require('../lib/drawingCuttingList.ts');
 const base={...fromTemplate('wardrobe'),id:'stack-a',width:'739',height:'2330',depth:'600',shelves:'0',doors:'2',drawers:'0'};
 const dest={...base,id:'stack-b',shelves:'1',shelfHeights:['900']};
 const draft={mode:'internal',heights:[100,150,200],gap:3,setback:85,boxDepth:400,offset:0};
 assert.equal(drawerStackHeight(draft),462);
 const staged={design:draft};
 const design={...base,adjacentUnits:[dest]};
 const result=applyDrawerStack(design,staged,0,0);
 assert.ok(result.design,result.error);
 const installed=result.design,size=unitDimensions(installed);
 assert.deepEqual(drawerFronts(installed,size).map(p=>p.height),draft.heights);
 assert.equal(internalDrawerBank(installed,size).frontZ,85);
 assert.equal(internalDrawerBank(installed,size).fillers[0].depth,496.5);
 const parts=movingParts(installed,size),drawers=parts.filter(p=>p.kind==='drawer');
 assert.equal(drawers.length,3);assert.ok(drawers.every(p=>p.frontZ===85&&p.boxDepth===400));
 const opened=updateMotion(installed,parts,drawers[0],100);
 assert.equal(drawerMotion(opened,drawers[0]).travel,400);
 assert.equal(drawerMotion(updateMotion(opened,parts,drawers[0],0),drawers[0]).travel,0);
 assert.ok(drawers.every(p=>drawerBoxGeometry(installed,size,p).boxH>0));
 assert.equal(Number(design.drawers),0,'Designing must not mutate the cabinet');
 const bays=drawerOpenings(dest,unitDimensions(dest),'internal');
 assert.equal(bays.length,2);
 const snap=drawerStackPlacement(dest,draft,bays[0].end-100);
 assert.ok(snap.placement,snap.error);assert.equal(snap.placement.snapped,true);
 assert.equal(internalDrawerBank(snap.placement.unit,unitDimensions(dest)).shelfConflict,false);
 assert.ok(drawerStackPlacement(dest,{...draft,heights:[3000]}).error);
 assert.ok(drawerStackPlacement(base,{...draft,setback:900}).error);
 assert.ok(drawerStackPlacement(base,{...draft,leftFiller:-1}).error);
 assert.ok(drawerStackPlacement(base,{...draft,boxDepth:900}).error);
 assert.ok(drawerStackPlacement(base,{...draft,mode:'external'}).error);
 assert.ok(applyDrawerStack(installed,staged,0,0).error);
 const moved=applyDrawerStack({...installed,panelNames:{'drawer-front:0':'Top drawer'}},{design:initialDrawerStack(installed,size),sourceIndex:0,sourceId:installed.id},1,bays[1].start);
 assert.ok(moved.design,moved.error);assert.equal(moved.design.drawers,'0');
 assert.equal(moved.design.adjacentUnits[0].drawers,'3');
 assert.equal(moved.design.adjacentUnits[0].panelNames['drawer-front:0'],'Top drawer');
 assert.equal(drawingCutBatches(floorPlan(installed)).flatMap(b=>b.parts).filter(p=>/drawer hinge filler/i.test(p.name)).length,2);
 assert.equal(cncXmlParts(installed).filter(p=>p.panel.part.name==='Drawer front').length,3);
 console.log('Drawer designer regression passed: individual heights, setback, safe shelf snapping, atomic moving, motion and cut geometry.');
}

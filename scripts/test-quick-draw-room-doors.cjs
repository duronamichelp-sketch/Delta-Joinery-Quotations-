const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,filename);
const {defaultRoomDoor,roomDoorGeometry,roomDoorSize,roomDoorIssue,roomDoorObject,roomDoorPlan,updateRoomDoor}=require('../lib/quickDrawRoomDoor.ts');
const {roomOpening,roomWallBlocks,roomHasGeometry}=require('../lib/quickDrawRoom.ts');
const separated=(a,b)=>{for(const p of [a,b])for(let i=0;i<p.length;i++){const v=p[i],w=p[(i+1)%p.length],n=[w[1]-v[1],v[0]-w[0]],proj=q=>q.map(r=>r[0]*n[0]+r[1]*n[1]);const x=proj(a),y=proj(b);if(Math.max(...x)<=Math.min(...y)+1e-5||Math.max(...y)<=Math.min(...x)+1e-5)return true;}return false;};
for(const use of ['internal','external']){
 const s=defaultRoomDoor(use);assert.equal(roomDoorIssue(s),undefined);
 const d=roomDoorSize(s);assert.equal(d.width,s.leafWidth+2*(s.jamb+s.sideGap));assert.equal(d.height,s.leafHeight+s.headGap+s.jamb+s.bottomGap+s.threshold);
 for(const hinges of ['left','right'])for(const swing of ['in','out']){
  for(let angle=0;angle<=90;angle++){
   const spec={...s,hinges,swing,angle},g=roomDoorGeometry(spec),leaf=roomDoorPlan(spec);
   for(const f of g.frame.filter(f=>f.name.includes('jamb')||f.name.includes('stop')&&!f.name.includes('Head')||f.name.includes('Architrave')&&!f.name.includes('head'))){
    const rect=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>[f.x+x*f.width/2,f.z+z*f.depth/2]);
    assert.ok(separated(leaf,rect),use+' '+hinges+' '+swing+' '+angle+'° overlaps '+f.name);
   }
   assert.equal(g.holes.length,1);
   if(angle===90)assert.ok(Math.max(...leaf.map(p=>p[0]))-Math.min(...leaf.map(p=>p[0]))<s.thickness+.001);
  }
 }
 const room={walls:[{id:'wall',x:0,z:0,length:3000,height:2600,thickness:100,angle:0}],visible:true,objects:[{...roomDoorObject('door',s,{x:1500,z:0,elevation:0,angle:0}),wallId:'wall',offset:1500}]};
 assert.ok(roomHasGeometry(room));assert.ok(roomOpening(room.walls[0],room.objects[0]));
 assert.ok(roomWallBlocks(room,room.walls[0]).length>1);
 const result=updateRoomDoor(room,'door',{...s,angle:90,lockDiameter:18});assert.ok(result.room,result.error);
 assert.equal(result.room.objects[0].roomDoor.angle,90);
 assert.equal(roomDoorGeometry(result.room.objects[0].roomDoor).holes.length,2);
 assert.ok(updateRoomDoor(room,'door',{...s,liningDepth:30}).error);
 assert.ok(roomDoorIssue({...s,lockDiameter:20,lockDrop:0}));
 assert.ok(roomDoorIssue({...s,hingeOffset:1}));
 assert.ok(roomDoorIssue({...s,backset:0}));
 const restored=JSON.parse(JSON.stringify(result.room));assert.deepEqual(restored,result.room);
}
console.log('Architectural room doors: internal/external frame, all four swing directions 0–90°, wall opening, hole coordinates, validation and persistence passed.');
const {lockPresets,lockPreset,hardwarePrimitives,hardwareOBJ,handleStyles,defaultHandle,hingeHardware,hingeScrewOffsets,lockLayout}=require('../lib/quickDrawRoomDoorHardware.ts');
const {roomDoorFrame}=require('../lib/quickDrawRoomDoor.ts');
const THREE=require('three');
const {roomDoorLeafGeometry}=require('../app/tools/quick-drawings/roomDoorLeafGeometry.ts');
const base={...defaultRoomDoor(),...lockPreset('sash65'),jambLeft:38,jambRight:46,headLining:40,frontArchitrave:{left:42,right:75,head:55,depth:18,finish:'#ffffff'},backArchitrave:{left:33,right:39,head:44,depth:12,finish:'#eeeeee'}};
assert.equal(roomDoorIssue(base),undefined);const frame=roomDoorFrame(base),geo=roomDoorGeometry(base);
assert.equal(geo.leafX,-4);assert.equal(roomDoorSize(base).width,base.leafWidth+frame.left+frame.right+base.sideGap*2);assert.equal(geo.frame.find(f=>f.name==='Front Architrave right').width,75);
for(const hinges of ['left','right'])for(const swing of ['in','out'])for(let angle=0;angle<=90;angle++){
 const s={...base,hinges,swing,angle},g=roomDoorGeometry(s),leaf=roomDoorPlan(s);
 for(const f of g.frame.filter(f=>f.name.includes('jamb')||f.name.includes('stop')&&!f.name.includes('Head')||f.name.includes('Architrave')&&!f.name.includes('head'))){
  const rect=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>[f.x+x*f.width/2,f.z+z*f.depth/2]);assert.ok(separated(leaf,rect),hinges+' '+swing+' '+angle+' '+f.name);
 }
}
for(const preset of lockPresets){
 const s={...defaultRoomDoor(),...lockPreset(preset.id)};assert.equal(roomDoorIssue(s),undefined,preset.id);
 const g=roomDoorGeometry(s),p=hardwarePrimitives(s,g),k=lockLayout(s);
 assert.equal(p.filter(v=>v.name.includes('Hinge')&&v.name.endsWith(' shaft')).length,s.hingeCount*hingeHardware(s).screwCount*2);
 assert.equal(p.filter(v=>v.name==='Mortice lock body').length,k?1:0);
 if(k){for(const handing of ['left','right']){
  const spec={...s,hinges:handing},geom=roomDoorLeafGeometry(spec),d=roomDoorGeometry(spec),k=lockLayout(spec);
  assert.ok(geom.attributes.position.count>0);
  assert.ok(Array.from(geom.attributes.position.array).every(Number.isFinite));
  const mesh=new THREE.Mesh(geom,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));mesh.updateMatrixWorld(true);
  const a=new THREE.Raycaster(new THREE.Vector3(d.side*(spec.leafWidth/2+20),k.centre,0),new THREE.Vector3(-d.side,0,0));
  const hit=a.intersectObject(mesh)[0];assert.ok(hit&&hit.distance>20+k.l.caseDepth-1,preset.id+' '+handing+' central mortice is cut');
  const skin=new THREE.Raycaster(new THREE.Vector3(d.side*(spec.leafWidth/2+20),k.centre,spec.thickness/2-.5),new THREE.Vector3(-d.side,0,0)).intersectObject(mesh)[0];assert.ok(skin&&skin.distance<21,'Outer skin stays intact');
  geom.dispose();mesh.material.dispose();
 }}
}
for(const h of handleStyles){const s={...base,handleSpec:{...defaultHandle,style:h.id}};assert.equal(roomDoorIssue(s),undefined);const obj=hardwareOBJ(hardwarePrimitives(s,roomDoorGeometry(s)));assert.ok(obj.includes('v ')&&obj.includes('f '));}
assert.ok(roomDoorIssue({...base,hingeHardware:{...hingeHardware(base),positions:[10,500,700]}}));assert.ok(roomDoorIssue({...base,lockSpec:{...base.lockSpec,caseDepth:5}}));
const {roomDoorMachining,doorCutPosition}=require('../lib/quickDrawRoomDoorMachining.ts');
const {roomDoorPartGeometry}=require('../app/tools/quick-drawings/roomDoorLeafGeometry.ts');
const {roomDoorSwingPoint}=require('../lib/quickDrawRoomDoor.ts');
const hitDepth=(mesh,cut,sample)=>{
 const axis=cut.axis==='x'?0:2,dir=[0,0,0],point=sample??cut.centre.slice();
 dir[axis]=-cut.sign;point[axis]+=cut.sign*10;
 const hits=new THREE.Raycaster(new THREE.Vector3(...point),new THREE.Vector3(...dir)).intersectObject(mesh);
 return hits.length?hits[0].distance-10:Infinity;
};
for(const hinges of ['left','right'])for(const swing of ['in','out']){
 const spec={...base,hinges,swing,angle:73},g=roomDoorGeometry(spec),parts=roomDoorMachining(spec);
 const hinge=parts.find(p=>p.name===(hinges==='left'?'Left jamb':'Right jamb'));
 const latch=parts.find(p=>p.name===(hinges==='left'?'Right jamb':'Left jamb'));
 const hw=hardwarePrimitives(spec,g),moving=hw.find(p=>p.name==='Hinge 1 moving knuckle'),pin=roomDoorSwingPoint(spec,moving.x,moving.z);
 assert.ok(Math.hypot(pin[0]-g.pivotX,pin[1]-g.pivotZ)<1e-8,'moving and fixed knuckles must share the pivot at all angles');
 assert.equal(hinge.cuts.filter(c=>c.id.endsWith('rebate')).length,spec.hingeCount);
 assert.equal(hinge.cuts.filter(c=>c.fixing).length,spec.hingeCount*hingeHardware(spec).screwCount);
 assert.ok(latch.cuts.some(c=>c.id==='bolt-keep'));
 for(const part of [parts[0],hinge,latch]){
  const geom=roomDoorPartGeometry(part);
  assert.ok(geom.attributes.position.count>0&&Array.from(geom.attributes.position.array).every(Number.isFinite));
  const mesh=new THREE.Mesh(geom,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));mesh.updateMatrixWorld(true);
  for(const id of part===parts[0]?['hinge-1-rebate','mortice','face-hole-0','forend-screw-0']:part===hinge?['hinge-1-rebate','hinge-1-screw-0']:['latch-keep','bolt-keep','strike-screw-0']){
   const cut=part.cuts.find(c=>c.id===id);assert.ok(cut,id);
   const p=cut.centre.slice();
   // Sample rebate near its end to avoid overlapping screw / lock pockets.
   if(id.endsWith('rebate'))p[1]+=cut.height*.42;
   if(id==='mortice')p[1]+=cut.height*.3;
   const depth=hitDepth(mesh,cut,p);
   assert.ok(depth>=cut.depth-.02,hinges+' '+swing+' '+part.name+' '+id+' depth '+depth+' expected '+cut.depth);
   const datum=doorCutPosition(part,cut);assert.ok(datum.up>=0&&datum.across>=0);
  }
  geom.dispose();mesh.material.dispose();
 }
}
console.log('Door Dissect passed: hinge axis, actual door and jamb rebates, bores, mortice, latch and deadbolt pockets for four hinge/swing variants.');
(async()=>{const {makeRoomDoorPdf}=require('../lib/quickDrawRoomDoorPdf.ts');const doc=await makeRoomDoorPdf([roomDoorObject('test',base,{x:0,z:0,elevation:0,angle:0})],'Workshop test');assert.equal(doc.getNumberOfPages(),4);const bytes=Buffer.from(doc.output('arraybuffer'));assert.ok(bytes.length>10000);if(process.env.ROOM_DOOR_TEST_PDF)fs.writeFileSync(process.env.ROOM_DOOR_TEST_PDF,bytes);console.log('Advanced room doors passed: independent architrave/frame, asymmetric swing clearances, all lock presets, actual mortice openings, hardware meshes, screws and four-page workshop PDF.');})().catch(err=>{console.error(err);process.exit(1);});

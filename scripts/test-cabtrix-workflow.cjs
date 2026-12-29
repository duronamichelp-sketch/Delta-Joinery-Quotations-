const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,filename);
const {rectangularRoom,roomOpening,wallPoint}=require('../lib/quickDrawRoom.ts');
const {framedPlanOpening,editPlanOpening}=require('../lib/architectPlanTools.ts');
const {fromTemplate,floorPlan}=require('../lib/quickDrawings.ts');
const {checkDesign,autoFitWallSpan,wallFitSpans}=require('../lib/cabtrixDesignCheck.ts');
const {architecturalPrintSvg}=require('../lib/cabtrixPlanPrint.ts');
const {defaultPart,newAsset,freeShapes}=require('../lib/freeBuild.ts');
const {freeBuildPrintData,serializeCabtrixAsset,parseCabtrixAsset,meshPartFromGeometry}=require('../lib/freeBuildFiles.ts');
const THREE=require('three');
let i=0;const id=()=>String(++i);
const room=rectangularRoom({width:5000,depth:9000,height:2600,thickness:200,x:0,z:0,elevation:0},id),wall=room.walls[0],p=wallPoint(wall,1500);
const door=framedPlanOpening(room,p,'door',{width:826,height:2040,sill:0},200,id(),32,200,'right','out',0);assert.ok(door);assert.equal(door.width,896);assert.equal(door.roomDoor.liningDepth,200);assert.equal(door.roomDoor.hinges,'right');assert.ok(roomOpening(wall,door));
const window=framedPlanOpening(room,wallPoint(wall,3500),'window',{width:900,height:1000,sill:900},200,id(),32,110,'left','in',350);assert.ok(window.windowSill);assert.equal(window.windowSill.depth,350);
const r={...room,objects:[door,window]},edited=editPlanOpening(r,door.id,{offset:1000});assert.ok(edited.room);assert.equal(edited.room.objects[0].offset,1000);assert.ok(editPlanOpening(r,door.id,{offset:0}).error);assert.ok(editPlanOpening(r,door.id,{offset:3500}).error);
const d={...fromTemplate('cabinet'),doors:'0',shelves:'0',room:r};
const result=autoFitWallSpan(d,0,wall,0,1000,id);assert.ok(result.design,result.error);assert.equal(result.design.width,'1000');assert.ok(floorPlan(result.design));
assert.ok(wallFitSpans(d,0,wall).length>=2);
assert.ok(autoFitWallSpan(d,0,wall,1000,2000,id).error);
const diagonal={id:'diag',x:0,z:0,length:3000,height:2600,thickness:100,angle:45},diagRoom={visible:true,walls:[diagonal],objects:[]};const diagFit=autoFitWallSpan({...d,room:diagRoom},0,diagonal,0,1200,id);assert.ok(diagFit.design,diagFit.error);assert.ok(Math.abs(floorPlan(diagFit.design).items[0].angle%1-.5)<1e-8);
const shallow={...d,room:{...r,objects:[{...door,roomDoor:{...door.roomDoor,liningDepth:100}}]}},issue=checkDesign(shallow).find(i=>i.id==='lining:'+door.id);assert.ok(issue?.fix);assert.equal(issue.fix(shallow).room.objects[0].roomDoor.liningDepth,200);assert.equal(shallow.room.objects[0].roomDoor.liningDepth,100);
const svg=architecturalPrintSvg(r,floorPlan(d));assert.ok(svg.includes('5000 mm'));assert.ok(svg.includes('9000 mm'));assert.ok(svg.includes('#e57926'));
for(const [shape,preset] of Object.entries(freeShapes)){if(shape==='mesh')continue;const a={...newAsset(id(),shape),parts:[{...defaultPart(id()),shape,size:preset.size,...(shape==='profile'?{profile:[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]}:{})}]};const out=freeBuildPrintData(a);assert.ok(out.triangles>=8,shape);assert.equal(out.data.byteLength,84+out.triangles*50);assert.equal(out.warnings.length,0,shape+': '+out.warnings.join('; '));assert.deepEqual(parseCabtrixAsset(serializeCabtrixAsset(a)),a);}
const drilled=newAsset(id(),'Drilled plate');drilled.parts[0].holes=[{id:id(),x:0,y:0,diameter:10,depth:0}];assert.equal(freeBuildPrintData(drilled).warnings.length,0);
const g=new THREE.BoxGeometry(20,30,40),mesh=meshPartFromGeometry(g,id(),'Mesh');g.dispose();assert.deepEqual(mesh.size,[20,30,40]);assert.ok(freeBuildPrintData({...newAsset(id(),'Mesh'),parts:[mesh]}).triangles===12);
assert.throws(()=>parseCabtrixAsset('{"parts":[]}'));
console.log('PASS: framed doors, adjustable windows and sill boards, exact internal print dimensions, opening overlap rejection, auto-fit, opt-in design fixes, editable file round trips and watertight primitive STL topology.');

require('./test-corner-filler-returns.cjs');

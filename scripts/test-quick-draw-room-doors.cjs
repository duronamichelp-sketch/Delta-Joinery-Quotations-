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

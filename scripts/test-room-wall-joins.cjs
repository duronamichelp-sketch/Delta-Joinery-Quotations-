const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,filename);
const {wallCorners,wallUsesInternalFace,wallCentreOffset,wallEnd,rectangularRoom,nextRoomWall,roomObjectPose,roomWallBlocks,roomOpening,floorFromWalls,scaledRoomPlan,updateJoinedWall}=require('../lib/quickDrawRoom.ts');
const {calibratedTrace}=require('../lib/roomArchitect.ts');
const eq=(a,b)=>assert.ok(Math.abs(a-b)<.001,`${a} != ${b}`);
const pEq=(a,b)=>{eq(a[0],b[0]);eq(a[1],b[1]);};
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0]},0)/2);
const mk=(id,x,z,length,angle,thickness=100,measurement='inside')=>({id,x,z,length,angle,thickness,height:2400,measurement});
for(const len of [6000,9000])for(const turn of [-90,90]){
 const a=mk('a',0,0,5000,0,100),b=mk('b',5000,0,len,turn,150),room={walls:[a,b],visible:true};
 const p=wallCorners(a,0,a.length,room),q=wallCorners(b,0,b.length,room);
 eq(distance(p[0],p[1]),5000);eq(distance(q[0],q[1]),len);
 pEq(p[1],q[0]);pEq(p[2],q[3]);
 pEq(p[2],[5150,-Math.sign(turn)*100]);
 eq(wallCentreOffset(a,room),-Math.sign(turn)*50);
 eq(wallCentreOffset(b,room),-Math.sign(turn)*75);
 eq(area(p)+area(q),5000*100+len*150+100*150);
 const edited=updateJoinedWall(room,'a',{length:5500});
 eq(edited.walls[1].x,5500);eq(edited.walls[1].z,0);eq(edited.walls[1].length,len);
 const legacy={...room,walls:room.walls.map(({measurement,...w})=>w)};
 assert.ok(wallUsesInternalFace(legacy.walls[0],legacy));
 pEq(wallCorners(legacy.walls[0],0,5000,legacy)[2],[5150,-Math.sign(turn)*100]);
 // Same join drawn in reverse direction, rather than end-to-start.
 const back={...b,x:5000,z:turn>0?len:-len,angle:turn+180};
 const reverse={...room,walls:[a,back]};
 const rp=wallCorners(a,0,a.length,reverse),rq=wallCorners(back,0,back.length,reverse);
 pEq(rp[1],rq[1]);pEq(rp[2],rq[2]);
}
let i=0;const rectangle=rectangularRoom({width:5000,depth:9000,height:2600,thickness:120,x:300,z:400,elevation:0},()=>String(++i));
assert.deepEqual(rectangle.walls.map(w=>w.length),[5000,9000,5000,9000]);
const floor=floorFromWalls(rectangle);eq(floor.width,5000);eq(floor.depth,9000);eq(floor.x,300);eq(floor.z,400);
const polys=rectangle.walls.map(w=>wallCorners(w,0,w.length,rectangle));
eq(polys.reduce((s,p)=>s+area(p),0),(5000+240)*(9000+240)-5000*9000);
for(let j=0;j<4;j++){pEq(polys[j][1],polys[(j+1)%4][0]);pEq(polys[j][2],polys[(j+1)%4][3]);}
const bounds=scaledRoomPlan(rectangle);eq(bounds.width,5240);eq(bounds.depth,9240);
for(const w of rectangle.walls){const resized=updateJoinedWall(rectangle,w.id,{length:w.length+400}),updatedFloor=floorFromWalls(resized);assert.ok(updatedFloor);eq(updatedFloor.width,5000+(w.length===5000?400:0));eq(updatedFloor.depth,9000+(w.length===9000?400:0));eq(resized.floor.width,updatedFloor.width);eq(resized.floor.depth,updatedFloor.depth);const p=resized.walls.map(w=>wallCorners(w,0,w.length,resized));for(let j=0;j<4;j++){pEq(p[j][1],p[(j+1)%4][0]);pEq(p[j][2],p[(j+1)%4][3]);}}

const first=rectangle.walls[0],opening={id:'door',kind:'door',wallId:first.id,offset:2000,width:900,height:2100,depth:50,elevation:0,x:0,z:0,angle:0};
const withDoor={...rectangle,objects:[opening]};
assert.ok(roomOpening(first,opening));const pose=roomObjectPose(withDoor,opening);
eq(pose.x,2300);eq(pose.z,340);
const blocks=roomWallBlocks(withDoor,first);
assert.ok(blocks.length>1);assert.ok(blocks.some(b=>b.x+b.width/2===first.length));
const edgeBlock=blocks.find(b=>b.x-b.width/2===0);
const partial=wallCorners(first,0,edgeBlock.width,withDoor);pEq(partial[3],polys[0][3]);
const trace=calibratedTrace([[0,0],[50,0],[50,90],[0,90]],5000,2400,100,0,()=>String(++i));
eq(trace.floor.width,5000);eq(trace.floor.depth,9000);
assert.ok(trace.walls.every(w=>w.measurement==='inside'));
const next=nextRoomWall({walls:[mk('a',0,0,5000,0)],visible:true},'b');eq(next.x,5000);eq(next.z,0);eq(next.angle,90);
const old={id:'old',length:1000,x:0,z:0,angle:0,thickness:100,height:2400};
eq(wallCentreOffset(old),0);pEq(wallCorners(old)[0],[0,50]);
console.log('PASS: 5 × 6 m and 5 × 9 m inside dimensions; left/right and reversed joins; unequal wall thickness; closed rectangle; resizing; legacy joins; door openings; trace and floor extents.');

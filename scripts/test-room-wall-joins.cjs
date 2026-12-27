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

// Regression of the actual black-grid ArchitecturalPlan workflow and SVG,
// not only the isolated wall geometry. This catches missing room context.
require.extensions['.tsx']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX}}).outputText,filename);
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
const ArchitecturalPlan=require('../app/tools/quick-drawings/ArchitecturalPlan.tsx').default;
const {createPlanWall,appendPlanWall,snapPlanPoint,addPlanRectangle,planOpening}=require('../lib/architectPlanTools.ts');
const {moveRoomPart}=require('../lib/quickDrawRoom.ts');
const style={height:2400,thickness:100};
const renderPlan=(room,selection)=>renderToStaticMarkup(React.createElement(ArchitecturalPlan,{room,layout:{items:[],fillers:[]},selection,activeUnit:0,editable:true,onChange:()=>{},onSelect:()=>{},onSelectUnit:()=>{},onMoveRoom:()=>{},onMoveUnit:()=>{},onProperties:()=>{},onInsert:()=>{},on3D:()=>{}}));
const svgWall=(html,id)=>{const re=new RegExp('data-plan-target="'+id+'"[^>]*><polygon points="([^"]+)"');const match=html.match(re);assert.ok(match,'Missing rendered wall '+id);return match[1].split(' ').map(p=>p.split(',').map(Number));};
for(const depth of [6000,9000])for(const direction of [-1,1]){
 const start={x:0,z:0},corner={x:5000,z:0},end={x:5000,z:depth*direction};
 const a=createPlanWall(start,corner,style,0,'plan-a'),b=createPlanWall(corner,end,style,0,'plan-b');
 assert.equal(a.measurement,'inside');assert.equal(b.measurement,'inside');
 let room=appendPlanWall({walls:[],visible:true},a,()=>String(++i));room=appendPlanWall(room,b,()=>String(++i));
 const html=renderPlan(room,b.id);
 const p=svgWall(html,a.id),q=svgWall(html,b.id);
 // Exact internal reference endpoints, exact common outside point, no area overlap.
 eq(distance(p[0],p[1]),5000);eq(distance(q[0],q[1]),depth);
 pEq(p[1],q[0]);pEq(p[2],q[3]);
 pEq(p[2],[5100,-direction*100]);
 eq(area(p)+area(q),5000*100+depth*100+100*100);
 assert.ok(html.includes('data-wall-measurement="inside"'));
 assert.ok(html.includes(depth+' mm'));
 // A plan saved before the new inside measurement field still renders correctly.
 const legacy={...room,walls:room.walls.map(({measurement,...w})=>w)};
 const legacyHTML=renderPlan(legacy,b.id),lx=svgWall(legacyHTML,a.id),ly=svgWall(legacyHTML,b.id);
 pEq(lx[1],ly[0]);pEq(lx[2],ly[3]);eq(distance(ly[0],ly[1]),depth);
 // Dragging a wall into a partly overlapping corner snaps the full wall to
 // the internal endpoint without trimming even 1 mm of the entered length.
 const offset={...room,walls:[a,{...b,x:b.x-40,z:b.z+direction*25}]};
 const moved=moveRoomPart(offset,b.id,1,1);
 eq(moved.walls[1].x,b.x);eq(moved.walls[1].z,b.z);eq(moved.walls[1].length,depth);
 const movedHTML=renderPlan(moved,b.id),mx=svgWall(movedHTML,a.id),my=svgWall(movedHTML,b.id);
 pEq(mx[1],my[0]);pEq(mx[2],my[3]);
 const snapped=snapPlanPoint(room,{x:4995,z:direction*5},50,0);eq(snapped.x,5000);eq(snapped.z,0);
 const op=planOpening(room,{x:1500,z:-direction*50},'door',{width:800,height:2050,sill:0},100,'op');assert.ok(op);eq(op.z,-direction*50);
}
console.log('PASS: actual black-grid architectural SVG renders non-overlapping shared mitres, exact internal dimensions, legacy plans and wall drag snapping.');
const {repairOverlappingWallJoins}=require('../lib/quickDrawRoom.ts');
const badA={id:'bad-a',x:0,z:0,length:5000,angle:0,height:2400,thickness:100};
const badB={id:'bad-b',x:4965,z:20,length:9000,angle:90,height:2400,thickness:100};
const bad={walls:[badA,badB],visible:true};
const repaired=repairOverlappingWallJoins(bad);
assert.notEqual(repaired,bad);eq(repaired.walls[1].x,5000);eq(repaired.walls[1].z,0);eq(repaired.walls[1].length,9000);
assert.equal(repairOverlappingWallJoins(repaired),repaired);
// Verify the existing damaged plan itself renders fixed without user having to redraw it.
const existing=renderPlan(bad,'bad-b'),badP=svgWall(existing,'bad-a'),badQ=svgWall(existing,'bad-b');
pEq(badP[1],badQ[0]);pEq(badP[2],badQ[3]);eq(distance(badQ[0],badQ[1]),9000);
const oldRect={walls:[{...badA,x:-100,z:-50,length:5200},{...badB,x:5050,z:0,length:9000},{...badA,id:'old-3',x:5100,z:9050,length:5200,angle:180},{...badB,id:'old-4',x:-50,z:9000,length:9000,angle:270}],visible:true,floor:{x:0,z:0,width:5000,depth:9000}};
assert.equal(repairOverlappingWallJoins(oldRect),oldRect);
console.log('PASS: existing misaligned overlapping right-angle corners repair without shortening walls; legacy correct butt joints are unchanged.');

import {strict as assert} from 'node:assert';
import {constructionComponents,defaultStairs} from './cabtrixStairs';
import {unitDimensions,floorPlan,panelProfile,drawingCutParts} from './quickDrawings';
import {calibratedTrace,addFloorLevel,switchFloor,openingValid,activeWalls,replaceActiveRoom,powerPreview,type PowerPlan} from './roomArchitect';
import {rectangularRoom,pointInFloor,roomParts} from './quickDrawRoom';
let n=0,id=()=>String(++n);
const base=rectangularRoom({width:4000,depth:3000,height:2600,thickness:120,x:0,z:0,elevation:0},id);
const upper=addFloorLevel(base,2800,'upper');assert.equal(upper.floor?.elevation,2800);assert.equal(activeWalls(upper).length,0);assert.equal(switchFloor(upper,'ground').floor?.elevation,0);
const layered=replaceActiveRoom(upper,rectangularRoom({width:3500,depth:2800,height:2500,thickness:100,x:0,z:0,elevation:2800},id));assert.equal(layered.walls.length,8);assert.equal(activeWalls(layered).length,4);assert.equal(activeWalls(switchFloor(layered,'ground')).length,4);
const hole={id:'h',x:500,z:500,width:1000,depth:1000};assert.ok(openingValid(layered.floor!,hole));const floor={...layered.floor!,holes:[hole]};assert.ok(!pointInFloor(floor,750,750));assert.ok(pointInFloor(floor,100,100));assert.equal(roomParts({...layered,floor})[0].holes?.length,1);assert.ok(!openingValid(floor,{...hole,id:'2',x:600}));
const tr=calibratedTrace([[0,0],[400,0],[400,300],[0,300]],4000,2400,100,0,id);assert.equal(tr.floor?.width,4000);assert.equal(tr.floor?.depth,3000);assert.throws(()=>calibratedTrace([[0,0],[400,300],[400,0],[0,300]],4000,2400,100,0,id));
const p:PowerPlan={xray:true,nodes:[{id:'b',kind:'board',label:'B',x:0,y:0,z:0,on:true},{id:'s',kind:'switch',label:'S',x:0,y:1,z:1,on:true},{id:'l',kind:'lamp',label:'L',x:1,y:2,z:0,on:false}],links:[{id:'a',from:'b',to:'s',via:[]},{id:'c',from:'s',to:'l',via:[]}]};
assert.ok(powerPreview(p).active.has('l'));assert.ok(!powerPreview({...p,links:p.links.slice(0,1)}).active.has('l'));assert.ok(!powerPreview({...p,nodes:p.nodes.map(x=>x.id==='s'?{...x,on:false}:x)}).active.has('l'));assert.ok(!powerPreview({...p,links:[...p.links,{id:'bad',from:'b',to:'l',via:[]}]}).active.has('l'));assert.ok(!powerPreview({...p,links:[...p.links,{id:'dup',from:'s',to:'l',via:[]}]}).active.has('l'));
for(const sweep of [90,-90]){
 const values={...defaultStairs,sections:[{kind:'straight' as const,length:1800,steps:6,radius:1000,sweep:90},{kind:'curve' as const,length:1200,steps:5,radius:1100,sweep}],balusters:{style:'round' as const,side:'left' as const,height:900,size:40,spacing:220,rail:55},materials:{tread:'cambrian-oak',riser:'paint-white'}};
 const a=constructionComponents({kind:'stairs',values},id);assert.ok(a.units.length>20);assert.ok(a.units.every(u=>unitDimensions(u)));const t=a.units.filter(u=>u.componentName?.startsWith('Tread'));assert.equal(t.length,11);assert.ok(t[8].floorOutline!.length>4);assert.equal(t[0].finishes?.body,'cambrian-oak');assert.equal(panelProfile(t[8],unitDimensions(t[8])!)?.plane,'floor');const st=a.units.find(u=>u.componentName?.startsWith('Spindle'));assert.ok(st?.stairRailTo);assert.ok(drawingCutParts(st!,unitDimensions(st!)!).length);assert.ok(floorPlan({...a.units[0],adjacentUnits:a.units.slice(1)}));
}
console.log('PASS: independent floor levels, floor void and scaled tracing, logical power on/off/invalid, mirrored curved stair profiles, risers, spindle meshes, material settings');

const assert=require('node:assert/strict');
const fs=require('node:fs');const ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,filename);
const {fromTemplate,floorPlan}=require('../lib/quickDrawings.ts');
const {panelFixingPoints,fixingPoints,fixingSchedule,panelFaceRowPreset,screwHeadPosition,fixingWarnings,SCREW_HEAD_RECESS_MM}=require('../lib/quickDrawFixings.ts');
const panel=(name,x,z,angle=1,t=18.5)=>({...fromTemplate('panel'),componentName:name,width:'350',height:'1200',thickness:String(t),placement:{x,y:z,angle}});
const shelf=(name,x,z,elevation=600)=>({...fromTemplate('worktop'),componentName:name,width:'500',depth:'350',thickness:'18.5',elevation:String(elevation),placement:{x,y:z,angle:0}});
const edge={id:'screw-60',count:2};
const receiving={...shelf('receiving',0,0),fixings:{panelEdges:{left:edge,right:edge}}};
const plan=floorPlan({...receiving,adjacentUnits:[panel('inside gable',0,0),panel('outside gable',-18.5,0),panel('right gable',518.5,0),panel('not touching',-70,0)]});
assert.ok(plan);
const item=plan.items[0];
const points=panelFixingPoints(item.unit,item.size,item,plan.items);
assert.equal(points.length,4);
const left=points.filter(p=>p.panelEdge==='left'),right=points.filter(p=>p.panelEdge==='right');
assert.ok(left.every(p=>p.outerThickness===37&&p.spec.length===80),'double gable needs an outer-face head and longer stocked screw');
assert.ok(right.every(p=>p.outerThickness===18.5&&p.spec.length===60),'single gable retains 60 mm');
const installed=fixingPoints(item.unit,item.size,item,plan.items);
assert.ok(installed.filter(p=>p.panelEdge==='left').every(p=>p.position[0]===-37));
assert.ok(installed.filter(p=>p.panelEdge==='right').every(p=>p.position[0]===518.5));
assert.deepEqual(fixingSchedule(item.unit,item.size,item,plan.items).map(p=>[p.quantity,p.id]),[[2,'screw-80'],[2,'screw-60']]);
const gapPlan=floorPlan({...receiving,adjacentUnits:[panel('small tolerance',-.2,0),panel('real gap',-20,0)]});
assert.equal(panelFixingPoints(gapPlan.items[0].unit,gapPlan.items[0].size,gapPlan.items[0],gapPlan.items).filter(p=>p.panelEdge==='left')[0].outerThickness,18.7);
const facePanel={...panel('face panel',0,0),fixings:{panelEdges:{front:edge}}};
const rowsPlan=floorPlan({...facePanel,adjacentUnits:[shelf('lower shelf',-518.5,0,0),shelf('middle shelf',-518.5,0,590.75),shelf('upper shelf',-518.5,0,1181.5),panel('outer gable',18.5,0)]});
const faceItem=rowsPlan.items[0];
const presets=['lower','middle','upper'].map(preset=>panelFaceRowPreset(faceItem.unit,faceItem.size,'front',preset,faceItem,rowsPlan.items));
assert.deepEqual(presets.map(row=>row.at),[9.25,600,1190.75]);
assert.ok(presets.every(row=>row.start===37&&row.end===313));
const configured={...facePanel,fixings:{panelFaceRows:{front:presets.map((row,i)=>({...row,key:String(i),id:'screw-60',count:i+2}))}}};
const rowPlan=floorPlan({...configured,adjacentUnits:rowsPlan.items.slice(1).map(i=>i.unit)});
const rItem=rowPlan.items[0],rPoints=fixingPoints(rItem.unit,rItem.size,rItem,rowPlan.items);
assert.equal(rPoints.length,9);
assert.ok(rPoints.every(p=>p.outerThickness===18.5&&p.spec.length===80&&p.position[2]===-18.5));
assert.deepEqual([...new Set(rPoints.map(p=>p.position[1]))],[9.25,600,1190.75]);
assert.equal(fixingSchedule(rItem.unit,rItem.size,rItem,rowPlan.items)[0].quantity,9);
// Existing single middle row is still interpreted correctly.
assert.equal(panelFixingPoints(facePanel,faceItem.size).length,2);
assert.ok(panelFixingPoints(facePanel,faceItem.size).every(p=>p.position[2]===600));
const ws=fs.readFileSync('app/tools/quick-drawings/Workspace3D.tsx','utf8');
assert.ok(ws.includes('screwHeadPosition(p,p.outerThickness??0)'),'render head must use the shared countersink and actual entry surface');
// Two separate, opposing shelves screwed through their own gables:
// the heads meet at the centre seam and recess away from one another.
assert.equal(SCREW_HEAD_RECESS_MM,2);
const leftShelf={...shelf('left shelf',-537,0),fixings:{panelEdges:{right:edge}}};
const rightShelf={...shelf('right shelf',0,0),fixings:{panelEdges:{left:edge}}};
const paired=floorPlan({...leftShelf,adjacentUnits:[panel('left gable',-18.5,0),panel('right gable',0,0),rightShelf]});
const lp=paired.items[0],rp=paired.items[3];
const leftHeads=fixingPoints(lp.unit,lp.size,lp,paired.items).map(p=>({p,head:screwHeadPosition(p)}));
const rightHeads=fixingPoints(rp.unit,rp.size,rp,paired.items).map(p=>({p,head:screwHeadPosition(p)}));
assert.equal(leftHeads.length,2);assert.equal(rightHeads.length,2);
for(let i=0;i<2;i++){
 const a=leftHeads[i],b=rightHeads[i];
 assert.equal(a.p.outerThickness,18.5);assert.equal(b.p.outerThickness,18.5);
 assert.equal(a.p.spec.length,60);assert.equal(b.p.spec.length,60);
 assert.equal(a.head[0]+lp.origin[0],-20.5);assert.equal(b.head[0]+rp.origin[0],-16.5);
 assert.equal(b.head[0]+rp.origin[0]-a.head[0]-lp.origin[0],4);
 assert.equal(a.head[2],b.head[2],'no front/back staggering');
 assert.equal(a.head[1],b.head[1],'no height staggering');
 assert.ok(!a.p.opposingClash&&!b.p.opposingClash);
}
assert.equal(fixingWarnings(lp.unit,lp.size,lp,paired.items).length,0);
// A shared single gable cannot have two collinear opposing screws. Warn
// without hiding either screw, shortening it, or changing the chosen row.
const sharedLeft={...leftShelf,placement:{x:-518.5,y:0,angle:0}};
const shared=floorPlan({...sharedLeft,adjacentUnits:[panel('shared gable',0,0),rightShelf]});
const sharedItem=shared.items[0],sharedPoints=fixingPoints(sharedItem.unit,sharedItem.size,sharedItem,shared.items);
assert.equal(sharedPoints.length,2);
assert.ok(sharedPoints.every(p=>p.opposingClash&&p.spec.length===60));
assert.ok(fixingWarnings(sharedItem.unit,sharedItem.size,sharedItem,shared.items).some(w=>w.includes('Opposing screws still intersect')));
const cabinet=fromTemplate('cabinet'),cp=floorPlan(cabinet).items[0];
for(const p of fixingPoints(cp.unit,cp.size)){
 const head=screwHeadPosition(p),shift=Math.hypot(...head.map((n,i)=>n-p.position[i]));
 assert.equal(shift,p.spec.kind==='screw'?2:0);
}
console.log('Panel joints passed: single/double gables, true outer faces, no unsupported gaps, automatic lengths, multi-row positions and quantities, legacy compatibility.');

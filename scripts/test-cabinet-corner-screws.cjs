const assert=require('node:assert/strict');
const fs=require('node:fs');const ts=require('typescript');
require.extensions['.ts']=(m,p)=>m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,p);
const {fromTemplate,unitDimensions}=require('../lib/quickDrawings.ts');
const {fixingPoints,fixingSchedule,SCREW_HEAD_RECESS_MM,CABINET_CORNER_SCREW_INSET_MM,screwHeadPosition}=require('../lib/quickDrawFixings.ts');
const distinct=values=>[...new Set(values)].sort((a,b)=>a-b);
assert.equal(CABINET_CORNER_SCREW_INSET_MM,60);
assert.equal(SCREW_HEAD_RECESS_MM,2);
function verify(height,thickness,legHeight,counts={}){
 const unit={...fromTemplate('cabinet'),width:'600',height:String(height),depth:'550',thickness:String(thickness),legHeight:String(legHeight),shelves:'0',doors:'0',fixings:counts};
 const size=unitDimensions(unit);assert.ok(size);
 const ps=fixingPoints(unit,size),carcass=ps.filter(p=>p.zone==='carcass'),back=ps.filter(p=>p.zone==='back');
 const top=carcass.filter(p=>p.position[1]===height+legHeight-thickness/2),bottom=carcass.filter(p=>p.position[1]===legHeight+thickness/2);
 assert.ok(top.length&&bottom.length);
 for(const row of [top,bottom]){
  const values=distinct(row.map(p=>p.position[2]));
  assert.equal(values[0],60);assert.equal(values.at(-1),490);
  assert.ok(row.every(p=>Math.abs(screwHeadPosition(p)[0]-p.position[0])===2));
 }
 const uprights=distinct(back.filter(p=>p.direction[0]).map(p=>p.position[1]-legHeight));
 const horizontals=distinct(back.filter(p=>p.direction[1]).map(p=>p.position[0]));
 assert.equal(uprights[0],60);assert.equal(uprights.at(-1),height-60);
 assert.deepEqual(horizontals,[60,540]);
 assert.equal(carcass.length,2*((counts.topCount??2)+(counts.bottomCount??2)));
 assert.equal(back.length,2*((counts.backUprightCount??2)+(counts.backHorizontalCount??2)));
 return {unit,size,ps};
}
verify(720,18.5,100);verify(2155,18.5,100);verify(150,18.5,0);
const {unit,size,ps}=verify(900,22,70,{topCount:3,bottomCount:4,backUprightCount:3});
assert.deepEqual(distinct(ps.filter(p=>p.zone==='carcass'&&p.position[1]===900+70-11).map(p=>p.position[2])),[60,275,490]);
const single={...unit,fixings:{topCount:1,bottomCount:0,backUprightCount:0,backHorizontalCount:1}};
const one=fixingPoints(single,size);
assert.deepEqual(distinct(one.filter(p=>p.zone==='carcass').map(p=>p.position[2])),[275]);
assert.deepEqual(distinct(one.filter(p=>p.zone==='back').map(p=>p.position[0])),[300]);
const connectors={...unit,fixings:{carcass:'minifix-15',back:'none'}};
assert.deepEqual(distinct(fixingPoints(connectors,size).filter(p=>p.zone==='carcass').map(p=>p.position[2])),[37,513]);
const withShelves={...unit,shelves:'1',fixings:{shelves:'screw-60'}},shelfSize=unitDimensions(withShelves);
const shelves=distinct(fixingPoints(withShelves,shelfSize).filter(p=>p.zone==='shelves').map(p=>p.position[2]));
assert.equal(shelves[0],42); // existing shelf inset + 5 mm face setback
assert.equal(fixingSchedule(unit,size).filter(p=>p.zone==='carcass').reduce((n,p)=>n+p.quantity,0),14);
console.log('Corner screw regression passed: 60 mm from all outside top/bottom corners, back joints, tall/short units, custom quantities, 2 mm countersink, other fixings unchanged.');

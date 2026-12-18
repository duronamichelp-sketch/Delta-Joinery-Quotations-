const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,filename);
const {fromTemplate,unitDimensions}=require('../lib/quickDrawings.ts');
const {movingParts,drawerBoxGeometry,drawerRunnerMechanism,drawerMotion,updateMotion,movingHardwareSchedule}=require('../lib/quickDrawMotion.ts');
const {blumDrawerLock,blumRunnerPair}=require('../lib/blumHardware.ts');
const {drawerStackPlacement}=require('../lib/quickDrawDrawerBank.ts');
const eq=(a,b)=>assert.ok(Math.abs(a-b)<.00001,`${a} != ${b}`);
const fixture={...fromTemplate('cabinet'),id:'blum-fixture',name:'Wardrobe',width:'900',height:'1960',depth:'700',doors:'2',shelves:'0',legHeight:'100',fixings:{}};
for(const depth of [60,250,300,350,400,450,500,550]){
 const draft={mode:'internal',heights:[150,200,130],gap:3,setback:85,leftFiller:35,rightFiller:42,boxDepth:depth,offset:0};
 const {placement,error}=drawerStackPlacement(fixture,draft);assert.ok(placement,error);
 let unit=placement.unit; const size=unitDimensions(unit),parts=movingParts(unit,size),drawers=parts.filter(p=>p.kind==='drawer');
 assert.equal(drawers.length,3);
 const p=drawers[1];const baseline=drawerRunnerMechanism(unit,size,p);
 assert.ok(baseline.underslung);
 assert.equal(baseline.box.runner,blumRunnerPair.id);assert.equal(baseline.box.lock,blumDrawerLock.id);
 eq(baseline.length,depth);
 assert.equal(Boolean(baseline.sides[0].native),depth>=250);
 for(const percent of [0,5,25,50,75,100]){
  unit=updateMotion(unit,parts,p,percent);const m=drawerRunnerMechanism(unit,size,p);
  eq(m.travel,depth*percent/100);
  assert.equal(drawerMotion(unit,drawers[0]).extension,0);assert.equal(drawerMotion(unit,drawers[2]).extension,0);
  if(percent>0)assert.equal(unit.motion.doors?.['door-0']?.angle,90);
  for(const [index,rail] of m.sides.entries()){
   const b=baseline.sides[index];
   eq(rail.fixed.z,b.fixed.z);eq(rail.fixed.end,b.fixed.end);eq(rail.track,b.track);
   eq(rail.carriage.z,b.carriage.z-m.travel/2);eq(rail.moving.z,b.moving.z-m.travel);
   eq(rail.clip.z,b.clip.z-m.travel);eq(rail.moving.z,rail.clip.z);
   eq(rail.moving.y+rail.moving.height,rail.baseY);eq(rail.clip.y,rail.baseY);
   assert.ok(rail.fixed.y>=p.y-1e-8);
   assert.ok(rail.fixed.end>=rail.carriage.z);
   eq(rail.carriage.end-rail.fixed.z,rail.overlap);
   eq(rail.moving.end-rail.carriage.z,rail.overlap);
   assert.ok(rail.overlap>=depth/2-1e-6);
   // Each clip's footprint reaches the top moving rail, and its bracket
   // contacts the drawer underside. Left/right mounting faces are genuine.
   eq(rail.face,index===0?size.thickness+35:size.width-size.thickness-42);
   if(rail.native){eq(rail.native.x,rail.face);eq(rail.native.y,rail.baseY);eq(rail.native.z,rail.fixed.z);eq(rail.native.length,blumRunnerPair.depth);eq(rail.native.continuation,Math.max(0,depth-blumRunnerPair.depth));eq(rail.track,rail.face+rail.hand*60);}
   assert.ok(Math.abs(rail.track-rail.clip.x)<=rail.clip.width+1e-8);
   assert.ok(rail.clip.depth<=depth);
   assert.ok(rail.fixed.end<=size.depth-size.backThickness);
  }
 }
 // Closing a door retracts the drawer and every telescopic member.
 unit=updateMotion(unit,parts,parts.find(p=>p.kind==='door'),0);
 assert.equal(drawerMotion(unit,p).travel,0);
 assert.equal(drawerRunnerMechanism(unit,size,p).sides[0].moving.z,baseline.sides[0].moving.z);
 const counts=movingHardwareSchedule(unit,size);assert.equal(counts.filter(r=>r.label.includes('locking devices')).reduce((n,r)=>n+r.quantity,0),6);
}
const unit=drawerStackPlacement(fixture,{mode:'internal',heights:[160],gap:3,setback:85,boxDepth:400,offset:0}).placement.unit;
const size=unitDimensions(unit),part=movingParts(unit,size).find(p=>p.kind==='drawer');
const change=(runner,system)=>({...unit,motion:{drawers:{[part.id]:{runner,system,extension:100}}}});
assert.equal(drawerRunnerMechanism(change('none'),size,part),null);
const partial=drawerRunnerMechanism(change('standard'),size,part);eq(partial.travel,300);
assert.equal(drawerBoxGeometry(change('hettich-actro-5d'),size,part).lock,'');
for(const system of ['blum-legrabox','blum-merivobox','blum-tandembox']){
 const model=drawerRunnerMechanism(change('full',system),size,part);assert.ok(model.underslung);eq(model.travel,400);assert.equal(model.box.runner,blumRunnerPair.id);assert.equal(model.box.lock,blumDrawerLock.id);assert.ok(model.sides.every(rail=>rail.native));
}
const ext={...fixture,doors:'0',drawers:'2',drawerMode:'external',drawerBoxDepth:400};
const es=unitDimensions(ext),ed=movingParts(ext,es).filter(p=>p.kind==='drawer');
const selected={...ext,motion:{drawers:{[ed[0].id]:{runner:'blum-movento',extension:100}}},hardwareModels:{locks:{[ed[0].id]:blumDrawerLock.id}}};
const external=drawerRunnerMechanism(selected,es,ed[0]);eq(external.travel,400);assert.ok(external.underslung);eq(external.sides[0].face,es.thickness);eq(external.sides[1].face,es.width-es.thickness);assert.ok(external.box.realLock);
console.log('Drawer mechanism passed: 60–550 mm depths, 6 travel positions, fixed gable mounts, continuously engaged telescopic stages, flush moving clips, independent stacked drawers, door interlock and selected runner families.');

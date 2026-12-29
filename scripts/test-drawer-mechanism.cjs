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


// External flush faces sit inside the opening, whereas old overlays remain unchanged.
const {drawerFronts,drawerFrontZ,unitGableProfile,drawingCutParts,unitView,drawerUsesOpening}=require('../lib/quickDrawings.ts');
const {initialDrawerStack,applyDrawerStack}=require('../lib/quickDrawDrawerBank.ts');
const openCabinet={...fromTemplate('cabinet'),id:'flush-fixture',name:'Flush cabinet',doors:'0',shelves:'0',width:'600',height:'720',depth:'550'};
const fsSize=unitDimensions(openCabinet);
const flushDraft={mode:'external',externalFlush:true,heights:[150,200,300],gap:3,setback:85,offset:0};
const flushResult=drawerStackPlacement(openCabinet,flushDraft);
assert.ok(flushResult.placement,flushResult.error);
const flushUnit=flushResult.placement.unit;
assert.equal(flushUnit.drawerMode,'external');assert.ok(flushUnit.drawerExternalFlush);
assert.ok(drawerUsesOpening(flushUnit));
eq(drawerFrontZ(flushUnit,fsSize),0);
const flushFronts=drawerFronts(flushUnit,fsSize),partsFlush=movingParts(flushUnit,fsSize);
assert.equal(flushFronts.length,3);eq(flushFronts[0].x,fsSize.thickness+3);eq(flushFronts[0].width,fsSize.width-2*(fsSize.thickness+3));
eq(flushFronts[2].y+flushFronts[2].height,fsSize.height-fsSize.thickness-3);
for(const p of partsFlush){eq(p.frontZ,0);assert.ok(p.boxDepth>60);assert.ok(p.frontZ+fsSize.thickness+p.boxDepth<=fsSize.depth-fsSize.backThickness);}
assert.ok(initialDrawerStack(JSON.parse(JSON.stringify(flushUnit)),fsSize).externalFlush);
assert.ok(drawingCutParts(flushUnit,fsSize).filter(p=>p.name==='Drawer front').every(p=>p.note.includes('flush with carcass face')&&p.length===flushFronts[0].width));
const overlay=drawerStackPlacement(openCabinet,{...flushDraft,externalFlush:false}).placement.unit;
eq(drawerFrontZ(overlay,fsSize),-fsSize.thickness);eq(drawerFronts(overlay,fsSize)[0].width,fsSize.width-5);
assert.ok(!drawerStackPlacement({...openCabinet,shelves:'1'},flushDraft).placement);
assert.ok(!drawerStackPlacement({...openCabinet,doors:'2'},flushDraft).placement);
const staged=applyDrawerStack(openCabinet,{design:flushDraft},0,0);assert.equal(staged.design.drawerExternalFlush,true);
const rounded={...flushUnit,panelShape:{type:'round',radius:12,corner:'top-left',corners:['top-left','bottom-right']}};
const roundSize=unitDimensions(rounded);assert.ok(roundSize);
const leftProfile=unitGableProfile(rounded,roundSize,'left'),rightProfile=unitGableProfile(rounded,roundSize,'right');
assert.ok(leftProfile&&rightProfile);
assert.ok(!leftProfile.some(([x,y])=>Math.abs(x)<1e-8&&Math.abs(y-roundSize.height)<1e-8));
assert.ok(leftProfile.some(([x,y])=>Math.abs(x)<1e-8&&Math.abs(y)<1e-8));
assert.ok(!rightProfile.some(([x,y])=>Math.abs(x-roundSize.width)<1e-8&&Math.abs(y)<1e-8));
assert.ok(rightProfile.some(([x,y])=>Math.abs(x-roundSize.width)<1e-8&&Math.abs(y-roundSize.height)<1e-8));
for(const [points,min,max] of [[leftProfile,0,roundSize.thickness],[rightProfile,roundSize.width-roundSize.thickness,roundSize.width]])assert.ok(points.every(([x,y])=>x>=min-1e-8&&x<=max+1e-8&&y>=-1e-8&&y<=roundSize.height+1e-8));
assert.equal(drawingCutParts(rounded,roundSize).filter(p=>p.name==='Side panels / gables').length,2);
assert.ok(drawingCutParts(rounded,roundSize).filter(p=>p.name==='Side panels / gables').every(p=>p.note.includes('R12 mm')));
assert.ok(unitView(roundSize,'front',true,drawerFronts(rounded,roundSize),false,null,rounded).faces.some(f=>f.points.length>4));
assert.equal(unitDimensions({...rounded,panelShape:{...rounded.panelShape,radius:20}}),null);
assert.equal(unitGableProfile({...rounded,panelShape:undefined},roundSize,'left'),null);
console.log('External flush & unit rounding passed: face plane, clearance, cut sizes, saved settings, overlay compatibility, shelf fit, radius geometry and limits.');

require('./test-drawer-faces.cjs');

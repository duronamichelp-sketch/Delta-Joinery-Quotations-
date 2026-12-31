const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,f);
const {fromTemplate,unitDimensions,drawerFronts,drawerSection}=require('../lib/quickDrawings.ts');
const {doorHingeModel,doorMotion,movingParts}=require('../lib/quickDrawMotion.ts');
const {initialDoorDesign,applyDoorDesign}=require('../lib/quickDrawDoorDesign.ts');
const {initialDrawerStack,drawerStackPlacement,applyDrawerStack,addDrawerFitting,positionAddedFitting}=require('../lib/quickDrawDrawerBank.ts');
const {blumHingeCad}=require('../lib/blumHardware.ts');
const base={...fromTemplate('wardrobe'),id:'fixture',height:'2100',width:'900',depth:'600',doors:'2',shelves:'0'};
const draft=initialDoorDesign(base,unitDimensions(base));
for(const hinge of ['blum-clip-top-110','blum-clip-top-155','standard','none']){
 const d={...draft,leaves:draft.leaves.map(l=>({...l,hingeType:hinge}))},r=applyDoorDesign(base,d);
 assert.ok(r.unit,r.error);const unit=r.unit;
 movingParts(unit,unitDimensions(unit)).filter(p=>p.kind==='door').forEach(p=>{
  const blum=hinge.startsWith('blum');assert.equal(doorHingeModel(unit,p.id),blum?blumHingeCad.id:'');assert.equal(doorMotion(unit,p).angle,blum?90:0);
 });
}
const legacy={...base,motion:{doors:{'door-0':{hinge:'blum-clip-top-110'}}}};
assert.equal(doorHingeModel(legacy,'door-0'),blumHingeCad.id);
assert.equal(doorHingeModel({...legacy,hardwareModels:{doors:{'door-0':''}}},'door-0'),'');
for(const mode of ['internal','flush','overlay'])for(const offset of [0,400]){
 const fixture={...base,doors:mode==='internal'?'2':'0'};
 const one=drawerStackPlacement(fixture,{mode:mode==='internal'?'internal':'external',externalFlush:mode==='flush',heights:[150],inserts:['rack'],faces:[{style:'notch',notchWidth:100,notchDepth:20}],gap:3,setback:85,offset});
 assert.ok(one.placement,one.error);
 const unit={...one.placement.unit,shelves:'3',panelNames:{'drawer-front:1':'Original rack'},motion:{drawers:{'drawer-0':{runner:'soft-close'}}}};
 const existing=initialDrawerStack(unit,unitDimensions(unit));
 const above=addDrawerFitting(existing,200,'shoe',{style:'handle'},'above');
 for(const position of ['above','below']){
  const next=positionAddedFitting(above,position,existing.offset);
  assert.deepEqual(next.inserts,position==='above'?['shoe','rack']:['rack','shoe']);
  const result=applyDrawerStack(unit,{design:next,sourceIndex:0,sourceId:unit.id},0,next.offset);
  assert.ok(result.design,result.error);
  const updated=result.design,size=unitDimensions(updated);
  assert.ok(size.shelvesAboveDrawers);assert.equal(drawerFronts(updated,size).length,2);
  const oldIndex=position==='above'?1:0;
  assert.equal(updated.drawerFaces[oldIndex].style,'notch');
  assert.equal(updated.panelNames['drawer-front:'+(oldIndex+1)],'Original rack');
  assert.equal(updated.motion.drawers['drawer-'+oldIndex].runner,'soft-close');
  assert.equal(drawerSection(updated,size).offset,next.offset);
 }
}
console.log('PASS: Blum model selection and 12 above/below accessory placements preserve original fronts, hardware, names and equal shelves.');
const old=drawerStackPlacement(base,{mode:'internal',heights:[120,150,180],gap:3,setback:85,offset:0}).placement.unit;
const oldNamed={...old,panelNames:{'drawer-front:0':'Top drawer'},adjacentUnits:[{...base,id:'second'}]};
const moved=applyDrawerStack(oldNamed,{design:initialDrawerStack(oldNamed,unitDimensions(oldNamed)),sourceIndex:0,sourceId:oldNamed.id},1,0);
assert.ok(moved.design,moved.error);assert.equal(moved.design.adjacentUnits[0].panelNames['drawer-front:0'],'Top drawer');
console.log('PASS: legacy zero-based drawer metadata survives moving the existing stack.');

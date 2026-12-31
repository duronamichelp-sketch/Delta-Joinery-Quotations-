const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,f);
const {fromTemplate,unitDimensions,drawerFronts,drawerGroupUnits,drawingCutParts,internalDrawerBank}=require('../lib/quickDrawings.ts');
const {movingParts,drawerBoxGeometry,updateMotion,drawerMotion}=require('../lib/quickDrawMotion.ts');
const {applyDrawerStack,drawerStackPlacement,initialDrawerStack,addDrawerFitting}=require('../lib/quickDrawDrawerBank.ts');
let cases=0;
for(const mode of ['internal','flush','overlay'])for(const capShelf of [true,false]){
 const cabinet={...fromTemplate('wardrobe'),id:'cabinet',width:'900',height:'2300',depth:'650',doors:mode==='internal'?'2':'0',shelves:'0'};
 const base={mode:mode==='internal'?'internal':'external',externalFlush:mode==='flush',heights:[150],inserts:['rack'],faces:[{style:'notch',notchWidth:100,notchDepth:20}],gap:3,setback:85,capShelf,offset:500};
 let first=applyDrawerStack(cabinet,{design:base},0,500);assert.ok(first.design,first.error);
 const old={...first.design,panelNames:{'drawer-front:1':'Original rack'},motion:{...first.design.motion,drawers:{'drawer-0':{runner:'soft-close'}}}};
 const oldPart=movingParts(old,unitDimensions(old)).find(p=>p.kind==='drawer');
 for(const offset of [50,1000]){
  const draft={...base,independent:true,offset,heights:[200],inserts:['shoe'],faces:[{style:'handle'}],gap:5,boxDepth:350,setback:100};
  const placed=applyDrawerStack(old,{design:draft},0,offset);assert.ok(placed.design,placed.error);
  const u=JSON.parse(JSON.stringify(placed.design)),size=unitDimensions(u),fronts=drawerFronts(u,size),parts=movingParts(u,size).filter(p=>p.kind==='drawer');
  assert.equal(u.drawerGroups.length,2);assert.equal(fronts.length,2);assert.equal(parts[0].y,oldPart.y);assert.equal(parts[0].height,oldPart.height);assert.equal(parts[0].frontZ,oldPart.frontZ);assert.equal(parts[1].height,200);assert.equal(parts[1].boxDepth,350);
  assert.equal(u.panelNames['drawer-front:1'],'Original rack');assert.equal(u.motion.drawers['drawer-0'].runner,'soft-close');
  assert.equal(size.drawerCapLevels.length,capShelf?2:0);if(mode==='internal'){assert.equal(internalDrawerBank(u,size).fillers.length,4);assert.equal(parts[1].frontZ,100);}
  assert.deepEqual(placed.placement.frontIds,['drawer-1']);assert.equal(placed.placement.offset,offset);
  assert.equal(drawingCutParts(u,size).filter(p=>p.name==='Drawer front').length,2);
  const third=applyDrawerStack(u,{design:{...draft,offset:1650,inserts:['basket'],heights:[350]}},0,1650);assert.ok(third.design,third.error);assert.equal(third.design.drawerGroups.length,3);
  assert.equal(movingParts(third.design,unitDimensions(third.design)).find(p=>p.id==='drawer-0').y,oldPart.y);
  const edit=initialDrawerStack(u,size,1),connected=addDrawerFitting(edit,100,'tray',{style:'handle'},'above');
  const joined=applyDrawerStack(u,{design:connected,sourceIndex:0,sourceId:u.id},0,connected.offset);assert.ok(joined.design,joined.error);
  assert.equal(joined.design.drawerGroups.length,2);assert.equal(joined.design.drawerGroups[1].count,2);assert.equal(movingParts(joined.design,unitDimensions(joined.design)).find(p=>p.id==='drawer-0').y,oldPart.y);
  const snapped=drawerStackPlacement(u,{...draft,offset:500},500);assert.ok(snapped.placement,snapped.error);assert.notEqual(snapped.placement.offset,500);
  cases++;
 }
}
console.log('PASS:',cases,'independent above/below installs and reloads; original fitting unchanged, independent depth/cap/fillers, optional connection, no overlap.');
const {prepareDrawerStage,separateNewDrawerStage}=require('../lib/quickDrawDrawerBank.ts');
const wardrobe={...fromTemplate('wardrobe'),id:'selected-cabinet',width:'405.42',height:'2300',depth:'600',doors:'0',shelves:'0'};
const first=applyDrawerStack(wardrobe,{design:{mode:'external',externalFlush:true,heights:[150],inserts:['rack'],gap:3,setback:85,capShelf:true,offset:0}},0,0);
assert.ok(first.design,first.error);
const raw={design:{mode:'external',externalFlush:true,heights:[100,100,100,100],inserts:['shoe','shoe','shoe','shoe'],gap:3,setback:85,capShelf:true,offset:0}};
const staged=prepareDrawerStage(raw);assert.equal(staged.design.independent,true);
const installed=applyDrawerStack(first.design,staged,0,500);assert.ok(installed.design,installed.error);assert.deepEqual(installed.placement.frontIds,['drawer-1','drawer-2','drawer-3','drawer-4']);
assert.equal(installed.design.drawerGroups.length,2);
const connected=addDrawerFitting(initialDrawerStack(first.design,unitDimensions(first.design)),200,'shoe',{style:'handle'},'above');
const separated=separateNewDrawerStage({design:connected,sourceIndex:0,sourceId:wardrobe.id});
assert.deepEqual(separated.design.heights,[200]);assert.deepEqual(separated.design.inserts,['shoe']);assert.equal(separated.sourceIndex,undefined);
const addSingle=applyDrawerStack(first.design,separated,0,300);assert.ok(addSingle.design,addSingle.error);assert.equal(addSingle.design.drawerGroups.length,2);
console.log('PASS: new four-drawer stage placed in occupied selected cabinet; connected draft separates only the new accessory.');
const {drawerCabinetEligible}=require('../lib/quickDrawDrawerBank.ts');
const locked={...first.design,locked:true,placement:{x:1200,y:0,z:100,angle:90}};
assert.equal(drawerCabinetEligible(locked,unitDimensions(locked)),true);
const lockedInstall=applyDrawerStack(locked,prepareDrawerStage({design:{mode:'external',externalFlush:true,heights:[200],inserts:['shoe'],gap:3,setback:85,capShelf:true,offset:350}}),0,350);
assert.ok(lockedInstall.design,lockedInstall.error);
assert.equal(lockedInstall.design.locked,true);
assert.deepEqual(lockedInstall.design.placement,locked.placement);
assert.equal(lockedInstall.design.width,locked.width);
assert.equal(lockedInstall.design.drawerGroups.length,2);
assert.equal(movingParts(lockedInstall.design,unitDimensions(lockedInstall.design)).find(p=>p.id==='drawer-0').y,movingParts(locked,unitDimensions(locked)).find(p=>p.id==='drawer-0').y);
console.log('PASS: locked selected cabinet accepts a separate fitting without moving, unlocking or resizing the carcass.');

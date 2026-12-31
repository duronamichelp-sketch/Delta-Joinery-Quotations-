const fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,f);
const assert=require('node:assert/strict');
const {fromTemplate,unitDimensions,drawerFronts,drawerFrontZ,drawerSection,shelfFrontRecess,shelfMeasurements,drawingCutParts,internalDrawerBank}=require('../lib/quickDrawings.ts');
const {drawerStackPlacement,removeDrawerStack}=require('../lib/quickDrawDrawerBank.ts');
const near=(a,b)=>assert.ok(Math.abs(a-b)<0.001,a+' != '+b);
let checks=0;
for(const mode of ['internal','flush','overlay'])for(const capShelf of [true,false])for(const offset of [0,150]){
 const fixture={...fromTemplate('wardrobe'),width:'900',height:'2100',depth:'600',doors:mode==='internal'?'2':'0',shelves:'0'};
 const draft={mode:mode==='internal'?'internal':'external',externalFlush:mode==='flush',heights:[150,200,180],gap:3,setback:85,capShelf,offset};
 const result=drawerStackPlacement(fixture,draft);assert.ok(result.placement,result.error);
 for(const count of [1,2,4]){
  const unit={...result.placement.unit,shelves:String(count)};
  const size=unitDimensions(unit);assert.ok(size);assert.ok(size.shelvesAboveDrawers);
  assert.equal(drawerFronts(unit,size).length,3);assert.equal(size.shelfLevels.length,count+(capShelf?1:0));
  const bank=internalDrawerBank(unit,size);assert.ok(!bank?.shelfConflict);
  const section=drawerSection(unit,size);
  const floor=size.height-section.top+(capShelf?size.thickness:0);
  near(size.shelfBase,floor);
  const upper=size.shelfLevels.filter(y=>y!==size.drawerCapLevel).map(y=>size.height-y-size.thickness).sort((a,b)=>a-b);
  const gaps=[upper[0]-floor,...upper.slice(1).map((v,i)=>v-upper[i]-size.thickness),size.height-size.thickness-upper.at(-1)-size.thickness];
  gaps.forEach(g=>near(g,gaps[0]));
  assert.ok(shelfFrontRecess(size)>=drawerFrontZ(unit,size));near(shelfFrontRecess(size),mode==='internal'?90:5);
  const fixed=drawingCutParts(unit,size).find(p=>p.name==='Fixed shelves');assert.equal(fixed.quantity,size.shelves);near(fixed.width,size.shelfDepth);
  const rows=shelfMeasurements(unit,false);assert.equal(rows.length,count);rows.forEach(row=>near(row.clearGap,gaps[0]));
  // The original drawer bank remains editable after adding shelves.
  assert.ok(drawerStackPlacement(unit,draft).placement);
  const removed=unitDimensions(removeDrawerStack(unit));near(shelfFrontRecess(removed),5);assert.equal(removed.shelfLevels.length,count);
  checks++;
 }
}
const ordinary={...fromTemplate('wardrobe'),shelves:'3'};
const size=unitDimensions(ordinary);near(shelfFrontRecess(size),5);assert.equal(size.shelfLevels.length,3);
console.log('Drawer shelf layout passed:',checks,'closed-bank layouts; ordinary shelf layout unchanged.');

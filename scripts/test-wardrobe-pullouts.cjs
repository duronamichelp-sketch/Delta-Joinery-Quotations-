const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,f);
const {fromTemplate,unitDimensions,drawerFronts,drawerFace,drawingCutParts}=require('../lib/quickDrawings.ts');
const {drawerStackPlacement}=require('../lib/quickDrawDrawerBank.ts');
const {movingParts,drawerBoxGeometry,drawerRunnerMechanism,drawerMotion,updateMotion,movingHardwareSchedule}=require('../lib/quickDrawMotion.ts');
const {pulloutParts,pulloutKind,pulloutNames}=require('../lib/quickDrawPullouts.ts');
const eq=(a,b)=>assert.ok(Math.abs(a-b)<.00001,`${a} != ${b}`);
const bounds=part=>part.kind==='box'?[[part.x,part.y,part.z],[part.x+part.width,part.y+part.height,part.z+part.depth]]:[['x','y','z'].map(a=>part[a]-(part.axis===a?part.length/2:part.radius)),['x','y','z'].map(a=>part[a]+(part.axis===a?part.length/2:part.radius))];
for(const kind of ['rack','shoe','basket'])for(const width of [300,600,900,1200])for(const depth of [300,550,650])for(const mode of ['internal','external']){
 const fixture={...fromTemplate('wardrobe'),width:String(width),height:'2100',depth:String(depth),doors:mode==='internal'?'2':'0',shelves:'0',legHeight:'100'};
 const frontHeight=kind==='rack'?150:kind==='shoe'?200:350;
 const draft={mode,externalFlush:mode==='external',heights:[frontHeight],gap:3,setback:85,leftFiller:35,rightFiller:35,offset:0,inserts:[kind],faces:[{style:'handle'}]};
 const {placement,error}=drawerStackPlacement(fixture,draft);assert.ok(placement,error);
 let unit=placement.unit;const size=unitDimensions(unit),parts=movingParts(unit,size),drawer=parts.find(p=>p.kind==='drawer');
 assert.equal(drawerFace(unit,0).style,'handle');assert.equal(pulloutKind(unit,drawer.id),kind);
 assert.equal(drawerFronts(unit,size).length,1);assert.equal(drawingCutParts(unit,size).filter(p=>p.name==='Drawer front').length,1);
 const env=drawerBoxGeometry(unit,size,drawer),geometry=pulloutParts(kind,env,size.thickness);
 assert.ok(geometry.length>3);assert.ok(!env.underslung,'default wardrobe pull-outs should use side mounted rails');
 const lo=[env.left,env.base,size.thickness],hi=[env.left+env.boxW,env.base+env.boxH,size.thickness+env.boxD];
 for(const item of geometry){const [min,max]=bounds(item);for(let a=0;a<3;a++)assert.ok(min[a]>=lo[a]-1e-6&&max[a]<=hi[a]+1e-6,`${kind} ${item.name}: ${min}—${max} outside ${lo}—${hi}`);}
 if(kind==='rack'){assert.equal(geometry.filter(p=>p.kind==='box').length,4);assert.ok(geometry.every(p=>!p.name.includes('floor')&&!p.name.includes('platform')));assert.ok(geometry.filter(p=>p.kind==='rod').length>=2);assert.ok(env.base>=frontHeight/2);}
 if(kind==='shoe'){assert.ok(geometry.some(p=>p.name==='Shoe tray platform'));assert.ok(geometry.some(p=>p.kind==='rod'&&p.axis==='x'));}
 if(kind==='basket'){assert.ok(geometry.some(p=>p.name==='Basket floor'));assert.ok(geometry.some(p=>p.name==='Basket vertical ventilation rib'));assert.ok(!geometry.some(p=>p.name.toLowerCase().includes('lid')));}
 const fixed=drawerRunnerMechanism(unit,size,drawer);assert.ok(fixed);assert.equal(fixed.sides.length,2);
 for(const extension of [0,25,50,75,100]){
  unit=updateMotion(unit,parts,drawer,extension);
  const m=drawerRunnerMechanism(unit,size,drawer);eq(drawerMotion(unit,drawer).travel,env.boxD*extension/100);
  for(let i=0;i<2;i++){eq(m.sides[i].fixed.z,fixed.sides[i].fixed.z);eq(m.sides[i].moving.z,fixed.sides[i].moving.z-m.travel);eq(m.sides[i].carriage.z,fixed.sides[i].carriage.z-m.travel/2);assert.ok(m.sides[i].overlap>0);}
  if(mode==='internal'&&extension>0)assert.equal(unit.motion.doors['door-0'].angle,90);
 }
 assert.ok(movingHardwareSchedule(unit,size).some(p=>p.label.includes(pulloutNames[kind])));
}
console.log('PASS: 72 real pull-out fixtures across internal/external modes, 12 cabinet sizes, material fronts, open frame/tray/laundry vents, dimensional bounds, bought-in hardware schedule and 5 runner travel positions.');

const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,f);
const THREE=require('three');
const {fromTemplate,unitDimensions,drawerFronts,drawerFace,unitView}=require('../lib/quickDrawings.ts');
const {applyDrawerStack}=require('../lib/quickDrawDrawerBank.ts');
const {machiningPanels,hasBoardGeometryOverrides,requiresMachinedBoard}=require('../lib/quickDrawMachining.ts');
const {movingParts,updateMotion}=require('../lib/quickDrawMotion.ts');
const {buildMachinedBoard}=require('../app/tools/quick-drawings/machining3D.ts');

for(const config of [{mode:'external',externalFlush:false},{mode:'external',externalFlush:true},{mode:'internal'}])for(const fitting of ['plain','rack','shoe','basket']){
 const input={...fromTemplate('wardrobe'),id:'notch-fixture',width:'900',height:'2000',depth:'600',doors:config.mode==='internal'?'2':'0',shelves:'0'};
 const stage={design:{...config,heights:[350,150],gap:3,setback:85,leftFiller:35,rightFiller:35,offset:0,inserts:[fitting,'plain'],faces:[{style:'notch',notchWidth:120,notchDepth:25},{style:'handle'}]}};
 const result=applyDrawerStack(input,stage,0,0);assert.ok(result.design,result.error);
 let unit=JSON.parse(JSON.stringify(result.design)),size=unitDimensions(unit);
 assert.equal(unit.panelMachining,undefined,'must work without adding drilling operations');
 assert.equal(drawerFace(unit,0).style,'notch');
 assert.ok(hasBoardGeometryOverrides(unit,size),'newly installed notch must activate mesh even with no manual machining');
 const panels=machiningPanels(unit,size),drawer=panels.find(p=>p.key==='drawer-front:1'),plain=panels.find(p=>p.key==='drawer-front:2');
 assert.equal(drawer.operations.length,0);assert.ok(requiresMachinedBoard(drawer));assert.ok(!requiresMachinedBoard(plain));
 assert.equal(drawer.outline.length,8);
 const {length:w,width:h,thickness:t}=drawer.part;
 assert.equal(drawer.outline[4][0]-drawer.outline[5][0],120);assert.equal(h-drawer.outline[4][1],25);
 const board=buildMachinedBoard(drawer,false),mat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),mesh=new THREE.Mesh(board.geometry,mat);mesh.updateMatrixWorld();
 const intersects=(x,y)=>new THREE.Raycaster(new THREE.Vector3(x,y,-100),new THREE.Vector3(0,0,1)).intersectObject(mesh).length>0;
 assert.ok(!intersects(w/2,h-12),'routed opening must be empty through its depth');
 assert.ok(intersects(w/2,h-30),'board beneath the notch must remain solid');
 assert.ok(intersects(w/2-70,h-12),'material next to the handle remains solid');
 const parts=movingParts(unit,size),part=parts.find(p=>p.id==='drawer-0');unit=updateMotion(unit,parts,part,100);unit=updateMotion(unit,parts,part,0);
 assert.ok(hasBoardGeometryOverrides(unit,unitDimensions(unit)));
 assert.deepEqual(machiningPanels(unit,unitDimensions(unit)).find(p=>p.key==='drawer-front:1').outline,drawer.outline);
 const view=unitView(size,'front',true,drawerFronts(unit,size),false,null,unit);
 assert.ok(view.faces.some(f=>f.fill==='#dce4ef'&&f.points.length===8),'2D front must show the notch after placement');
 board.geometry.dispose();mat.dispose();
}
console.log('PASS: 12 installed/reloaded CNC handle configurations, notched real 3D mesh, exact 120 × 25 mm through cut, 2D front, open/close state, ordinary drawer unaffected.');

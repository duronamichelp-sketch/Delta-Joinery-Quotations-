const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,f);
const {fromTemplate,floorPlan,drawingCutParts}=require('../lib/quickDrawings.ts');
const {machiningPanels}=require('../lib/quickDrawMachining.ts');
const u=fromTemplate('cabinet'),rotate=([x,z],k)=>[[x,z],[-z,x],[-x,-z],[z,-x]][k];
function bound(c){return [Math.min(...c.map(p=>p[0])),Math.min(...c.map(p=>p[1])),Math.max(...c.map(p=>p[0])),Math.max(...c.map(p=>p[1]))];}
function overlap(a,b){const p=bound(a),q=bound(b);return Math.max(0,Math.min(p[2],q[2])-Math.max(p[0],q[0]))*Math.max(0,Math.min(p[3],q[3])-Math.max(p[1],q[1]));}
function contact(a,b){const p=bound(a),q=bound(b);const x=Math.min(p[2],q[2])-Math.max(p[0],q[0]),z=Math.min(p[3],q[3])-Math.max(p[1],q[1]);return (Math.abs(x)<.001&&z>0)||(Math.abs(z)<.001&&x>0);}
for(let k=0;k<4;k++)for(const mirror of [false,true])for(const depth of [50,80]){
 const [x,y]=rotate(mirror?[-68.5,-668.5]:[668.5,-68.5],k);
 const d={...u,placement:{x:0,y:0,angle:k},adjacentUnits:[{...u,placement:{x,y,angle:(k+(mirror?1:3))%4},fillerFixingDepth:String(depth)}]};
 const p=floorPlan(d);assert.equal(p.fillers.length,4);const front=p.fillers.filter(f=>!f.fixingReturn),returns=p.fillers.filter(f=>f.fixingReturn);assert.equal(returns.length,2);
 for(let i=0;i<2;i++){const f=returns[i];assert.equal(f.width,depth);assert.equal(f.height,720);assert.equal(f.thickness,18.5);assert.ok(contact(f.corners,p.items[i].corners));assert.ok(contact(f.corners,front[i].corners));for(const q of [...p.items,...front])assert.ok(overlap(f.corners,q.corners)<.001);}
 assert.ok(overlap(returns[0].corners,returns[1].corners)<.001);
 const owner=p.items[1],parts=drawingCutParts(owner.unit,owner.size,p.fillers),panels=machiningPanels(owner.unit,owner.size,p.fillers);
 assert.equal(parts.filter(p=>p.name==='Corner filler fixing return').length,2);
 assert.deepEqual(panels.filter(p=>p.key.startsWith('corner-filler')).map(p=>p.key),['corner-filler:1','corner-filler:2','corner-filler-fixing-return:1','corner-filler-fixing-return:2']);
 const off=floorPlan({...d,adjacentUnits:[{...d.adjacentUnits[0],fillerFixingDepth:'0'}]});assert.equal(off.fillers.length,2);
}
console.log('PASS: 16 rotated/mirrored corner cases, full-height backing returns, gable and filler face contact, no overlaps, adjustable depth, cut list and stable machining panel IDs.');

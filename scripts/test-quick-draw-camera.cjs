const assert=require('node:assert/strict');
const fs=require('node:fs');const ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,filename);
const {PerspectiveCamera,Vector3}=require('three');
const {workspaceCameraDirection,reportCameraDirection,fitCameraDistance}=require('../lib/quickDrawCamera.ts');
const angles=['isometric','front','side','top','bottom'];
assert.deepEqual(workspaceCameraDirection('front').toArray(),[0,0,-1]);
assert.deepEqual(workspaceCameraDirection('side').toArray(),[1,0,0]);
assert.ok(workspaceCameraDirection('top').y>.999);
assert.ok(workspaceCameraDirection('bottom').y<-.999);
for(const angle of angles){
 const direction=workspaceCameraDirection(angle);
 assert.ok(Math.abs(direction.length()-1)<1e-8);
 for(const aspect of [0.65,1.5,2.1])for(const size of [new Vector3(10438,2155,630),new Vector3(2900,620,4500),new Vector3(600,1800,600)]){
  const center=new Vector3(4500,700,-1200);
  const c=new PerspectiveCamera(42,aspect,1,1e7);
  const distance=fitCameraDistance(size,direction,c.fov,c.aspect);
  c.position.copy(center).addScaledVector(direction,distance);c.lookAt(center);c.updateMatrixWorld(true);
  for(const x of [-size.x/2,size.x/2])for(const y of [-size.y/2,size.y/2])for(const z of [-size.z/2,size.z/2]){
   const point=new Vector3(x,y,z).add(center).project(c);
   assert.ok(Math.abs(point.x)<1&&Math.abs(point.y)<1,angle+' must frame every 3D corner');
   assert.ok(point.z>-1&&point.z<1,angle+' must keep all geometry within camera clipping planes');
  }
 }
}
for(const angle of ['front','side','top','bottom'])assert.ok(reportCameraDirection(angle).equals(workspaceCameraDirection(angle)));
const source=fs.readFileSync(require('node:path').join(__dirname,'../app/tools/quick-drawings/page.tsx'),'utf8');
assert.ok(source.includes('return !roomPlan?<Workspace3D cameraAngle={view}'));
assert.ok(!source.includes("return view==='isometric'?<Workspace3D"));
assert.ok(source.includes("case 'project:bottom':chooseView('bottom')"));
console.log('Camera regression passed: 5 actual 3D viewpoints, projected bounds on wide and tall displays, matching report angles, persistent workspace.');

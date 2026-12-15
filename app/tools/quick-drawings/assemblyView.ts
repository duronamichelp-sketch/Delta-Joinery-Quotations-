import * as THREE from 'three';

export type AssemblyView='normal'|'xray'|'exploded';

// Operates on a dedicated read-only scene, not the editable workspace.
// Register each physical component as a separate root with its assembled pose.
export type AssemblyComponent={root:THREE.Object3D;direction:THREE.Vector3;distance:number;transparentInXray:boolean};
export function createAssemblyView(components:AssemblyComponent[],scene:THREE.Object3D){
 const records=components.map(c=>{
  const origin=c.root.position.clone();
  const materials:{mesh:THREE.Mesh;original:THREE.Material|THREE.Material[];copy:THREE.Material|THREE.Material[]}[]=[];
  if(c.transparentInXray)c.root.traverse(o=>{
   if(!(o instanceof THREE.Mesh))return;
   const original=o.material;
   const clone=(m:THREE.Material)=>{const n=m.clone();n.transparent=true;n.opacity=.16;n.depthWrite=false;return n;};
   materials.push({mesh:o,original,copy:Array.isArray(original)?original.map(clone):clone(original)});
  });
  return {...c,origin,materials};
 });
 const arrows=new THREE.Group();scene.add(arrows);
 function clearArrows(){
  for(const arrow of [...arrows.children]){if(arrow instanceof THREE.ArrowHelper){(arrow.line.material as THREE.Material).dispose();(arrow.cone.material as THREE.Material).dispose();}arrows.remove(arrow);}
 }
 function setView(mode:AssemblyView,amount=1){
  const t=Number.isFinite(amount)?Math.max(0,Math.min(1,amount)):0;
  clearArrows();
  for(const r of records){
   for(const m of r.materials)m.mesh.material=mode==='xray'?m.copy:m.original;
   r.root.position.copy(r.origin);
   if(mode!=='exploded'||t===0||r.direction.lengthSq()===0)continue;
   r.root.updateWorldMatrix(true,true);const assembled=new THREE.Box3().setFromObject(r.root).getCenter(new THREE.Vector3());
   r.root.position.addScaledVector(r.direction.clone().normalize(),r.distance*t);
   r.root.updateWorldMatrix(true,true);
   const displaced=new THREE.Box3().setFromObject(r.root).getCenter(new THREE.Vector3());
   const from=scene.worldToLocal(displaced.clone()),to=scene.worldToLocal(assembled.clone());
   const delta=to.sub(from),length=delta.length();
   if(length>1){const arrow=new THREE.ArrowHelper(delta.normalize(),from,length,0xe0ad42,Math.min(35,length*.25),Math.min(18,length*.12));(arrow.line.material as THREE.Material).depthTest=false;(arrow.cone.material as THREE.Material).depthTest=false;arrow.line.renderOrder=120;arrow.cone.renderOrder=120;arrows.add(arrow);}
  }
 }
 function dispose(){
  setView('normal');
  for(const r of records)for(const m of r.materials)for(const mat of Array.isArray(m.copy)?m.copy:[m.copy])mat.dispose();
  scene.remove(arrows);
 }
 return {setView,dispose};
}

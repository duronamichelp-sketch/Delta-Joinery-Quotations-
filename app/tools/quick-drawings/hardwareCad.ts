import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// Self-contained GLB files use metres under the glTF specification.
// Retain native proportions and reject assemblies exceeding the available space.
export async function importHardwareCad(buffer:ArrayBuffer, limits:{width:number;height:number;depth:number}, extension=0){
 if(buffer.byteLength>20*1024*1024||buffer.byteLength<20||new DataView(buffer).getUint32(0,true)!==0x46546c67)throw new Error('Choose a self-contained GLB model under 20 MB.');
 const view=new DataView(buffer);
 const jsonLength=view.getUint32(12,true);
 if(jsonLength>buffer.byteLength-20||view.getUint32(16,true)!==0x4e4f534a)throw new Error('Invalid GLB model.');
 const json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,jsonLength)));
 if([...(json.buffers??[]),...(json.images??[])].some(item=>item.uri&&!String(item.uri).startsWith('data:')))throw new Error('External model resources are not supported.');
 const gltf=await new GLTFLoader().parseAsync(buffer,'');
 const root=new THREE.Group();
 root.add(gltf.scene);
 root.scale.setScalar(1000);
 root.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(root);
 const size=bounds.getSize(new THREE.Vector3());
 if(bounds.isEmpty()||![size.x,size.y,size.z].every(n=>Number.isFinite(n)&&n>0)||size.x>limits.width||size.y>limits.height||size.z>limits.depth){
  disposeHardwareCad(root);
  throw new Error('Model does not fit the available space. Verify orientation and original CAD dimensions.');
 }
 const holder=new THREE.Group();
 root.position.copy(bounds.min).multiplyScalar(-1);
 holder.add(root);
 // An explicitly authored opening clip is sampled at the requested position.
 // Do not infer motion from arbitrary animation names or mesh geometry.
 const opening=gltf.animations.find(clip=>/^(open|opening|extension)$/i.test(clip.name)&&clip.duration>0);
 if(opening){
  const mixer=new THREE.AnimationMixer(gltf.scene);
  const action=mixer.clipAction(opening);
  action.setLoop(THREE.LoopOnce,1);
  action.clampWhenFinished=true;
  action.play();
  mixer.setTime(opening.duration*Math.max(0,Math.min(1,extension)));
 }
 return {object:holder,size,animations:gltf.animations};
}
export function disposeHardwareCad(root:THREE.Object3D){
 const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
 root.traverse(object=>{
  if(!(object instanceof THREE.Mesh))return;
  geometries.add(object.geometry);
  for(const material of Array.isArray(object.material)?object.material:[object.material]){
   materials.add(material);
   for(const value of Object.values(material))if(value instanceof THREE.Texture)textures.add(value);
  }
 });
 geometries.forEach(value=>value.dispose());
 materials.forEach(value=>value.dispose());
 textures.forEach(value=>value.dispose());
}

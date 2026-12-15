import type {ReferenceDesign} from './quickDrawings';
export type AssemblySnapshot={version:1;name:string;reference:ReferenceDesign;roomOnly:boolean};
export type AssemblyShareMeta={id:string;recipient_email:string;created_at:string;expires_at:string};
export type AssemblyShareRecord=AssemblyShareMeta&{drawing:AssemblySnapshot};
export function assemblySnapshot(name:string,reference:ReferenceDesign,roomOnly=false):AssemblySnapshot{
 const clean=(u:ReferenceDesign):ReferenceDesign=>({...u,notes:'',motion:u.motion?{
  doors:Object.fromEntries(Object.entries(u.motion.doors??{}).map(([id,s])=>[id,{...s,angle:0}])),
  drawers:Object.fromEntries(Object.entries(u.motion.drawers??{}).map(([id,s])=>[id,{...s,extension:0}]))
 }:undefined,adjacentUnits:u.adjacentUnits?.map(clean)});
 return {version:1,name,reference:clean(reference),roomOnly};
}
export function assemblyShareUrl(id:string){
 return new URL('/tools/quick-drawings/assembly/'+encodeURIComponent(id),window.location.origin).toString();
}

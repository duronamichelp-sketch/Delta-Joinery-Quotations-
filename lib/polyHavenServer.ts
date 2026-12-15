import 'server-only';

const headers={'User-Agent':'DeltaJoineryWorkstation/1.0 (Poly Haven asset browser)'};
export const validAsset=(id:string)=>/^[a-z0-9_]{1,100}$/.test(id);
export function assetUrl(value:unknown):string|undefined{
 if(typeof value!=='string')return undefined;
 try{const u=new URL(value);return u.protocol==='https:'&&u.hostname==='dl.polyhaven.org'&&!u.username&&!u.password&&u.pathname.startsWith('/file/ph-assets/')?u.href:undefined;}catch{return undefined;}
}
export async function assetFiles(id:string){
 if(!validAsset(id))return undefined;
 const res=await fetch('https://api.polyhaven.com/files/'+id,{headers,next:{revalidate:86400},signal:AbortSignal.timeout(12000)});
 if(!res.ok)return undefined;
 return await res.json() as Record<string,any>;
}
export function imageFiles(files:Record<string,any>,type:string,quality:string):string[]{
 const keys=type==='metal'?['metal','metalness']:type==='diff'?['diff','albedo','base_color','basecolor']:type==='rough'?['rough','roughness']:[type];
 const order=quality==='1k'?['1k','2k','512']:['2k','1k','512'];
 const urls:string[]=[];
 for(const size of order)for(const key of keys)for(const ext of ['jpg','jpeg','webp','png']){
  const url=assetUrl(files[key]?.[size]?.[ext]?.url);if(url&&!urls.includes(url))urls.push(url);
 }
 return urls;
}
export function imageFile(files:Record<string,any>,type:string,quality:string){return imageFiles(files,type,quality)[0];}
export function modelFile(files:Record<string,any>){
 for(const size of ['1k','2k','4k'])for(const ext of ['glb','gltf']){
  const info=files.gltf?.[size]?.[ext]??files.glb?.[size]?.[ext];
  const url=assetUrl(info?.url);if(!url)continue;
  const dependencies:Record<string,string>={};
  const scan=(node:unknown,key='',depth=0):void=>{
   if(depth>8||!node||typeof node!=='object')return;
   const obj=node as Record<string,unknown>,found=assetUrl(obj.url);
   if(found&&key)dependencies[key]=found;
   for(const [k,v] of Object.entries(obj))if(k!=='url')scan(v,k,depth+1);
  }
  scan(info.include??info.dependencies??{});
  return {url,dependencies};
 }
 return undefined;
}

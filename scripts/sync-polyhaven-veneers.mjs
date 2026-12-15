// Download all released veneer assets as web-friendly PBR maps. CC0.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
const manifest=path.resolve('lib/polyHavenVeneers.json');
const publicDir=path.resolve('public/textures/polyhaven');
const cacheDir=path.resolve('.next/cache/polyhaven');
const types=['diff','nor_gl','rough','ao'];
const headers={'User-Agent':'DeltaJoineryWorkstation/1.0 (Poly Haven veneer library)'};
const validId=id=>/^[a-z0-9_]{1,100}$/.test(id);
const validUrl=url=>{try{const u=new URL(url);return u.protocol==='https:'&&u.hostname==='dl.polyhaven.org';}catch{return false;}};
const cdn=(id,type)=>'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/'+id+'/'+id+'_'+type+'_2k.jpg';
const digest=buf=>crypto.createHash('md5').update(buf).digest('hex');
const get=async(url,ms=12000)=>{const response=await fetch(url,{headers,signal:AbortSignal.timeout(ms)});if(!response.ok)throw Error('HTTP '+response.status);return response;};
// The existing PDF dependency provides an optional native canvas in the build environment.
// A failed preview never prevents a full-quality texture from being bundled.
let imageTools;
try{imageTools=await import('@napi-rs/canvas');}catch(error){console.warn('[Poly Haven] Preview generator unavailable:',error.message);}
let previews=0;
const originals=JSON.parse(await fs.readFile(manifest,'utf8'));
const entries=new Map(originals.filter(v=>validId(v.asset)).map(v=>[v.asset,{...v,localMaps:[],remoteMaps:{},preview:false}]));
let listed=false;
try{
 const assets=await (await get('https://api.polyhaven.com/assets?t=textures&c=veneer')).json();
 if(!assets||typeof assets!=='object'||Array.isArray(assets))throw Error('Invalid catalogue');
 for(const [asset,meta] of Object.entries(assets)){
  if(!validId(asset)||!meta||typeof meta.name!=='string')continue;
  const cat=Array.isArray(meta.categories)?meta.categories.join(' '):typeof meta.category==='string'?meta.category:'';
  if(!/veneer/i.test(cat+' '+meta.name))continue;
  if(meta.isEarlyAccess||meta.earlyAccess||meta.vaultLocked||meta.date_published&&meta.date_published>Date.now()/1000)continue;
  if(!entries.has(asset))entries.set(asset,{asset,name:meta.name,color:'#ad9071',localMaps:[],remoteMaps:{}});
 }
 listed=true;
 console.log('[Poly Haven] Catalogue contains '+entries.size+' veneer finishes.');
}catch(error){console.warn('[Poly Haven] Catalogue unavailable; using included catalogue:',error.message);}
await fs.mkdir(publicDir,{recursive:true});
await fs.mkdir(cacheDir,{recursive:true});
const items=[...entries.values()];
let next=0,local=0,failed=0;
async function worker(){
 for(;;){
  const v=items[next++];if(!v)return;
  let files={};
  if(listed)try{files=await (await get('https://api.polyhaven.com/files/'+v.asset)).json();}catch(e){console.warn('[Poly Haven] Metadata '+v.asset+': '+e.message);}
  for(const type of types){
   const info=files?.[type]?.['2k']?.jpg;
   const url=validUrl(info?.url)?info.url:cdn(v.asset,type);
   v.remoteMaps[type]=url;
   const relative=path.join(v.asset,type+'.jpg');
   const dest=path.join(publicDir,relative),cache=path.join(cacheDir,relative);
   try{
    let data;
    try{data=await fs.readFile(cache);if(info?.md5&&digest(data)!==info.md5)throw Error('Cache checksum changed');}catch{data=undefined;}
    if(!data){
     if(!listed)throw Error('Remote catalogue unavailable');
     const res=await get(url,15000);
     data=Buffer.from(await res.arrayBuffer());
     if(info?.md5&&digest(data)!==info.md5)throw Error('Checksum mismatch');
     if(data.length<100||data.length>12*1024*1024||data[0]!==255||data[1]!==216)throw Error('Invalid JPEG');
     await fs.mkdir(path.dirname(cache),{recursive:true});await fs.writeFile(cache,data);
    }
    if(data.length<100||data[0]!==255||data[1]!==216)throw Error('Invalid cached JPEG');
    await fs.mkdir(path.dirname(dest),{recursive:true});await fs.writeFile(dest,data);
    v.localMaps.push(type);local++;
    if(type==='diff'&&imageTools){
     try{
      const image=await imageTools.loadImage(data);
      const scale=Math.min(1,256/Math.max(image.width,image.height));
      const canvas=imageTools.createCanvas(Math.max(1,Math.round(image.width*scale)),Math.max(1,Math.round(image.height*scale)));
      canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
      await fs.writeFile(path.join(publicDir,v.asset,'preview.jpg'),canvas.toBuffer('image/jpeg',82));
      v.preview=true;previews++;
     }catch(error){console.warn('[Poly Haven] Preview '+v.asset+': '+error.message);}
    }
   }catch(e){failed++;console.warn('[Poly Haven] '+v.asset+'/'+type+' will load on demand: '+e.message);}
  }
 }
}
await Promise.all(Array.from({length:Math.min(10,items.length)},()=>worker()));
items.sort((a,b)=>a.name.localeCompare(b.name));
await fs.writeFile(manifest,JSON.stringify(items,null,2)+'\n');
console.log('[Poly Haven] '+items.length+' finishes; '+local+' maps bundled; '+failed+' remote fallbacks; '+previews+' lightweight previews.');

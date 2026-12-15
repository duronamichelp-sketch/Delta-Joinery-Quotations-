'use client';
import {polyHavenMapUrl,polyHavenPreviewUrl} from '../../../lib/quickDrawFinishes';

// Only genuine diffuse maps are used for veneer previews. A single shared image
// is reused by both the picker and Three.js so selection never waits twice.
type PreviewEntry={image:HTMLImageElement;ready:Promise<HTMLImageElement|undefined>};
const images=new Map<string,PreviewEntry>();
function entryFor(asset:string):PreviewEntry|undefined{
 if(typeof Image==='undefined')return undefined;
 const cached=images.get(asset);if(cached)return cached;
 const preferred=polyHavenMapUrl(asset,'diff');
 const urls=Array.from(new Set([polyHavenPreviewUrl(asset),preferred.startsWith('/textures/')?preferred:undefined,polyHavenMapUrl(asset,'diff',true,'1k'),preferred].filter((url):url is string=>Boolean(url))));
 const image=new Image();
 image.crossOrigin='anonymous';
 image.decoding='async';
 let settle:(image:HTMLImageElement|undefined)=>void=()=>{};
 const ready=new Promise<HTMLImageElement|undefined>(resolve=>{settle=resolve;});
 const entry={image,ready};
 images.set(asset,entry);
 let index=0,done=false,timer:number|undefined;
 function finish(result?:HTMLImageElement){
  if(done)return;done=true;
  if(timer!==undefined)window.clearTimeout(timer);
  image.onload=null;image.onerror=null;
  if(!result&&images.get(asset)===entry)images.delete(asset);
  settle(result);
 }
 function attempt(){
  if(done)return;
  if(timer!==undefined)window.clearTimeout(timer);
  const url=urls[index++];
  if(!url){finish();return;}
  timer=window.setTimeout(attempt,22000);
  image.src=url;
 }
 image.onload=()=>{if(image.naturalWidth&&image.naturalHeight)finish(image);else attempt();};
 image.onerror=attempt;
 attempt();
 return entry;
}
export function veneerPreview(asset:string):HTMLImageElement|undefined{return entryFor(asset)?.image;}
export function prepareVeneerPreview(asset:string):Promise<HTMLImageElement|undefined>{return entryFor(asset)?.ready??Promise.resolve(undefined);}
export function preloadVeneerPreviews(assets:string[]){
 // Preload only small, bundled previews; never fetch forty full-resolution maps.
 for(const asset of Array.from(new Set(assets)))if(polyHavenPreviewUrl(asset))void prepareVeneerPreview(asset);
}

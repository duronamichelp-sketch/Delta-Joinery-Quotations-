'use client';
import {polyHavenPreviewUrl} from '../../../lib/quickDrawFinishes';

// Keep tiny, decoded diffuse previews shared by the picker and Three.js.
// Only the chosen material's original maps are ever uploaded to the GPU.
const images=new Map<string,HTMLImageElement>();
export function veneerPreview(asset:string):HTMLImageElement|undefined{
 const url=polyHavenPreviewUrl(asset);
 if(!url||typeof Image==='undefined')return undefined;
 let image=images.get(asset);
 if(!image){
  image=new Image();
  image.decoding='async';
  image.src=url;
  images.set(asset,image);
  image.addEventListener('error',()=>{if(images.get(asset)===image)images.delete(asset);},{once:true});
 }
 return image;
}
export function preloadVeneerPreviews(assets:string[]){
 // All forty 256px maps together use around 10 MB decoded, unlike 2K PBR sets.
 for(const asset of new Set(assets))veneerPreview(asset);
}

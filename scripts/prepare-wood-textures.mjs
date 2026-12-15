// The six Poly Haven asset IDs correspond to the supplied Blender ZIP packages.
// Use matching 2K JPEG maps for web rendering rather than 4K EXR/Blender files.
// CC0: https://polyhaven.com/license
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {join} from 'node:path';
const assets=['oak_veneer_05','oak_veneer_02','walnut_veneer_02','european_walnut_veneer_04','sapele_veneer_02','dark_wood'];
const maps=['diff','nor_gl','rough'];
const valid=b=>b.length>1024&&b[0]===255&&b[1]===216&&b[b.length-2]===255&&b[b.length-1]===217;
async function prepare(asset,map){
 const dir=join(process.cwd(),'public','wood-textures',asset);
 await mkdir(dir,{recursive:true});
 const file=join(dir,map+'.jpg');
 try{if(valid(await readFile(file))){console.log('Wood texture cached:',asset,map);return;}}catch{}
 const url='https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/'+asset+'/'+asset+'_'+map+'_2k.jpg';
 let last;
 for(let attempt=0;attempt<2;attempt++){
  try{
   const response=await fetch(url,{signal:AbortSignal.timeout(25000),headers:{'User-Agent':'Delta-Joinery-Workstation/1.0 (build-time texture preparation)'}});
   if(!response.ok)throw Error('HTTP '+response.status);
   const b=Buffer.from(await response.arrayBuffer());
   if(!valid(b)||b.length>20000000)throw Error('Invalid JPEG size or signature');
   await writeFile(file+'.tmp',b);await rename(file+'.tmp',file);
   console.log('Wood texture bundled:',asset,map,b.length,'bytes');return;
  }catch(e){last=e;}
 }
 throw Error('Cannot bundle '+asset+' '+map+': '+String(last));
}
const jobs=assets.flatMap(a=>maps.map(m=>[a,m]));
const errors=[];
await Promise.all(Array.from({length:6},async()=>{
 while(jobs.length){
  const job=jobs.shift();
  try{await prepare(...job);}catch(e){errors.push(String(e));}
 }
}));
if(errors.length){console.error(errors.join('\n'));process.exit(1);}
console.log('Wood texture preparation complete: 18 maps, 6 finishes.');

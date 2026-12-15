import {NextResponse} from 'next/server';
import {assetFiles,imageFiles,validAsset} from '../../../../../../lib/polyHavenServer';

// Serve the actual diffuse/PBR map on the application's own origin. This avoids
// cross-origin redirects blocking image decoding in WebGL and the finish picker.
// Bound downloads to the Vercel function response limit; use a smaller source
// map if the preferred map is too large. Only Poly Haven CDN URLs are allowed.
const maximumBytes=4*1024*1024;
function imageType(b:Uint8Array){
 if(b.length>=3&&b[0]===255&&b[1]===216&&b[2]===255)return 'image/jpeg';
 if(b.length>=8&&b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71&&b[4]===13&&b[5]===10&&b[6]===26&&b[7]===10)return 'image/png';
 if(b.length>=12&&b[0]===82&&b[1]===73&&b[2]===70&&b[3]===70&&b[8]===87&&b[9]===69&&b[10]===66&&b[11]===80)return 'image/webp';
 return undefined;
}
async function download(url:string,signal:AbortSignal){
 const response=await fetch(url,{redirect:'error',cache:'no-store',signal});
 const length=Number(response.headers.get('content-length')??0);
 if(!response.ok||!response.body||length>maximumBytes)return undefined;
 const reader=response.body.getReader(),chunks:Uint8Array[]=[];
 let total=0;
 try{
  for(;;){
   const {done,value}=await reader.read();
   if(done)break;
   total+=value.byteLength;
   if(total>maximumBytes){await reader.cancel();return undefined;}
   chunks.push(value);
  }
 }finally{reader.releaseLock();}
 if(total<100)return undefined;
 const bytes=new Uint8Array(total);let offset=0;
 for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 const type=imageType(bytes);return type?{bytes,type}:undefined;
}
export async function GET(request:Request,{params}:{params:{asset:string;map:string}}){
 if(!validAsset(params.asset)||!['diff','nor_gl','rough','ao','metal'].includes(params.map))return new NextResponse(null,{status:400});
 try{
  const quality=new URL(request.url).searchParams.get('quality')==='1k'?'1k':'2k';
  const files=await assetFiles(params.asset);
  if(!files)return new NextResponse(null,{status:404});
  const candidates=imageFiles(files,params.map,quality);
  if(!candidates.length)return new NextResponse(null,{status:404});
  const deadline=AbortSignal.timeout(15000);
  for(const url of candidates.slice(0,6)){
   if(deadline.aborted)break;
   try{
    const result=await download(url,deadline);
    if(result)return new NextResponse(result.bytes.buffer as ArrayBuffer,{headers:{'Content-Type':result.type,'Cache-Control':'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400','X-Content-Type-Options':'nosniff'}});
   }catch{/* Try the next available genuine map. */}
  }
  return new NextResponse(null,{status:502,headers:{'Cache-Control':'no-store'}});
 }catch{return new NextResponse(null,{status:502,headers:{'Cache-Control':'no-store'}});}
}

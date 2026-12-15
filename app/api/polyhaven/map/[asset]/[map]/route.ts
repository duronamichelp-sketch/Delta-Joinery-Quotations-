import {NextResponse} from 'next/server';
import {assetFiles,imageFile,validAsset} from '../../../../../../lib/polyHavenServer';
export async function GET(request:Request,{params}:{params:{asset:string;map:string}}){
 if(!validAsset(params.asset)||!['diff','nor_gl','rough','ao','metal'].includes(params.map))return new NextResponse(null,{status:400});
 try{
  const files=await assetFiles(params.asset),url=files&&imageFile(files,params.map,new URL(request.url).searchParams.get('quality')==='1k'?'1k':'2k');
  return url?NextResponse.redirect(url,{status:307,headers:{'Cache-Control':'public, max-age=86400'}}):new NextResponse(null,{status:404});
 }catch{return new NextResponse(null,{status:502});}
}

import {NextResponse} from 'next/server';
import {assetFiles,modelFile,validAsset} from '../../../../../lib/polyHavenServer';
export async function GET(_request:Request,{params}:{params:{asset:string}}){
 if(!validAsset(params.asset))return new NextResponse(null,{status:400});
 try{
  const files=await assetFiles(params.asset),model=files&&modelFile(files);
  return model?NextResponse.json(model,{headers:{'Cache-Control':'public, max-age=86400'}}):new NextResponse(null,{status:404});
 }catch{return new NextResponse(null,{status:502});}
}

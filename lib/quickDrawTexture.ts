import type {DrawingFinishes} from './quickDrawFinishes';

export type FinishImage={data:string;name:string;width:number;height:number;turned:boolean};
export type FinishImages=Partial<Record<keyof DrawingFinishes,FinishImage>>;

export const isFinishImage=(image:FinishImage|undefined):image is FinishImage=>Boolean(image
 && typeof image.data==='string' && image.data.startsWith('data:image/jpeg;base64,')
 && image.width>0 && Number.isFinite(image.width) && image.height>0 && Number.isFinite(image.height));

export function finishImageUV(x:number,y:number,image:FinishImage):[number,number]{
 return image.turned?[y/image.width,1-x/image.height]:[x/image.width,y/image.height];
}

export async function readFinishImage(file:File){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024){
  throw new Error('Choose a JPG, PNG or WebP image up to 20 MB.');
 }
 const url=URL.createObjectURL(file);
 try{
  const image=new Image();
  image.src=url;
  await image.decode();
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('2d',{alpha:false});
  if(!context||!image.naturalWidth||!image.naturalHeight)throw new Error('This image could not be opened.');
  const largest=Math.max(image.naturalWidth,image.naturalHeight);
  // Keep the image compact enough to save with the existing drawing record.
  for(const pixels of [1280,1024,768,512,384,256]){
   const scale=Math.min(1,pixels/largest);
   canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
   canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
   context.fillStyle='#fff';
   context.fillRect(0,0,canvas.width,canvas.height);
   context.drawImage(image,0,0,canvas.width,canvas.height);
   const data=canvas.toDataURL('image/jpeg',.78);
   if(data.length<=80000&&data.startsWith('data:image/jpeg;base64,'))return data;
  }
  throw new Error('The image could not be prepared for saving.');
 }finally{URL.revokeObjectURL(url);}
}

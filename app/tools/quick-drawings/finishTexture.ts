import * as THREE from 'three';
import type {FinishPattern} from '../../../lib/quickDrawFinishes';

export function finishTexture(pattern:FinishPattern){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=1024;
 const context=canvas.getContext('2d');
 if(!context)return undefined;
 const {width,height}=canvas;
 let seed=32739;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const image=context.createImageData(width,height);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const noise=random()-.5;
  const u=x*.5,v=y*.5;
  let brightness:number;
  switch(pattern){
   case 'wood':{
    const grain=u+4*Math.sin(v*.018+u*.013)+11*Math.sin(v*.006+u*.009)+2*Math.sin(v*.055+u*.04);
    const growth=Math.sin(grain*.095+1.6*Math.sin(grain*.019));
    const pores=Math.pow(.5+.5*Math.sin(grain*1.72+Math.sin(v*.13)*.45),18);
    const fibres=Math.sin(grain*3.1+Math.sin(v*.045)*.8);
    const flecks=Math.pow(.5+.5*Math.sin(grain*.61+Math.sin(v*.11)),14)*Math.pow(.5+.5*Math.sin(v*.17+u*.23),8);
    brightness=231+15*growth+9*Math.sin(grain*.27)+3.5*fibres-30*pores-17*flecks+7*noise;
    break;
   }
   case 'melamine':
    brightness=246+4*Math.sin(u*2.7+v*.63)+3*Math.sin(v*3.1-u*.4)+8*noise;
    break;
   case 'textile':
    brightness=236+(x%10<4?10:-7)+(y%10<4?9:-7)+12*noise;
    break;
   case 'stone':{
    const veins=Math.pow(.5+.5*Math.sin(u*.042+v*.064+2.6*Math.sin(u*.023-v*.016)),18);
    brightness=240-31*veins+8*Math.sin(u*.055-v*.039)+21*noise;
    break;
   }
   case 'metal':
    brightness=233+9*Math.sin(v*.71)+9*Math.sin(v*2.44)+11*noise;
    break;
   case 'fluted':
    brightness=222+28*Math.cos(u*Math.PI/12)+6*noise;
    break;
  }
  const i=(y*width+x)*4;
  image.data[i]=image.data[i+1]=image.data[i+2]=brightness;
  image.data[i+3]=255;
 }
 context.putImageData(image,0,0);
 const map=new THREE.CanvasTexture(canvas);
 map.colorSpace=THREE.SRGBColorSpace;
 map.wrapS=map.wrapT=THREE.MirroredRepeatWrapping;
 map.anisotropy=4;
 return map;
}

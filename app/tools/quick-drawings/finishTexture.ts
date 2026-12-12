import * as THREE from 'three';
import type {FinishPattern} from '../../../lib/quickDrawFinishes';

export function finishTexture(pattern:FinishPattern){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=512;
 const context=canvas.getContext('2d');
 if(!context)return undefined;
 const {width,height}=canvas;
 let seed=32739;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const image=context.createImageData(width,height);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const noise=random()-.5;
  let brightness:number;
  switch(pattern){
   case 'wood':{
    const grain=x+3.4*Math.sin(y*.014+x*.018)+7*Math.sin(y*.007+x*.005);
    const pores=Math.pow(.5+.5*Math.sin(grain*1.38),12);
    const bands=12*Math.sin(grain*.067)+7*Math.sin(grain*.23+y*.008);
    brightness=232+bands-27*pores+8*noise;
    break;
   }
   case 'textile':
    brightness=236+(x%5<2?10:-7)+(y%5<2?9:-7)+12*noise;
    break;
   case 'stone':{
    const veins=Math.pow(.5+.5*Math.sin(x*.042+y*.064+2.6*Math.sin(x*.023-y*.016)),18);
    brightness=240-31*veins+8*Math.sin(x*.055-y*.039)+21*noise;
    break;
   }
   case 'metal':
    brightness=233+9*Math.sin(y*.71)+9*Math.sin(y*2.44)+11*noise;
    break;
   case 'fluted':
    brightness=222+28*Math.cos(x*Math.PI/12)+6*noise;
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

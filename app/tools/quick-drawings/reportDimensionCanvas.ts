import type {Camera} from 'three';
import type {ReportDimensionSpan} from '../../../lib/quickDrawReportDimensions';

/** Composite crisp engineering callouts onto the genuine WebGL render. */
export function annotateReportImage(source:HTMLCanvasElement,camera:Camera,spans:ReportDimensionSpan[]):string{
 if(!spans.length)return source.toDataURL('image/png');
 const canvas=document.createElement('canvas');canvas.width=source.width;canvas.height=source.height;
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Unable to render dimension labels.');
 ctx.drawImage(source,0,0);
 const W=canvas.width,H=canvas.height,margin=18,boxes:{x:number;y:number;w:number;h:number}[]=[];
 const project=(point:ReportDimensionSpan['from'])=>{const p=point.clone().project(camera);return {x:(p.x+1)*W/2,y:(1-p.y)*H/2,z:p.z};};
 const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
 const overlap=(a:{x:number;y:number;w:number;h:number},b:{x:number;y:number;w:number;h:number})=>a.x<b.x+b.w+8&&a.x+a.w+8>b.x&&a.y<b.y+b.h+8&&a.y+a.h+8>b.y;
 ctx.font='600 27px Arial, sans-serif';ctx.textBaseline='middle';ctx.lineCap='round';ctx.lineJoin='round';
 for(const span of spans){
  const a=project(span.from),b=project(span.to);
  if(![a.x,a.y,a.z,b.x,b.y,b.z].every(Number.isFinite))continue;
  const ax=clamp(a.x,margin,W-margin),ay=clamp(a.y,margin,H-margin),bx=clamp(b.x,margin,W-margin),by=clamp(b.y,margin,H-margin);
  const mx=(ax+bx)/2,my=(ay+by)/2,dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy);
  const nx=len>16?-dy/len:0,ny=len>16?dx/len:-1;
  const w=Math.min(W-2*margin,Math.ceil(ctx.measureText(span.label).width)+24),h=44;
  const positions=[[nx*44,ny*44],[-nx*44,-ny*44],[0,-68],[0,68],[90,-55],[-90,-55],[90,55],[-90,55]];
  // Choose a non-overlapping label location; extra rows support many selected
  // dimensions while avoiding silently omitting any measurement.
  for(let offset=110;offset<H;offset+=55)positions.push([0,-offset],[0,offset],[offset,0],[-offset,0]);
  const candidates=positions.map(([ox,oy])=>({x:clamp(mx+ox-w/2,margin,W-margin-w),y:clamp(my+oy-h/2,margin,H-margin-h),w,h}));
  const box=candidates.find(p=>boxes.every(other=>!overlap(p,other)))??candidates[0];boxes.push(box);
  ctx.strokeStyle='#244e75';ctx.fillStyle='#244e75';ctx.lineWidth=3;
  // A collapsed span is labelled with a leader instead of pretending that it
  // has an on-screen length in this camera direction.
  if(len>16){
   ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();
   for(const [x,y,sign] of [[ax,ay,1],[bx,by,-1]]){
    const ux=dx/len*sign,uy=dy/len*sign;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+ux*13-uy*6,y+uy*13+ux*6);ctx.moveTo(x,y);ctx.lineTo(x+ux*13+uy*6,y+uy*13-ux*6);ctx.stroke();
   }
  }else{ctx.beginPath();ctx.arc(mx,my,5,0,Math.PI*2);ctx.fill();}
  ctx.beginPath();ctx.moveTo(mx,my);ctx.lineTo(clamp(mx,box.x,box.x+w),clamp(my,box.y,box.y+h));ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,.97)';ctx.fillRect(box.x,box.y,w,h);ctx.strokeStyle='#244e75';ctx.lineWidth=2;ctx.strokeRect(box.x,box.y,w,h);
  ctx.fillStyle='#17334f';ctx.fillText(span.label,box.x+12,box.y+h/2,w-24);
 }
 return canvas.toDataURL('image/png');
}

/** Actual assembled values beside an exploded image: no fictitious dimensions
 * across the illustrative separation gaps. */
export function annotateExplodedReportImage(source:HTMLCanvasElement,spans:ReportDimensionSpan[]):string{
 if(!spans.length)return source.toDataURL('image/png');
 const canvas=document.createElement('canvas');canvas.width=source.width;canvas.height=source.height;
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Unable to render dimension labels.');
 const W=canvas.width,H=canvas.height,panel=Math.round(W*.37),left=W-panel;
 ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
 const scale=Math.min(left/source.width,H/source.height);
 ctx.drawImage(source,(left-source.width*scale)/2,(H-source.height*scale)/2,source.width*scale,source.height*scale);
 ctx.fillStyle='#f3f6f9';ctx.fillRect(left,0,panel,H);ctx.fillStyle='#17334f';
 ctx.font='bold 30px Arial, sans-serif';ctx.fillText('Assembled dimensions',left+25,52,panel-50);
 ctx.font='22px Arial, sans-serif';ctx.fillText('Exploded spacing is illustrative',left+25,84,panel-50);
 const step=Math.min(56,(H-125)/spans.length);
 for(const [index,span] of Array.from(spans.entries())){
  const y=114+step*index;
  if(index%2===0){ctx.fillStyle='#e2eaf1';ctx.fillRect(left+15,y,panel-30,step-3);}
  ctx.fillStyle='#17334f';ctx.font='600 25px Arial, sans-serif';ctx.textBaseline='middle';ctx.fillText(span.label,left+25,y+step/2,panel-50);
 }
 return canvas.toDataURL('image/png');
}

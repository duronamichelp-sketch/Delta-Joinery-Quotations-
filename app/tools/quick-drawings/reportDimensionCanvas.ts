import type {Camera} from 'three';
import type {ReportDimensionSpan} from '../../../lib/quickDrawReportDimensions';

/** Conventional red engineering dimension lines with numerical labels.
 * Extension lines attach to the actual measured endpoints; offsets are only
 * presentation and never alter the measured value. */
export function annotateReportImage(source:HTMLCanvasElement,camera:Camera,spans:ReportDimensionSpan[],pending?:ReportDimensionSpan['from']):string{
 if(!spans.length&&!pending)return source.toDataURL('image/png');
 const canvas=document.createElement('canvas');canvas.width=source.width;canvas.height=source.height;
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Unable to render dimension labels.');
 ctx.drawImage(source,0,0);
 const W=canvas.width,H=canvas.height,scale=W/1800,margin=22*scale,red='#b91c1c',boxes:{x:number;y:number;w:number;h:number}[]=[];
 const project=(point:ReportDimensionSpan['from'])=>{const p=point.clone().project(camera);return {x:(p.x+1)*W/2,y:(1-p.y)*H/2,z:p.z};};
 const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
 const overlap=(a:{x:number;y:number;w:number;h:number},b:{x:number;y:number;w:number;h:number})=>a.x<b.x+b.w+10&&a.x+a.w+10>b.x&&a.y<b.y+b.h+10&&a.y+a.h+10>b.y;
 const inside=(x:number,y:number)=>x>=margin&&x<=W-margin&&y>=margin&&y<=H-margin;
 const segment=(x1:number,y1:number,x2:number,y2:number)=>{ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();};
 ctx.font='600 '+Math.round(29*scale)+'px Arial, sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';ctx.lineCap='butt';ctx.lineJoin='round';
 for(const span of spans){
  const a=project(span.from),b=project(span.to);
  if(![a.x,a.y,a.z,b.x,b.y,b.z].every(Number.isFinite))continue;
  const ax=clamp(a.x,margin,W-margin),ay=clamp(a.y,margin,H-margin),bx=clamp(b.x,margin,W-margin),by=clamp(b.y,margin,H-margin);
  const mx=(ax+bx)/2,my=(ay+by)/2,dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy);
  const nx=len>16?-dy/len:0,ny=len>16?dx/len:-1;
  const text=span.label.match(/-?\d+(?:\.\d+)?\s*mm$/i)?.[0]??span.label;
  const w=Math.min(W-2*margin,Math.ceil(ctx.measureText(text).width)+10*scale),h=34*scale;
  // Prefer an outward dimension line. Reverse the normal or stagger the
  // offset if another dimension or the frame would obscure its red label.
  const side=(mx-W/2)*nx+(my-H/2)*ny>=0?1:-1;
  const offsets=[35,62,90,120,155,190,230,270,310,350].flatMap(d=>[d*side*scale,-d*side*scale]);
  const candidates=offsets.map(offset=>{
   const x1=ax+nx*offset,y1=ay+ny*offset,x2=bx+nx*offset,y2=by+ny*offset;
   const lx=(x1+x2)/2,ly=(y1+y2)/2-18*scale;
   const box={x:lx-w/2,y:ly-h/2,w,h};
   return {x1,y1,x2,y2,lx,ly,box,valid:inside(x1,y1)&&inside(x2,y2)&&inside(box.x,box.y)&&inside(box.x+w,box.y+h)};
  });
  const chosen=candidates.find(p=>p.valid&&boxes.every(other=>!overlap(p.box,other)))??candidates.find(p=>p.valid);
  let lx:number,ly:number;
  ctx.strokeStyle=red;ctx.fillStyle=red;ctx.lineWidth=2.2*scale;
  if(len>16&&chosen){
   const {x1,y1,x2,y2,box}=chosen;lx=chosen.lx;ly=chosen.ly;boxes.push(box);
   // Witness/extension lines, then the continuous dimension line and arrows.
   segment(ax,ay,x1,y1);segment(bx,by,x2,y2);segment(x1,y1,x2,y2);
   const arrow=Math.min(14*scale,len*.28);
   for(const [x,y,sign] of [[x1,y1,1],[x2,y2,-1]]){
    const ux=dx/len*sign,uy=dy/len*sign;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+ux*arrow-uy*5*scale,y+uy*arrow+ux*5*scale);ctx.lineTo(x+ux*arrow+uy*5*scale,y+uy*arrow-ux*5*scale);ctx.closePath();ctx.fill();
   }
  }else{
   // A dimension viewed end-on still has a real value, but not a meaningful projected length.
   const options=[-55,55,-95,95,-140,140].map(off=>({x:clamp(mx+off-w/2,margin,W-margin-w),y:clamp(my-45-h/2,margin,H-margin-h),w,h}));
   const box=options.find(p=>boxes.every(other=>!overlap(p,other)))??options[0];boxes.push(box);lx=box.x+w/2;ly=box.y+h/2;
   ctx.beginPath();ctx.arc(mx,my,3,0,Math.PI*2);ctx.fill();segment(mx,my,lx,ly);
  }
  // White halo maintains readability over wood-grain materials without a label box.
  ctx.strokeStyle='#ffffff';ctx.lineWidth=6*scale;ctx.strokeText(text,lx,ly,w);
  ctx.fillStyle=red;ctx.fillText(text,lx,ly,w);
 }
 if(pending){
  const point=project(pending);
  if(point.z>=-1&&point.z<=1&&inside(point.x,point.y)){ctx.strokeStyle=red;ctx.lineWidth=3;ctx.beginPath();ctx.arc(point.x,point.y,10,0,Math.PI*2);ctx.stroke();segment(point.x-16,point.y,point.x+16,point.y);segment(point.x,point.y-16,point.x,point.y+16);}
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
  ctx.fillStyle='#b91c1c';ctx.font='600 25px Arial, sans-serif';ctx.textBaseline='middle';ctx.fillText(span.label,left+25,y+step/2,panel-50);
 }
 return canvas.toDataURL('image/png');
}



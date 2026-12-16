import {edgesOnSheet,fmt,partEdges,partEdgeLabels,startCorners,ticks,type Placement} from './cuttingList';
import {stickerEdging} from './panelLabels';
import type {DrawingCutResult} from './drawingCuttingList';

const mm=(v:string|number)=>String(Number(v));
export function printDrawingCutReport(project:string,results:DrawingCutResult[]){
 if(!results.length)throw new Error('No cutting batches to print.');
 const win=window.open('','_blank');if(!win)throw new Error('Allow pop-ups to preview the cutting plan.');
 const d=win.document;d.title=project+' — Cutting List';
 const el=(tag:string,text?:string,parent:HTMLElement=d.body)=>{const node=d.createElement(tag);if(text!==undefined)node.textContent=text;parent.append(node);return node;};
 const style=d.createElement('style');style.textContent='@page{size:A4 landscape;margin:12mm}*{box-sizing:border-box}body{margin:0;color:#131313;font:10pt Arial,sans-serif}h1{font-size:21pt;margin:0 0 4mm}h2{font-size:15pt;margin:0 0 3mm}p{margin:2mm 0 3mm}table{width:100%;border-collapse:collapse;table-layout:auto;font-size:9pt}thead{display:table-header-group}th{text-align:left;background:#e6e6e6}td,th{border-bottom:1px solid #c5c5c5;padding:2mm 2mm;vertical-align:top}tr{break-inside:avoid}td.num,th.num{text-align:right;white-space:nowrap}section{margin-bottom:6mm}.sheet,.batch:not(:first-of-type){break-before:page}.sheet svg{display:block;width:100%;height:100mm;margin:3mm 0;max-height:100mm}.warning{font-weight:bold;color:#9b2717}.subtitle{color:#444}.legend{font-size:9pt}';
 d.head.append(style);
 const h=el('h1',project+' — Cutting List');h.style.borderBottom='2px solid #111';h.style.paddingBottom='3mm';
 el('p','DELTA JOINERY  ·  Workshop panel schedule and nesting plan');
 const missing=results.reduce((n,r)=>n+r.automatic.missing.length,0);
 el('p',results.reduce((n,r)=>n+r.batch.parts.length,0)+' panels · '+results.reduce((n,r)=>n+r.sheets.length,0)+' sheets · '+results.length+' material batches'+(missing?' · '+missing+' unplaced warnings':''));
 function table(parent:HTMLElement,head:string[],rows:string[][],numeric:number[]=[]){
  const t=el('table',undefined,parent),thead=el('thead',undefined,t),tr=el('tr',undefined,thead);
  head.forEach((value,i)=>{const c=el('th',value,tr);if(numeric.includes(i))c.className='num';});
  const body=el('tbody',undefined,t);for(const row of rows){const line=el('tr',undefined,body);row.forEach((value,i)=>{const c=el('td',value,line);if(numeric.includes(i))c.className='num';});}
 }
 function diagram(result:DrawingCutResult,sheet:Placement[],parent:HTMLElement){
  const L=ticks(result.settings.length),W=ticks(result.settings.width),trim=ticks(result.settings.trim),ns='http://www.w3.org/2000/svg';
  const svg=d.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 '+L+' '+W);svg.setAttribute('preserveAspectRatio','xMidYMid meet');parent.append(svg);
  const mark=(tag:string,attrs:Record<string,string|number>,content?:string)=>{const node=d.createElementNS(ns,tag);for(const [key,value] of Object.entries(attrs))node.setAttribute(key,String(value));if(content)node.textContent=content;svg.append(node);return node;};
  const stroke=Math.max(L,W)/650;
  mark('rect',{x:0,y:0,width:L,height:W,fill:'#fff',stroke:'#111','stroke-width':stroke});
  mark('rect',{x:trim,y:trim,width:L-2*trim,height:W-2*trim,fill:'#f2f2f2',stroke:'#929292','stroke-width':stroke});
  for(const p of sheet){
   const x=p.x+trim,y=p.y+trim,w=p.w,h=p.h;
   mark('rect',{x,y,width:w,height:h,fill:'#e8e4dc',stroke:'#292929','stroke-width':stroke});
   const inset=Math.min(stroke*2,w/4,h/4),sides=edgesOnSheet(p),lines={top:[x+inset,y+inset,x+w-inset,y+inset],right:[x+w-inset,y+inset,x+w-inset,y+h-inset],bottom:[x+inset,y+h-inset,x+w-inset,y+h-inset],left:[x+inset,y+inset,x+inset,y+h-inset]};
   for(const side of sides){const [x1,y1,x2,y2]=lines[side];mark('line',{x1,y1,x2,y2,stroke:'#572379','stroke-width':stroke*3});}
   const value=p.assemblyRef??p.name,vertical=h>w*2,span=vertical?h:w,short=vertical?w:h,size=Math.min(Math.max(L,W)/48,short*.65,span/(value.length*.64+1));
   mark('text',{x:x+w/2,y:y+h/2,'text-anchor':'middle','dominant-baseline':'central','font-size':size,'font-weight':700,fill:'#171717',...(vertical?{transform:'rotate(-90 '+(x+w/2)+' '+(y+h/2)+')'}:{})},value);
  }
  const corner=result.settings.startCorner??'top-left';
  mark('circle',{cx:corner.endsWith('right')?L-trim:trim,cy:corner.startsWith('bottom')?W-trim:trim,r:stroke*4,fill:'#b91c1c'});
 }
 results.forEach((result,batchIndex)=>{
  const {batch,settings,sheets,automatic}=result,section=el('section');section.className='batch';
  el('h2','Material '+(batchIndex+1)+' · '+batch.title,section);
  el('p',settings.length+' × '+settings.width+' mm · Kerf '+settings.kerf+' mm · Trim '+settings.trim+' mm · Grain '+(settings.grainEnabled===false?'off':'left to right')+' · Start '+startCorners[settings.startCorner??'top-left']+' · '+sheets.length+' sheets · '+result.waste.toFixed(1)+'% estimated waste',section);
  if(automatic.missing.length){const warning=el('p','UNPLACED: '+automatic.missing.join('; '),section);warning.className='warning';}
  table(section,['Ref','Physical panel','Length (mm)','Width (mm)','Grain','Edging'],batch.parts.map(p=>{const edging=stickerEdging(partEdges.filter(e=>p.edgingSides?.includes(e)),p.edgingSizes);return [p.assemblyRef??'',p.name,mm(p.length),mm(p.width),settings.grainEnabled!==false&&p.grain?(p.grainAxis==='width'?'Width':'Length'):'None',partEdges.filter(e=>edging[e]).map(e=>partEdgeLabels[e]+': '+edging[e]).join(' · ')||'None'];}),[2,3]);
  sheets.forEach((sheet,i)=>{const part=el('section');part.className='sheet';el('h2',batch.title+' — Sheet '+(i+1)+' / '+sheets.length,part);el('p',settings.length+' × '+settings.width+' mm · Grain '+(settings.grainEnabled===false?'off':'left to right')+' · Start '+startCorners[settings.startCorner??'top-left'],part);diagram(result,sheet,part);el('p','Purple = edging · red dot = start corner. Panel references match the workshop stickers.',part).className='legend';table(part,['Ref','Panel','Along sheet (mm)','Across sheet (mm)'],sheet.map(p=>[p.assemblyRef??'',p.name,mm(fmt(p.w)),mm(fmt(p.h))]),[2,3]);});
 });
 el('p','Check the material, sheet dimensions, kerf, trim, grain, edging and cutting order before machining.');
 win.focus();win.print();
}

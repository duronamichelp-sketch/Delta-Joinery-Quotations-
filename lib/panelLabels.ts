import {assemblyQrMatrix} from './assemblyQr';
import {fmt,partEdges,type EdgeBanding,type PartEdge,type Placement,type Settings} from './cuttingList';

export type LabelLayout={columns:number;rows:number;width:number;height:number;left:number;top:number;gapX:number;gapY:number;start:number};
// Stickers.xlsx: three columns, 113.25-point rows, 3 mm left and 12 mm top margin.
// The workbook print rendering gives a 66.56 mm column pitch and a 3.42 mm first-cell origin.
// Keep those measured Excel positions instead of the former 63 mm estimate (which drifted left).
export const workshopLabelLayout:LabelLayout={columns:3,rows:7,width:66.56,height:39.95,left:3.42,top:12,gapX:0,gapY:0,start:1};
export function validateLabelLayout(l:LabelLayout){
 if(!Object.values(l).every(Number.isFinite)||!Number.isInteger(l.columns)||!Number.isInteger(l.rows)||l.columns<1||l.rows<1||l.columns*l.rows>200||l.width<=0||l.height<=0||Math.min(l.left,l.top,l.gapX,l.gapY)<0||!Number.isInteger(l.start)||l.start<1||l.start>l.columns*l.rows)return false;
 return l.left+l.columns*l.width+(l.columns-1)*l.gapX<=210.0001&&l.top+l.rows*l.height+(l.rows-1)*l.gapY<=297.0001;
}
export type StickerEdging=Partial<Record<PartEdge,string>>;
export type WorkshopSticker={name:string;length:number;width:number;project:string;reference:string;material:string;finish?:string;assemblyRef?:string;qrUrl?:string;edging?:StickerEdging};
// Keep the label in the panel's original length/width orientation, not its rotated nesting orientation.
export function stickerEdging(sides:readonly PartEdge[],sizes?:EdgeBanding):StickerEdging{
 const edges:StickerEdging={};
 for(const side of partEdges)if(sides.includes(side))edges[side]=(sizes?.[side]?.name?.trim()||'EDGING')+(sizes?.[side]?' '+sizes[side]!.thickness+' × '+sizes[side]!.width+' mm':'');
 return edges;
}
// A paint specification is never printed as a colour or brand on workshop stickers.
export function stickerStock(material:string,finish?:string){
 const paint=/\bpaint(?:ed|ing)?\b/i;
 if(!paint.test(material)&&!paint.test(finish??''))return {material,finish};
 if(!paint.test(material))return {material,finish:'PAINTED'};
 const thickness=material.match(/\b\d+(?:[.,]\d+)?\s*mm\b/i)?.[0];
 const board=material.match(/\b(?:MR\s+MDF|MDF(?:\s+MR)?|MFC|plywood|chipboard|particleboard|veneer|timber|board)\b/i)?.[0];
 return {material:[thickness,board||'Board'].filter(Boolean).join(' '),finish:'PAINTED'};
}
export function panelLabels(settings:Settings,sheets:Placement[][]):WorkshopSticker[]{
 const counts=new Map<string,number>();
 let loose=0;const imported=sheets.some(sheet=>sheet.some(p=>p.assemblyRef));
 const totals=new Map<string,number>();
 for(const p of sheets.flat())totals.set(p.name,(totals.get(p.name)??0)+1);
 return sheets.flatMap((sheet,i)=>[...sheet].sort((a,b)=>a.y-b.y||a.x-b.x).map((p,j)=>{
  const n=(counts.get(p.name)??0)+1;counts.set(p.name,n);
  const turned=p.quarterTurns%2!==0;
  return {project:settings.project,reference:'S'+(i+1)+'-P'+(j+1),assemblyRef:p.assemblyRef||(imported?'M':'A')+(++loose),...stickerStock(settings.material,p.stickerFinish),name:p.name+(totals.get(p.name)!>1?' '+n:''),
   length:Number(fmt(turned?p.h:p.w)),width:Number(fmt(turned?p.w:p.h)),edging:stickerEdging(p.edgingSides,p.edgingSizes)};
 }));
}
export function printDrawingStickers(labels:WorkshopSticker[],layout:LabelLayout=workshopLabelLayout,preview?:Window){
 if(labels.some(p=>!p.name.trim()||![p.length,p.width].every(n=>Number.isFinite(n)&&n>0)))throw new Error('Check panel names and dimensions before printing.');
 printStickerRows(labels,layout,'Panel stickers',preview);
}
export function printPanelLabels(settings:Settings,sheets:Placement[][],layout:LabelLayout){
 printDrawingStickers(panelLabels(settings,sheets),layout);
}
const svgNS='http://www.w3.org/2000/svg';
const QR_SIZE=117; // 20.3 mm on the standard 66.56 × 39.95 mm label.
const mm=(n:number)=>String(Number(n.toFixed(2)));
export function renderWorkshopSticker(d:Document,label:WorkshopSticker){
 const svg=d.createElementNS(svgNS,'svg');
 svg.setAttribute('viewBox','0 0 360 230');
 svg.setAttribute('width','100%');svg.setAttribute('height','100%');
 svg.setAttribute('role','img');svg.setAttribute('aria-label',label.name+' '+mm(label.length)+' × '+mm(label.width)+' mm');
 svg.setAttribute('font-family','Arial, Helvetica, sans-serif');svg.setAttribute('fill','#000');
 const textNodes:{el:SVGTextElement;max:number;size:number;rows:number;centerY:number}[]=[];
 const text=(value:string,x:number,y:number,size:number,max:number,bold=false,rows=1,transform?:string)=>{
  if(!value.trim())return;
  const el=d.createElementNS(svgNS,'text');
  el.setAttribute('x',String(x));el.setAttribute('y',String(y));
  el.setAttribute('font-size',String(size));el.setAttribute('text-anchor','middle');
  if(bold)el.setAttribute('font-weight','700');
  if(transform)el.setAttribute('transform',transform);
  el.textContent=value.trim();svg.append(el);textNodes.push({el,max,size,rows,centerY:y});
 };
 const line=(x1:number,y1:number,x2:number,y2:number)=>{
  const el=d.createElementNS(svgNS,'line');
  for(const [key,value] of Object.entries({x1,y1,x2,y2,'stroke-width':5,stroke:'#000','stroke-linecap':'square'}))el.setAttribute(key,String(value));
  svg.append(el);
 };
 // A consistent safety inset on every label. Lines denote actual treated panel edges,
 // in panel orientation (not rotated sheet orientation); unedged sides remain blank.
 const e=label.edging??{};
 if(e.top){line(16,14,344,14);text(e.top,180,29,12,270,true);}
 if(e.bottom){line(16,216,344,216);text(e.bottom,180,211,12,270,true);}
 if(e.left){line(16,14,16,216);text(e.left,0,0,12,180,true,1,'translate(32 115) rotate(-90)');}
 if(e.right){line(344,14,344,216);text(e.right,0,0,12,180,true,1,'translate(328 115) rotate(90)');}
 // Full-width title and project. A smaller QR sits beside the short production details.
 text(label.name,180,55,14.5,270,true,2);
 text(label.project,180,197,12.5,270,false);
 const dimensions=mm(label.length)+' × '+mm(label.width)+' mm';
 if(label.qrUrl){
  const matrix=assemblyQrMatrix(label.qrUrl),qr=d.createElementNS(svgNS,'svg');
  for(const [key,value] of Object.entries({x:193,y:66,width:QR_SIZE,height:QR_SIZE,viewBox:'-4 -4 57 57','shape-rendering':'crispEdges'}))qr.setAttribute(key,String(value));
  const white=d.createElementNS(svgNS,'rect');for(const [k,v] of Object.entries({x:-4,y:-4,width:57,height:57,fill:'#fff'}))white.setAttribute(k,String(v));qr.append(white);
  const path=d.createElementNS(svgNS,'path');path.setAttribute('d',matrix.flatMap((row,y)=>row.map((dark,x)=>dark?'M'+x+' '+y+'h1v1h-1z':'')).join(''));path.setAttribute('fill','#000');qr.append(path);svg.append(qr);
  text(label.material,117,87,14,142,false,2);
  text(dimensions,117,116,17,142,true);
  text(label.assemblyRef||'',117,145,26,142,true);
  text(label.reference,117,165,13,142);
  if(label.finish)text(label.finish,117,181,13,142,true);
 }else{
  text(label.material,180,83,16,270,false,2);
  text(dimensions,180,116,23,270,true);
  text(label.assemblyRef||'A1',180,145,26,270,true);
  text(label.reference,180,165,13,270);
  if(label.finish)text(label.finish,180,181,13,270,true);
 }
 return {svg,fitText(){
  // Measure the actual print font. Wrap long names before reducing their font size;
  // never rely on overflow clipping or omit a manufacturing reference/dimension.
  for(const {el,max,size,rows,centerY} of textNodes){
   const value=el.textContent||'';
   el.setAttribute('font-size',String(size));
   const measure=(v:string)=>{el.textContent=v;return el.getComputedTextLength();};
   let lines=[value];
   if(rows===2&&measure(value)>max){
    const words=value.split(/\s+/);
    let best=Infinity;
    for(let i=1;i<words.length;i++){
     const a=words.slice(0,i).join(' '),b=words.slice(i).join(' ');
     const width=Math.max(measure(a),measure(b));
     if(width<best){best=width;lines=[a,b];}
    }
   }
   const measured=Math.max(...lines.map(measure));
   const fitted=Math.min(size,measured>0?size*max/measured:size);
   el.setAttribute('font-size',String(fitted));
   el.replaceChildren();
   const step=fitted*1.12;
   lines.forEach((value,i)=>{
    const span=d.createElementNS(svgNS,'tspan');
    span.setAttribute('x',el.getAttribute('x')||'0');
    span.setAttribute('y',String(centerY+(i-(lines.length-1)/2)*step));
    span.textContent=value;el.append(span);
   });
  }
 }};
}
function printStickerRows(labels:WorkshopSticker[],layout:LabelLayout,title:string,preview?:Window){
 if(!validateLabelLayout(layout))throw new Error('Label layout does not fit A4.');
 if(!labels.length)throw new Error('No panels to print.');
 if(labels.some(l=>l.qrUrl)&&Math.min(layout.width/360,layout.height/230)*QR_SIZE<20)throw new Error('Choose a larger sticker layout: the QR must be at least 20 mm wide.');
 const win=preview??window.open('','_blank');if(!win)throw new Error('Allow pop-ups to preview labels.');
 const d=win.document;d.body.replaceChildren();d.title=title;
 const style=d.createElement('style');style.textContent='@page{size:A4 portrait;margin:0}html,body{margin:0;padding:0;color:#000;font-family:Arial,Helvetica,sans-serif;print-color-adjust:exact;-webkit-print-color-adjust:exact}.page{position:relative;width:210mm;height:297mm;break-after:page;box-sizing:border-box}.page:last-child{break-after:auto}.label{position:absolute;box-sizing:border-box;overflow:hidden;text-align:center}.label>svg{display:block;width:100%;height:100%}@media screen{.page{outline:1px solid #aaa;margin:8px auto}.label{outline:1px dashed #ccc}}';d.head.append(style);
 const cap=layout.columns*layout.rows;
 for(let page=0;page<Math.ceil((labels.length+layout.start-1)/cap);page++){
  const el=d.createElement('section');el.className='page';d.body.append(el);
  for(let slot=0;slot<cap;slot++){
   const label=labels[page*cap+slot-layout.start+1];if(!label)continue;
   const box=d.createElement('div');box.className='label';Object.assign(box.style,{left:(layout.left+slot%layout.columns*(layout.width+layout.gapX))+'mm',top:(layout.top+Math.floor(slot/layout.columns)*(layout.height+layout.gapY))+'mm',width:layout.width+'mm',height:layout.height+'mm'});
   const rendered=renderWorkshopSticker(d,label);box.append(rendered.svg);el.append(box);rendered.fitText();
  }
 }
 win.focus();win.print();
}

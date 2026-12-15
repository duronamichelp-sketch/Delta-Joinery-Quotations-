import {edgingDescription,fmt,type Placement,type Settings} from './cuttingList';

export type LabelLayout={columns:number;rows:number;width:number;height:number;left:number;top:number;gapX:number;gapY:number;start:number};
// Stickers.xlsx: three Calibri 11 columns, 113.25-point rows, 3 mm left and 12 mm top margin.
 // Excel character widths depend on the printer/font metrics; 63 mm is the starting calibration.
 export const workshopLabelLayout:LabelLayout={columns:3,rows:7,width:63,height:39.95,left:3,top:12,gapX:0,gapY:0,start:1};
 export function validateLabelLayout(l:LabelLayout){
 if(!Object.values(l).every(Number.isFinite)||!Number.isInteger(l.columns)||!Number.isInteger(l.rows)||l.columns<1||l.rows<1||l.columns*l.rows>200||l.width<=0||l.height<=0||Math.min(l.left,l.top,l.gapX,l.gapY)<0||!Number.isInteger(l.start)||l.start<1||l.start>l.columns*l.rows)return false;
 return l.left+l.columns*l.width+(l.columns-1)*l.gapX<=210.0001&&l.top+l.rows*l.height+(l.rows-1)*l.gapY<=297.0001;
}
export function panelLabels(settings:Settings,sheets:Placement[][]){
 const counts=new Map<string,number>();
 const totals=new Map<string,number>();
 for(const p of sheets.flat())totals.set(p.name,(totals.get(p.name)??0)+1);
 return sheets.flatMap((sheet,i)=>[...sheet].sort((a,b)=>a.y-b.y||a.x-b.x).map(p=>{
  const n=(counts.get(p.name)??0)+1;counts.set(p.name,n);
  const turned=p.quarterTurns%2!==0;
  return {id:p.id,project:settings.project,material:settings.material,name:p.name+(totals.get(p.name)!>1?' '+n:''),length:fmt(turned?p.h:p.w),width:fmt(turned?p.w:p.h),sheet:i+1,edging:edgingDescription(p.edgingSides,p.edgingSizes)};
 }));
}
export type WorkshopSticker={name:string;length:number;width:number};
export function printDrawingStickers(labels:WorkshopSticker[],layout:LabelLayout=workshopLabelLayout){
 if(labels.some(p=>!p.name.trim()||![p.length,p.width].every(n=>Number.isFinite(n)&&n>0)))throw new Error('Check panel names and dimensions before printing.');
 printStickerRows(labels.map(p=>[p.name,Number(p.length.toFixed(2))+' x '+Number(p.width.toFixed(2))+' mm']),layout,'Panel stickers');
}
export function printPanelLabels(settings:Settings,sheets:Placement[][],layout:LabelLayout){
 const labels=panelLabels(settings,sheets);
 const mm=(s:string)=>String(Number(s));
 printStickerRows(labels.map(label=>{
  const stock=label.material.trim().match(/^([0-9]+(?:[.,][0-9]+)?)\s*mm\s*[-–·:]?\s*(.*)$/i);
  return [stock?stock[1]+'mm':'',mm(label.length)+' x '+mm(label.width),stock?stock[2]:label.material];
 }),layout,'Panel labels');
}
function printStickerRows(labels:string[][],layout:LabelLayout,title:string){
 if(!validateLabelLayout(layout))throw new Error('Label layout does not fit A4.');
 if(!labels.length)throw new Error('No panels to print.');
 const win=window.open('','_blank');if(!win)throw new Error('Allow pop-ups to preview labels.');
 const d=win.document;d.title=title;
 const style=d.createElement('style');style.textContent='@page{size:A4 portrait;margin:0}body{margin:0;font:11pt Calibri,Carlito,Arial,sans-serif;color:#c55a11}.page{position:relative;width:210mm;height:297mm;break-after:page;box-sizing:border-box}.page:last-child{break-after:auto}.label{position:absolute;box-sizing:border-box;padding:1.5mm;overflow:hidden;overflow-wrap:anywhere;line-height:1.2;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center}.name{font-weight:normal;font-size:11pt}@media screen{.page{outline:1px solid #aaa;margin:8px auto}.label{outline:1px dashed #ccc}}';d.head.append(style);
 const cap=layout.columns*layout.rows;
 for(let page=0;page<Math.ceil((labels.length+layout.start-1)/cap);page++){
  const el=d.createElement('section');el.className='page';d.body.append(el);
  for(let slot=0;slot<cap;slot++){
   const label=labels[page*cap+slot-layout.start+1];if(!label)continue;
   const box=d.createElement('div');box.className='label';Object.assign(box.style,{left:(layout.left+slot%layout.columns*(layout.width+layout.gapX))+'mm',top:(layout.top+Math.floor(slot/layout.columns)*(layout.height+layout.gapY))+'mm',width:layout.width+'mm',height:layout.height+'mm'});
   label.forEach((line,i)=>{if(!line)return;const row=d.createElement('div');if(i===0)row.className='name';row.textContent=line;box.append(row);});el.append(box);
  }
 }
 win.focus();win.print();
}

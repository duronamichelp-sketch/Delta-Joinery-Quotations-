import {edgingDescription,fmt,type Placement,type Settings} from './cuttingList';

export type LabelLayout={columns:number;rows:number;width:number;height:number;left:number;top:number;gapX:number;gapY:number;start:number};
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
export function printPanelLabels(settings:Settings,sheets:Placement[][],layout:LabelLayout){
 if(!validateLabelLayout(layout))throw new Error('Label layout does not fit A4.');
 const labels=panelLabels(settings,sheets);if(!labels.length)throw new Error('No placed panels to print.');
 const win=window.open('','_blank');if(!win)throw new Error('Allow pop-ups to preview labels.');
 const d=win.document;d.title='Panel labels';
 const style=d.createElement('style');style.textContent='@page{size:A4 portrait;margin:0}body{margin:0;font:10pt Arial,sans-serif;color:#111}.page{position:relative;width:210mm;height:297mm;break-after:page;box-sizing:border-box}.page:last-child{break-after:auto}.label{position:absolute;box-sizing:border-box;padding:1.5mm;overflow:hidden;overflow-wrap:anywhere;line-height:1.2}.name{font-weight:bold;font-size:12pt}@media screen{.page{outline:1px solid #aaa;margin:8px auto}.label{outline:1px dashed #ccc}}';d.head.append(style);
 const cap=layout.columns*layout.rows;
 for(let page=0;page<Math.ceil((labels.length+layout.start-1)/cap);page++){
  const el=d.createElement('section');el.className='page';d.body.append(el);
  for(let slot=0;slot<cap;slot++){
   const label=labels[page*cap+slot-layout.start+1];if(!label)continue;
   const box=d.createElement('div');box.className='label';Object.assign(box.style,{left:(layout.left+slot%layout.columns*(layout.width+layout.gapX))+'mm',top:(layout.top+Math.floor(slot/layout.columns)*(layout.height+layout.gapY))+'mm',width:layout.width+'mm',height:layout.height+'mm'});
   for(const [i,line] of [label.name,label.length+' × '+label.width+' mm',label.project+' · Sheet '+label.sheet,label.material,label.edging?'Edging: '+label.edging:'',label.id].entries()){
    if(!line)continue;const row=d.createElement('div');if(i===0)row.className='name';row.textContent=line;box.append(row);
   }el.append(box);
  }
 }
 win.focus();win.print();
}

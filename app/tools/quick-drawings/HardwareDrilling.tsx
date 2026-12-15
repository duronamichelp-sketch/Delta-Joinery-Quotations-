'use client';
import {useState} from 'react';
import {generateHardwareDrilling,hardwareChoices,type DrillRow,type HardwareProfile} from '../../../lib/quickDrawHardwareDrilling';
import type {ReferenceDesign,UnitDimensions} from '../../../lib/quickDrawings';
import type {PanelMachiningMap} from '../../../lib/quickDrawMachining';
type Row={x:string;y:string;diameter:string;depth:string};
const blank=():Row=>({x:'',y:'',diameter:'',depth:''});
export default function HardwareDrilling({unit,size,fillers,onApply}:{unit:ReferenceDesign;size:UnitDimensions;fillers:{height:number;width:number;thickness:number}[];onApply:(map:PanelMachiningMap,panelKey:string)=>void}){
 const choices=hardwareChoices(unit,size);
 const groups=[...choices.hinges.map(h=>({kind:'hinge' as const,id:h.id,label:h.label+' · '+h.count+' door(s)'})),...(choices.shelf?[{kind:'shelf' as const,id:choices.shelf.id,label:choices.shelf.label+' · '+choices.shelf.count+' fixing locations'}]:[])];
 const [source,setSource]=useState(''),[partNumber,setPartNumber]=useState(''),[rows,setRows]=useState<Row[]>([blank()]),[confirmed,setConfirmed]=useState(false),[message,setMessage]=useState('');
 const group=groups.find(g=>g.kind+':'+g.id===source);
 const change=(value:string)=>{
  setSource(value);setConfirmed(false);setMessage('');
  const prior=Object.values(unit.panelMachining??{}).flatMap(r=>r.operations).find(o=>o.hardwareSource===value&&o.hardwarePattern?.length);
  setPartNumber(prior?.hardwarePartNumber??'');
  setRows(prior?.hardwarePattern?.map(r=>({x:String(r.x),y:String(r.y),diameter:String(r.diameter),depth:String(r.depth)}))??[blank()]);
 };
 const update=(i:number,key:keyof Row,value:string)=>{setRows(r=>r.map((v,j)=>j===i?{...v,[key]:value}:v));setConfirmed(false);setMessage('');};
 const eligible=group&&(group.kind==='hinge'||['pin','bracket'].includes(choices.shelf?.kind??''));
 const filled=partNumber.trim()&&rows.every(r=>Object.values(r).every(v=>v.trim()&&Number.isFinite(Number(v)))&&Number(r.diameter)>0&&Number(r.depth)>0);
 function apply(){
  if(!group||!eligible||!confirmed||!filled)return;
  try{
   const pattern:DrillRow[]=rows.map(r=>({x:Number(r.x),y:Number(r.y),diameter:Number(r.diameter),depth:Number(r.depth)}));
   const profile:HardwareProfile={kind:group.kind,hardwareId:group.id,partNumber,rows:pattern};
   const result=generateHardwareDrilling(unit,size,fillers,profile);
   onApply(result.map,result.panelKeys[0]);setMessage(result.count+' holes applied automatically to matching panels. Save the drawing to retain them.');setConfirmed(false);
  }catch(e){setMessage(e instanceof Error?e.message:'Unable to generate drilling.');}
 }
 if(!groups.length)return null;
 return <details className="dj-reference-card" style={{padding:8}}>
  <summary style={{cursor:'pointer',fontWeight:650}}>Hardware specifications</summary>
  <div className="dj-quick-fields" style={{marginTop:8}}>
   <label>Installed hardware<select value={source} onChange={e=>change(e.target.value)}><option value="">Select hardware</option>{groups.map(g=><option key={g.kind+':'+g.id} value={g.kind+':'+g.id}>{g.label}</option>)}</select></label>
   {group&&!eligible&&<small>For shelf brackets or support pins, select the actual bracket or pin under Fixings first. Connector and screw patterns require their own machining specification.</small>}
   {eligible&&group&&<>
    <label>Manufacturer / exact part number<input value={partNumber} placeholder="Enter the hardware part number" onChange={e=>{setPartNumber(e.target.value);setConfirmed(false);}}/></label>
    <small>{group.kind==='hinge'?'Door back (Face B). X = centre distance from hinged edge into door. Y = signed offset from each hinge centre (up is positive). First row is cup; remaining rows are fixing holes.':'Gable interior (Face A). X = signed height offset from the shelf fixing centreline (up is positive). Y = signed offset from the fixing position along the panel depth (toward back is positive). Pattern repeats at each selected support location.'}</small>
    <div style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr)) auto',gap:4,alignItems:'center'}}>
     {['X (mm)','Y (mm)','Ø (mm)','Depth (mm)',''].map((h,i)=><small key={i}>{h}</small>)}
     {rows.map((r,i)=><div key={i} style={{display:'contents'}}>{(['x','y','diameter','depth'] as const).map(key=><input key={key} aria-label={'Hole '+(i+1)+' '+key} type="number" step=".05" value={r[key]} onChange={e=>update(i,key,e.target.value)} style={{width:'100%',minWidth:0}}/>)}<button type="button" disabled={rows.length===1} aria-label={'Remove hole '+(i+1)} onClick={()=>{setRows(r=>r.filter((_,j)=>j!==i));setConfirmed(false);}}>×</button></div>)}
    </div>
    <button type="button" disabled={rows.length>=16} onClick={()=>{setRows(r=>[...r,blank()]);setConfirmed(false);}}>Add pattern hole</button>
    <label className="dj-reference-check"><input type="checkbox" checked={confirmed} disabled={!filled} onChange={e=>setConfirmed(e.target.checked)}/> Dimensions and offsets checked against the actual hardware drilling template.</label>
    <button type="button" disabled={!filled||!confirmed} onClick={apply}>Save confirmed drilling pattern</button>
    <small>Existing manual holes are retained. If hardware or geometry changes, the saved pattern must be reviewed before machining. Reverse-face XML still requires Maxime's verified mapping.</small>
   </>}
   {message&&<small role="status">{message}</small>}
  </div>
 </details>;
}

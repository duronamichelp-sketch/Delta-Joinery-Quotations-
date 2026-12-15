'use client';
import {useEffect,useState} from 'react';
import {useDeltaAccount} from '../../CloudSync';
import {read} from '../../../lib/data';
import {fixingCatalog} from '../../../lib/quickDrawFixings';
import {hingeTypes,runnerTypes} from '../../../lib/quickDrawMotion';
import type {MachiningKind} from '../../../lib/quickDrawMachining';
const key='dj_machining_presets' as const;
type Shape={kind:MachiningKind;purpose:string;diameter:string;width:string;height:string;through:boolean;depth:string;edged:boolean;angle?:string;radius?:string;roundStart?:boolean;roundEnd?:boolean};
type Preset=Shape&{id:string;name:string;category:string};
const categories=['Sockets','Vents','Hinges','Shelf supports','Screws','Grooves','Other'];
const blank=(kind:MachiningKind,purpose:string):Shape=>({kind,purpose,diameter:'',width:'',height:'',through:false,depth:'',edged:false,angle:'0',radius:'',roundStart:false,roundEnd:false});
const basic=[{id:'custom:circle',label:'Round hole / bore',kind:'circle'},{id:'custom:rectangle',label:'Socket / rectangular cut-out',kind:'rectangle'},{id:'custom:groove',label:'LED groove / channel',kind:'groove'},{id:'custom:mark',label:'Location mark (no cut)',kind:'mark'}] as const;
function library():Preset[]{const v=read<unknown>(key,[]);return Array.isArray(v)?v.filter(p=>p&&typeof p.id==='string'&&typeof p.name==='string'&&typeof p.category==='string'&&['circle','rectangle','groove','mark'].includes(p.kind)):[];}
export default function MachiningPresets({values,choice,onApply}:{values:Shape;choice:string;onApply:(shape:Shape,choice:string,needsDetails:boolean)=>void}){
 const account=useDeltaAccount();
 const [items,setItems]=useState<Preset[]>([]);
 const [category,setCategory]=useState('Sockets'),[name,setName]=useState(''),[custom,setCustom]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const selected=choice.startsWith('preset:')?choice.slice(7):'';
 useEffect(()=>{const refresh=()=>setItems(library());refresh();const handler=(event:Event)=>{if((event as CustomEvent).detail===key)refresh();};window.addEventListener('dj-cloud-received',handler);return()=>window.removeEventListener('dj-cloud-received',handler);},[account?.email]);
 const groups=Array.from(new Set([...categories,...items.map(p=>p.category)]));
 const families=Array.from(new Set(fixingCatalog.map(f=>f.family)));
 async function persist(next:Preset[]){if(!account){setMessage('Sign in to save templates.');return false;}setBusy(true);try{await account.saveTool(key,next);setItems(library());setMessage('Saved to your account.');return true;}catch(e){setMessage(e instanceof Error?e.message:'Cloud save failed.');return false;}finally{setBusy(false);}}
 async function save(){
  const n=name.trim(),c=category==='__new'?custom.trim():category;
  if(!n||!c){setMessage('Enter a template name and category.');return;}
  const positive=(s:string)=>Number.isFinite(Number(s))&&Number(s)>0;
  if((values.kind==='circle'&&!positive(values.diameter))||(['rectangle','groove'].includes(values.kind)&&(!positive(values.width)||!positive(values.height)))||(values.kind!=='mark'&&!values.through&&!positive(values.depth))){setMessage('Enter valid dimensions and depth first.');return;}
  const current=library(),existing=current.find(p=>p.category.toLowerCase()===c.toLowerCase()&&p.name.toLowerCase()===n.toLowerCase());
  if(existing&&!window.confirm('Replace this saved template?'))return;
  const {kind,purpose,diameter,width,height,through,depth,edged,angle,radius,roundStart,roundEnd}=values;
  const entry:Preset={id:existing?.id??crypto.randomUUID(),name:n,category:c,kind,purpose:purpose.trim()||n,diameter,width,height,through,depth,edged,angle,radius,roundStart,roundEnd};
  if(await persist([...current.filter(p=>p.id!==entry.id),entry])){setCategory(c);onApply(entry,'preset:'+entry.id,false);}
 }
 function choose(id:string){
  setMessage('');
  if(!id){onApply(blank('circle',''),'',false);return;}
  if(id.startsWith('preset:')){
   const p=items.find(p=>p.id===id.slice(7));if(!p)return;
   setCategory(p.category);setName(p.name);
   const {kind,purpose,diameter,width,height,through,depth,edged,angle,radius,roundStart,roundEnd}=p;
   onApply({kind,purpose:purpose||p.name,diameter,width,height,through,depth,edged:Boolean(edged),angle:angle??'0',radius:radius??'',roundStart:Boolean(roundStart),roundEnd:Boolean(roundEnd)},id,false);return;
  }
  const b=basic.find(v=>v.id===id);
  if(b){onApply(blank(b.kind,b.label),id,b.kind!=='mark');return;}
  const hinge=hingeTypes.find(h=>'hinge:'+h.id===id&&h.id!=='none');
  const fixing=fixingCatalog.find(f=>'fixing:'+f.id===id);
  const runner=runnerTypes.find(r=>'runner:'+r.id===id&&r.id!=='none');
  const label=hinge?.label??fixing?.label??runner?.label;
  if(!label)return;
  // Product families are names, not drilling templates. Never guess pilot
  // diameters/depths or connector-specific pockets from the fixing size.
  const kind:MachiningKind=hinge||fixing&&['screw','pin','dowel','cam','rafix','bolt'].includes(fixing.kind)?'circle':'mark';
  setCategory(hinge?'Hinges':fixing?.family==='Shelf supports'||fixing?.kind==='bracket'?'Shelf supports':fixing?.kind==='screw'?'Screws':'Other');setName(label);
  onApply(blank(kind,label),id,true);
 }
 return <div className="dj-dissect-presets">
  <label>Feature or fixing<select value={choice} onChange={e=>choose(e.target.value)}>
   <option value="">Choose type or saved template</option>
   {choice==='existing'&&<option value="existing">Selected feature</option>}
   {selected&&!items.some(p=>p.id===selected)&&<option value={choice}>Loaded template</option>}
   {groups.filter(c=>items.some(p=>p.category===c)).map(c=><optgroup key={'preset-'+c} label={'Saved · '+c}>{items.filter(p=>p.category===c).map(p=><option key={p.id} value={'preset:'+p.id}>{p.name}</option>)}</optgroup>)}
   <optgroup label="Custom machining">{basic.map(b=><option key={b.id} value={b.id}>{b.label}</option>)}</optgroup>
   <optgroup label="Hinges">{hingeTypes.filter(h=>h.id!=='none').map(h=><option key={h.id} value={'hinge:'+h.id}>{h.label}</option>)}</optgroup>
   {families.map(f=><optgroup key={f} label={f}>{fixingCatalog.filter(x=>x.family===f).map(x=><option key={x.id} value={'fixing:'+x.id}>{x.label}</option>)}</optgroup>)}
   <optgroup label="Drawer runners">{runnerTypes.filter(r=>r.id!=='none').map(r=><option key={r.id} value={'runner:'+r.id}>{r.label}</option>)}</optgroup>
  </select></label>
  <details className="dj-dissect-details"><summary>Save / manage templates</summary>
   <div className="dj-quick-fields">
    <label>Category<select value={category} onChange={e=>setCategory(e.target.value)}>{groups.map(c=><option key={c}>{c}</option>)}<option value="__new">New category…</option></select></label>
    {category==='__new'&&<label>New category<input value={custom} onChange={e=>setCustom(e.target.value)} maxLength={60}/></label>}
    <label>Template name<input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Double socket box" maxLength={60}/></label>
    <div className="dj-reference-actions"><button type="button" disabled={busy||!account||!choice} onClick={save}>Save template</button>{selected&&<button type="button" disabled={busy} onClick={async()=>{if(window.confirm('Delete this saved template?')&&await persist(library().filter(p=>p.id!==selected)))onApply(values,'existing',false);}}>Delete template</button>}</div>
    <small>Templates store the shape, size and depth, not the location or face.</small>
   </div>
  </details>
  {message&&<small role="status">{message}</small>}
 </div>;
}

'use client';
import {useEffect,useState} from 'react';
import {emptyPrinterProfiles,newPrinterProfile,parsePrinterProfiles,validatePrinterProfile,printerConnections,printerFirmware,PRINTER_PROFILE_KEY,type PrinterProfile,type PrinterProfileStore} from '../../../lib/freeBuildPrinterProfiles';
import type {Vec3} from '../../../lib/freeBuild';

export default function PrinterProfiles({onSelect}:{onSelect:(profile:PrinterProfile|undefined)=>void}){
 const [store,setStore]=useState<PrinterProfileStore>(emptyPrinterProfiles);
 const [draft,setDraft]=useState<PrinterProfile|null>(null);
 const [ready,setReady]=useState(false),[message,setMessage]=useState('');
 const selected=store.profiles.find(p=>p.id===store.selectedId);
 useEffect(()=>{
  try{const saved=parsePrinterProfiles(localStorage.getItem(PRINTER_PROFILE_KEY));setStore(saved);onSelect(saved.profiles.find(p=>p.id===saved.selectedId));setReady(true);}
  catch{setMessage('Saved printer profiles could not be loaded. Existing data has not been overwritten.');}
 },[onSelect]);
 function persist(next:PrinterProfileStore){
  try{localStorage.setItem(PRINTER_PROFILE_KEY,JSON.stringify(next));setStore(next);onSelect(next.profiles.find(p=>p.id===next.selectedId));return true;}
  catch{setMessage('Could not save your printer settings on this device.');return false;}
 }
 function update(changes:Partial<PrinterProfile>){setDraft(p=>p?{...p,...changes}:null);setMessage('');}
 function save(){
  if(!draft)return;const error=validatePrinterProfile(draft);if(error){setMessage(error);return;}
  const p={...draft,name:draft.name.trim(),manufacturer:draft.manufacturer.trim(),model:draft.model.trim(),serialBaud:draft.connection==='usbSerial'?draft.serialBaud:null};
  const profiles=store.profiles.some(x=>x.id===p.id)?store.profiles.map(x=>x.id===p.id?p:x):[...store.profiles,p];
  if(profiles.length>100){setMessage('Maximum 100 saved printer profiles.');return;}
  if(persist({version:1,selectedId:p.id,profiles})){setDraft(null);setMessage('Printer profile saved on this device.');}
 }
 return <div className="fb-insert">
  <h3>Printer profiles</h3>
  <div className="fb-two">
   <label>Active printer<select disabled={!ready||!!draft} value={store.selectedId} onChange={e=>{if(persist({...store,selectedId:e.target.value}))setMessage('');}}><option value="">No printer selected</option>{store.profiles.map(p=><option key={p.id} value={p.id}>{p.name} · {p.manufacturer} {p.model}</option>)}</select></label>
   <button type="button" disabled={!ready||!!draft||store.profiles.length>=100} onClick={()=>{setDraft(newPrinterProfile(crypto.randomUUID()));setMessage('');}}>+ Add custom printer</button>
  </div>
  {selected&&!draft&&<><small>{selected.bed.join(' × ')} mm (X/Y/Z) · {selected.nozzle} mm nozzle · {printerConnections[selected.connection]}</small><div className="fb-two"><button type="button" disabled={!ready} onClick={()=>{setDraft({...selected,bed:[...selected.bed]});setMessage('');}}>Edit printer</button><button type="button" disabled={!ready} onClick={()=>{if(window.confirm('Remove this saved printer profile?')&&persist({...store,selectedId:'',profiles:store.profiles.filter(p=>p.id!==selected.id)}))setMessage('Printer removed.');}}>Remove printer</button></div></>}
  {draft&&<div className="fb-insert">
   <h3>{store.profiles.some(p=>p.id===draft.id)?'Edit printer':'Custom FDM printer'}</h3>
   <label>Profile name<input maxLength={100} value={draft.name} onChange={e=>update({name:e.target.value})} placeholder="Workshop printer"/></label>
   <div className="fb-two">{(['manufacturer','model'] as const).map(k=><label key={k}>{k==='manufacturer'?'Manufacturer':'Model'}<input maxLength={100} value={draft[k]} onChange={e=>update({[k]:e.target.value})}/></label>)}</div>
   <small>Enter the manufacturer’s usable rectangular build volume, not the physical machine size.</small>
   <div className="fb-three">{draft.bed.map((n,i)=><label key={i}>{['X width','Y depth','Z height'][i]} (mm)<input type="number" step=".1" min=".1" max="10000" value={n||''} onChange={e=>update({bed:draft.bed.map((x,j)=>j===i?Number(e.target.value):x) as Vec3})}/></label>)}</div>
   <div className="fb-two"><label>Nozzle (mm)<input type="number" step=".01" min=".01" max="10" value={draft.nozzle||''} onChange={e=>update({nozzle:Number(e.target.value)})} placeholder="0.4"/></label><label>Filament (mm)<input type="number" step=".01" min=".01" max="10" value={draft.filament||''} onChange={e=>update({filament:Number(e.target.value)})} placeholder="1.75"/></label></div>
   <div className="fb-two"><label>Bed origin<select value={draft.origin} onChange={e=>update({origin:e.target.value as PrinterProfile['origin']})}><option value="frontLeft">Front left</option><option value="center">Centre</option></select></label><label>Firmware<select value={draft.firmware} onChange={e=>update({firmware:e.target.value as PrinterProfile['firmware']})}>{Object.entries(printerFirmware).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label></div>
   <label>Connection method<select value={draft.connection} onChange={e=>update({connection:e.target.value as PrinterProfile['connection']})}>{Object.entries(printerConnections).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
   {draft.connection==='usbSerial'&&<label>Serial baud rate (if known)<input type="number" min="1" step="1" value={draft.serialBaud??''} onChange={e=>update({serialBaud:e.target.value?Number(e.target.value):null})}/></label>}
   <div className="fb-two"><button type="button" className="fb-primary" onClick={save}>Save printer</button><button type="button" onClick={()=>{setDraft(null);setMessage('');}}>Cancel</button></div>
  </div>}
  {message&&<small role="status">{message}</small>}
  <small>Profiles are stored locally. Saving a profile does not connect to a printer; hardware compatibility and slicing still require verification.</small>
 </div>;
}

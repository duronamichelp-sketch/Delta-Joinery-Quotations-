'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {useDeltaAccount} from '../../CloudSync';
import {useStaffTranslation} from '../../staffLanguage';
import {assemblySnapshot,assemblyShareUrl,type AssemblyShareMeta} from '../../../lib/assemblyShares';
import {assemblyQrMatrix} from '../../../lib/assemblyQr';
import type {ReferenceDesign} from '../../../lib/quickDrawings';
export default function AssemblyShare({project,onBack}:{project:{id:string;name:string;reference:ReferenceDesign;roomOnly:boolean};onBack:()=>void}){
 const account=useDeltaAccount(),tr=useStaffTranslation();
 const [recipient,setRecipient]=useState(''),[shares,setShares]=useState<AssemblyShareMeta[]>([]),[selected,setSelected]=useState<AssemblyShareMeta|null>(null);
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const qr=useRef<SVGSVGElement>(null);
 useEffect(()=>{let active=true;if(account)account.listAssemblyShares(project.id).then(rows=>{if(active)setShares(rows);}).catch(e=>{if(active)setNotice(e instanceof Error?e.message:'Could not load shares.');});return()=>{active=false;};},[project.id,account?.email]);
 const link=selected?assemblyShareUrl(selected.id):'';
 const matrix=useMemo(()=>link?assemblyQrMatrix(link):null,[link]);
 const d=matrix?.flatMap((row,y)=>row.map((dark,x)=>dark?'M'+x+' '+y+'h1v1h-1z':'')).join('')??'';
 async function create(){
  if(!account||busy)return;setBusy(true);setNotice('');
  try{const row=await account.createAssemblyShare(project.id,recipient,assemblySnapshot(project.name,project.reference,project.roomOnly));setShares(rows=>[row,...rows]);setSelected(row);setNotice(tr('Read-only assembly link created.'));}
  catch(e){setNotice(e instanceof Error?e.message:'Unable to create assembly link.');}finally{setBusy(false);}
 }
 async function revoke(row:AssemblyShareMeta){
  if(!account||busy||!window.confirm(tr('Revoke access to this assembly snapshot?')))return;setBusy(true);
  try{await account.revokeAssemblyShare(row.id);setShares(rows=>rows.filter(r=>r.id!==row.id));if(selected?.id===row.id)setSelected(null);setNotice(tr('Assembly link revoked.'));}
  catch(e){setNotice(e instanceof Error?e.message:'Unable to revoke link.');}finally{setBusy(false);}
 }
 function printQr(){
  if(!qr.current||!selected)return;
  const w=window.open('','_blank');if(!w){setNotice(tr('Allow pop-ups to print the QR code.'));return;}
  const doc=w.document;doc.title='Delta Joinery assembly';const style=doc.createElement('style');style.textContent='body{font:14pt Arial,sans-serif;text-align:center;padding:20mm;color:#111}svg{width:65mm;height:65mm}p{overflow-wrap:anywhere;font-size:10pt}';doc.head.append(style);
  const title=doc.createElement('h2');title.textContent=project.name;doc.body.append(title);
  const note=doc.createElement('p');note.textContent='Read-only assembly • '+selected.recipient_email+' • '+new Date(selected.expires_at).toLocaleDateString();doc.body.append(note);
  doc.body.append(doc.importNode(qr.current,true));const text=doc.createElement('p');text.textContent=link;doc.body.append(text);w.focus();w.print();
 }
 return <div className="dj-quick-fields">
  <button type="button" onClick={onBack}>{tr('Back to saved projects')}</button>
  <strong>{project.name}</strong><p>{tr('Share a fixed, read-only snapshot with an installer. They must sign in using the email entered below. Links expire after 30 days and can be revoked.')}</p>
  <form className="dj-quick-fields" onSubmit={e=>{e.preventDefault();void create();}}>
   <label>{tr('Installer account email')}<input type="email" required maxLength={254} value={recipient} onChange={e=>setRecipient(e.target.value)} placeholder="installer@example.com"/></label>
   <button type="submit" disabled={!account||busy||!recipient.trim()}>{tr('Create assembly QR')}</button>
  </form>
  {selected&&matrix&&<section className="dj-assembly-qr" aria-label="Assembly QR code">
   <svg ref={qr} viewBox="-4 -4 57 57" width="220" height="220" role="img" aria-label="Scan to open the read-only assembly" shapeRendering="crispEdges"><rect x="-4" y="-4" width="57" height="57" fill="#fff"/><path d={d} fill="#000"/></svg>
   <label>{tr('Read-only link')}<input readOnly value={link} onFocus={e=>e.currentTarget.select()}/></label>
   <div className="dj-reference-actions"><button type="button" onClick={()=>{navigator.clipboard.writeText(link).then(()=>setNotice(tr('Link copied.'))).catch(()=>setNotice(tr('Select and copy the link above.')));}}>{tr('Copy link')}</button><button type="button" onClick={printQr}>{tr('Print QR')}</button><a href={link} target="_blank" rel="noopener noreferrer">{tr('Open assembly')}</a></div>
  </section>}
  {shares.length>0&&<div className="dj-quick-fields"><strong>{tr('Existing assembly links')}</strong>{shares.map(row=><div key={row.id} className="dj-reference-actions"><span>{row.recipient_email} · {new Date(row.expires_at).toLocaleDateString()}</span><button type="button" disabled={new Date(row.expires_at).getTime()<=Date.now()} onClick={()=>setSelected(row)}>{tr('Show QR')}</button><button type="button" disabled={busy} onClick={()=>void revoke(row)}>{tr('Revoke')}</button></div>)}</div>}
  {notice&&<p role="status">{notice}</p>}
 </div>;
}

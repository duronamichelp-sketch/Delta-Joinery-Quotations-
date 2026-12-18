'use client';
import {useEffect,useState} from 'react';
import {useDeltaAccount} from '../../CloudSync';
import type {StickerShare} from '../../../lib/stickerAssembly';
export default function StickerLinkManager({onBack}:{onBack:()=>void}){
 const account=useDeltaAccount(),[rows,setRows]=useState<StickerShare[]>([]),[notice,setNotice]=useState('Loading sticker links…'),[busy,setBusy]=useState(false);
 useEffect(()=>{let active=true;if(account)account.listStickerShares().then(r=>{if(active){setRows(r);setNotice(r.length?'':'No sticker links yet.');}}).catch(e=>{if(active)setNotice(e instanceof Error?e.message:'Could not load links.');});return()=>{active=false;};},[account?.email]);
 async function revoke(row:StickerShare){
  if(!account||busy||!window.confirm('Disable every sticker QR printed for this assembly at this time?'))return;
  setBusy(true);try{await account.revokeStickerShare(row.id);setRows(r=>r.filter(x=>x.id!==row.id));setNotice('Sticker links revoked.');}catch(e){setNotice(e instanceof Error?e.message:'Unable to revoke sticker links.');}finally{setBusy(false);}
 }
 return <div className="dj-quick-fields"><button type="button" onClick={onBack}>Back to saved projects</button><p>Anyone with a sticker QR can view that assembly snapshot. Links remain active until revoked.</p>{rows.map(row=><div key={row.id} className="dj-reference-actions"><span>{row.project} · Assembly {row.assembly_ref} · {new Date(row.created_at).toLocaleString()}</span><button type="button" disabled={busy} onClick={()=>void revoke(row)}>Revoke</button></div>)}{notice&&<p role="status">{notice}</p>}</div>;
}

'use client';
import {useEffect,useMemo,useState} from 'react';
import dynamic from 'next/dynamic';
import {createClient} from '@supabase/supabase-js';
import type {StickerAssemblySnapshot} from '../../../lib/stickerAssembly';
import {stickerPathPattern} from '../../../lib/stickerRoutes';
import './quick-drawings.css';
const Workspace=dynamic(()=>import('./Workspace3D'),{ssr:false,loading:()=> <p role="status">Opening 3D model…</p>});
const noop=()=>{},reject=()=>false;
export default function StickerViewer({id,reference}:{id:string;reference:string}){
 const [snapshot,setSnapshot]=useState<StickerAssemblySnapshot|null>(null),[status,setStatus]=useState('Loading piece…'),[showFixings,setShowFixings]=useState(true);
 useEffect(()=>{
  let active=true;setSnapshot(null);
  if(!stickerPathPattern.test('/piece/'+id+'/'+reference)){setStatus('Invalid sticker QR.');return;}
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;if(!url||!key){setStatus('Model service is unavailable.');return;}
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  const load=async()=>{try{
   const {data,error}=await client.rpc('dj_read_sticker_assembly',{sticker_token:id});
   if(!active)return;
   const row=data as StickerAssemblySnapshot|null;
   if(error||!row||row.version!==1||!Array.isArray(row.pieces)||!row.plan?.items?.length||!row.pieces.some(p=>p.ref===reference)){setSnapshot(null);setStatus('This sticker QR is unavailable, revoked or invalid.');return;}
   setSnapshot(prev=>prev??row);setStatus('');
  }catch{if(active){setSnapshot(null);setStatus('Unable to open the model. Check your connection and scan again.');}}};
  void load();const timer=window.setInterval(()=>void load(),30000);window.addEventListener('focus',load);
  return()=>{active=false;window.clearInterval(timer);window.removeEventListener('focus',load);};
 },[id,reference]);
 const piece=snapshot?.pieces.find(p=>p.ref===reference);
 const focus=useMemo(()=>piece?{unitIndex:piece.unitIndex,panelKey:piece.panelKey}:undefined,[piece]);
 return <main className="dj-assembly-viewer dj-sticker-viewer">
  <header className="dj-assembly-header"><div><small>DELTA JOINERY · WORKSHOP PIECE</small><h1>{snapshot?.project??'Piece location'}</h1></div>{piece&&<strong style={{fontSize:26,color:'#ff9c32'}}>{piece.ref}</strong>}</header>
  {status&&<p role="status">{status}</p>}
  {snapshot&&piece&&focus&&<>
   <div><h2 style={{fontSize:20,margin:'0 0 6px'}}>{piece.name}</h2><p style={{margin:0}}>{piece.length} × {piece.width} × {piece.thickness} mm · Assembly {snapshot.assembly}{snapshot.plan.items.length>1?' · '+piece.unitLabel:''}</p>{piece.position&&<p style={{margin:'6px 0 0',fontWeight:600}}>{piece.position}</p>}</div>
   <div className="dj-reference-actions dj-assembly-mode"><button type="button" aria-pressed={showFixings} onClick={()=>setShowFixings(v=>!v)}>{showFixings?'Hide fixings':'Show fixings'}</button><small><span style={{color:'#ff9c32'}}>Orange: this piece</span>{showFixings&&<> · <span style={{color:'#ffd762'}}>Yellow: its fixings</span></>} · Drag to rotate, pinch to zoom.</small></div>
   <Workspace toolbarHost={null} onToggleLock={noop} onOpenLegs={noop} onToggleMovingPart={noop} onOpenMovingFittings={noop} onDissect={noop} onDeleteObject={noop}
    plan={snapshot.plan} activeUnit={-1} draft={null} showDoors transparentWalls={false} showFixings={showFixings} fixingFocus="all" fixingsAllUnits showUnitAxes={false} onToggleUnitAxes={noop} editable={false} assemblyView="xray" pieceFocus={focus}
    onSelect={noop} onMove={noop} onRotate={noop} onEditDimensions={reject} onFlip={noop} onElevate={noop} onPlaceOnTop={noop} onUpsideDown={noop} onPlace={noop} onPlaceBeside={noop}
    fallback={<p>This device does not support interactive WebGL 3D.</p>} measurements={[]} onAddMeasurement={noop} onDeleteMeasurement={noop} onResize={noop} onRadius={reject}/>
   <p style={{fontSize:12,margin:0}}>Read-only model as printed. Confirm current workshop dimensions and hardware before assembly.</p>
  </>}
 </main>;
}

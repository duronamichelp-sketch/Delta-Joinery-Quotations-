'use client';
import {useEffect,useMemo,useState} from 'react';
import dynamic from 'next/dynamic';
import {usePathname} from 'next/navigation';
import {useDeltaAccount} from '../../CloudSync';
import {useStaffTranslation} from '../../staffLanguage';
import {isTeamRoute,teamHref} from '../../../lib/workspaceRoutes';
import {floorPlan} from '../../../lib/quickDrawings';
import type {AssemblyShareRecord} from '../../../lib/assemblyShares';
import type {AssemblyView} from './assemblyView';
import './quick-drawings.css';
const Workspace=dynamic(()=>import('./Workspace3D'),{ssr:false,loading:()=> <p role="status">Opening assembly model…</p>});
const noop=()=>{},reject=()=>false;
export default function AssemblyViewer({shareId}:{shareId:string}){
 const account=useDeltaAccount(),tr=useStaffTranslation(),path=usePathname();
 const [row,setRow]=useState<AssemblyShareRecord|null>(null),[status,setStatus]=useState('Loading read-only assembly…'),[mode,setMode]=useState<AssemblyView>('normal');
 const [loadedFor,setLoadedFor]=useState('');
 useEffect(()=>{
  let active=true;setRow(null);setLoadedFor('');setStatus('Loading read-only assembly…');
  if(!account){setStatus('Sign in with the installer account to view this assembly.');return;}
  const load=async()=>{try{const result=await account.loadAssemblyShare(shareId);if(active){setRow(prev=>prev?.id===result?.id&&prev?.expires_at===result?.expires_at?prev:result);setLoadedFor(account.email);setStatus(result?'':'This assembly link is unavailable, expired, revoked or addressed to another account.');}}catch(e){if(active){setRow(null);setLoadedFor('');setStatus(e instanceof Error?e.message:'Unable to load assembly.');}}};
  void load();const timer=window.setInterval(()=>void load(),30000);
  const focus=()=>void load();window.addEventListener('focus',focus);
  return()=>{active=false;window.clearInterval(timer);window.removeEventListener('focus',focus);};
 },[shareId,account?.email]);
 const snapshot=loadedFor===account?.email?row?.drawing:undefined;
 const plan=useMemo(()=>{if(!snapshot||snapshot.version!==1)return null;try{const p=floorPlan(snapshot.reference);return p&&snapshot.roomOnly?{...p,items:[],fillers:[],collisions:[],runs:[],minX:0,maxX:0,minZ:0,maxZ:0,width:0,depth:0}:p;}catch{return null;}},[snapshot]);
 return <main className="dj-assembly-viewer">
  <header className="dj-assembly-header"><div><small>{tr('DELTA JOINERY · READ-ONLY ASSEMBLY')}</small><h1>{snapshot?.name??tr('Assembly viewer')}</h1></div><a href={isTeamRoute(path)?teamHref('/tools/quick-drawings'):'/tools/quick-drawings'}>{tr('Back to workstation')}</a></header>
  {status&&<p role="status">{tr(status)}</p>}
  {snapshot&&plan?<><div className="dj-reference-actions dj-assembly-mode" role="group" aria-label="Assembly view">
   {([['normal','Standard'],['xray','X-ray'],['exploded','Exploded']] as const).map(([v,label])=><button key={v} type="button" aria-pressed={mode===v} onClick={()=>setMode(v)}>{tr(label)}</button>)}
   <small>{mode==='exploded'?tr('Arrows point from separated components to their installed positions.'):mode==='xray'?tr('Internal panels and fixing locations.'):tr('Rotate, pan or zoom to inspect the assembled job.')}</small></div>
   <Workspace toolbarHost={null} onToggleLock={noop} onOpenLegs={noop} onToggleMovingPart={noop} onOpenMovingFittings={noop} onDissect={noop} onDeleteObject={noop}
    room={mode==='exploded'?undefined:snapshot.reference.room} plan={plan} activeUnit={-1} draft={null} showDoors transparentWalls={false} showFixings={mode==='xray'} fixingFocus="all" fixingsAllUnits showUnitAxes={false} onToggleUnitAxes={noop} editable={false} assemblyView={mode}
    onSelect={noop} onMove={noop} onRotate={noop} onEditDimensions={reject} onFlip={noop} onElevate={noop} onPlaceOnTop={noop} onUpsideDown={noop} onPlace={noop} onPlaceBeside={noop}
    fallback={<p>{tr('This device does not support interactive WebGL 3D.')}</p>} measurements={[]} onAddMeasurement={noop} onDeleteMeasurement={noop} onResize={noop} onRadius={reject}/>
   <p>{tr('Read-only snapshot. Assembly directions are visual guidance; confirm the workshop drawing, fixings and site measurements before installation.')}</p>
  </>:!status&&<p role="alert">{tr('This saved drawing is invalid or cannot be displayed.')}</p>}
 </main>;
}

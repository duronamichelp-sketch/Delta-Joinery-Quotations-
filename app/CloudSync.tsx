'use client';
import {createContext,useContext,useEffect,useRef,useState} from 'react';
import {createClient, type SupabaseClient} from '@supabase/supabase-js';
import DesktopWelcome from './DesktopWelcome';
import {StaffLanguageContext} from './staffLanguage';
import {usePathname,useRouter} from 'next/navigation';
import {isTeamRoute,teamHref,TEAM_HOME} from '../lib/workspaceRoutes';
import {stickerPathPattern} from '../lib/stickerRoutes';
import type {StickerAssemblySnapshot,StickerShare} from '../lib/stickerAssembly';
import type {AssemblySnapshot,AssemblyShareMeta,AssemblyShareRecord} from '../lib/assemblyShares';
const KEYS=['dj_joinery_drawings','dj_cutting_projects','dj_machining_presets'];
const STAFF_TOOL_KEYS=KEYS;
const STAFF_KEYS=KEYS;
const isToolPath=(path:string)=>path==='/hours'||path==='/tools'||path.startsWith('/tools/');
type Profile={id:string;email?:string;canAccessQuotations:boolean;showWelcome:boolean};
export const DeltaAccountContext=createContext<{email:string;message:string;signOut:()=>void;loadHours:()=>Promise<Record<string,unknown>|null>;saveHours:(hours:Record<string,unknown>)=>Promise<void>;saveTool:(key:'dj_tool_addresses'|'dj_cutting_projects'|'dj_joinery_drawings'|'dj_machining_presets'|'dj_skoda_installations'|'dj_quotation_tasks'|'dj_saved_quotes'|'dj_bulk_quotes'|'dj_quote'|'dj_van_inspections'|'dj_material_collections'|'dj_accepted_jobs',payload:unknown)=>Promise<void>;uploadQuotationImages:(quotationId:string,files:File[])=>Promise<{path:string;name:string}[]>;removeQuotationImages:(paths:string[])=>Promise<void>;getQuotationImageUrl:(path:string)=>Promise<string>;createAssemblyShare:(drawingId:string,email:string,drawing:AssemblySnapshot)=>Promise<AssemblyShareMeta>;listAssemblyShares:(drawingId:string)=>Promise<AssemblyShareMeta[]>;loadAssemblyShare:(id:string)=>Promise<AssemblyShareRecord|null>;revokeAssemblyShare:(id:string)=>Promise<void>;createStickerShares:(drawingId:string,snapshots:StickerAssemblySnapshot[])=>Promise<StickerShare[]>;listStickerShares:()=>Promise<StickerShare[]>;revokeStickerShare:(id:string)=>Promise<void>}|null>(null);
export const useDeltaAccount=()=>useContext(DeltaAccountContext);
export default function CloudSync({children}:{children:React.ReactNode}){
 const path=usePathname()||'/';
 // Only the exact tokenized, read-only sticker route bypasses the account gate.
 return stickerPathPattern.test(path)?<>{children}</>:<AuthenticatedCloudSync>{children}</AuthenticatedCloudSync>;
}
function AuthenticatedCloudSync({children}:{children:React.ReactNode}){
 const path=usePathname()||'/';
 const router=useRouter();
 const team=isTeamRoute(path);
 const [checking,setChecking]=useState(true);const [client,setClient]=useState<SupabaseClient|null>(null),[person,setPerson]=useState<Profile|null>(null),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[message,setMessage]=useState('');
 const [desktop,setDesktop]=useState(false);
 const [language,setLanguage]=useState<'en'|'ro'|'ru'|null>(null);
 const [languageAccount,setLanguageAccount]=useState('');
 useEffect(()=>{
  if(!person){setLanguage(null);setLanguageAccount('');return}
  if(person.canAccessQuotations){setLanguage('en');setLanguageAccount(person.id);return}
  const saved=localStorage.getItem('dj_staff_language:'+person.id);
  setLanguage(saved==='en'||saved==='ro'||saved==='ru'?saved:null);
  setLanguageAccount(person.id);
 },[person]);
 useEffect(()=>{
  document.documentElement.lang=person&&!person.canAccessQuotations&&languageAccount===person.id&&language?language:'en';
  return ()=>{document.documentElement.lang='en'};
 },[person,language,languageAccount]);
 function chooseLanguage(value:'en'|'ro'|'ru'){
  if(!person||person.canAccessQuotations)return;
  localStorage.setItem('dj_staff_language:'+person.id,value);
  setLanguage(value);
 }

 useEffect(()=>{
  const media=window.matchMedia('(min-width: 900px)');
  const update=()=>setDesktop(media.matches);
  update();
  media.addEventListener('change',update);
  return ()=>media.removeEventListener('change',update);
 },[]);

 const personRef=useRef<Profile|null>(null),clientRef=useRef<SupabaseClient|null>(null),pause=useRef(false),pending=useRef<Record<string,ReturnType<typeof setTimeout>>>({});
 useEffect(()=>{
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if(!url||!key){setMessage('Cloud connection is not configured');setChecking(false);return}
  const supabase=createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true}});
  clientRef.current=supabase;setClient(supabase);
  const setUser=(p:Profile|null)=>{personRef.current=p;setPerson(p)};
  const clearAccount=()=>{
   setUser(null);
   pause.current=false;
   Object.values(pending.current).forEach(clearTimeout);
   pending.current={};
   for(const k of KEYS)localStorage.removeItem(k);
  };
  const pull=async(user:Profile,rows:{data_key:string;payload:unknown}[],isCurrent:()=>boolean)=>{
   const userId=user.id;
   const keys=user.canAccessQuotations?KEYS:STAFF_KEYS;
   pause.current=true;
   try{
    // Migrate cutting lists saved with older, per-project local keys.
    try{
     const oldNames=JSON.parse(localStorage.getItem('dj_cutting_list_names')||'[]') as string[];
     const current=JSON.parse(localStorage.getItem('dj_cutting_projects')||'{}') as Record<string,unknown>;
     let changed=false;
     for(const name of oldNames){if(typeof name!=='string'||current[name])continue;const raw=localStorage.getItem('dj_cutting_list_'+name);if(raw){current[name]=JSON.parse(raw);changed=true}}
     if(changed)localStorage.setItem('dj_cutting_projects',JSON.stringify(current));
    }catch{}
    const remote=new Map(rows.map(x=>[x.data_key,x.payload]));
    const upload:{user_id:string;data_key:string;payload:unknown}[]=[];
    for(const k of keys){
     if(!isCurrent())return;
     if(remote.has(k)){
      let payload=remote.get(k);
      // A previously offline desktop may hold addresses that never reached the cloud.
      // Merge by stable ID before displaying the cloud data, without losing either copy.
      if(k==='dj_tool_addresses'){
       const localText=localStorage.getItem(k);
       const localValue=localText?JSON.parse(localText):[];
       const cloudValue=Array.isArray(payload)?payload:[];
       if(Array.isArray(localValue)&&localValue.length){
        const merged=new Map<string,unknown>();
        for(const x of cloudValue){if(x&&typeof x==='object'&&typeof x.id==='string')merged.set(x.id,x)}
        for(const x of localValue){if(x&&typeof x==='object'&&typeof x.id==='string'&&!merged.has(x.id))merged.set(x.id,x)}
        if(merged.size>cloudValue.length){
         payload=Array.from(merged.values());
         upload.push({user_id:userId,data_key:k,payload});
        }
       }
      }
      const incoming=JSON.stringify(payload);
      if(localStorage.getItem(k)!==incoming){localStorage.setItem(k,incoming);window.dispatchEvent(new CustomEvent('dj-cloud-received',{detail:k}))}
     }else{
      const local=localStorage.getItem(k);
      if(local!==null)upload.push({user_id:userId,data_key:k,payload:JSON.parse(local)});
     }
    }
    if(upload.length&&isCurrent()){
     const {error}=await supabase.from('joinery_data').upsert(upload,{onConflict:'user_id,data_key'});
     if(error)throw error;
    }
    if(isCurrent())setMessage('Cloud sync connected');
   }catch(e){if(isCurrent())setMessage('Could not load cloud data: '+(e instanceof Error?e.message:'Unknown error'))}
   finally{if(isCurrent())pause.current=false}
  };
  // Check authorization and hydrate storage before rendering private pages.
  let initialised=false;
  let generation=0;
  let activatingUser:string|undefined;
  const activate=async(u:{id:string;email?:string})=>{
   if(personRef.current?.id===u.id||activatingUser===u.id)return;
   if(personRef.current)clearAccount();
   activatingUser=u.id;
   const attempt=++generation;
   const isCurrent=()=>attempt===generation;
   try{
    // Row-level security filters the data read while the account role is checked.
    const [role,records]=await Promise.all([
     supabase.rpc('can_access_delta_quotations'),
     supabase.from('joinery_data').select('data_key,payload').eq('user_id',u.id).in('data_key',KEYS),
    ]);
    if(!isCurrent())return;
    if(role.error||typeof role.data!=='boolean')throw role.error||new Error('Invalid workspace role');
    const profile={
     id:u.id,
     email:u.email,
     canAccessQuotations:role.data,
     showWelcome:!initialised&&!isTeamRoute(window.location.pathname),
    };
    if(records.error)setMessage('Could not load cloud data: '+records.error.message);
    else await pull(profile,records.data||[],isCurrent);
    if(isCurrent())setUser(profile);
   }catch{
    if(isCurrent())setMessage('Could not verify workspace access. Try signing in again.');
   }finally{
    if(isCurrent())activatingUser=undefined;
   }
  };
  supabase.auth.getUser().then(async({data})=>{
   if(data.user)await activate(data.user);
  }).catch(e=>setMessage('Sign-in check failed: '+String(e))).finally(()=>{initialised=true;setChecking(false)});
  const {data:listener}=supabase.auth.onAuthStateChange((event,session)=>{
   const u=session?.user;
   if(event==='SIGNED_IN'&&u&&initialised){
    const attempt=generation;
    window.setTimeout(()=>{if(attempt===generation)void activate(u)},0);
   }else if(event==='SIGNED_OUT'){
    generation++;
    activatingUser=undefined;
    clearAccount();
   }
  });
  const original=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k:string,v:string){original.call(this,k,v);if(this===localStorage&&KEYS.includes(k))window.dispatchEvent(new CustomEvent('dj-cloud-change',{detail:k}))};
  const save=(event:Event)=>{
   const k=(event as CustomEvent<string>).detail;const user=personRef.current,sb=clientRef.current;
   if(!user||!sb||pause.current||(!user.canAccessQuotations&&!STAFF_KEYS.includes(k)))return;
   if(pending.current[k])clearTimeout(pending.current[k]);
   pending.current[k]=setTimeout(async()=>{
    const val=localStorage.getItem(k);
    if(val===null){delete pending.current[k];return}
    try{const {error}=await sb.from('joinery_data').upsert({user_id:user.id,data_key:k,payload:JSON.parse(val)},{onConflict:'user_id,data_key'});if(error)throw error;setMessage('Saved to Supabase')}catch(e){setMessage('Cloud save failed: '+(e instanceof Error?e.message:'Unknown error'))}
    finally{delete pending.current[k]}
   },950);
  };
  // Keep CABTRIX projects and cutting lists in sync across signed-in devices.
  const toolsKeys=KEYS;
  const toolChannel=supabase.channel('dj-tools-sync').on('postgres_changes',{
   event:'*',schema:'public',table:'joinery_data'
  },payload=>{
   const row=payload.new as {user_id?:string;data_key?:string;payload?:unknown};
   if(!personRef.current||row.user_id!==personRef.current.id||!row.data_key||!toolsKeys.includes(row.data_key)||(!personRef.current.canAccessQuotations&&!STAFF_TOOL_KEYS.includes(row.data_key))||pending.current[row.data_key])return;
   const received=JSON.stringify(row.payload??(row.data_key==='dj_tool_addresses'||row.data_key==='dj_van_inspections'||row.data_key==='dj_material_collections'||row.data_key==='dj_accepted_jobs'?[]:{}));
   if(localStorage.getItem(row.data_key)===received)return;
   pause.current=true;
   try{localStorage.setItem(row.data_key,received)}finally{pause.current=false}
   window.dispatchEvent(new CustomEvent('dj-cloud-received',{detail:row.data_key}));
  }).subscribe();
  let refreshingTools=false;
  const refreshTools=async()=>{
   const user=personRef.current;
   if(!user||refreshingTools||pause.current)return;
   refreshingTools=true;
   try{
    const {data,error}=await supabase.from('joinery_data').select('data_key,payload').eq('user_id',user.id).in('data_key',user.canAccessQuotations?toolsKeys:STAFF_TOOL_KEYS);
    if(error)throw error;
    if(personRef.current!==user)return;
    for(const row of data||[]){
     if(pending.current[row.data_key])continue;
     const incoming=JSON.stringify(row.payload);
     if(incoming===localStorage.getItem(row.data_key))continue;
     pause.current=true;
     try{localStorage.setItem(row.data_key,incoming)}finally{pause.current=false}
     window.dispatchEvent(new CustomEvent('dj-cloud-received',{detail:row.data_key}));
    }
   }catch(e){setMessage('Tools sync unavailable: '+(e instanceof Error?e.message:'Unknown error'))}
   finally{refreshingTools=false}
  };
  const onReturn=()=>{if(document.visibilityState==='visible'){void refreshTools();}};
  const manualRefresh=(event:Event)=>{const done=(event as CustomEvent<{done?:()=>void}>).detail?.done;void Promise.allSettled([refreshTools()]).then(()=>done?.())};
  window.addEventListener('dj-pull-refresh',manualRefresh);
  window.addEventListener('focus',onReturn);
  document.addEventListener('visibilitychange',onReturn);
  const refreshTimer=window.setInterval(()=>{if(document.visibilityState==='visible'){void refreshTools();}},15000);
  window.addEventListener('dj-cloud-change',save);
  return ()=>{generation++;listener.subscription.unsubscribe();void supabase.removeChannel(toolChannel);Storage.prototype.setItem=original;window.removeEventListener('dj-cloud-change',save);window.removeEventListener('dj-pull-refresh',manualRefresh);window.removeEventListener('focus',onReturn);document.removeEventListener('visibilitychange',onReturn);window.clearInterval(refreshTimer);Object.values(pending.current).forEach(clearTimeout)};
 },[]);
 async function loadHours():Promise<Record<string,unknown>|null>{
  const sb=clientRef.current,user=personRef.current;if(!sb||!user)throw new Error('Cloud account not ready');
  const {data,error}=await sb.from('joinery_data').select('payload').eq('user_id',user.id).eq('data_key','dj_timesheets').maybeSingle();
  if(error)throw error;
  const payload=data?.payload;
  return payload&&typeof payload==='object'&&!Array.isArray(payload)?payload as Record<string,unknown>:null;
 }
 async function saveHours(hours:Record<string,unknown>){
  const sb=clientRef.current,user=personRef.current;if(!sb||!user)throw new Error('Cloud account not ready');
  const {error}=await sb.from('joinery_data').upsert({user_id:user.id,data_key:'dj_timesheets',payload:hours},{onConflict:'user_id,data_key'});
  if(error)throw error;
  pause.current=true;
  try{localStorage.setItem('dj_timesheets',JSON.stringify(hours))}finally{pause.current=false}
 }
 async function saveTool(key:'dj_tool_addresses'|'dj_cutting_projects'|'dj_joinery_drawings'|'dj_machining_presets'|'dj_skoda_installations'|'dj_quotation_tasks'|'dj_saved_quotes'|'dj_bulk_quotes'|'dj_quote'|'dj_van_inspections'|'dj_material_collections'|'dj_accepted_jobs',payload:unknown){
  const sb=clientRef.current,user=personRef.current;
  if(!sb||!user)throw new Error('Cloud account not ready');
  if(!KEYS.includes(key))throw new Error('This data is outside CABTRIX');
  const {data,error}=await sb.from('joinery_data').upsert({user_id:user.id,data_key:key,payload},{onConflict:'user_id,data_key'}).select('data_key,payload').single();
  if(error||!data){const reason=error?.message||'Cloud did not confirm the save';setMessage('Cloud save failed: '+reason);throw new Error(reason)}
  if(data.data_key!==key)throw new Error('Cloud confirmed the wrong data key');
  pause.current=true;
  try{localStorage.setItem(key,JSON.stringify(data.payload ?? payload))}finally{pause.current=false}
  window.dispatchEvent(new CustomEvent('dj-cloud-received',{detail:key}));
  setMessage('Saved to cloud');
 }
 async function createAssemblyShare(drawingId:string,email:string,drawing:AssemblySnapshot):Promise<AssemblyShareMeta>{
  const sb=clientRef.current,user=personRef.current;if(!sb||!user)throw new Error('Sign in before sharing a drawing.');
  const recipient=email.trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient))throw new Error('Enter the installer’s account email.');
  const {data,error}=await sb.from('dj_assembly_shares').insert({owner_id:user.id,drawing_id:drawingId,recipient_email:recipient,drawing}).select('id,recipient_email,created_at,expires_at').single();
  if(error||!data)throw new Error(error?.message||'The assembly share was not created.');return data as AssemblyShareMeta;
 }
 async function listAssemblyShares(drawingId:string):Promise<AssemblyShareMeta[]>{
  const sb=clientRef.current,user=personRef.current;if(!sb||!user)throw new Error('Sign in to manage assembly links.');
  const {data,error}=await sb.from('dj_assembly_shares').select('id,recipient_email,created_at,expires_at').eq('owner_id',user.id).eq('drawing_id',drawingId).order('created_at',{ascending:false});
  if(error)throw new Error(error.message);return (data??[]) as AssemblyShareMeta[];
 }
 async function loadAssemblyShare(id:string):Promise<AssemblyShareRecord|null>{
  const sb=clientRef.current,user=personRef.current;if(!sb||!user)throw new Error('Sign in to view this assembly.');
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return null;
  const {data,error}=await sb.from('dj_assembly_shares').select('id,recipient_email,created_at,expires_at,drawing').eq('id',id).gt('expires_at',new Date().toISOString()).maybeSingle();
  if(error)throw new Error(error.message);return data as AssemblyShareRecord|null;
 }
 async function revokeAssemblyShare(id:string){
  const sb=clientRef.current,user=personRef.current;if(!sb||!user)throw new Error('Sign in to revoke assembly links.');
  const {data,error}=await sb.from('dj_assembly_shares').delete().eq('id',id).eq('owner_id',user.id).select('id').maybeSingle();
  if(error||!data)throw new Error(error?.message||'The link could not be revoked.');
 }
 async function createStickerShares(drawingId:string,snapshots:StickerAssemblySnapshot[]):Promise<StickerShare[]>{
  const sb=clientRef.current,user=personRef.current;if(!sb||!user)throw new Error('Sign in before printing model QR stickers.');
  const rows=snapshots.map(snapshot=>({owner_id:user.id,drawing_id:drawingId,assembly_ref:snapshot.assembly,project:snapshot.project,snapshot}));
  const {data,error}=await sb.from('dj_sticker_assemblies').insert(rows).select('id,assembly_ref,project,created_at');
  if(error||data?.length!==rows.length)throw new Error(error?.message||'QR assembly links could not be created.');
  return data as StickerShare[];
 }
 async function listStickerShares():Promise<StickerShare[]>{
  const sb=clientRef.current,user=personRef.current;if(!sb||!user)throw new Error('Sign in to manage sticker links.');
  const {data,error}=await sb.from('dj_sticker_assemblies').select('id,assembly_ref,project,created_at').eq('owner_id',user.id).order('created_at',{ascending:false});
  if(error)throw new Error(error.message);return (data??[]) as StickerShare[];
 }
 async function revokeStickerShare(id:string){
  const sb=clientRef.current,user=personRef.current;if(!sb||!user)throw new Error('Sign in to manage sticker links.');
  const {data,error}=await sb.from('dj_sticker_assemblies').delete().eq('owner_id',user.id).eq('id',id).select('id').maybeSingle();
  if(error||!data)throw new Error(error?.message||'QR link could not be revoked.');
 }
 async function uploadQuotationImages(quotationId:string,files:File[]){
  const sb=clientRef.current,user=personRef.current;
  if(!sb||!user)throw new Error('Cloud account not ready');
  const added:{path:string;name:string}[]=[];
  const uploaded:string[]=[];
  try{
   for(const file of files){
    if(!file.type.startsWith('image/'))continue;
    const safe=file.name.replace(/[^a-zA-Z0-9._-]+/g,'-');
    const path=`${user.id}/upcoming/${quotationId}/${Date.now()}-${Math.random().toString(36).slice(2,8)}-${safe}`;
    const {error}=await sb.storage.from('quotation-site-images').upload(path,file,{cacheControl:'3600',upsert:false,contentType:file.type||undefined});
    if(error)throw error;
    uploaded.push(path);
    added.push({path,name:file.name});
   }
   return added;
  }catch(e){
   if(uploaded.length)await sb.storage.from('quotation-site-images').remove(uploaded);
   throw e;
  }
 }
 async function removeQuotationImages(paths:string[]){
  const sb=clientRef.current,user=personRef.current;
  if(!sb||!user||!paths.length)return;
  const {error}=await sb.storage.from('quotation-site-images').remove(paths);
  if(error)throw error;
 }
 async function getQuotationImageUrl(path:string){
  const sb=clientRef.current,user=personRef.current;
  if(!sb||!user)throw new Error('Cloud account not ready');
  const {data,error}=await sb.storage.from('quotation-site-images').createSignedUrl(path,60*60);
  if(error||!data?.signedUrl)throw error||new Error('Could not load image');
  return data.signedUrl;
 }
 async function login(create:boolean){
  if(!client)return;
  if(!email.trim()||password.length<6){setMessage('Enter an email and a password of at least 6 characters');return}
  setMessage('Connecting...');
  const credentials={email:email.trim(),password};
  const res=create
   ?await client.auth.signUp({
     ...credentials,
     options:{emailRedirectTo:new URL(TEAM_HOME,window.location.origin).href},
    })
   :await client.auth.signInWithPassword(credentials);
  if(res.error){setMessage(res.error.message);return}
  if(create&&!res.data.session)setMessage('Confirm your email, then sign in here.');
 }
 if(destination){
  return <main className="dj-auth-screen"><div className="dj-auth-card"><p role="status">{person?.canAccessQuotations?'Opening your CABTRIX…':'Opening CABTRIX…'}</p></div></main>;
 }
 if(person&&!person.canAccessQuotations&&(languageAccount!==person.id||!language)){
  return <main className="dj-auth-screen"><div className="dj-auth-card"><div className="dj-auth-symbol">C</div><p className="dj-auth-eyebrow">CABTRIX</p><h1>CABTRIX</h1><p>Select your language / Alegeți limba / Выберите язык</p><div style={{display:'grid',gap:12}}><button type="button" onClick={()=>chooseLanguage('en')}>English</button><button type="button" onClick={()=>chooseLanguage('ro')}>Română</button><button type="button" onClick={()=>chooseLanguage('ru')}>Русский</button></div></div></main>;
 }
 return <>{person? <DeltaAccountContext.Provider value={{email:person.email||'Signed in',message,signOut:()=>{void client?.auth.signOut()},loadHours,saveHours,saveTool,uploadQuotationImages,removeQuotationImages,getQuotationImageUrl,createAssemblyShare,listAssemblyShares,loadAssemblyShare,revokeAssemblyShare,createStickerShares,listStickerShares,revokeStickerShare}}><StaffLanguageContext.Provider value={person.canAccessQuotations?'en':language||'en'}>{children}</StaffLanguageContext.Provider>{!person.canAccessQuotations&&<div style={{padding:12,textAlign:'center'}}><label>{language==='ro'?'Limba':language==='ru'?'Язык':'Language'} <select aria-label="Language / Limba / Язык" value={language||'en'} onChange={e=>chooseLanguage(e.target.value as 'en'|'ro'|'ru')}><option value="en">English</option><option value="ro">Română</option><option value="ru">Русский</option></select></label></div>}</DeltaAccountContext.Provider>:<main className="dj-auth-screen"><div className="dj-auth-card"><div className="dj-auth-symbol">C</div><p className="dj-auth-eyebrow">CABTRIX</p><h1>CABTRIX</h1><p>{team?'Sign in to access your CABTRIX projects.':'Sign in to access your CABTRIX drawings and saved projects.'}</p>{checking?<p>Checking your account...</p>:<><form onSubmit={e=>{e.preventDefault();void login(false)}}><label>Business email<input type="email" required autoComplete="email" placeholder="you@yourbusiness.com" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" required minLength={6} autoComplete="current-password" placeholder="Enter password" value={password} onChange={e=>setPassword(e.target.value)}/></label><button type="submit">Sign in</button></form>{path!=='/office'&&<button type="button" className="dj-auth-register" onClick={()=>void login(true)}>First time here? Create account</button>}<p role="status" className="dj-auth-message">{message}</p></>}</div></main>}</>;
}
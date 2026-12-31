'use client';
import {useCallback,useEffect,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {useStaffTranslation} from '../../staffLanguage';
import type {ReferenceDesign} from '../../../lib/quickDrawings';
type ProjectSummary={id:string;name:string;reference?:ReferenceDesign;updatedAt?:string;display?:{showDoors:boolean;transparentWalls:boolean;roomOnly?:boolean}};
type ProjectKind='all'|'drawing'|'free-build'|'room';
type Props<T extends ProjectSummary>={projects:T[];search:string;onSearch:(value:string)=>void;onOpen:(item:T)=>void;onShare:(item:T)=>void;onDelete:(item:T)=>void;onManage:()=>void;onBack:()=>void;busy:boolean;canManage:boolean;notice:string};
const kinds:Record<ProjectKind,string>={all:'All projects',drawing:'Drawing','free-build':'Free Build',room:'Room Builder'};
function kindOf(item:ProjectSummary):Exclude<ProjectKind,'all'>{return item.reference?.freeBuildAsset?'free-build':item.reference?.workspaceCategory==='floor-plan'||item.display?.roomOnly?'room':'drawing';}
function keyOf(item:ProjectSummary){return item.id+':'+(item.updatedAt??'saved');}
type IconName='search'|'back'|'grid'|'list'|'chevron'|'more'|'folder';
function Icon({kind}:{kind:IconName}){
 const icons:Record<IconName,ReactNode>={search:<><circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/></>,back:<path d="M21 12H3m7-7-7 7 7 7"/>,grid:<g fill="currentColor" stroke="none"><rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/></g>,list:<path d="M3 5h18M3 12h18M3 19h18"/>,chevron:<path d="m6 9 6 6 6-6"/>,more:<g fill="currentColor" stroke="none"><circle cx="4" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="20" cy="12" r="2"/></g>,folder:<path d="M3 5h7l3 3h7a2 2 0 0 1 2 2v10H2V7a2 2 0 0 1 1-2Z"/>};
 return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[kind]}</svg>;
}
function ProjectCard<T extends ProjectSummary>({item,preview,onVisible,onOpen,onShare,onDelete,busy,canManage,menu,setMenu}:{item:T;preview:string|null|undefined;onVisible:(key:string)=>void;onOpen:()=>void;onShare:()=>void;onDelete:()=>void;busy:boolean;canManage:boolean;menu:string|null;setMenu:(key:string|null)=>void}){
 const tr=useStaffTranslation(),card=useRef<HTMLElement>(null),key=keyOf(item),open=menu===key;
 useEffect(()=>{const el=card.current;if(!el)return;if(typeof IntersectionObserver==='undefined'){onVisible(key);return;}const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){onVisible(key);observer.disconnect();}},{rootMargin:'150px'});observer.observe(el);return()=>observer.disconnect();},[key,onVisible]);
 return <article className="cbxp-project" ref={card}>
  <button type="button" className="cbxp-preview" aria-label={tr('Open Project')+': '+item.name} disabled={busy} onClick={onOpen}>
   {preview?<img src={preview} alt={item.name+' — '+tr('Saved drawing preview')} draggable={false}/>:<span className="cbxp-placeholder"><Icon kind="folder"/><span>{tr(preview===null?'Preview unavailable':'Preparing preview…')}</span></span>}
  </button>
  <div className="cbxp-info">
   <div className="cbxp-title-row"><h2 title={item.name}>{item.name}</h2><div className="cbxp-menu-wrap"><button type="button" className="cbxp-more" aria-label={tr('Project options')+': '+item.name} aria-expanded={open} onClick={()=>setMenu(open?null:key)}><Icon kind="more"/></button>
    {open&&<div className="cbxp-menu">{!item.reference?.freeBuildAsset&&<button type="button" disabled={busy||!canManage} onClick={()=>{setMenu(null);onShare();}}>{tr('Assembly QR')}</button>}<button type="button" className="cbxp-delete" disabled={busy||!canManage} onClick={()=>{setMenu(null);onDelete();}}>{tr('Delete')}</button></div>}</div></div>
   <p>{tr(kinds[kindOf(item)])}</p>
   <button type="button" className="cbxp-open" disabled={busy} onClick={onOpen}>{tr('Open Project')}</button>
  </div>
 </article>;
}
export default function SavedProjects<T extends ProjectSummary>({projects,search,onSearch,onOpen,onShare,onDelete,onManage,onBack,busy,canManage,notice}:Props<T>){
 const tr=useStaffTranslation(),dialog=useRef<HTMLDialogElement>(null),stage=useRef<HTMLDivElement>(null);
 const [mounted,setMounted]=useState(false),[filter,setFilter]=useState<ProjectKind>('all'),[layout,setLayout]=useState<'grid'|'list'>('grid'),[menu,setMenu]=useState<string|null>(null);
 const [visible,setVisible]=useState<Set<string>>(()=>new Set()),[previews,setPreviews]=useState<Record<string,string|null>>({});
 const markVisible=useCallback((key:string)=>setVisible(prev=>prev.has(key)?prev:new Set([...Array.from(prev),key])),[]);
 useEffect(()=>setMounted(true),[]);
 useEffect(()=>{if(mounted)stage.current?.setAttribute('inert','');},[mounted]);
 useEffect(()=>{if(!mounted)return;const el=dialog.current;if(el&&!el.open){el.showModal();el.querySelector<HTMLElement>('#cbxp-title')?.focus({preventScroll:true});}return()=>el?.close();},[mounted]);
 useEffect(()=>{if(!menu)return;const close=(event:PointerEvent)=>{if(!(event.target instanceof Element)||!event.target.closest('.cbxp-menu-wrap'))setMenu(null);};document.addEventListener('pointerdown',close);return()=>document.removeEventListener('pointerdown',close);},[menu]);
 const filtered=projects.filter(item=>filter==='all'||kindOf(item)===filter);
 const job=filtered.find(item=>visible.has(keyOf(item))&&previews[keyOf(item)]===undefined),jobKey=job?keyOf(job):'';
 // Only one thumbnail renderer at a time; it uses the real saved model and is disposed for each card.
 useEffect(()=>{
  if(!mounted||!job||!stage.current)return;
  const controller=new AbortController(),host=document.createElement('div');host.style.cssText='position:relative;width:640px;height:480px;overflow:hidden';stage.current.appendChild(host);
  (async()=>{let image:string|null=null;try{if(job.reference){const {renderSavedProjectThumbnail}=await import('./Workspace3D');if(!controller.signal.aborted)image=await renderSavedProjectThumbnail(host,job.reference,job.display,controller.signal);}}catch{/* A device without WebGL shows an honest unavailable state. */}finally{host.remove();if(!controller.signal.aborted)setPreviews(prev=>({...prev,[jobKey]:image}));}})();
  return()=>{controller.abort();host.remove();};
 },[mounted,jobKey]);
 if(!mounted)return null;
 return createPortal(<dialog id="cbx-projects-dialog" ref={dialog} aria-labelledby="cbxp-title" onCancel={event=>{event.preventDefault();if(menu)setMenu(null);else onBack();}}>
  <style>{styles}</style>
  <header className="cbxp-header"><img src="/cabtrix-start/screw-logo.svg" alt="CABTRIX" className="cbxp-logo"/><nav aria-label="My Projects" className="cbxp-nav"><button type="button" disabled={!canManage||busy} onClick={onManage}>{tr('Manage Sticker QR Links')}</button><button type="button" onClick={onBack}><Icon kind="back"/>{tr('Back')}</button></nav></header>
  <main className="cbxp-main">
   <h1 id="cbxp-title" tabIndex={-1}>{tr('My Projects')}</h1>
   <div className="cbxp-toolbar">
    <label className="cbxp-search"><Icon kind="search"/><input value={search} onChange={event=>{onSearch(event.target.value);setMenu(null);}} placeholder={tr('Search projects')+'...'} aria-label={tr('Search projects')}/></label>
    <div className="cbxp-filter"><select value={filter} aria-label={tr('Project type')} onChange={event=>{setFilter(event.target.value as ProjectKind);setMenu(null);}}>{(Object.keys(kinds) as ProjectKind[]).map(kind=><option key={kind} value={kind}>{tr(kinds[kind])}</option>)}</select><Icon kind="chevron"/></div>
    <div className="cbxp-view" role="group" aria-label={tr('Project view')}><button type="button" aria-label={tr('Grid view')} aria-pressed={layout==='grid'} onClick={()=>setLayout('grid')}><Icon kind="grid"/></button><button type="button" aria-label={tr('List view')} aria-pressed={layout==='list'} onClick={()=>setLayout('list')}><Icon kind="list"/></button></div>
   </div>
   {notice&&<p className="cbxp-notice" role="status">{notice}</p>}
   {filtered.length?<div className={'cbxp-projects '+(layout==='list'?'cbxp-list':'')}>{filtered.map(item=><ProjectCard key={keyOf(item)} item={item} preview={previews[keyOf(item)]} onVisible={markVisible} onOpen={()=>onOpen(item)} onShare={()=>onShare(item)} onDelete={()=>onDelete(item)} busy={busy} canManage={canManage} menu={menu} setMenu={setMenu}/>)}</div>:<p className="cbxp-empty">{tr(search.trim()||filter!=='all'?'No matching projects.':'No saved projects yet.')}</p>}
  </main>
  <div ref={stage} className="cbxp-render-stage" aria-hidden="true"/>
 </dialog>,document.body);
}
const styles=`
#cbx-projects-dialog{--u:min(1vw,1.77778vh);color-scheme:dark!important;position:fixed;inset:0;margin:0;padding:0;width:100%;height:100dvh;max-width:none;max-height:none;overflow:auto;box-sizing:border-box;border:0;border-radius:0;background:radial-gradient(ellipse at 30% 25%,#0b111a,#070a11 72%,#05080e);color:#f5f6f7;font-family:Arial,Helvetica,sans-serif}
#cbx-projects-dialog:not([open]){display:none}#cbx-projects-dialog::backdrop{background:#070a11}
#cbx-projects-dialog *{box-sizing:border-box}#cbx-projects-dialog :is(button,input,select){font-family:inherit;text-transform:none;letter-spacing:normal;box-shadow:none!important}
#cbx-projects-dialog button{cursor:pointer;min-width:0}#cbx-projects-dialog button:disabled{opacity:.5;cursor:not-allowed}
#cbx-projects-dialog button:focus-visible,#cbx-projects-dialog select:focus-visible{outline:2px solid #ffc96a!important;outline-offset:3px}
#cbx-projects-dialog .cbxp-header{height:calc(var(--u)*5.45);min-height:64px;border-bottom:1px solid #42434a;display:flex;align-items:center;justify-content:space-between;padding:0 calc(var(--u)*1.5) 0 calc(var(--u)*2.1);position:relative;gap:16px;background:#080b12}
#cbx-projects-dialog .cbxp-logo{width:calc(var(--u)*17);max-width:45%;max-height:76%;object-fit:contain;object-position:left center;display:block}
#cbx-projects-dialog .cbxp-nav{display:flex;align-items:center;gap:calc(var(--u)*1.55)}
#cbx-projects-dialog .cbxp-nav button{height:calc(var(--u)*3.05);min-height:37px;display:flex;align-items:center;justify-content:center;gap:calc(var(--u)*.67);padding:0 calc(var(--u)*1.75)!important;border:1px solid #61636a!important;border-radius:calc(var(--u)*.60)!important;background:linear-gradient(180deg,#0e1219,#0b0e14)!important;color:#f5f5f5!important;font-size:clamp(13px,calc(var(--u)*1.19),22px)!important;font-weight:400!important;white-space:nowrap}
#cbx-projects-dialog .cbxp-nav button:last-child{padding:0 calc(var(--u)*1.12)!important}
#cbx-projects-dialog .cbxp-nav svg{width:calc(var(--u)*1.18);height:calc(var(--u)*1.18);min-width:15px;min-height:15px}
#cbx-projects-dialog .cbxp-main{padding:calc(var(--u)*1.8) calc(var(--u)*2.5) calc(var(--u)*3);margin:0;width:100%}
#cbx-projects-dialog h1{font-size:clamp(32px,calc(var(--u)*3.02),57px)!important;font-weight:750!important;line-height:1.15!important;letter-spacing:-.025em;outline:none!important;margin:0 0 calc(var(--u)*2.05)!important;color:#f7f7f8!important}
#cbx-projects-dialog .cbxp-toolbar{display:flex;align-items:center;gap:calc(var(--u)*1.42);margin-bottom:calc(var(--u)*2.4)}
#cbx-projects-dialog .cbxp-search{display:flex;align-items:center;gap:calc(var(--u)*1.4);flex:1;min-width:0;height:calc(var(--u)*3.3);min-height:42px;padding:0 calc(var(--u)*1.3);border:1px solid #50535c;border-radius:calc(var(--u)*.67);background:#12161e}
#cbx-projects-dialog .cbxp-search svg{color:#f2f4f6;flex:none;width:calc(var(--u)*1.6);height:calc(var(--u)*1.6);min-width:20px;min-height:20px}
#cbx-projects-dialog .cbxp-search input{border:0!important;outline:none!important;background:transparent!important;color:#fff!important;-webkit-text-fill-color:#fff!important;flex:1;width:100%;height:100%;min-width:0;min-height:0!important;padding:0!important;margin:0!important;border-radius:0!important;font-size:clamp(15px,calc(var(--u)*1.31),24px)!important;font-weight:400!important}
#cbx-projects-dialog .cbxp-search input::placeholder{color:#f1f1f2!important;-webkit-text-fill-color:#f1f1f2!important;opacity:1}
#cbx-projects-dialog .cbxp-search:focus-within{border-color:#e8bc66}
#cbx-projects-dialog .cbxp-filter{position:relative;flex:0 0 calc(var(--u)*12.75);min-width:140px}
#cbx-projects-dialog .cbxp-filter select{display:block;width:100%;appearance:none;height:calc(var(--u)*3.15);min-height:42px;padding:0 calc(var(--u)*2.5) 0 calc(var(--u)*1.08)!important;background:#10141b!important;color:#f4f5f6!important;border:1px solid #53565d!important;border-radius:calc(var(--u)*.6)!important;font-size:clamp(14px,calc(var(--u)*1.28),23px)!important;cursor:pointer}
#cbx-projects-dialog .cbxp-filter svg{position:absolute;pointer-events:none;right:calc(var(--u)*1.0);top:50%;transform:translateY(-50%);width:calc(var(--u)*1.35);height:calc(var(--u)*1.35);min-width:17px}
#cbx-projects-dialog .cbxp-view{display:flex;flex:none;height:calc(var(--u)*3.15);min-height:42px;border:1px solid #454952;border-radius:calc(var(--u)*.62);overflow:hidden;background:#10141b;margin-left:calc(var(--u)*.25)}
#cbx-projects-dialog .cbxp-view button{background:transparent!important;color:#b8bbc2!important;border:1px solid transparent!important;display:grid;place-items:center;width:calc(var(--u)*4);min-width:43px;padding:0!important;border-radius:calc(var(--u)*.55)!important}
#cbx-projects-dialog .cbxp-view button[aria-pressed=true]{color:#fff!important;border-color:#ffc256!important;background:linear-gradient(135deg,#4d351b,#282217)!important}
#cbx-projects-dialog .cbxp-view svg{width:calc(var(--u)*1.65);height:calc(var(--u)*1.65);min-width:21px;min-height:21px}
#cbx-projects-dialog .cbxp-projects{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,calc(var(--u)*28.9)),calc(var(--u)*28.9)));gap:calc(var(--u)*1.55);align-items:start}
#cbx-projects-dialog .cbxp-project{min-width:0;border:1px solid #565962;border-radius:calc(var(--u)*.86);background:linear-gradient(145deg,#141923,#0f131a);overflow:visible}
#cbx-projects-dialog .cbxp-preview{display:grid;place-items:center;position:relative;width:100%;aspect-ratio:4/3;min-height:0!important;padding:0!important;margin:0!important;border:0!important;border-bottom:1px solid #565962!important;border-radius:calc(var(--u)*.82) calc(var(--u)*.82) 0 0!important;overflow:hidden;background:#0b1118!important;color:#b8bfca!important}
#cbx-projects-dialog .cbxp-preview img{display:block;width:100%;height:100%;object-fit:contain}
#cbx-projects-dialog .cbxp-placeholder{display:flex;flex-direction:column;align-items:center;gap:10px;font-size:14px;color:#9199a5}
#cbx-projects-dialog .cbxp-placeholder svg{width:37px;height:37px;opacity:.7}
#cbx-projects-dialog .cbxp-info{padding:calc(var(--u)*1.35) calc(var(--u)*1.75) calc(var(--u)*1.25)}
#cbx-projects-dialog .cbxp-title-row{display:flex;justify-content:space-between;align-items:center;gap:8px;min-width:0}
#cbx-projects-dialog h2{color:#f8f8f9!important;font-size:clamp(17px,calc(var(--u)*1.7),31px)!important;font-weight:700!important;line-height:1.15!important;letter-spacing:-.035em;margin:0!important;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#cbx-projects-dialog .cbxp-info p{color:#c6c9d0!important;font-size:clamp(14px,calc(var(--u)*1.19),22px)!important;margin:calc(var(--u)*.47) 0 calc(var(--u)*1.13)!important;line-height:1.2}
#cbx-projects-dialog button.cbxp-open{height:calc(var(--u)*2.85);min-height:40px;padding:0 calc(var(--u)*2.25)!important;border:1px solid #efbc57!important;border-radius:calc(var(--u)*.57)!important;background:linear-gradient(145deg,#ffdb8d 0%,#eca83a 55%,#bf7b0b 100%)!important;color:#070707!important;font-size:clamp(14px,calc(var(--u)*1.2),22px)!important;font-weight:700!important;white-space:nowrap}
#cbx-projects-dialog .cbxp-menu-wrap{position:relative;flex:none}
#cbx-projects-dialog button.cbxp-more{display:grid;place-items:center;background:transparent!important;color:#fff!important;border:0!important;border-radius:6px!important;padding:4px!important;width:calc(var(--u)*1.8);height:calc(var(--u)*1.8);min-width:27px;min-height:27px}
#cbx-projects-dialog .cbxp-more svg{width:100%;height:100%}
#cbx-projects-dialog .cbxp-menu{position:absolute;right:0;top:calc(100% + 6px);z-index:4;min-width:160px;background:#181e28;border:1px solid #50535e;border-radius:8px;padding:5px;box-shadow:0 10px 24px #000b}
#cbx-projects-dialog .cbxp-menu button{display:block;width:100%;border:0!important;background:transparent!important;color:#f3f4f6!important;text-align:left!important;padding:10px 12px!important;font-size:14px!important;border-radius:5px!important}
#cbx-projects-dialog .cbxp-menu button:hover{background:#2b303b!important}
#cbx-projects-dialog .cbxp-menu button.cbxp-delete{color:#ffb5ad!important}
#cbx-projects-dialog .cbxp-notice,#cbx-projects-dialog .cbxp-empty{font-size:16px;color:#b5bbc6;margin:0 0 20px}
#cbx-projects-dialog .cbxp-list{grid-template-columns:minmax(0,1fr);gap:12px}
#cbx-projects-dialog .cbxp-list .cbxp-project{display:flex;align-items:stretch}
#cbx-projects-dialog .cbxp-list .cbxp-preview{flex:0 0 min(25%,230px);border-bottom:0!important;border-right:1px solid #565962!important;border-radius:10px 0 0 10px!important}
#cbx-projects-dialog .cbxp-list .cbxp-info{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;align-items:flex-start}
#cbx-projects-dialog .cbxp-list .cbxp-title-row{width:100%}
#cbx-projects-dialog .cbxp-render-stage{position:fixed;left:-10000px;top:0;width:640px;height:480px;overflow:hidden;pointer-events:none;opacity:0}
@media(max-width:820px){
 #cbx-projects-dialog{--u:1vw}
 #cbx-projects-dialog .cbxp-header{min-height:66px;padding:0 15px;gap:10px}
 #cbx-projects-dialog .cbxp-logo{width:36%;max-width:190px}
 #cbx-projects-dialog .cbxp-nav{gap:7px}
 #cbx-projects-dialog .cbxp-nav button{font-size:12px!important;padding:0 8px!important;border-radius:7px!important;white-space:normal}
 #cbx-projects-dialog .cbxp-main{padding:24px 16px}
 #cbx-projects-dialog h1{margin-bottom:20px!important}
 #cbx-projects-dialog .cbxp-toolbar{flex-wrap:wrap;gap:10px;margin-bottom:20px}
 #cbx-projects-dialog .cbxp-search{flex:1 0 100%;height:47px;border-radius:9px;padding:0 12px;gap:10px}
 #cbx-projects-dialog .cbxp-filter{flex:1;min-width:0}
 #cbx-projects-dialog .cbxp-filter select{font-size:15px!important;padding:0 28px 0 12px!important;border-radius:8px!important}
 #cbx-projects-dialog .cbxp-filter svg{right:10px}
 #cbx-projects-dialog .cbxp-view{border-radius:8px}
 #cbx-projects-dialog .cbxp-projects{grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr));gap:16px}
 #cbx-projects-dialog .cbxp-project{border-radius:12px}
 #cbx-projects-dialog .cbxp-preview{border-radius:11px 11px 0 0!important}
 #cbx-projects-dialog .cbxp-info{padding:16px}
 #cbx-projects-dialog h2{font-size:21px!important}
 #cbx-projects-dialog .cbxp-info p{margin:6px 0 14px!important}
 #cbx-projects-dialog button.cbxp-open{min-height:40px;padding:0 18px!important;border-radius:8px!important}
 #cbx-projects-dialog .cbxp-list{grid-template-columns:1fr}
 #cbx-projects-dialog .cbxp-list h2{font-size:16px!important}
}
`;

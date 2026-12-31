'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {useStaffTranslation} from '../../staffLanguage';
import {useDeltaAccount} from '../../CloudSync';
import CabtrixAccount from './CabtrixAccount';
import CabtrixNews from './CabtrixNews';
export type ProjectCategory='workspace'|'free-build'|'floor-plan';
export type StartShortcut='units'|'materials'|'fixings'|'cnc';
type Props={name:string;onName:(name:string)=>void;onStart:(category:ProjectCategory,name:string)=>void;onSaved:()=>void;onClose?:()=>void;onBack?:()=>void;onSettings:()=>void;onShortcut:(shortcut:StartShortcut,name:string)=>void;email?:string;onSignOut?:()=>void};
type IconName='folder'|'settings'|'user'|'arrow'|'units'|'materials'|'fixings'|'cnc';
function Icon({kind}:{kind:IconName}){
 const paths:Record<IconName,ReactNode>={
  folder:<path d="M3 5.5h7l3 3h7a2 2 0 0 1 2 2V20H2V7.5a2 2 0 0 1 1-2Z M3 9h18"/>,
  settings:<><path d="m10 2-.7 3-2 .9L4.6 4.5 2 8.8l2.4 1.8v2.8L2 15.2l2.6 4.3L7.3 18l2 .9.7 3h4l.7-3 2-.9 2.7 1.5 2.6-4.3-2.4-1.8v-2.8L22 8.8l-2.6-4.3L16.7 6l-2-.9L14 2z"/><circle cx="12" cy="12" r="3.3"/></>,
  user:<><circle cx="12" cy="8" r="4"/><path d="M4.6 21v-2a7.4 7.4 0 0 1 14.8 0v2"/></>,
  arrow:<path d="M3 12h17m-7-7 7 7-7 7"/>,
  units:<><path d="m4 20 1-5L18 2l4 4L9 19l-5 1ZM15 5l4 4M3 3l5 5m4 4 9 9 2-2-9-9M4 13l-2-2 2-2m4-4L6 3l-2 2M17 17l-2 2"/></>,
  materials:<><path d="m12 2 11 6-11 6L1 8l11-6ZM1 12l11 6 11-6M1 16l11 6 11-6"/></>,
  fixings:<path d="M5 2h14v3l-4 3v11l-3 4-3-4V8L5 5V2ZM9 8h6M8 11l8-2M8 15l8-2M8 19l8-2"/>,
  cnc:<><path d="M5 8V2h14v6M5 17H2v-7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v7h-3M5 15h14v7H5z"/><path d="M17 11h2"/></>
 };
 return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[kind]}</svg>;
}
const choices:{category:ProjectCategory;image:string;title:string;description:string}[]=[
 {category:'workspace',image:'drawings',title:'Drawings',description:'Design units, furniture, stairs and doors.'},
 {category:'free-build',image:'free-build',title:'Free Build',description:'Create any custom part, bracket or assembly. Export for 3D printing.'},
 {category:'floor-plan',image:'room-builder',title:'Room Builder',description:'Draw rooms, floors and openings. Plan in 2D and 3D.'}
];
export default function CabtrixStart({name,onName,onStart,onSaved,onClose,onBack,onSettings}:Props){
 const account=useDeltaAccount(),tr=useStaffTranslation(),dialog=useRef<HTMLDialogElement>(null),nameInput=useRef<HTMLInputElement>(null);
 const [profile,setProfile]=useState(false),[nameError,setNameError]=useState(false),[mounted,setMounted]=useState(false);
 const back=onClose??onBack;
 useEffect(()=>{setMounted(true);},[]);
 useEffect(()=>{if(!mounted)return;const el=dialog.current;if(el&&!el.open){el.showModal();el.querySelector<HTMLElement>('#cbx-title')?.focus({preventScroll:true});}return()=>el?.close();},[mounted]);
 function validName(){if(name.trim())return name.trim();setNameError(true);nameInput.current?.focus();return '';}
 function start(category:ProjectCategory){const title=validName();if(title)onStart(category,title);}
 if(!mounted)return null;
 return <>{createPortal(<dialog ref={dialog} id="cbx-start-dialog" className="cbx-start" aria-labelledby="cbx-title" onCancel={event=>{event.preventDefault();if(profile)setProfile(false);else back?.();}}>
  <style>{styles}</style>
  <div className="cbx-content">
   <header className="cbx-header">
    <img className="cbx-brand" src="/cabtrix-start/screw-logo.svg" alt="CABTRIX"/>
    <nav className="cbx-header-actions" aria-label="CABTRIX">
     <button type="button" className="cbx-nav" onClick={onSaved}><Icon kind="folder"/><span>{tr('My Projects')}</span></button>
     <button type="button" className="cbx-nav" onClick={onSettings}><Icon kind="settings"/><span>{tr('Settings')}</span></button>
     <div className="cbx-profile-wrap">
      <button type="button" className="cbx-nav cbx-profile" aria-label={tr('Account')} aria-haspopup="dialog" aria-expanded={profile} onClick={()=>setProfile(true)}>{account?.profilePhoto?<img className="cbx-profile-avatar" src={account.profilePhoto} alt=""/>:<Icon kind="user"/>}</button>
     </div>
    </nav>
   </header>
   <div className="cbx-main">
    <h1 id="cbx-title" tabIndex={-1}>{tr('Start a Project')}</h1>
    <div className="cbx-form">
     <form className="cbx-name-row" onSubmit={event=>{event.preventDefault();start('workspace');}}>
      <label className="cbx-name"><Icon kind="folder"/><input ref={nameInput} value={name} onChange={event=>{onName(event.target.value);setNameError(false);}} maxLength={100} aria-label={tr('Project name')} aria-invalid={nameError} placeholder={tr('Project name')+'...'}/></label>
      <button type="submit" className="cbx-create">{tr('Create')} <Icon kind="arrow"/></button>
     </form>
     {nameError&&<span className="cbx-error" role="status">{tr('Enter project name')}</span>}
    </div>
    <div className="cbx-choices">
     {choices.map(choice=><button type="button" key={choice.category} className="cbx-choice" onClick={()=>start(choice.category)}>
       <span className="cbx-art"><img src={'/cabtrix-start/'+choice.image+'.webp'} alt=""/></span>
       <span className="cbx-choice-info"><strong>{tr(choice.title)}</strong><small>{tr(choice.description)}</small></span>
       <span className="cbx-arrow"><Icon kind="arrow"/></span>
     </button>)}
    </div>
    <CabtrixNews/>
   </div>
  </div>
 </dialog>,document.body)}{profile&&<CabtrixAccount onClose={()=>setProfile(false)} onBackToTools={back?()=>{setProfile(false);back();}:undefined}/>}</>;
}
const styles=`
#cbx-start-dialog{--s:clamp(10px,1vw,12px);color-scheme:dark!important;box-sizing:border-box;position:fixed;inset:0;margin:0;padding:0;width:100%;height:100dvh;max-width:none;max-height:none;overflow:auto;border:0;border-radius:0;background:radial-gradient(ellipse at 50% 49%,#161719 0%,#0b0c0e 50%,#060708 100%);color:#f6f6f6;box-shadow:none;font-family:Arial,Helvetica,sans-serif}
#cbx-start-dialog:not([open]){display:none}
#cbx-start-dialog::backdrop{background:#08090a}
#cbx-start-dialog *{box-sizing:border-box}
#cbx-start-dialog .cbx-content{min-height:100%;margin:0;padding:0}
#cbx-start-dialog .cbx-header{height:64px;min-height:64px;display:flex;align-items:center;justify-content:space-between;padding:0 28px;gap:14px;border-bottom:1px solid #494949;background:linear-gradient(180deg,#0b0b0e,#0c0d0f)}
#cbx-start-dialog .cbx-brand{display:block;width:196px;height:auto;max-width:42%;object-fit:contain;max-height:38px;object-position:left center}
#cbx-start-dialog .cbx-header-actions{display:flex;align-items:center;gap:8px}
#cbx-start-dialog button{font-family:inherit;text-transform:none;letter-spacing:normal;line-height:1.2;cursor:pointer;min-width:0;box-shadow:none}
#cbx-start-dialog button.cbx-nav{display:flex;align-items:center;justify-content:center;gap:8px;height:38px;min-height:38px;padding:0 12px!important;background:linear-gradient(180deg,#141517,#111113)!important;color:#f5f5f5!important;border:1px solid #535459!important;border-radius:9px!important;font-size:14px!important;font-weight:400!important;white-space:nowrap}
#cbx-start-dialog button.cbx-nav svg{width:19px;height:19px;min-width:19px;min-height:19px}
#cbx-start-dialog button.cbx-profile{width:38px;min-width:38px;padding:0!important;border-radius:50%!important}
.cbx-profile-wrap{position:relative}
#cbx-start-dialog .cbx-profile-avatar{height:100%;width:100%;object-fit:cover;border-radius:50%;display:block}
#cbx-start-dialog button.cbx-profile{overflow:hidden}
#cbx-start-dialog .cbx-main{padding:40px 28px 32px;max-width:1280px;margin:auto}
#cbx-start-dialog h1{font-size:clamp(30px,3vw,42px)!important;line-height:1.12!important;text-align:center;outline:none!important;margin:0 0 25px!important;letter-spacing:-.025em;font-weight:730!important;color:#f7f7f7!important}
.cbx-form{position:relative;width:75%;max-width:900px;margin:0 auto 27px}
.cbx-name-row{display:flex;gap:calc(var(--s)*.7);align-items:center;margin:0}
#cbx-start-dialog label.cbx-name{min-width:0;flex:1;display:flex;align-items:center;gap:12px;height:49px;padding:0 16px;background:linear-gradient(130deg,#17191c,#1b1c1e);border:1.5px solid #e4e0dc;border-radius:11px;margin:0}
.cbx-name svg{width:22px;height:22px;flex:none;color:#fff}
#cbx-start-dialog label.cbx-name input,#cbx-start-dialog label.cbx-name input{width:100%;min-width:0;height:100%;padding:0!important;outline:none!important;box-shadow:none!important;border:none!important;background:transparent!important;color:#fff!important;-webkit-text-fill-color:#fff!important;font-size:16px!important;font-weight:400!important;border-radius:0!important}
#cbx-start-dialog .cbx-name input::placeholder{color:#aaa!important;-webkit-text-fill-color:#aaa!important;font-style:italic;opacity:1}
#cbx-start-dialog label.cbx-name:focus-within{border-color:#f5c875;box-shadow:0 0 0 2px #e9b65b35}
#cbx-start-dialog button.cbx-create{flex:none;display:flex;align-items:center;justify-content:center;gap:8px;min-width:116px;height:49px;padding:0 16px!important;border:1.5px solid #ffe3a1!important;border-radius:11px!important;background:linear-gradient(145deg,#ffe09a 0%,#e9b65f 56%,#c88a32 100%)!important;color:#080808!important;font-size:16px!important;font-weight:700!important}
.cbx-create svg{width:20px;height:20px}
.cbx-error{display:block;color:#ffc57c;font-size:13px;position:absolute;top:calc(100% + 4px);left:8px}
.cbx-choices{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
#cbx-start-dialog button.cbx-choice{display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;position:relative;overflow:hidden;padding:0!important;text-align:left!important;min-height:0!important;width:100%;height:auto;border:1.4px solid #b0a89c!important;border-bottom-color:#b78a3b!important;border-radius:13px!important;background:linear-gradient(145deg,#222326,#141517)!important;color:#f6f6f6!important;white-space:normal!important}
.cbx-art{display:block;position:relative;width:100%;aspect-ratio:5/3;flex:none;overflow:hidden;pointer-events:none}
.cbx-art img{display:block;width:100%;height:100%;object-fit:cover;transition:filter .15s ease;mask-image:linear-gradient(#000 0%,#000 95%,transparent 100%)}
.cbx-choice-info{position:relative;display:block;flex:1;padding:9px 62px 17px 18px;min-height:100px}
#cbx-start-dialog .cbx-choice strong{display:block;font-size:clamp(20px,1.8vw,25px)!important;font-weight:750!important;line-height:1.12!important;letter-spacing:-.035em;color:#fff!important;margin:0 0 5px!important}
#cbx-start-dialog .cbx-choice small{display:block;color:#fafafa!important;font-size:14px!important;font-weight:400!important;line-height:1.4!important;max-width:100%}
.cbx-arrow{position:absolute;bottom:16px;right:14px;width:40px;height:34px;border:1.6px solid #ffd16f;border-radius:8px;display:flex;align-items:center;justify-content:center;background:#111214;color:#ffce72}
.cbx-arrow svg{width:62%;height:75%;stroke-width:1.8}
#cbx-start-dialog button.cbx-choice:hover{border-color:#ffd479!important}
.cbx-choice:hover .cbx-art img{filter:brightness(1.055)}
#cbx-start-dialog button:focus-visible{outline:2px solid #ffcc70!important;outline-offset:3px}
@media(min-width:821px) and (max-width:1050px){#cbx-start-dialog .cbx-main{padding:30px 22px}#cbx-start-dialog .cbx-choice-info{padding:8px 48px 14px 12px}#cbx-start-dialog .cbx-arrow{right:10px;bottom:13px;width:32px;height:30px}}
@media(max-width:820px){
 #cbx-start-dialog{--s:1vw}
 #cbx-start-dialog .cbx-header{height:58px;min-height:58px;padding:0 14px;gap:8px}
 #cbx-start-dialog .cbx-brand{width:150px;max-width:38%;max-height:34px}
 #cbx-start-dialog .cbx-header-actions{gap:7px}
 #cbx-start-dialog button.cbx-nav{height:38px;width:38px;padding:0!important;border-radius:10px!important}
 #cbx-start-dialog button.cbx-nav span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
 #cbx-start-dialog button.cbx-profile{border-radius:50%!important}
 #cbx-start-dialog .cbx-main{padding:28px 16px}
 #cbx-start-dialog h1{font-size:30px!important;margin-bottom:20px!important}
 .cbx-form{width:100%;margin-bottom:24px}
 .cbx-name-row{gap:8px}
 #cbx-start-dialog label.cbx-name{height:50px;border-radius:12px;padding:0 12px;gap:9px}
 .cbx-name svg{width:22px;height:22px}
 #cbx-start-dialog button.cbx-create{height:50px;border-radius:12px!important;padding:0 12px!important;gap:8px}
 .cbx-create svg{width:20px;height:20px}
 .cbx-choices{grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:14px;max-width:700px;margin:auto}
 #cbx-start-dialog button.cbx-choice{border-radius:13px!important}
 #cbx-start-dialog .cbx-choice strong{font-size:22px!important;margin-bottom:4px!important}
 #cbx-start-dialog .cbx-choice small{font-size:13px!important}
 .cbx-arrow{border-radius:8px}
}
`;

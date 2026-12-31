'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {useStaffTranslation} from '../../staffLanguage';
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
const shortcuts:{id:StartShortcut;icon:IconName;label:string}[]=[{id:'units',icon:'units',label:'Units Library'},{id:'materials',icon:'materials',label:'Materials'},{id:'fixings',icon:'fixings',label:'Fixings'},{id:'cnc',icon:'cnc',label:'CNC Export'}];
export default function CabtrixStart({name,onName,onStart,onSaved,onClose,onBack,onSettings,onShortcut,email,onSignOut}:Props){
 const tr=useStaffTranslation(),dialog=useRef<HTMLDialogElement>(null),nameInput=useRef<HTMLInputElement>(null);
 const [profile,setProfile]=useState(false),[nameError,setNameError]=useState(false),[mounted,setMounted]=useState(false);
 const back=onClose??onBack;
 useEffect(()=>{setMounted(true);},[]);
 useEffect(()=>{if(!mounted)return;const el=dialog.current;if(el&&!el.open){el.showModal();el.querySelector<HTMLElement>('#cbx-title')?.focus({preventScroll:true});}return()=>el?.close();},[mounted]);
 function validName(){if(name.trim())return name.trim();setNameError(true);nameInput.current?.focus();return '';}
 function start(category:ProjectCategory){const title=validName();if(title)onStart(category,title);}
 function shortcut(id:StartShortcut){if(id==='cnc'){onShortcut(id,name.trim());return;}const title=validName();if(title)onShortcut(id,title);}
 if(!mounted)return null;
 return createPortal(<dialog ref={dialog} id="cbx-start-dialog" className="cbx-start" aria-labelledby="cbx-title" onCancel={event=>{event.preventDefault();if(profile)setProfile(false);else back?.();}}>
  <style>{styles}</style>
  <div className="cbx-content">
   <header className="cbx-header">
    <img className="cbx-brand" src="/cabtrix-start/screw-logo.svg" alt="CABTRIX"/>
    <nav className="cbx-header-actions" aria-label="CABTRIX">
     <button type="button" className="cbx-nav" onClick={onSaved}><Icon kind="folder"/><span>{tr('My Projects')}</span></button>
     <button type="button" className="cbx-nav" onClick={onSettings}><Icon kind="settings"/><span>{tr('Settings')}</span></button>
     <div className="cbx-profile-wrap">
      <button type="button" className="cbx-nav cbx-profile" aria-label={tr('Account')} aria-expanded={profile} onClick={()=>setProfile(v=>!v)}><Icon kind="user"/></button>
      {profile&&<div className="cbx-profile-menu">{email&&<span className="cbx-email">{email}</span>}{back&&<button type="button" onClick={back}>{tr(onClose?'Close':'Back to Tools')}</button>}<button type="button" onClick={onSaved}>{tr('My Projects')}</button>{onSignOut&&<button type="button" onClick={onSignOut}>{tr('Sign out')}</button>}</div>}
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
    <footer className="cbx-footer">
     {shortcuts.map(item=><button key={item.id} type="button" className="cbx-shortcut" onClick={()=>shortcut(item.id)}><Icon kind={item.icon}/><span>{tr(item.label)}</span></button>)}
    </footer>
   </div>
  </div>
 </dialog>,document.body);
}
const styles=`
#cbx-start-dialog{--s:min(1vw,1.77778vh);color-scheme:dark!important;box-sizing:border-box;position:fixed;inset:0;margin:0;padding:0;width:100%;height:100dvh;max-width:none;max-height:none;overflow:auto;border:0;border-radius:0;background:radial-gradient(ellipse at 50% 49%,#161719 0%,#0b0c0e 50%,#060708 100%);color:#f6f6f6;box-shadow:none;font-family:Arial,Helvetica,sans-serif}
#cbx-start-dialog:not([open]){display:none}
#cbx-start-dialog::backdrop{background:#08090a}
#cbx-start-dialog *{box-sizing:border-box}
#cbx-start-dialog .cbx-content{min-height:100%;margin:0;padding:0}
#cbx-start-dialog .cbx-header{height:calc(var(--s)*6.21);min-height:70px;display:flex;align-items:center;justify-content:space-between;padding:0 calc(var(--s)*2.36) 0 calc(var(--s)*2.63);gap:24px;border-bottom:1px solid #494949;background:linear-gradient(180deg,#0b0b0e,#0c0d0f)}
#cbx-start-dialog .cbx-brand{display:block;width:calc(var(--s)*21.6);height:auto;max-width:45%;object-fit:contain;max-height:76%;object-position:left center}
#cbx-start-dialog .cbx-header-actions{display:flex;align-items:center;gap:calc(var(--s)*.8)}
#cbx-start-dialog button{font-family:inherit;text-transform:none;letter-spacing:normal;line-height:1.2;cursor:pointer;min-width:0;box-shadow:none}
#cbx-start-dialog button.cbx-nav{display:flex;align-items:center;justify-content:center;gap:calc(var(--s)*.82);height:calc(var(--s)*3.35);min-height:38px;padding:0 calc(var(--s)*1.02)!important;background:linear-gradient(180deg,#141517,#111113)!important;color:#f5f5f5!important;border:1px solid #535459!important;border-radius:calc(var(--s)*.94)!important;font-size:clamp(13px,calc(var(--s)*1.14),20px)!important;font-weight:400!important;white-space:nowrap}
#cbx-start-dialog button.cbx-nav svg{width:calc(var(--s)*1.8);height:calc(var(--s)*1.8);min-width:19px;min-height:19px}
#cbx-start-dialog button.cbx-profile{width:calc(var(--s)*3.19);min-width:38px;padding:0!important;border-radius:50%!important}
.cbx-profile-wrap{position:relative}
.cbx-profile-menu{position:absolute;z-index:5;right:0;top:calc(100% + 10px);min-width:210px;border:1px solid #4d4d4d;border-radius:12px;padding:8px;background:#19191b;box-shadow:0 12px 30px #000b}
.cbx-email{display:block;color:#a6a6a6;font-size:13px;padding:10px;overflow-wrap:anywhere;max-width:280px}
#cbx-start-dialog .cbx-profile-menu button{display:block;width:100%;text-align:left;background:transparent!important;color:#fff!important;padding:10px!important;border:0!important;border-radius:6px!important;font-size:14px!important}
#cbx-start-dialog .cbx-profile-menu button:hover{background:#333!important}
#cbx-start-dialog .cbx-main{padding:calc(var(--s)*1.75) calc(var(--s)*3.30) calc(var(--s)*2.0);max-width:2000px;margin:auto}
#cbx-start-dialog h1{font-size:clamp(31px,calc(var(--s)*3.72),74px)!important;line-height:1.12!important;text-align:center;outline:none!important;margin:0 0 calc(var(--s)*1.95)!important;letter-spacing:-.025em;font-weight:730!important;color:#f7f7f7!important}
.cbx-form{position:relative;width:74.3%;margin:0 auto calc(var(--s)*2.2)}
.cbx-name-row{display:flex;gap:calc(var(--s)*.7);align-items:center;margin:0}
#cbx-start-dialog label.cbx-name{min-width:0;flex:1;display:flex;align-items:center;gap:calc(var(--s)*1.4);height:calc(var(--s)*4.15);padding:0 calc(var(--s)*1.8);background:linear-gradient(130deg,#17191c,#1b1c1e);border:1.5px solid #e4e0dc;border-radius:calc(var(--s)*1.17);margin:0}
.cbx-name svg{width:calc(var(--s)*1.95);height:calc(var(--s)*1.95);flex:none;color:#fff}
#cbx-start-dialog label.cbx-name input,#cbx-start-dialog label.cbx-name input{width:100%;min-width:0;height:100%;padding:0!important;outline:none!important;box-shadow:none!important;border:none!important;background:transparent!important;color:#fff!important;-webkit-text-fill-color:#fff!important;font-size:clamp(15px,calc(var(--s)*1.51),25px)!important;font-weight:400!important;border-radius:0!important}
#cbx-start-dialog .cbx-name input::placeholder{color:#aaa!important;-webkit-text-fill-color:#aaa!important;font-style:italic;opacity:1}
#cbx-start-dialog label.cbx-name:focus-within{border-color:#f5c875;box-shadow:0 0 0 2px #e9b65b35}
#cbx-start-dialog button.cbx-create{flex:none;display:flex;align-items:center;justify-content:center;gap:calc(var(--s)*.8);min-width:calc(var(--s)*10.78);height:calc(var(--s)*4.15);padding:0 calc(var(--s)*1.4)!important;border:1.5px solid #ffe3a1!important;border-radius:calc(var(--s)*1.1)!important;background:linear-gradient(145deg,#ffe09a 0%,#e9b65f 56%,#c88a32 100%)!important;color:#080808!important;font-size:clamp(15px,calc(var(--s)*1.48),25px)!important;font-weight:700!important}
.cbx-create svg{width:calc(var(--s)*1.85);height:calc(var(--s)*1.85)}
.cbx-error{display:block;color:#ffc57c;font-size:13px;position:absolute;top:calc(100% + 4px);left:8px}
.cbx-choices{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:calc(var(--s)*1.55)}
#cbx-start-dialog button.cbx-choice{display:block;position:relative;overflow:hidden;padding:0!important;text-align:left!important;min-height:0!important;width:100%;aspect-ratio:1.19;border:1.4px solid #b0a89c!important;border-bottom-color:#b78a3b!important;border-radius:calc(var(--s)*1.2)!important;background:linear-gradient(145deg,#222326,#141517)!important;color:#f6f6f6!important;white-space:normal!important}
.cbx-art{display:block;position:absolute;top:0;left:0;width:100%;height:71%;overflow:hidden;pointer-events:none}
.cbx-art img{display:block;width:100%;height:100%;object-fit:fill;transition:filter .15s ease;mask-image:linear-gradient(#000 0%,#000 95%,transparent 100%)}
.cbx-choice-info{position:absolute;top:71%;left:6.25%;right:5%;display:block}
#cbx-start-dialog .cbx-choice strong{display:block;font-size:clamp(18px,calc(var(--s)*2.1),38px)!important;font-weight:750!important;line-height:1.12!important;letter-spacing:-.035em;color:#fff!important;margin:0 0 calc(var(--s)*.35)!important}
#cbx-start-dialog .cbx-choice small{display:block;color:#fafafa!important;font-size:clamp(12px,calc(var(--s)*1.13),20px)!important;font-weight:400!important;line-height:1.35!important;max-width:82%}
.cbx-arrow{position:absolute;bottom:6.8%;right:4.7%;width:12.4%;height:11%;border:1.6px solid #ffd16f;border-radius:calc(var(--s)*.73);display:flex;align-items:center;justify-content:center;background:#111214;color:#ffce72}
.cbx-arrow svg{width:62%;height:75%;stroke-width:1.8}
#cbx-start-dialog button.cbx-choice:hover{border-color:#ffd479!important}
.cbx-choice:hover .cbx-art img{filter:brightness(1.055)}
.cbx-footer{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));width:71.9%;margin:calc(var(--s)*2.65) auto 0;align-items:stretch}
#cbx-start-dialog button.cbx-shortcut{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--s)*.47);padding:0 calc(var(--s)*.8)!important;min-height:calc(var(--s)*4.42);border:0!important;border-radius:0!important;background:transparent!important;color:#f5f5f5!important;font-size:clamp(13px,calc(var(--s)*1.23),23px)!important;font-weight:400!important}
#cbx-start-dialog button.cbx-shortcut+button.cbx-shortcut{border-left:1px solid #414145!important}
.cbx-shortcut svg{width:calc(var(--s)*2.85);height:calc(var(--s)*2.85);color:#f8cc77;stroke-width:1.45}
#cbx-start-dialog button.cbx-shortcut:hover,#cbx-start-dialog button.cbx-nav:hover{color:#f8cc77!important}
#cbx-start-dialog button:focus-visible{outline:2px solid #ffcc70!important;outline-offset:3px}
@media(min-width:821px) and (max-aspect-ratio:4/3){#cbx-start-dialog .cbx-main{padding-top:calc(var(--s)*3)}}
@media(max-width:820px){
 #cbx-start-dialog{--s:1vw}
 #cbx-start-dialog .cbx-header{height:70px;padding:0 14px;gap:12px}
 #cbx-start-dialog .cbx-brand{width:45%;max-width:230px}
 #cbx-start-dialog .cbx-header-actions{gap:7px}
 #cbx-start-dialog button.cbx-nav{height:38px;width:38px;padding:0!important;border-radius:10px!important}
 #cbx-start-dialog button.cbx-nav span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
 #cbx-start-dialog button.cbx-profile{border-radius:50%!important}
 #cbx-start-dialog .cbx-main{padding:28px 16px}
 #cbx-start-dialog h1{font-size:34px!important;margin-bottom:22px!important}
 .cbx-form{width:100%;margin-bottom:24px}
 .cbx-name-row{gap:8px}
 #cbx-start-dialog label.cbx-name{height:50px;border-radius:12px;padding:0 12px;gap:9px}
 .cbx-name svg{width:22px;height:22px}
 #cbx-start-dialog button.cbx-create{height:50px;border-radius:12px!important;padding:0 12px!important;gap:8px}
 .cbx-create svg{width:20px;height:20px}
 .cbx-choices{grid-template-columns:1fr;gap:16px;max-width:530px;margin:auto}
 #cbx-start-dialog button.cbx-choice{border-radius:17px!important}
 #cbx-start-dialog .cbx-choice strong{font-size:clamp(22px,6.1vw,33px)!important;margin-bottom:4px!important}
 #cbx-start-dialog .cbx-choice small{font-size:clamp(13px,3.8vw,19px)!important}
 .cbx-arrow{border-radius:10px}
 .cbx-footer{width:100%;max-width:530px;grid-template-columns:repeat(2,1fr);gap:12px;margin:26px auto 0}
 #cbx-start-dialog button.cbx-shortcut{min-height:65px;font-size:15px!important;gap:7px}
 #cbx-start-dialog button.cbx-shortcut:nth-child(3){border-left:0!important}
 .cbx-shortcut svg{width:29px;height:29px}
}
`;

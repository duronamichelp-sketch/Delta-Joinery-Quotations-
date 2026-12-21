'use client';
import {useEffect,useRef} from 'react';
import {useStaffTranslation} from '../../staffLanguage';
export type ProjectCategory='workspace'|'free-build';

export default function CabtrixStart({name,onName,onStart,onSaved,onClose,onBack}:{name:string;onName:(name:string)=>void;onStart:(category:ProjectCategory,name:string)=>void;onSaved:()=>void;onClose?:()=>void;onBack?:()=>void}){
 const tr=useStaffTranslation(),dialog=useRef<HTMLDialogElement>(null),nameInput=useRef<HTMLInputElement>(null);
 useEffect(()=>{const el=dialog.current;el?.showModal();return()=>el?.close();},[]);
 function start(category:ProjectCategory){if(!name.trim()){nameInput.current?.focus();return;}onStart(category,name.trim());}
 return <dialog ref={dialog} className="cbx-start" aria-labelledby="cbx-title" onCancel={event=>{event.preventDefault();onClose?.();}}>
  <style>{styles}</style>
  <div className="cbx-content">
   <header className="cbx-header"><span className="cbx-brand">CABTRIX</span>{(onClose||onBack)&&<button type="button" className="cbx-link" onClick={onClose??onBack}>{tr(onClose?'Close':'Back to Tools')}</button>}</header>
   <h1 id="cbx-title">{tr('Start building')}</h1>
   <label className="cbx-name">{tr('Project name')}<input ref={nameInput} value={name} onChange={event=>onName(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();start('workspace');}}} required maxLength={100} placeholder={tr('Enter project name')}/></label>
   <div className="cbx-choices">
    <button className="cbx-choice" type="button" onClick={()=>start('workspace')}>
     <svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"><path d="M8 16 32 5l24 11v32L32 60 8 48Z"/><path d="m8 16 24 12 24-12M32 28v32M8 33l24 12 24-12"/><path d="m18 21 24-11M18 37v11m24-11v11"/></g></svg>
     <span><strong>{tr('Start a project')}</strong><small>{tr('Units, furniture, rooms, stairs and doors in one workspace.')}</small></span><span className="cbx-arrow" aria-hidden="true">→</span>
    </button>
    <button className="cbx-choice" type="button" onClick={()=>start('free-build')}>
     <svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"><path d="M11 8h30v30h12v17H11Z"/><path d="M16 8V3h30v30h12v17h-5M41 8l5-5M41 38l5-5M53 38l5-5M53 55l5-5"/><circle cx="23" cy="20" r="4"/><circle cx="23" cy="33" r="4"/><ellipse cx="39" cy="46" rx="6" ry="3"/></g></svg>
     <span><strong>{tr('Free Build')}</strong><small>{tr('Create custom fixings, brackets, mounts and mechanisms.')}</small></span><span className="cbx-arrow" aria-hidden="true">→</span>
    </button>
   </div>
   <footer className="cbx-footer"><button type="button" className="cbx-link" onClick={onSaved}>{tr('Saved projects')}</button></footer>
  </div>
 </dialog>;
}
const styles=`
body .cbx-start{color-scheme:dark;box-sizing:border-box;position:fixed;inset:0;margin:auto;padding:0;width:min(760px,calc(100vw - 28px));max-width:none;max-height:calc(100dvh - 28px);overflow:auto;border:1px solid #304658;border-radius:20px;background:#101b28;color:#edf6fb;box-shadow:0 40px 100px #000b;font-family:inherit}
body .cbx-start:not([open]){display:none}
body .cbx-start::backdrop{background:#070e19e8;backdrop-filter:blur(12px)}
.cbx-start .cbx-content{padding:32px;box-sizing:border-box}
.cbx-start .cbx-header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 35px}
.cbx-start .cbx-brand{font-weight:850;font-size:19px;letter-spacing:.14em;color:#e8f4fa}
.cbx-start h1{font-size:clamp(25px,4vw,36px);line-height:1.15;color:#f2f7fb;letter-spacing:-.04em;margin:0 0 22px;font-weight:650}
.cbx-start .cbx-name{display:grid;gap:7px;margin:0 0 18px;font-size:13px;font-weight:600;color:#bfd0de}
body main.dj-reference .cbx-start .cbx-name input{box-sizing:border-box;width:100%;height:46px;padding:10px 12px;border:1px solid #465d74!important;border-radius:9px!important;background:#0b1522!important;color:#f4f8fa!important;font-size:14px!important}
.cbx-start .cbx-name input:focus-visible{outline:2px solid #7dd3fc;outline-offset:2px}
.cbx-start .cbx-choices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch;gap:12px}
body main.dj-reference .cbx-start button.cbx-choice{box-sizing:border-box;display:grid;position:relative;grid-template-rows:64px 1fr auto;align-content:stretch;justify-items:start;gap:15px;min-width:0;min-height:208px;width:100%;padding:20px!important;border:1px solid #405971!important;border-radius:13px!important;background:#172b3b!important;color:#e8f4fa!important;text-align:left!important;cursor:pointer;white-space:normal!important}
body main.dj-reference .cbx-start button.cbx-choice:hover{border-color:#85d4f7!important;background:#1e3a4e!important}
.cbx-start .cbx-choice svg{width:64px;height:64px;color:#a6d9f1;display:block}
.cbx-start .cbx-choice strong{display:block;color:#f1f8fb;font-size:19px;font-weight:700;line-height:1.3}
.cbx-start .cbx-choice small{display:block;color:#bbcddd;font-size:13px;line-height:1.45;margin-top:6px;max-width:29ch}
.cbx-start .cbx-arrow{font-size:22px;line-height:1;color:#9fd7f4;justify-self:end}
.cbx-start .cbx-footer{margin:20px 0 0;padding-top:16px;border-top:1px solid #2e4052;display:flex;justify-content:flex-end}
body main.dj-reference .cbx-start button.cbx-link{border:0!important;background:transparent!important;color:#c0d7e8!important;cursor:pointer;font-size:13px!important;padding:7px 0!important;min-height:32px!important;text-decoration:none}
body main.dj-reference .cbx-start button.cbx-link:hover{color:#fff!important;text-decoration:underline}
.cbx-start button:focus-visible{outline:2px solid #a7e4ff;outline-offset:3px}
@media(max-width:550px){body .cbx-start{width:calc(100vw - 18px);max-height:calc(100dvh - 18px);border-radius:14px}.cbx-start .cbx-content{padding:22px 18px}.cbx-start .cbx-header{margin-bottom:22px}.cbx-start .cbx-choices{grid-template-columns:1fr;gap:9px}body main.dj-reference .cbx-start button.cbx-choice{grid-template-columns:48px minmax(0,1fr) 22px;grid-template-rows:1fr;align-items:center;gap:12px;min-height:110px;padding:14px!important}.cbx-start .cbx-choice svg{width:48px;height:48px}.cbx-start .cbx-choice strong{font-size:17px}.cbx-start .cbx-choice small{font-size:12px}.cbx-start .cbx-footer{margin-top:12px;padding-top:8px}}
`;

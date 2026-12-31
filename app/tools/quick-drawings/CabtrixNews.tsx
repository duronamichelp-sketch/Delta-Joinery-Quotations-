'use client';
import {useEffect,useRef,useState,type FormEvent,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {useDeltaAccount,type CabtrixFeedbackKind,type CabtrixFeedbackEntry} from '../../CloudSync';
import {useStaffTranslation} from '../../staffLanguage';

const released=[
 {title:'Accounts',description:'Manage your profile, email and password.'},
 {title:'Free Build',description:'Create custom parts and assemblies.'},
 {title:'Under-stairs',description:'Design custom under-stair storage.'},
];
const upcoming=[
 {title:'Stairs',description:'Dedicated stair design and planning tools.'},
 {title:'Quotations',description:'Prepare and manage joinery quotations.'},
 {title:'Full 3D renders',description:'Visualise completed designs with realistic renders.'},
 {title:'CNC exports',description:'Export designs for CNC production.'},
 {title:'3D printing / STL files',description:'Export printable 3D models in STL format.'},
];
type View='updates'|'feature'|'feedback'|'inbox';

function PanelDialog({title,children,onClose,busy=false}:{title:string;children:ReactNode;onClose:()=>void;busy?:boolean}){
 const ref=useRef<HTMLDialogElement>(null),tr=useStaffTranslation();
 useEffect(()=>{const el=ref.current;if(el&&!el.open){el.showModal();el.querySelector<HTMLElement>('h2')?.focus({preventScroll:true});}return()=>el?.close();},[]);
 return createPortal(<dialog id="cbxn-dialog" aria-labelledby="cbxn-dialog-title" ref={ref} onCancel={e=>{e.preventDefault();e.stopPropagation();if(!busy)onClose();}}>
  <style>{styles}</style><div className="cbxn-dialog-head"><h2 id="cbxn-dialog-title" tabIndex={-1}>{title}</h2><button className="cbxn-outline" type="button" disabled={busy} onClick={onClose}>{tr('Close')}</button></div>{children}
 </dialog>,document.body);
}

export default function CabtrixNews(){
 const account=useDeltaAccount(),tr=useStaffTranslation();
 const [view,setView]=useState<View|null>(null),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[sent,setSent]=useState(false),[entries,setEntries]=useState<CabtrixFeedbackEntry[]>([]);
 function open(next:View){setMessage('');setError('');setSent(false);setView(next);if(next==='inbox')void loadInbox();}
 async function loadInbox(){
  if(!account?.canManageCabtrixFeedback)return;
  setBusy(true);setError('');setEntries([]);
  try{setEntries(await account.listCabtrixFeedback());}
  catch{setError('Could not load feedback. Please try again.');}
  finally{setBusy(false);}
 }
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(!account||busy||(view!=='feature'&&view!=='feedback'))return;
  const text=message.trim();
  if(text.length<3||text.length>2000){setError('Enter a message between 3 and 2,000 characters.');return;}
  setBusy(true);setError('');
  try{await account.submitCabtrixFeedback(view as CabtrixFeedbackKind,text);setSent(true);setMessage('');}
  catch{setError('Could not submit your message. Please try again.');}
  finally{setBusy(false);}
 }
 function close(){if(!busy){setView(null);setError('');}}
 return <>
  <section className="cbxn-panel" aria-labelledby="cbxn-title">
   <style>{styles}</style>
   <div className="cbxn-heading"><div className="cbxn-title-wrap"><h2 id="cbxn-title">{tr('News & Updates')}</h2><span className="cbxn-version">v1.3</span></div><button className="cbxn-link" type="button" onClick={()=>open('updates')}>{tr('View all updates')} <span aria-hidden="true">→</span></button></div>
   <div className="cbxn-body">
    <div className="cbxn-releases">
     <div className="cbxn-new"><h3>{tr('New in version 1.3')}</h3><ul>{released.map(item=><li key={item.title}><span className="cbxn-dot cbxn-dot-new" aria-hidden="true">✓</span><div><strong>{tr(item.title)}</strong><small>{tr(item.description)}</small></div></li>)}</ul></div>
     <div className="cbxn-next"><h3>{tr('Coming next')}</h3><ul>{upcoming.map(item=><li key={item.title}><span className="cbxn-dot" aria-hidden="true"/><strong>{tr(item.title)}</strong></li>)}</ul></div>
    </div>
    <aside className="cbxn-help"><h3>{tr('Help shape CABTRIX')}</h3><p>{tr('Tell us what you’d like to see next.')}</p><button className="cbxn-gold" type="button" onClick={()=>open('feature')}>{tr('Request a feature')}</button><button className="cbxn-outline" type="button" onClick={()=>open('feedback')}>{tr('Send feedback')}</button>{account?.canManageCabtrixFeedback&&<button className="cbxn-link cbxn-inbox-link" type="button" onClick={()=>open('inbox')}>{tr('Feedback inbox')} →</button>}</aside>
   </div>
  </section>
  {view==='updates'&&<PanelDialog title={tr('CABTRIX version 1.3')} onClose={close}>
   <div className="cbxn-detail"><h3>{tr('New in version 1.3')}</h3>{released.map(item=><div className="cbxn-detail-row" key={item.title}><strong>{tr(item.title)}</strong><p>{tr(item.description)}</p></div>)}<h3>{tr('Coming next')}</h3>{upcoming.map(item=><div className="cbxn-detail-row" key={item.title}><strong>{tr(item.title)}</strong><p>{tr(item.description)}</p></div>)}</div>
  </PanelDialog>}
  {(view==='feature'||view==='feedback')&&<PanelDialog title={tr(view==='feature'?'Request a feature':'Send feedback')} onClose={close} busy={busy}>
   {sent?<div className="cbxn-success" role="status"><strong>{tr('Thank you!')}</strong><p>{tr('Your message has been received.')}</p><button type="button" className="cbxn-gold" onClick={close}>{tr('Done')}</button></div>:<form className="cbxn-form" onSubmit={submit}><label htmlFor="cbxn-message">{tr(view==='feature'?'What feature would you like to see?':'What would you like us to improve?')}</label><textarea id="cbxn-message" rows={5} maxLength={2000} minLength={3} required value={message} onChange={e=>setMessage(e.target.value)} placeholder={tr('Write your message here...')}/><small>{tr('Your signed-in email will be included so we can respond.')} · {message.length}/2000</small>{!account&&<p role="status">{tr('Sign in to send a message.')}</p>}{error&&<p className="cbxn-error" role="alert">{tr(error)}</p>}<button type="submit" className="cbxn-gold" disabled={busy||!account||message.trim().length<3}>{tr(busy?'Sending…':'Send')}</button></form>}
  </PanelDialog>}
  {view==='inbox'&&account?.canManageCabtrixFeedback&&<PanelDialog title={tr('Feedback inbox')} onClose={close} busy={busy}><div className="cbxn-detail">{busy?<p role="status">{tr('Loading feedback…')}</p>:error?<><p role="alert" className="cbxn-error">{tr(error)}</p><button type="button" className="cbxn-outline" onClick={()=>void loadInbox()}>{tr('Retry')}</button></>:entries.length===0?<p>{tr('No feedback submitted yet.')}</p>:entries.map(entry=><article className="cbxn-detail-row" key={entry.id}><div className="cbxn-entry-meta"><strong>{tr(entry.kind==='feature'?'Feature request':'Feedback')}</strong><small>{new Date(entry.created_at).toLocaleDateString()}</small></div><small>{entry.sender_email||tr('Signed-in user')}</small><p className="cbxn-entry-message">{entry.message}</p></article>)}</div></PanelDialog>}
 </>;
}

const styles=`
#cbx-start-dialog .cbxn-panel{margin:24px 0 0;padding:16px 18px 17px;border:1px solid #525054;border-radius:13px;background:linear-gradient(145deg,#191a1c,#121315);color:#f5f5f5}
#cbx-start-dialog .cbxn-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 0 12px;border-bottom:1px solid #3b3b3e}
#cbx-start-dialog .cbxn-title-wrap{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
#cbx-start-dialog .cbxn-heading h2{color:#f5f5f5!important;font-size:22px!important;letter-spacing:-.025em;font-weight:700!important;margin:0!important;line-height:1.2}
#cbx-start-dialog .cbxn-version{color:#f6cb78;background:#34291a;border:1px solid #6c522b;border-radius:6px;padding:3px 7px;font-size:12px;font-weight:700;white-space:nowrap;line-height:1.3}
#cbx-start-dialog .cbxn-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(210px,25%);gap:20px;padding-top:13px}
#cbx-start-dialog .cbxn-releases{display:grid;grid-template-columns:1.15fr .85fr;gap:20px;min-width:0}
#cbx-start-dialog .cbxn-new,#cbx-start-dialog .cbxn-next{min-width:0}
#cbx-start-dialog .cbxn-releases h3{margin:0 0 8px!important;color:#eac67e!important;font-size:13px!important;font-weight:650!important;letter-spacing:.025em;line-height:1.35}
#cbx-start-dialog .cbxn-releases ul{margin:0!important;padding:0!important;list-style:none!important}
#cbx-start-dialog .cbxn-releases li{display:flex;align-items:flex-start;gap:9px;padding:7px 0;border-top:1px solid #363638;list-style:none!important;margin:0;min-width:0}
#cbx-start-dialog .cbxn-releases li:first-child{border-top:0}
#cbx-start-dialog .cbxn-releases strong{display:block;color:#f5f5f5!important;font-size:14px!important;font-weight:650!important;line-height:1.28;margin:0!important}
#cbx-start-dialog .cbxn-releases small{display:block;color:#b8b8ba!important;font-size:12px!important;font-weight:400!important;line-height:1.4;margin-top:3px;overflow-wrap:anywhere}
#cbx-start-dialog .cbxn-dot{flex:none;width:7px;height:7px;border:1px solid #d5ab61;border-radius:50%;margin:5px 5px 0 4px}
#cbx-start-dialog .cbxn-dot-new{width:17px;height:17px;border:1px solid #ad8a4c;color:#f4c974;text-align:center;line-height:15px;font-size:11px;margin:0;border-radius:5px}
#cbx-start-dialog .cbxn-help{border-left:1px solid #454548;padding:0 0 0 19px;min-width:0}
#cbx-start-dialog .cbxn-help h3{color:#fff!important;font-size:17px!important;font-weight:700!important;margin:0 0 5px!important;line-height:1.3}
#cbx-start-dialog .cbxn-help p{font-size:13px!important;line-height:1.4;color:#c1c1c4!important;margin:0 0 13px!important}
#cbx-start-dialog .cbxn-panel button,#cbxn-dialog button{font-family:Arial,Helvetica,sans-serif!important;letter-spacing:normal!important;text-transform:none!important;line-height:1.25!important;box-shadow:none!important;cursor:pointer}
#cbx-start-dialog button.cbxn-gold,#cbxn-dialog button.cbxn-gold{background:linear-gradient(145deg,#ffe09a,#d39b43)!important;color:#161109!important;border:1px solid #ffdc91!important;font-weight:700!important;border-radius:8px!important;padding:9px 12px!important;font-size:13px!important;min-height:36px}
#cbx-start-dialog button.cbxn-outline,#cbxn-dialog button.cbxn-outline{background:#121315!important;color:#f4f4f4!important;border:1px solid #b18f54!important;border-radius:8px!important;padding:9px 12px!important;font-weight:600!important;font-size:13px!important;min-height:36px}
#cbx-start-dialog .cbxn-help button.cbxn-gold,#cbx-start-dialog .cbxn-help button.cbxn-outline{display:block;width:100%;margin:0 0 8px}
#cbx-start-dialog button.cbxn-link{background:transparent!important;color:#f3c776!important;border:0!important;padding:3px 0!important;font-size:13px!important;font-weight:600!important;white-space:nowrap;text-align:left!important}
#cbx-start-dialog button.cbxn-link:hover{text-decoration:underline}
#cbx-start-dialog button.cbxn-inbox-link{font-size:12px!important}
#cbxn-dialog{color-scheme:dark;box-sizing:border-box;width:min(560px,calc(100vw - 28px));max-width:100%;max-height:calc(100dvh - 36px);padding:22px;margin:auto;border:1px solid #68605a;border-radius:13px;background:#191a1d!important;color:#f6f6f6!important;overflow:auto;box-shadow:0 18px 65px #000b;font-family:Arial,Helvetica,sans-serif!important;z-index:10001}
#cbxn-dialog:not([open]){display:none}
#cbxn-dialog::backdrop{background:#0009}
#cbxn-dialog *{box-sizing:border-box}
#cbxn-dialog .cbxn-dialog-head{display:flex;justify-content:space-between;align-items:center;gap:10px;padding-bottom:15px;border-bottom:1px solid #444;margin-bottom:15px}
#cbxn-dialog h2{color:#fff!important;font-size:23px!important;margin:0!important;line-height:1.2!important}
#cbxn-dialog h3{color:#f3cb7e!important;font-size:15px!important;margin:15px 0 5px!important}
#cbxn-dialog strong{font-size:14px!important;color:#fff!important}
#cbxn-dialog p{color:#c9c9cd!important;font-size:13px!important;line-height:1.45!important;margin:4px 0 6px!important}
#cbxn-dialog .cbxn-detail-row{padding:10px 0;border-bottom:1px solid #3b3b40}
#cbxn-dialog .cbxn-detail-row:last-child{border-bottom:0}
#cbxn-dialog .cbxn-form{display:grid;gap:10px;margin:0}
#cbxn-dialog label{display:block;color:#eee!important;font-size:14px!important;font-weight:600!important}
#cbxn-dialog textarea{display:block;width:100%;resize:vertical;min-height:125px;max-height:45vh;border:1px solid #505157!important;border-radius:8px!important;background:#101114!important;color:#fff!important;-webkit-text-fill-color:#fff!important;box-shadow:none!important;padding:11px!important;font:14px Arial,Helvetica,sans-serif!important}
#cbxn-dialog small{font-size:12px!important;color:#b5b5b9!important}
#cbxn-dialog button:disabled{opacity:.55!important;cursor:default}
#cbxn-dialog .cbxn-error{color:#ffb5a7!important}
#cbxn-dialog .cbxn-success{display:grid;gap:9px}
#cbxn-dialog .cbxn-entry-meta{display:flex;align-items:center;justify-content:space-between;gap:8px}
#cbxn-dialog .cbxn-entry-message{white-space:pre-wrap;overflow-wrap:anywhere}
#cbxn-dialog button:focus-visible,#cbxn-dialog textarea:focus-visible{outline:2px solid #ffcc70!important;outline-offset:2px}
@media(max-width:900px){#cbx-start-dialog .cbxn-body{grid-template-columns:1fr;gap:12px}#cbx-start-dialog .cbxn-help{border-left:0;border-top:1px solid #454548;padding:12px 0 0}#cbx-start-dialog .cbxn-help button.cbxn-gold,#cbx-start-dialog .cbxn-help button.cbxn-outline{display:inline-block;width:auto;margin-right:8px}}
@media(max-width:550px){#cbx-start-dialog .cbxn-panel{margin-top:20px;padding:13px}#cbx-start-dialog .cbxn-heading{align-items:flex-start;flex-wrap:wrap;gap:6px 12px}#cbx-start-dialog .cbxn-title-wrap{min-width:0;gap:6px}#cbx-start-dialog .cbxn-heading button.cbxn-link{flex:0 0 auto;width:auto!important}#cbx-start-dialog .cbxn-heading h2{font-size:19px!important}#cbx-start-dialog .cbxn-releases{grid-template-columns:1fr;gap:12px}#cbx-start-dialog .cbxn-help button.cbxn-gold,#cbx-start-dialog .cbxn-help button.cbxn-outline{display:block;width:100%;margin-right:0}#cbxn-dialog{padding:17px}}
`;

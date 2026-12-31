'use client';
import {useEffect,useRef,useState,type ChangeEvent,type FormEvent} from 'react';
import {createPortal} from 'react-dom';
import {useDeltaAccount} from '../../CloudSync';
import {useStaffTranslation} from '../../staffLanguage';

type Props={onClose:()=>void;onBackToTools?:()=>void};
type Feedback={text:string;error?:boolean};
function UserIcon(){return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.6 21v-2a7.4 7.4 0 0 1 14.8 0v2"/></svg>}

async function preparePhoto(file:File):Promise<string>{
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Choose a JPG, PNG or WebP photo.');
 if(file.size>5*1024*1024)throw new Error('Choose a photo under 5 MB.');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();
  await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(new Error('Could not read this photo.'));img.src=url;});
  const size=Math.min(img.naturalWidth,img.naturalHeight);
  if(!size)throw new Error('Could not read this photo.');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  if(!ctx)throw new Error('Photo upload is unavailable on this device.');
  for(const pixels of [120,100,80,64]){
   canvas.width=pixels;canvas.height=pixels;
   ctx.fillStyle='#18191b';ctx.fillRect(0,0,pixels,pixels);
   ctx.drawImage(img,(img.naturalWidth-size)/2,(img.naturalHeight-size)/2,size,size,0,0,pixels,pixels);
   for(const quality of [.84,.65,.45,.28]){
    const photo=canvas.toDataURL('image/jpeg',quality);
    if(photo.length<=3800&&photo.startsWith('data:image/jpeg;base64,'))return photo;
   }
  }
  throw new Error('Could not compress this photo. Try a different one.');
 }finally{URL.revokeObjectURL(url);}
}

export default function CabtrixAccount({onClose,onBackToTools}:Props){
 const account=useDeltaAccount(),tr=useStaffTranslation(),dialog=useRef<HTMLDialogElement>(null),fileInput=useRef<HTMLInputElement>(null);
 const [busy,setBusy]=useState<'photo'|'email'|'password'|null>(null);
 const [photoFeedback,setPhotoFeedback]=useState<Feedback|null>(null),[emailFeedback,setEmailFeedback]=useState<Feedback|null>(null),[passwordFeedback,setPasswordFeedback]=useState<Feedback|null>(null);
 const [email,setEmail]=useState(''),[currentPassword,setCurrentPassword]=useState(''),[newPassword,setNewPassword]=useState(''),[confirmPassword,setConfirmPassword]=useState('');
 const loginEmail=account?.loginEmail||'';
 useEffect(()=>{const el=dialog.current;if(el&&!el.open){el.showModal();el.querySelector<HTMLElement>('#cbx-account-title')?.focus({preventScroll:true});}return()=>el?.close();},[]);
 async function uploadPhoto(event:ChangeEvent<HTMLInputElement>){
  const file=event.target.files?.[0];event.target.value='';
  if(!file||!account||busy)return;
  setBusy('photo');setPhotoFeedback(null);
  try{await account.updateProfilePhoto(await preparePhoto(file));setPhotoFeedback({text:'Profile photo updated.'});}
  catch(e){setPhotoFeedback({text:e instanceof Error?e.message:'Could not update profile photo.',error:true});}
  finally{setBusy(null);}
 }
 async function removePhoto(){
  if(!account||busy)return;setBusy('photo');setPhotoFeedback(null);
  try{await account.updateProfilePhoto('');setPhotoFeedback({text:'Profile photo removed.'});}
  catch(e){setPhotoFeedback({text:e instanceof Error?e.message:'Could not remove profile photo.',error:true});}
  finally{setBusy(null);}
 }
 async function updateEmail(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(!account||busy)return;
  const value=email.trim();
  if(!value||value.toLowerCase()===loginEmail.toLowerCase()){setEmailFeedback({text:'Enter a different email address.',error:true});return;}
  setBusy('email');setEmailFeedback(null);
  try{const confirmed=await account.updateLoginEmail(value);setEmail('');setEmailFeedback({text:confirmed?'Email address updated.':'Check your email inbox and follow the confirmation link(s). Your current login stays active until the change is confirmed.'});}
  catch(e){setEmailFeedback({text:e instanceof Error?e.message:'Could not update email.',error:true});}
  finally{setBusy(null);}
 }
 async function updatePassword(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(!account||busy)return;
  if(newPassword.length<8){setPasswordFeedback({text:'Use at least 8 characters.',error:true});return;}
  if(newPassword!==confirmPassword){setPasswordFeedback({text:'New passwords do not match.',error:true});return;}
  if(newPassword===currentPassword){setPasswordFeedback({text:'Choose a different password.',error:true});return;}
  setBusy('password');setPasswordFeedback(null);
  try{await account.updateLoginPassword(currentPassword,newPassword);setCurrentPassword('');setNewPassword('');setConfirmPassword('');setPasswordFeedback({text:'Password changed successfully.'});}
  catch(e){setPasswordFeedback({text:e instanceof Error?e.message:'Could not change password.',error:true});}
  finally{setBusy(null);}
 }
 function feedback(value:Feedback|null){return value&&<p className={value.error?'cbxa-feedback cbxa-error':'cbxa-feedback'} role={value.error?'alert':'status'}>{tr(value.text)}</p>;}
 return createPortal(<dialog id="cbx-account-dialog" ref={dialog} aria-labelledby="cbx-account-title" onCancel={e=>{e.preventDefault();if(!busy)onClose();}}>
  <style>{styles}</style>
  <div className="cbxa-shell">
   <header className="cbxa-header"><img src="/cabtrix-start/screw-logo.svg" alt="CABTRIX"/><div><button type="button" className="cbxa-outline" disabled={!!busy} onClick={onClose}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg>{tr('Back')}</button>{account&&<button type="button" className="cbxa-outline" disabled={!!busy} onClick={account.signOut}>{tr('Sign out')}</button>}</div></header>
   <main className="cbxa-main">
    <h1 id="cbx-account-title" tabIndex={-1}>{tr('My Account')}</h1>
    {!account?<section className="cbxa-panel"><p>{tr('Sign in to manage your account.')}</p></section>:<>
    <section className="cbxa-panel cbxa-photo">
     <div className="cbxa-avatar">{account.profilePhoto?<img src={account.profilePhoto} alt={tr('Profile photo')}/>:<UserIcon/>}</div>
     <div className="cbxa-profile-details"><h2>{tr('Profile photo')}</h2><p>{loginEmail||tr('No email address added')}</p><div className="cbxa-actions"><button type="button" className="cbxa-gold" disabled={!!busy} onClick={()=>fileInput.current?.click()}>{busy==='photo'?tr('Saving…'):tr(account.profilePhoto?'Change photo':'Upload photo')}</button>{account.profilePhoto&&<button type="button" className="cbxa-outline" disabled={!!busy} onClick={()=>void removePhoto()}>{tr('Remove photo')}</button>}</div><input ref={fileInput} className="cbxa-file" type="file" aria-label={tr('Upload profile photo')} accept="image/jpeg,image/png,image/webp" onChange={uploadPhoto}/><small>{tr('JPG, PNG or WebP · Max 5 MB')}</small>{feedback(photoFeedback)}</div>
    </section>
    <div className="cbxa-grid">
     <section className="cbxa-panel"><h2>{tr('Email address')}</h2><p className="cbxa-description">{tr('Manage the email you use to sign in.')}</p><form onSubmit={updateEmail}><label>{tr('Current email')}<div className="cbxa-current">{loginEmail||tr('Not added')}</div></label><label>{tr(loginEmail?'New email address':'Email address')}<input type="email" required autoComplete="email" maxLength={254} value={email} onChange={e=>{setEmail(e.target.value);setEmailFeedback(null);}} placeholder="name@example.com"/></label><button className="cbxa-gold" disabled={!!busy} type="submit">{busy==='email'?tr('Saving…'):tr(loginEmail?'Update email':'Add email')}</button>{feedback(emailFeedback)}</form></section>
     <section className="cbxa-panel"><h2>{tr('Password')}</h2><p className="cbxa-description">{tr('Change your account password securely.')}</p><form onSubmit={updatePassword}><label>{tr('Current password')}<input type="password" autoComplete="current-password" required value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)} placeholder={tr('Enter current password')}/></label><label>{tr('New password')}<input type="password" autoComplete="new-password" minLength={8} required value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder={tr('At least 8 characters')}/></label><label>{tr('Confirm new password')}<input type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder={tr('Repeat new password')}/></label><button className="cbxa-gold" disabled={!!busy||!loginEmail} type="submit">{busy==='password'?tr('Saving…'):tr('Change password')}</button>{!loginEmail&&<small>{tr('Add an email address first.')}</small>}{feedback(passwordFeedback)}</form></section>
    </div>
    </>}
    {onBackToTools&&<button type="button" className="cbxa-tools" disabled={!!busy} onClick={onBackToTools}>&larr; {tr('Back to Tools')}</button>}
   </main>
  </div>
 </dialog>,document.body);
}

const styles=`
#cbx-account-dialog{color-scheme:dark!important;position:fixed;inset:0;box-sizing:border-box;margin:0;padding:0;width:100%;height:100dvh;max-width:none;max-height:none;overflow:auto;border:0;border-radius:0;background:radial-gradient(ellipse at 50% 35%,#1b1b1d 0%,#101113 45%,#08090a 95%)!important;color:#f5f5f5!important;font-family:Arial,Helvetica,sans-serif;box-shadow:none}
#cbx-account-dialog:not([open]){display:none}
#cbx-account-dialog::backdrop{background:#08090a}
#cbx-account-dialog *{box-sizing:border-box}
#cbx-account-dialog .cbxa-shell{min-height:100%}
#cbx-account-dialog .cbxa-header{height:64px;min-height:64px;padding:0 28px;display:flex;align-items:center;justify-content:space-between;gap:14px;border-bottom:1px solid #444;background:#0d0e10}
#cbx-account-dialog .cbxa-header>img{display:block;width:196px;height:auto;max-width:42%;max-height:38px;object-fit:contain}
#cbx-account-dialog .cbxa-header>div,#cbx-account-dialog .cbxa-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#cbx-account-dialog .cbxa-main{max-width:900px;padding:30px 26px 36px;margin:0 auto}
#cbx-account-dialog h1{font-size:34px!important;font-weight:750!important;line-height:1.16!important;letter-spacing:-.03em;color:#fff!important;margin:0 0 20px!important;outline:none!important}
#cbx-account-dialog h2{color:#fff!important;font-size:18px!important;font-weight:700!important;line-height:1.25!important;margin:0 0 8px!important;letter-spacing:-.02em}
#cbx-account-dialog p{color:#b4b5b8!important;font-size:13px!important;font-weight:400!important;line-height:1.45!important;margin:0 0 9px!important;overflow-wrap:anywhere}
#cbx-account-dialog .cbxa-panel{padding:20px;border:1px solid #444549;border-radius:12px;background:linear-gradient(145deg,#222326,#151619)!important;box-shadow:0 12px 30px #0003;min-width:0}
#cbx-account-dialog .cbxa-photo{display:flex;align-items:center;gap:17px;margin-bottom:16px}
#cbx-account-dialog .cbxa-avatar{display:grid;place-items:center;flex:none;width:80px;height:80px;overflow:hidden;border:1px solid #d5a659;color:#facb76;border-radius:50%;background:#101113}
#cbx-account-dialog .cbxa-avatar img{width:100%;height:100%;object-fit:cover}
#cbx-account-dialog .cbxa-avatar svg{width:39px;height:39px}
#cbx-account-dialog .cbxa-profile-details{flex:1;min-width:0}
#cbx-account-dialog .cbxa-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}
#cbx-account-dialog .cbxa-description{margin-bottom:14px!important}
#cbx-account-dialog form{display:flex;flex-direction:column;gap:11px;margin:0}
#cbx-account-dialog label{display:flex;flex-direction:column;gap:5px;color:#e3e3e5!important;font-size:13px!important;font-weight:550!important;margin:0!important}
#cbx-account-dialog input:not([type=file]),#cbx-account-dialog .cbxa-current{background:#101113!important;border:1px solid #4a4b50!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border-radius:7px!important;min-height:39px;padding:9px 11px!important;font-size:14px!important;font-family:inherit!important;outline:none;box-shadow:none!important;width:100%;overflow-wrap:anywhere}
#cbx-account-dialog .cbxa-current{color:#b4b5b8!important;-webkit-text-fill-color:#b4b5b8!important}
#cbx-account-dialog input::placeholder{color:#909195!important;-webkit-text-fill-color:#909195!important;opacity:1}
#cbx-account-dialog input:focus{border-color:#f7c874!important}
#cbx-account-dialog button{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:8px 13px!important;min-height:36px;border-radius:8px!important;line-height:1.2!important;font-size:13px!important;font-family:inherit!important;text-transform:none!important;letter-spacing:normal!important;cursor:pointer;box-shadow:none!important;width:auto!important;min-width:0!important;text-align:center}
#cbx-account-dialog button.cbxa-gold{background:linear-gradient(145deg,#ffe09a,#d39b43)!important;color:#14110b!important;border:1px solid #ffdc91!important;font-weight:700!important}
#cbx-account-dialog button.cbxa-outline{background:#18191c!important;color:#fff!important;border:1px solid #515257!important;font-weight:500!important}
#cbx-account-dialog button:hover:not(:disabled){filter:brightness(1.13)}
#cbx-account-dialog button:disabled{opacity:.55!important;cursor:default}
#cbx-account-dialog button:focus-visible{outline:2px solid #ffcc70!important;outline-offset:3px}
#cbx-account-dialog button svg{width:17px;height:17px}
#cbx-account-dialog .cbxa-file{display:none}
#cbx-account-dialog small{display:block;color:#a8a9ad!important;font-size:12px!important;margin-top:8px;line-height:1.5}
#cbx-account-dialog .cbxa-feedback{color:#a7e4ba!important;margin:8px 0 0!important}
#cbx-account-dialog .cbxa-error{color:#ffb5a7!important}
#cbx-account-dialog .cbxa-header button{min-height:38px;font-size:14px!important}
#cbx-account-dialog button.cbxa-tools{background:transparent!important;border:0!important;color:#b5b5b8!important;padding:18px 0 0!important}
@media(max-width:680px){
 #cbx-account-dialog .cbxa-header{height:58px;min-height:58px;padding:0 14px;gap:8px}
 #cbx-account-dialog .cbxa-header>img{width:150px;max-width:38%;max-height:34px}
 #cbx-account-dialog .cbxa-header>div{gap:6px;flex-wrap:nowrap}
 #cbx-account-dialog .cbxa-header button{font-size:12px!important;padding:8px!important;min-height:36px}
 #cbx-account-dialog .cbxa-main{padding:22px 14px 30px}
 #cbx-account-dialog h1{font-size:30px!important;margin-bottom:16px!important}
 #cbx-account-dialog .cbxa-grid{grid-template-columns:1fr;gap:14px}
 #cbx-account-dialog .cbxa-panel{padding:18px}
 #cbx-account-dialog .cbxa-photo{align-items:flex-start;gap:14px;margin-bottom:14px}
 #cbx-account-dialog .cbxa-avatar{width:66px;height:66px}
 #cbx-account-dialog .cbxa-avatar svg{width:36px;height:36px}
 #cbx-account-dialog .cbxa-actions{gap:7px}
}
`;

'use client';
import {useEffect,useRef} from 'react';
import {useStaffTranslation} from '../../staffLanguage';
export type ProjectCategory='workspace'|'free-build'|'floor-plan';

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
     <div className="cbx-diagram"><svg viewBox="0 0 360 202" aria-hidden="true">
     <g fill="none" stroke="#718fa5" strokeWidth=".8" strokeDasharray="4 4" opacity=".8"><path d="M42 169H322M66 31V184M270 25V181M95 53H314"/></g>
     <g stroke="#86c7e5" strokeWidth="1.25" strokeLinejoin="round">
      <path d="M100 48 183 15 278 51 195 84Z" fill="#466f86" fillOpacity=".38"/><path d="M195 84 278 51V146L195 179Z" fill="#244c65" fillOpacity=".7"/><path d="M100 48 195 84V179L100 143Z" fill="#162e40"/>
      <path d="M106 57 189 89V172L106 140Z" fill="#29465a"/><path d="m109 91 77 29m-77-8 77 29M151 74v33M108 121l78 29" fill="none"/>
      <path d="m114 67 31 12v22l-31-12Zm42 16 28 11v22l-28-11Zm-42 45 70 27v12l-70-27Z" fill="#51798e" fillOpacity=".25"/>
      <path d="M145 83v10M158 88v10m-21 44 24 9" stroke="#d4e9f4" strokeWidth="1.5"/>
      <path d="m278 51 6-2v97l-89 36-95-37v-2m93-58 85-34M200 86v87" fill="none"/>
      <path d="m220 70 31-12v76l-31 13Z" strokeDasharray="3 3" fill="none" opacity=".55"/>
     </g>
     <g fill="none" stroke="#85a6be" strokeWidth=".8"><path d="M100 46H77m23 99H77M81 47v98m-4-95 8-6m-8 103 8-6M99 148l-10 15m105 20-10 15M92 162l96 36m-99-31 7-10m87 44 7-10M195 84l10-17m73-16 10-17M205 67l83-33m-83 38 1-10m82-23 1-10"/></g>
     <g fill="#a9c5d9" fontSize="10" fontFamily="monospace"><text x="69" y="106" transform="rotate(-90 69 106)">720 mm</text><text x="126" y="181" transform="rotate(20 126 181)">600 mm</text><text x="228" y="54" transform="rotate(-22 228 54)">560 mm</text></g>
     <g stroke="#7abbdc" strokeWidth="1" fill="none"><path d="M32 170v-19m0 19 18 7m-18-7-15 6"/><path d="m32 151-2 4m20 22-4-4m-29 3 4-1"/></g>
     <g fill="#91b9d1" fontSize="8" fontFamily="monospace"><text x="29" y="147">Y</text><text x="52" y="182">X</text><text x="8" y="181">Z</text></g>
    </svg></div>
     <span><strong>{tr('Start a project')}</strong><small>{tr('Units, furniture, stairs and doors in one workspace.')}</small></span><span className="cbx-arrow" aria-hidden="true">→</span>
    </button>
    <button className="cbx-choice" type="button" onClick={()=>start('free-build')}>
     <div className="cbx-diagram"><svg viewBox="0 0 360 202" aria-hidden="true">
     <g fill="none" stroke="#718fa5" strokeWidth=".8" strokeDasharray="4 4"><path d="M55 147H316M74 23V178M146 32V168M225 32V159M273 43V173"/></g>
     <g stroke="#86c7e5" strokeWidth="1.25" strokeLinejoin="round">
      <path d="M96 48 205 20 205 115 96 143Z" fill="#3e657d" fillOpacity=".65"/><path d="M85 43 194 15 205 20 96 48Z" fill="#789bb0" fillOpacity=".5"/><path d="M85 43 96 48V143L85 138Z" fill="#23465c"/><path d="M96 143 205 115 278 144 168 175Z" fill="#547d94" fillOpacity=".55"/><path d="M96 143 168 175V181L96 149Z" fill="#294d65"/><path d="M168 175 278 144V150L168 181Z" fill="#17394f"/>
      <g fill="#122636" stroke="#b1d5e8"><ellipse cx="124" cy="72" rx="8" ry="10" transform="rotate(14 124 72)"/><ellipse cx="174" cy="59" rx="8" ry="10" transform="rotate(14 174 59)"/><ellipse cx="124" cy="116" rx="8" ry="10" transform="rotate(14 124 116)"/><ellipse cx="174" cy="103" rx="8" ry="10" transform="rotate(14 174 103)"/><ellipse cx="171" cy="150" rx="12" ry="5" transform="rotate(-14 171 150)"/><ellipse cx="228" cy="137" rx="12" ry="5" transform="rotate(-14 228 137)"/></g>
      <path d="M98 143 205 115" stroke="#dfc088" strokeDasharray="2 2" strokeWidth="2"/>
      <path d="M124 57v30m-15-15h30m35-28v30m-15-15h30" fill="none" stroke="#7097af" strokeWidth=".6" strokeDasharray="3 2"/>
     </g>
     <g fill="none" stroke="#85a6be" strokeWidth=".8"><path d="M83 43H60m23 100H60M64 43v100m-4-97 8-6m-8 102 8-6M95 40 84 25m111-9-11-14M87 26 188 3m-104 28 6-10m95-14 6-9M277 144l22 4m-22 8 22 4M295 148v12m-3-9 6-6m-6 18 6-6M174 59l55-24h42"/></g>
     <g fill="#a9c5d9" fontSize="10" fontFamily="monospace"><text x="53" y="111" transform="rotate(-90 53 111)">60 mm</text><text x="124" y="17" transform="rotate(-13 124 17)">80 mm</text><text x="301" y="157">5</text><text x="235" y="30">Ø 8</text></g>
     <g stroke="#7abbdc" strokeWidth="1" fill="none"><path d="M32 170v-19m0 19 18 7m-18-7-15 6"/><path d="m32 151-2 4m20 22-4-4m-29 3 4-1"/></g><g fill="#91b9d1" fontSize="8" fontFamily="monospace"><text x="29" y="147">Y</text><text x="52" y="182">X</text><text x="8" y="181">Z</text></g>
    </svg></div>
     <span><strong>{tr('Free Build')}</strong><small>{tr('Create custom fixings, brackets, mounts and mechanisms.')}</small></span><span className="cbx-arrow" aria-hidden="true">→</span>
    </button>
    <button className="cbx-choice" type="button" onClick={()=>start('floor-plan')}>
     <div className="cbx-diagram"><svg viewBox="0 0 360 202" aria-hidden="true">
      <g fill="#203c50" stroke="#9bd1e7" strokeWidth="1.2"><path d="M75 26H285V172H75Z"/><path d="M82 33H278V165H82Z" fill="#102536"/></g>
      <g stroke="#c1dfeb" strokeWidth="6" fill="none" strokeLinecap="square"><path d="M162 33V86M162 112V165M82 106H136M168 92H231M255 92H278"/></g>
      <g fill="#102536" stroke="#a2cde1" strokeWidth="1.2"><path d="M101 26H141V33H101ZM211 26H251V33H211ZM278 115H285V148H278ZM101 165H139V172H101Z"/><path d="M136 106V132M136 132A26 26 0 0 0 162 106M231 92V68M231 68A24 24 0 0 1 255 92M162 112H188M188 112A26 26 0 0 1 162 138" fill="none"/><path d="M162 172H194V165H162Z" stroke="none"/><path d="M162 165V133M162 133A32 32 0 0 1 194 165" fill="none"/></g>
      <g stroke="#7babca" fill="#29495e" strokeWidth="1"><rect x="91" y="41" width="56" height="41" rx="1"/><rect x="95" y="44" width="22" height="13" rx="2"/><rect x="121" y="44" width="22" height="13" rx="2"/><path d="M91 61H147"/><rect x="185" y="40" width="83" height="13"/><rect x="199" y="57" width="49" height="27" rx="2"/><path d="M207 57V51H219V57M229 57V51H241V57M207 84V90H219V84M229 84V90H241V84"/><rect x="216" y="111" width="51" height="25" rx="2"/><rect x="219" y="114" width="45" height="8" rx="2"/><path d="M233 122V136M250 122V136"/><rect x="224" y="143" width="36" height="13" rx="3"/><rect x="92" y="116" width="29" height="40" rx="4"/><ellipse cx="106" cy="147" rx="8" ry="6"/><path d="M101 121H111V135H101Z"/></g>
      <g stroke="#82a2b9" strokeWidth=".8" fill="none"><path d="M75 21V10M285 21V10M75 14H285M71 18l8-8M281 18l8-8M70 26H56M70 172H56M60 26V172M56 30l8-8M56 176l8-8M75 178V190M162 178V190M285 178V190M75 186H285M71 190l8-8M158 190l8-8M281 190l8-8"/></g>
      <g fill="#a9c5d9" fontSize="9" fontFamily="monospace" textAnchor="middle"><text x="180" y="11">8 400 mm</text><text x="53" y="99" transform="rotate(-90 53 99)">5 800 mm</text><text x="119" y="183">3 480</text><text x="224" y="183">4 920</text></g>
     </svg></div>
     <span><strong>{tr('Floor Plan')}</strong><small>{tr('Draw rooms, floors and openings. Plan the layout in 2D and 3D.')}</small></span><span className="cbx-arrow" aria-hidden="true">→</span>
    </button>
   </div>
   <footer className="cbx-footer" style={{justifyContent:"space-between"}}><a href="/drawer-organiser.html" target="_blank" rel="noopener" style={{color:"#95ddff",fontWeight:700,padding:"7px 0"}}>{tr("Drawer organiser")} ↗</a><button type="button" className="cbx-link" onClick={onSaved}>{tr('Saved projects')}</button></footer>
  </div>
 </dialog>;
}
const styles=`
body .cbx-start{color-scheme:dark;box-sizing:border-box;position:fixed;inset:0;margin:auto;padding:0;width:min(1160px,calc(100vw - 32px));max-width:none;max-height:calc(100dvh - 28px);overflow:auto;border:1px solid #304658;border-radius:12px;background:#101a25;color:#edf6fb;box-shadow:0 40px 100px #000b;font-family:inherit}
body .cbx-start:not([open]){display:none}
body .cbx-start::backdrop{background:#070e19e8;backdrop-filter:blur(12px)}
.cbx-start .cbx-content{padding:28px 32px;box-sizing:border-box}
.cbx-start .cbx-header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 24px}
.cbx-start .cbx-brand{font-weight:850;font-size:19px;letter-spacing:.14em;color:#e8f4fa}
.cbx-start h1{font-size:clamp(25px,4vw,36px);line-height:1.15;color:#f2f7fb;letter-spacing:-.04em;margin:0 0 22px;font-weight:650}
.cbx-start .cbx-name{display:grid;gap:7px;margin:0 0 18px;font-size:13px;font-weight:600;color:#bfd0de}
body main.dj-reference .cbx-start .cbx-name input{box-sizing:border-box;width:100%;height:46px;padding:10px 12px;border:1px solid #465d74!important;border-radius:9px!important;background:#0b1522!important;color:#f4f8fa!important;font-size:14px!important}
.cbx-start .cbx-name input:focus-visible{outline:2px solid #7dd3fc;outline-offset:2px}
.cbx-start .cbx-choices{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch;gap:12px}
body main.dj-reference .cbx-start button.cbx-choice{box-sizing:border-box;display:grid;position:relative;grid-template-rows:auto 1fr auto;align-content:stretch;justify-items:start;gap:12px;min-width:0;min-height:270px;width:100%;padding:12px 16px 16px!important;border:1px solid #405971!important;border-radius:9px!important;background:#142332!important;color:#e8f4fa!important;text-align:left!important;cursor:pointer;white-space:normal!important}
body main.dj-reference .cbx-start button.cbx-choice:hover{border-color:#85d4f7!important;background:#1e3a4e!important}
.cbx-start .cbx-diagram{box-sizing:border-box;width:100%;aspect-ratio:360/202;display:grid;place-items:center;overflow:hidden;border:1px solid #3b5365;border-radius:5px;background-color:#0b1825;background-image:linear-gradient(#70a1c219 1px,transparent 1px),linear-gradient(90deg,#70a1c219 1px,transparent 1px),linear-gradient(#70a1c21c 1px,transparent 1px),linear-gradient(90deg,#70a1c21c 1px,transparent 1px);background-size:16px 16px,16px 16px,80px 80px,80px 80px}
.cbx-start .cbx-choice svg{width:100%;height:auto;max-height:240px;display:block}
.cbx-start .cbx-choice:hover .cbx-diagram{border-color:#85d4f7;filter:brightness(1.09)}
.cbx-start .cbx-choice strong{display:block;color:#f1f8fb;font-size:19px;font-weight:700;line-height:1.3}
.cbx-start .cbx-choice small{display:block;color:#bbcddd;font-size:13px;line-height:1.45;margin-top:6px;max-width:40ch}
.cbx-start .cbx-arrow{font-size:22px;line-height:1;color:#9fd7f4;justify-self:end}
.cbx-start .cbx-footer{margin:20px 0 0;padding-top:16px;border-top:1px solid #2e4052;display:flex;justify-content:flex-end}
body main.dj-reference .cbx-start button.cbx-link{border:0!important;background:transparent!important;color:#c0d7e8!important;cursor:pointer;font-size:13px!important;padding:7px 0!important;min-height:32px!important;text-decoration:none}
body main.dj-reference .cbx-start button.cbx-link:hover{color:#fff!important;text-decoration:underline}
.cbx-start button:focus-visible{outline:2px solid #a7e4ff;outline-offset:3px}
@media(max-width:820px){body .cbx-start{width:calc(100vw - 18px);max-height:calc(100dvh - 18px);border-radius:14px}.cbx-start .cbx-content{padding:22px 18px}.cbx-start .cbx-header{margin-bottom:22px}.cbx-start .cbx-choices{grid-template-columns:1fr;gap:9px}body main.dj-reference .cbx-start button.cbx-choice{grid-template-columns:minmax(0,1fr) 22px;grid-template-rows:auto 1fr;align-items:center;gap:8px;min-height:0;padding:10px!important}.cbx-start .cbx-diagram{grid-column:1/-1;aspect-ratio:360/160}.cbx-start .cbx-choice svg{height:100%;width:100%;max-height:140px}.cbx-start .cbx-choice strong{font-size:17px}.cbx-start .cbx-choice small{font-size:12px}.cbx-start .cbx-footer{margin-top:12px;padding-top:8px}}
`;

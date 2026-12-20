'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {useStaffTranslation} from '../../staffLanguage';

import type {CabtrixCategory} from '../../../lib/quickDrawings';
export type ProjectCategory=CabtrixCategory;
const types:{id:ProjectCategory;title:string;description:string}[]=[
 {id:'cabinets',title:'Cabinets',description:'Cabinets and wardrobes'},
 {id:'furniture',title:'Home furniture',description:'Shelving and custom furniture'},
 {id:'stairs',title:'Stairs',description:'Design stair flights and components'},
 {id:'under-stairs',title:'Under-stairs',description:'Fitted sloping cabinets'},
 {id:'doors',title:'Doors',description:'Room doors and frames'},
 {id:'floor-plan',title:'Floor plan',description:'Build a room and place furniture'},
];

function Blueprint({kind,animated=false}:{kind?:ProjectCategory;animated?:boolean}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current;if(!canvas)return;
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,stopped=false;
  function paint(time:number){
   if(stopped||!canvas||!ctx)return;
   const box=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
   const w=Math.max(1,Math.round(box.width*dpr)),h=Math.max(1,Math.round(box.height*dpr));
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
   ctx.setTransform(w/400,0,0,h/330,0,0);ctx.clearRect(0,0,400,330);
   const t=animated&&!motion.matches?(1-Math.cos(time/1250))/2:0.35;
   const line=(points:number[][],color='#6faad1',weight=1.5,close=false)=>{
    if(!points.length)return;
    ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);points.slice(1).forEach(p=>ctx.lineTo(p[0],p[1]));if(close)ctx.closePath();
    ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke();
   };
   const rect=(x:number,y:number,a:number,b:number,color='#6faad1')=>line([[x,y],[x+a,y],[x+a,y+b],[x,y+b]],color,1.5,true);
   const iso=(x:number,y:number,a:number,b:number,d:number)=>{
    rect(x,y,a,b);line([[x,y],[x+d,y-d*.64],[x+a+d,y-d*.64],[x+a+d,y+b-d*.64],[x+a,y+b]]);
    line([[x+a,y],[x+a+d,y-d*.64]]);line([[x+a,y+b],[x+a+d,y+b-d*.64]]);
   };
   const dim=(x:number,y:number,x2:number,y2:number,label:string)=>{
    const c='#477999';line([[x,y],[x2,y2]],c,1);line([[x-4,y-4],[x+4,y+4]],c,1);line([[x2-4,y2-4],[x2+4,y2+4]],c,1);
    ctx.font='9px monospace';ctx.fillStyle=c;ctx.textAlign='center';ctx.fillText(label,(x+x2)/2,(y+y2)/2-5);
   };
   function cabinet(){
    iso(75,62,170,219,55);rect(85,72,150,198);line([[160,72],[160,270]]);line([[85,148],[235,148]]);
    const open=52*t;line([[85,72],[85-open,85],[85-open,270],[85,270]],'#b2def2',2);
    line([[160,72],[235+open*.8,84],[235+open*.8,145],[160,148]],'#82c9f0',1.8);
    const ex=40*t;iso(98-ex*.38,165+ex*.45,122,35,34);iso(98-ex*.38,222+ex*.45,122,35,34);
    dim(75,298,245,298,'1200');dim(53,62,53,281,'2100');
   }
   function furniture(){
    iso(70,80,170,42,50);line([[78,122],[78,273],[91,273],[91,122]]);line([[224,122],[224,273],[237,273],[237,122]]);
    line([[128,48],[128,235],[141,235],[141,123]]);line([[281,48],[281,235],[294,235],[294,48]]);
    const ex=25*t;iso(89-ex,132+ex,133,44,40);dim(70,290,240,290,'1400');dim(310,48,310,273,'760');
   }
   function stairs(){
    const x=45,y=267;
    for(let i=0;i<7;i++){
     const off=animated?Math.sin(t*Math.PI)*(i%2?7:2):0;
     const a=x+i*38,b=y-i*28-off;iso(a,b,39,9,38);
     if(i<6)line([[a+39,b+9],[a+39,b-28]]);
    }
    line([[45,276],[311,80],[349,57]],'#83c9e6',2);line([[45,288],[311,92]]);
    dim(45,305,311,305,'RUN');dim(370,71,370,276,'RISE');
   }
   function doors(){
    iso(126,47,126,238,24);rect(136,58,106,217);const sweep=90*t;
    line([[136,58],[242-sweep,72+sweep*.14],[242-sweep,276+sweep*.09],[136,275]],'#bbe4f3',2,true);
    line([[227-sweep,169+sweep*.1],[217-sweep,169+sweep*.1]],'#bbe4f3',2.4);
    [91,242].forEach(y=>rect(132,y,8,17,'#91d5f1'));
    dim(126,302,252,302,'900');dim(106,47,106,285,'2100');
   }
   if(!animated){ctx.setTransform(w/400,0,0,h/330,0,0);}
   if(kind==='floor-plan'){rect(46,45,300,235);rect(55,54,282,217);line([[55,155],[190,155],[190,54]],'#b2def2',2);line([[265,271],[265,224],[307,224]],'#b2def2',2);rect(72+35*t,69,105,47,'#8bd4f5');rect(211,72+25*t,75,92,'#8bd4f5');dim(46,298,346,298,'4000');dim(365,45,365,280,'3000');}else if(kind==='furniture')furniture();else if(kind==='stairs')stairs();else if(kind==='under-stairs'){line([[42,255],[348,65]],'#b2def2',2);for(let i=0;i<4;i++){const x=55+i*70,h=42+i*44;line([[x,255],[x,255-h],[x+65,255-h-40],[x+65,255],[x,255]],'#8bd4f5',2);line([[x+7,255-h/2],[x+58,255-h/2]],'#b2def2',1);}}else if(kind==='doors')doors();else cabinet();
   if(animated&&!motion.matches)frame=requestAnimationFrame(paint);
  }
  const restart=()=>{cancelAnimationFrame(frame);paint(performance.now());};
  const observer=new ResizeObserver(restart);observer.observe(canvas);motion.addEventListener('change',restart);restart();
  return()=>{stopped=true;cancelAnimationFrame(frame);observer.disconnect();motion.removeEventListener('change',restart);};
 },[kind,animated]);
 return <canvas ref={ref} aria-hidden="true" className={animated?'cbx-blueprint':'cbx-type-drawing'}/>;
}

export default function CabtrixStart({name,onName,onStart,onSaved,onClose,onBack}:{name:string;onName:(name:string)=>void;onStart:(category:ProjectCategory,name:string)=>void;onSaved:()=>void;onClose?:()=>void;onBack?:()=>void}){
 const tr=useStaffTranslation();
 const dialog=useRef<HTMLDialogElement>(null);
 const [category,setCategory]=useState<ProjectCategory|null>(null);
 const [preview,setPreview]=useState<ProjectCategory>('cabinets');
 useEffect(()=>{const el=dialog.current;el?.showModal();return()=>el?.close();},[]);
 function submit(event:FormEvent){event.preventDefault();if(category&&name.trim())onStart(category,name.trim());}
 return <dialog ref={dialog} className="cbx-start" aria-labelledby="cbx-title" onCancel={event=>{event.preventDefault();onClose?.();}}>
  <style>{styles}</style>
  <div className="cbx-shell">
   <div className="cbx-art" aria-hidden="true">
    <div className="cbx-art-grid"/>
    <div className="cbx-cross cbx-cross-top">+</div><div className="cbx-cross cbx-cross-bottom">+</div>
    <Blueprint kind={preview} animated/>
   </div>
   <div className="cbx-content">
    <header className="cbx-header"><span className="cbx-brand">CABTRIX</span>{(onClose||onBack)&&<button type="button" className="cbx-exit" onClick={onClose??onBack}>{tr(onClose?'Close':'Back to Tools')}</button>}</header>
    <h1 id="cbx-title">{tr('What are we building today?')}</h1>
    <form onSubmit={submit}>
     <fieldset className="cbx-choices" aria-label={tr('Project type')}>
      {types.map(item=><label key={item.id} className={'cbx-choice'+(category===item.id?' cbx-selected':'')} onMouseEnter={()=>setPreview(item.id)} onMouseLeave={()=>setPreview(category??'cabinets')}>
       <input type="radio" name="cbx-category" value={item.id} checked={category===item.id} onChange={()=>{setCategory(item.id);setPreview(item.id);}} required/>
       <Blueprint kind={item.id}/>
       <span><strong>{tr(item.title)}</strong><small>{tr(item.description)}</small></span><span className="cbx-radio" aria-hidden="true"/>
      </label>)}
     </fieldset>
     <label className="cbx-name">{tr('Project name')}<input value={name} onChange={event=>onName(event.target.value)} required maxLength={100} placeholder={tr('Enter project name')}/></label>
     <button type="submit" className="cbx-primary" disabled={!category||!name.trim()}>{tr('Start drawing')} <span aria-hidden="true">→</span></button>
    </form>
    <button type="button" className="cbx-saved" onClick={onSaved}><span>{tr('Saved projects')}</span><span aria-hidden="true">→</span></button>
   </div>
  </div>
 </dialog>;
}
const styles=`
body .cbx-start{color-scheme:dark;box-sizing:border-box;position:fixed;inset:0;margin:auto;padding:0;width:min(1050px,calc(100vw - 28px));max-width:none;max-height:calc(100dvh - 28px);overflow:auto;border:1px solid #2c4157;border-radius:20px;background:#0b1522;color:#edf6fb;box-shadow:0 40px 100px #000b;font-family:inherit}
body .cbx-start:not([open]){display:none}
body .cbx-start::backdrop{background:#040b15dc;backdrop-filter:blur(12px)}
.cbx-start .cbx-shell{position:relative;display:grid;grid-template-columns:1fr 1.12fr;min-height:570px;isolation:isolate}
.cbx-start .cbx-art{position:relative;overflow:hidden;background:radial-gradient(ellipse at 42% 42%,#1d3d56 0%,#0b1725 70%);min-height:100%}
.cbx-art-grid{position:absolute;inset:0;background-image:linear-gradient(#6fadd217 1px,transparent 1px),linear-gradient(90deg,#6fadd217 1px,transparent 1px),linear-gradient(#6fadd224 1px,transparent 1px),linear-gradient(90deg,#6fadd224 1px,transparent 1px);background-size:22px 22px,22px 22px,110px 110px,110px 110px;mask-image:radial-gradient(ellipse,#000 20%,#0007 90%)}
.cbx-start .cbx-blueprint{position:absolute;width:100%;height:auto;aspect-ratio:400/330;left:0;top:50%;transform:translateY(-50%);filter:drop-shadow(0 0 7px #66d0ff46)}
.cbx-cross{position:absolute;color:#648aa4;font:24px monospace}.cbx-cross-top{top:22px;left:22px}.cbx-cross-bottom{right:22px;bottom:22px}
.cbx-start .cbx-content{position:relative;background:linear-gradient(150deg,#111e2bed,#0d1723fa);padding:30px 34px 28px}
.cbx-start .cbx-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:26px;gap:14px}
.cbx-start .cbx-brand{font-weight:850;font-size:21px;letter-spacing:.14em;color:#e8f4fa}
.cbx-start .cbx-exit{background:transparent;border:0;color:#9eb2c7;font-size:12px;padding:7px;cursor:pointer}
.cbx-start h1{font-size:clamp(23px,3vw,34px);line-height:1.13;color:#f2f7fb;letter-spacing:-.04em;margin:0 0 24px;font-weight:650}
.cbx-start .cbx-choices{margin:0;padding:0;border:0;display:grid;grid-template-columns:1fr 1fr;gap:10px;min-width:0}
.cbx-start .cbx-choice{display:flex;flex-direction:column;position:relative;gap:5px;min-width:0;cursor:pointer;border:1px solid #35495c;border-radius:12px;background:#122335;min-height:124px;padding:9px 12px 12px;transition:border-color .15s,background .15s;box-sizing:border-box;color:#e8f4fa}
.cbx-start .cbx-choice:hover,.cbx-start .cbx-selected{border-color:#78c7ed;background:#19374a}
.cbx-start .cbx-choice:focus-within{outline:2px solid #9edcf5;outline-offset:2px}
.cbx-start .cbx-choice input{position:absolute;opacity:0;width:1px;height:1px;left:12px;top:12px}
.cbx-start .cbx-type-drawing{width:80px;height:66px;display:block;margin:auto;max-width:90%}
.cbx-start .cbx-choice:last-child{grid-column:1/-1;min-height:84px;flex-direction:row;align-items:center;gap:12px}.cbx-start .cbx-choice:last-child .cbx-type-drawing{margin:0;width:74px;height:61px}.cbx-start .cbx-choice strong{display:block;color:#e9f2f7;font-size:14px;font-weight:650;line-height:1.3}
.cbx-start .cbx-choice small{font-size:11px;line-height:1.3;color:#b1c2d2;display:block;margin-top:3px}
.cbx-start .cbx-radio{position:absolute;border:1px solid #587b92;width:13px;height:13px;top:10px;right:10px;border-radius:50%}
.cbx-start .cbx-selected .cbx-radio{background:#7dd3fc;border-color:#7dd3fc;box-shadow:inset 0 0 0 3px #18384c}
.cbx-start .cbx-name{display:grid;gap:6px;margin:18px 0 10px;color:#bfcfdc;font-size:12px;font-weight:600}
.cbx-start .cbx-name input{width:100%;padding:11px 12px;border:1px solid #42576b;border-radius:9px;background:#0b1623;color:#f4f8fa;font-size:14px;min-height:42px}
.cbx-start .cbx-name input:focus{outline:2px solid #7dd3fc;outline-offset:1px}
.cbx-start .cbx-primary,.cbx-start .cbx-saved{display:flex;align-items:center;justify-content:space-between;width:100%;border-radius:9px;padding:12px 14px;cursor:pointer;font-size:14px;font-weight:650;min-height:44px}
.cbx-start .cbx-primary{background:#80d2f3;color:#0a1a28;border:1px solid #80d2f3}
.cbx-start .cbx-primary:disabled{opacity:.42;cursor:not-allowed}
.cbx-start .cbx-saved{margin-top:10px;border:1px solid #3c536c;background:#152536;color:#e8f2f8}
.cbx-start button:focus-visible{outline:2px solid #a7e4ff;outline-offset:3px}
@media(max-width:740px){body .cbx-start{width:calc(100vw - 18px);max-height:calc(100dvh - 18px);border-radius:14px}.cbx-start .cbx-shell{display:block;min-height:0}.cbx-start .cbx-art{position:absolute;inset:0;opacity:.24;pointer-events:none}.cbx-start .cbx-content{padding:22px 18px;background:#101d2bea}.cbx-start .cbx-header{margin-bottom:18px}.cbx-start h1{margin-bottom:16px}.cbx-start .cbx-choice{min-height:111px;padding:8px 10px}.cbx-start .cbx-type-drawing{height:55px;width:67px}}
@media(prefers-reduced-motion:reduce){.cbx-start *{transition:none!important}}
`;

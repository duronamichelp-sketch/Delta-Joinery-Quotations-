'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {useStaffTranslation} from '../../staffLanguage';

import type {CabtrixCategory} from '../../../lib/quickDrawings';
export type ProjectCategory=CabtrixCategory|'free-build';
const types:{id:ProjectCategory;title:string;description:string}[]=[
 {id:'cabinets',title:'Units & furniture',description:'Cabinets, wardrobes, shelving and furniture'},
 {id:'free-build',title:'Free Build',description:'Custom brackets, mounts, hinges and fixings'},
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
   const scale=Math.min(w/400,h/330);ctx.setTransform(scale,0,0,scale,(w-400*scale)/2,(h-330*scale)/2);ctx.clearRect(-400,-330,1200,990);
   const t=animated&&!motion.matches?(1-Math.cos(time/1450))/2:.15;
   const ink='#0e2230',front='#c9e6ef',side='#739db3',top='#e5f4f6',accent='#f0bd73';
   const polygon=(points:number[][],fill:string,stroke=ink,width=2.5)=>{ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);points.slice(1).forEach(p=>ctx.lineTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();};
   const rect=(x:number,y:number,a:number,b:number,fill:string,stroke=ink)=>polygon([[x,y],[x+a,y],[x+a,y+b],[x,y+b]],fill,stroke);
   const line=(points:number[][],stroke='#91bbcf',width=2.5)=>{ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);points.slice(1).forEach(p=>ctx.lineTo(p[0],p[1]));ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();};
   const iso=(x:number,y:number,a:number,b:number,d:number,fill=front)=>{polygon([[x,y],[x+d,y-d*.58],[x+a+d,y-d*.58],[x+a,y]],top);polygon([[x+a,y],[x+a+d,y-d*.58],[x+a+d,y+b-d*.58],[x+a,y+b]],side);rect(x,y,a,b,fill);};
   const handle=(x:number,y:number)=>rect(x,y,5,24,'#36566b');
   const label=(txt:string,x:number,y:number)=>{if(!animated)return;ctx.font='13px monospace';ctx.fillStyle='#bad6e6';ctx.textAlign='center';ctx.fillText(txt,x,y);};
   if(kind==='floor-plan'){
    rect(53,53,294,225,'#e6edf0');rect(66,66,268,199,'#f8f6ec','#f8f6ec');
    rect(53,53,294,12,'#293c47');rect(53,266,294,12,'#293c47');rect(53,53,12,225,'#293c47');rect(335,53,12,225,'#293c47');
    rect(201,66,11,91,'#293c47');rect(201,206,11,60,'#293c47');rect(65,171,91,10,'#293c47');
    rect(92,53,74,12,'#81b5cf');line([[92,59],[166,59]],'#f5fbff',3);rect(251,266,64,12,'#81b5cf');line([[251,272],[315,272]],'#f5fbff',3);
    rect(65,218,58,47,'#d7ad71');rect(80,82,69,55,'#adc6ce');rect(93,92,42,35,'#e7e4dc');rect(239+t*14,81,68,69,'#d7ad71');rect(243,174,79,63,'#aac3cf');
    ctx.strokeStyle='#4b6774';ctx.lineWidth=2;ctx.beginPath();ctx.arc(207,206,49,Math.PI,Math.PI*1.5);ctx.stroke();line([[207,206],[158,206]],'#4b6774',3);
    label('ARCHITECTURAL FLOOR PLAN',200,310);
   }else if(kind==='under-stairs'){
    polygon([[55,269],[55,244],[333,54],[333,269]],side);polygon([[55,244],[333,54],[353,67],[75,257]],top);
    for(let i=0;i<4;i++){const x=55+i*69.5,y=244-i*47.5;polygon([[x,269],[x,y],[x+69.5,y-47.5],[x+69.5,269]],i%2?'#b8d5df':front);handle(x+57,242-i*18);}
    line([[51,237],[334,44]],accent,5);label('FITTED SLOPING CABINETS',200,308);
   }else if(kind==='stairs'){
    const x=38,y=269;for(let i=0;i<6;i++){const xx=x+48*i,yy=y-33*i;iso(xx,yy,49,28,44,i%2?'#b6d2de':front);rect(xx+44,yy-42,6,42,'#d8eaf0');}
    line([[83,218],[323,53]],accent,8);label('TREADS · RISERS · BALUSTERS',200,310);
   }else if(kind==='doors'){
    iso(110,49,142,239,24,side);rect(121,60,120,216,'#244454');polygon([[121,60],[239-54*t,66+20*t],[239-54*t,276-12*t],[121,276]],front);rect(128,70,42,190,'#b4d2df','#8caebd');handle(222-54*t,166);label('DOOR · FRAME · HARDWARE',200,310);
   }else if(kind==='free-build'){
    iso(75,115,157,120,14,'#adc7d7');polygon([[75,235],[232,235],[302,194],[145,194]],side);polygon([[75,235],[232,235],[232,249],[75,249]],front);
    for(const x of [100,203])for(const y of [143,204]){ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fillStyle=ink;ctx.fill();ctx.strokeStyle='#e3f0f3';ctx.lineWidth=2;ctx.stroke();}
    iso(233,135,18,101,15,accent);line([[253,138],[286+20*t,116],[286+20*t,211],[253,236]],'#a4cbd9',5);label('CUSTOM HARDWARE · MECHANISMS',200,307);
   }else{
    iso(72,59,201,222,41,side);rect(80,68,185,203,'#1f3b4b');rect(80,68,94,203,front);rect(178,68,87,104,front);
    polygon([[80,68],[80-36*t,78],[80-36*t,260],[80,271]],'#d2e8ef');handle(154,159);handle(188,108);iso(180-8*t,177+14*t,82,43,23,front);iso(180-8*t,225+14*t,82,43,23,front);line([[205,198+14*t],[234,198+14*t]],ink,3);line([[205,246+14*t],[234,246+14*t]],ink,3);label('CABINET · DOORS · DRAWERS',200,311);
   }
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

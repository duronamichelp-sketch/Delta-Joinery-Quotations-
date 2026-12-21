'use client';
import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {buildMaterials,buildFreeAsset,disposeFreeAsset,newAsset,defaultPart,validateFreeBuild,canWeld,type FreeBuildAsset,type FreeBuildPlacement,type FreePart,type Bore,type Vec3,type BuildMaterial} from '../../../lib/freeBuild';
type Target='room'|'unit';
export type Installed={placement:FreeBuildPlacement;target:Target;label:string};
type Driver={id:string;label:string};
function Num({label,value,onChange,min,max}:{label:string;value:number;onChange:(n:number)=>void;min?:number;max?:number}){
 return <label>{label}<input type="number" step=".05" min={min} max={max} value={value} onChange={e=>{const n=Number(e.target.value);if(Number.isFinite(n))onChange(n);}}/></label>;
}
function Vector({label,value,onChange}:{label:string;value:Vec3;onChange:(v:Vec3)=>void}){
 return <div><small>{label}</small><div className="fb-three">{value.map((n,i)=><Num key={i} label={['X','Y','Z'][i]} value={n} onChange={v=>onChange(value.map((x,j)=>i===j?v:x) as Vec3)}/>)}</div></div>;
}
function Preview({asset,progress,selected}:{asset:FreeBuildAsset;progress:number;selected:string}){
 const host=useRef<HTMLDivElement>(null),runtime=useRef<{scene:THREE.Scene;camera:THREE.PerspectiveCamera;controls:OrbitControls;root?:THREE.Group;fit:()=>void}|null>(null);
 const [failed,setFailed]=useState(false);
 useEffect(()=>{
  if(!host.current)return;const el=host.current;let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true});}catch{setFailed(true);return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));el.appendChild(renderer.domElement);
  const scene=new THREE.Scene();scene.background=new THREE.Color('#101821');
  const camera=new THREE.PerspectiveCamera(40,1,.05,100000);camera.position.set(190,150,230);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;
  const light=new THREE.DirectionalLight('#fff8e7',3);light.position.set(140,200,100);scene.add(light,new THREE.HemisphereLight('#e4f0ff','#53616e',2.1));
  scene.add(new THREE.GridHelper(1000,50,'#455664','#293845'),new THREE.AxesHelper(55));
  const fit=()=>{const r=runtime.current;if(!r?.root)return;const box=new THREE.Box3().setFromObject(r.root);if(box.isEmpty())return;const c=box.getCenter(new THREE.Vector3()),s=box.getSize(new THREE.Vector3()),d=Math.max(50,s.length()*1.25);controls.target.copy(c);camera.position.copy(c).add(new THREE.Vector3(d*.85,d*.65,d));controls.update();};
  runtime.current={scene,camera,controls,fit};const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};const ro=new ResizeObserver(resize);ro.observe(el);resize();
  renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera);});
  return()=>{renderer.setAnimationLoop(null);ro.disconnect();controls.dispose();if(runtime.current?.root)disposeFreeAsset(runtime.current.root);scene.traverse(o=>{if(o instanceof THREE.GridHelper||o instanceof THREE.AxesHelper){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());}});renderer.dispose();renderer.domElement.remove();runtime.current=null;};
 },[]);
 useEffect(()=>{const r=runtime.current;if(!r)return;const first=!r.root;if(r.root){r.scene.remove(r.root);disposeFreeAsset(r.root);}r.root=buildFreeAsset(asset,progress,selected);r.scene.add(r.root);if(first)r.fit();},[asset,progress,selected]);
 return <div className="fb-view"><div ref={host} className="fb-canvas"/>{failed?<p>WebGL unavailable. You can still edit the dimensions.</p>:<button type="button" className="fb-fit" onClick={()=>runtime.current?.fit()}>Fit view</button>}</div>;
}
export default function FreeBuild({name,initial,library,installed,drivers,canUnit,canRoom,onSave,onPlace,onRemove,onClose}:{name:string;initial?:FreeBuildAsset;library:FreeBuildAsset[];installed:Installed[];drivers:Driver[];canUnit:boolean;canRoom:boolean;onSave:(a:FreeBuildAsset)=>Promise<void>;onPlace:(p:FreeBuildPlacement,target:Target,replace?:string)=>void;onRemove:(target:Target,id:string)=>void;onClose:()=>void}){
 const [asset,setAsset]=useState<FreeBuildAsset>(()=>initial??newAsset(crypto.randomUUID(),name||'New hardware'));
 const [selected,setSelected]=useState(asset.parts[0]?.id??'');
 const [progress,setProgress]=useState(0),[playing,setPlaying]=useState(false);
 const [target,setTarget]=useState<Target>(canUnit?'unit':'room');
 const [position,setPosition]=useState<Vec3>([0,0,0]),[rotation,setRotation]=useState<Vec3>([0,0,0]),[driver,setDriver]=useState('');
 const [replace,setReplace]=useState<string|undefined>(),[status,setStatus]=useState(''),[saving,setSaving]=useState(false);
 const part=asset.parts.find(p=>p.id===selected),error=validateFreeBuild(asset);
 useEffect(()=>{if(!playing)return;const start=performance.now();const t=setInterval(()=>setProgress((1-Math.cos((performance.now()-start)/700))/2),40);return()=>clearInterval(t);},[playing]);
 const edit=(change:Partial<FreePart>)=>setAsset(a=>({...a,parts:a.parts.map(p=>p.id===selected?{...p,...change}:p)}));
 const updateBore=(id:string,v:Partial<Bore>)=>{if(part)edit({holes:part.holes.map(b=>b.id===id?{...b,...v}:b)});};
 function add(shape:FreePart['shape']){const id=crypto.randomUUID(),p=defaultPart(id,shape==='plate'?'Plate':'Cylinder');setAsset(a=>({...a,parts:[...a.parts,{...p,shape,size:shape==='plate'?p.size:[25,25,30],position:[a.parts.length*20,0,0]}]}));setSelected(id);}
 function load(a:FreeBuildAsset){setAsset(a);setSelected(a.parts[0]?.id??'');setPlaying(false);setProgress(0);setReplace(undefined);setStatus('');}
 function editInstalled(i:Installed){load(i.placement.asset);setTarget(i.target);setPosition(i.placement.position);setRotation(i.placement.rotation);setProgress(i.placement.progress);setDriver(i.placement.driverPart??'');setReplace(i.placement.id);}
 const motion=(m:Partial<FreeBuildAsset['motion']>)=>setAsset(a=>({...a,motion:{...a.motion,...m}}));
 return <div className="fb"><style>{styles}</style>
 <header className="fb-toolbar"><label>Hardware name<input value={asset.name} maxLength={100} onChange={e=>setAsset(a=>({...a,name:e.target.value}))}/></label><button onClick={()=>add('plate')} disabled={asset.parts.length>=100}>+ Plate / block</button><button onClick={()=>add('cylinder')} disabled={asset.parts.length>=100}>+ Cylinder</button><button onClick={()=>load(newAsset(crypto.randomUUID(),'New hardware'))}>New</button><button disabled={!!error||saving} onClick={async()=>{setSaving(true);try{await onSave(asset);setStatus('Saved to your hardware library.');}catch(e){setStatus(e instanceof Error?e.message:'Save failed.');}finally{setSaving(false);}}}>{saving?'Saving…':'Save to library'}</button><button onClick={onClose}>Close</button></header>
 <div className="fb-layout">
  <aside className="fb-left"><h3>Solids</h3>{asset.parts.map(p=><button key={p.id} aria-pressed={p.id===selected} onClick={()=>setSelected(p.id)}>{p.name} {p.weldTo?'· welded':p.moving?'· moving':''}</button>)}
   {part&&<div className="fb-two"><button disabled={asset.parts.length>=100} onClick={()=>{const id=crypto.randomUUID();setAsset(a=>({...a,parts:[...a.parts,{...part,id,name:part.name+' copy',position:[part.position[0]+10,part.position[1],part.position[2]],holes:part.holes.map(b=>({...b,id:crypto.randomUUID()}))}]}));setSelected(id);}}>Duplicate</button><button onClick={()=>{setAsset(a=>({...a,parts:a.parts.filter(p=>p.id!==part.id).map(p=>p.weldTo===part.id?{...p,weldTo:undefined}:p)}));setSelected(asset.parts.find(p=>p.id!==part.id)?.id??'');}}>Delete</button></div>}
   <h3>Saved hardware</h3>{library.length?library.map(a=><button key={a.id} onClick={()=>load(a)}>{a.name}</button>):<small>No saved hardware yet.</small>}
   {installed.length>0&&<><h3>Installed in drawing</h3>{installed.map(i=><div key={i.placement.id} className="fb-two"><button onClick={()=>editInstalled(i)}>{i.placement.asset.name} · {i.label}</button><button onClick={()=>{onRemove(i.target,i.placement.id);if(replace===i.placement.id)setReplace(undefined);}}>Remove</button></div>)}</>}
  </aside>
  <div className="fb-centre"><Preview asset={asset} progress={progress} selected={selected}/><div className="fb-motion"><button onClick={()=>setPlaying(v=>!v)} disabled={asset.motion.kind==='fixed'}>{playing?'Pause':'Play movement'}</button><button onClick={()=>{setPlaying(false);setProgress(0);}}>Closed</button><input aria-label="Movement position" type="range" min="0" max="1" step=".01" value={progress} onChange={e=>{setPlaying(false);setProgress(Number(e.target.value));}}/><button onClick={()=>{setPlaying(false);setProgress(1);}}>Open</button><small>{Math.round(progress*100)}%</small></div>
   <div className="fb-insert"><h3>Transfer to drawing</h3><div className="fb-two"><label>Destination<select value={target} onChange={e=>{setTarget(e.target.value as Target);setReplace(undefined);setDriver('');}}><option value="unit" disabled={!canUnit}>Selected unit</option><option value="room" disabled={!canRoom}>Active room</option></select></label>{target==='unit'&&<label>Link movement to<select value={driver} onChange={e=>setDriver(e.target.value)}><option value="">Independent</option>{drivers.map(d=><option key={d.id} value={d.id}>{d.label}</option>)}</select></label>}</div>
    <Vector label="Placement (mm)" value={position} onChange={setPosition}/><Vector label="Placement rotation (°)" value={rotation} onChange={setRotation}/>
    <button className="fb-primary" disabled={!!error||!(target==='unit'?canUnit:canRoom)} onClick={()=>{onPlace({id:replace??crypto.randomUUID(),asset,position,rotation,progress,driverPart:target==='unit'?driver||undefined:undefined},target,replace);setStatus(replace?'Placement updated.':'Hardware inserted.');setReplace(undefined);}}>{replace?'Update installed hardware':'Insert into '+(target==='unit'?'unit':'room')}</button>
    {!(canUnit||canRoom)&&<small>Open a unit or room drawing, then open Free Build to insert saved hardware.</small>}
   </div>
  </div>
  <aside className="fb-right">{part&&<><h3>Selected solid</h3><label>Part name<input value={part.name} onChange={e=>edit({name:e.target.value})}/></label>
   <label>Material<select value={part.material} onChange={e=>edit({material:e.target.value as BuildMaterial})}>{Object.entries(buildMaterials).map(([k,m])=><option key={k} value={k}>{m.label}</option>)}</select></label>
   <div className="fb-three">{part.size.map((n,i)=>i===1&&part.shape==='cylinder'?null:<Num key={i} label={part.shape==='cylinder'?i===0?'Diameter':'Length':['Width','Height','Depth'][i]} value={n} min={.05} onChange={v=>edit({size:part.size.map((x,j)=>i===j||i===0&&part.shape==='cylinder'&&j===1?Math.max(.05,v):x) as Vec3})}/>)}</div>
   <Vector label="Position (mm)" value={part.position} onChange={position=>edit({position})}/><Vector label="Rotation (°)" value={part.rotation} onChange={rotation=>edit({rotation})}/>
   <label>Weld to<select value={part.weldTo??''} onChange={e=>edit({weldTo:e.target.value||undefined})}><option value="">Independent solid</option>{asset.parts.filter(p=>p.id!==part.id&&canWeld(asset,part.id,p.id)).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
   <label className="fb-check"><input type="checkbox" checked={part.moving} disabled={!!part.weldTo} onChange={e=>edit({moving:e.target.checked})}/> Moving component</label>
   <h3>Holes & bores</h3><button disabled={part.holes.length>=30} onClick={()=>edit({holes:[...part.holes,{id:crypto.randomUUID(),x:0,y:0,diameter:Math.min(5,part.size[0]/4,part.size[1]/4),depth:0}]})}>+ Add bore</button>
   <small>XY measured from solid centre. Depth 0 = through-hole.</small>{part.holes.map((b,i)=><div className="fb-bore" key={b.id}><div className="fb-two"><strong>Bore {i+1}</strong><button onClick={()=>edit({holes:part.holes.filter(h=>h.id!==b.id)})}>Remove</button></div><div className="fb-two">{(['x','y','diameter','depth'] as const).map(k=><Num key={k} label={k} value={b[k]} onChange={v=>updateBore(b.id,{[k]:v})}/>)}</div></div>)}</>}
   <h3>Mechanism</h3><label>Motion<select value={asset.motion.kind} onChange={e=>motion({kind:e.target.value as FreeBuildAsset['motion']['kind']})}><option value="fixed">Fixed</option><option value="slide">Sliding</option><option value="rotate">Hinge / opening</option></select></label>
   {asset.motion.kind!=='fixed'&&<><label>Axis<select value={asset.motion.axis} onChange={e=>motion({axis:Number(e.target.value) as 0|1|2})}>{['X','Y','Z'].map((a,i)=><option value={i} key={i}>{a}</option>)}</select></label><Num label={asset.motion.kind==='slide'?'Travel (mm)':'Opening (°)'} value={asset.motion.amount} onChange={amount=>motion({amount})}/><Vector label="Pivot (mm)" value={asset.motion.pivot} onChange={pivot=>motion({pivot})}/></>}
   <small>Welded pieces follow their parent. Motion is a visual mechanism, not a load or collision simulation.</small>
  </aside>
 </div>{(error||status)&&<p role="status" className="fb-status">{error||status}</p>}</div>;
}
const styles=`
.fb{width:100%;display:grid;gap:8px;color:#e3edf8}.fb h3{font-size:13px;margin:9px 0 3px;color:#d4e4f6}.fb-toolbar{display:flex;flex-wrap:wrap;align-items:end;gap:6px}.fb-toolbar label{flex:1;min-width:150px}.fb-layout{display:grid;grid-template-columns:175px minmax(270px,1fr) 250px;gap:10px;min-height:0}.fb-left,.fb-right,.fb-centre{min-width:0;display:grid;align-content:start;gap:6px}.fb-left,.fb-right{max-height:68vh;overflow:auto;padding-right:4px}.fb label{display:grid;gap:3px;font-size:11px;color:#b9c9dc}.fb input,.fb select,.fb button{min-width:0;width:100%;box-sizing:border-box;font:inherit;border:1px solid #53687f;border-radius:6px;background:#243446;color:#eff8ff;padding:7px}.fb-toolbar button{width:auto}.fb button{cursor:pointer;font-size:12px}.fb button:disabled{opacity:.45;cursor:not-allowed}.fb button[aria-pressed=true],.fb .fb-primary{background:#1b6c92;border-color:#85ceff}.fb .fb-check{display:flex;align-items:center;gap:6px}.fb .fb-check input{width:auto}.fb-two,.fb-three{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.fb-three{grid-template-columns:repeat(3,minmax(0,1fr))}.fb-view{position:relative;min-height:320px;height:40vh;background:#101821;border:1px solid #40566b;border-radius:8px;overflow:hidden}.fb-canvas{position:absolute;inset:0}.fb-canvas canvas{display:block;width:100%;height:100%;touch-action:none}.fb .fb-fit{position:absolute;right:9px;top:9px;width:auto}.fb-motion{display:flex;align-items:center;gap:5px}.fb-motion button{width:auto;white-space:nowrap}.fb-motion input{flex:1}.fb-insert{display:grid;gap:6px;padding:8px;border:1px solid #40566b;border-radius:8px}.fb-bore{padding:7px;border:1px solid #40566b;border-radius:6px}.fb-status{margin:0;color:#ffc77e}.fb small{font-size:11px;color:#aabed2}.dj-quick-project-dialog:has(.fb){width:min(1200px,96vw)!important;max-width:none!important}.fb .fb-two button{font-size:11px}@media(max-width:850px){.fb-layout{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.fb-centre{grid-column:1/-1;grid-row:1}.fb-right,.fb-left{max-height:none}.fb-view{height:36vh;min-height:240px}}`;

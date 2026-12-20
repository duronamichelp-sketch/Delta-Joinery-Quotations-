'use client';
import {useEffect,useRef,useState} from 'react';
import type {RoomLayout,RoomFloor} from '../../../lib/quickDrawings';
import {activeWalls,allFloors,switchFloor,addFloorLevel,replaceActiveRoom,openingValid,calibratedTrace,defaultPowerPlan,powerPreview,type FloorOpening,type PowerNode,type PowerPlan,type PowerLink} from '../../../lib/roomArchitect';
import {rectangularRoom,wallPoint,roundRoomMm} from '../../../lib/quickDrawRoom';

type Change=(update:(r:RoomLayout)=>RoomLayout)=>void;
function Num({label,value,onChange,min}:{label:string;value:number;onChange:(n:number)=>void;min?:number}){
 return <label>{label}<input type="number" step=".05" min={min} value={Number.isFinite(value)?value:''} onChange={e=>onChange(e.target.value.trim()?Number(e.target.value):NaN)}/></label>;
}
function Trace({room,apply}:{room:RoomLayout;apply:(r:RoomLayout)=>void}){
 const [image,setImage]=useState(''),[mode,setMode]=useState<'plan'|'photo'>('photo'),[points,setPoints]=useState<[number,number][]>([]),[known,setKnown]=useState(3000),[depth,setDepth]=useState(3000),[height,setHeight]=useState(2400),[thickness,setThickness]=useState(100),[message,setMessage]=useState('');
 const [natural,setNatural]=useState<[number,number]>([1,1]),img=useRef<HTMLImageElement>(null);
 useEffect(()=>()=>{if(image)URL.revokeObjectURL(image);},[image]);
 function detect(){
  if(!img.current||!img.current.naturalWidth)return;
  // A bounded suggestion from dominant dark marks of a plan image, never a room photo.
  const canvas=document.createElement('canvas'),s=Math.min(1,600/img.current.naturalWidth,600/img.current.naturalHeight);
  canvas.width=Math.max(1,Math.round(img.current.naturalWidth*s));canvas.height=Math.max(1,Math.round(img.current.naturalHeight*s));
  const ctx=canvas.getContext('2d');if(!ctx)return;ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img.current,0,0,canvas.width,canvas.height);
  const a=ctx.getImageData(0,0,canvas.width,canvas.height).data,cols=new Array(canvas.width).fill(0),rows=new Array(canvas.height).fill(0);
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){const i=(y*canvas.width+x)*4;if((a[i]+a[i+1]+a[i+2])/3<100){cols[x]++;rows[y]++;}}
  function quantile(arr:number[],q:number){const total=arr.reduce((a,b)=>a+b,0);if(total<20)return -1;let sum=0;for(let i=0;i<arr.length;i++){sum+=arr[i];if(sum>=total*q)return i;}return arr.length-1;}
  const l=quantile(cols,.035),r=quantile(cols,.965),t=quantile(rows,.035),b=quantile(rows,.965);
  if(l<0||r-l<10||b-t<10){setMessage('No reliable boundary suggestion. Mark the corners yourself.');return;}
  setPoints([[l/s,t/s],[r/s,t/s],[r/s,b/s],[l/s,b/s]]);setMessage('Suggested rectangle only. Check it against the image or clear it and trace the actual wall corners.');
 }
 function create(){
  try{
   if(!(known>0&&height>0&&thickness>0&&[known,height,thickness].every(Number.isFinite)))throw Error('Enter real measured dimensions.');
   const elevation=room.floor?.elevation??0;
   const next=mode==='photo'?(depth>0&&Number.isFinite(depth)?rectangularRoom({width:known,depth,height,thickness,x:room.floor?.x??0,z:room.floor?.z??0,elevation},()=>crypto.randomUUID()):null):calibratedTrace(points,known,height,thickness,elevation,()=>crypto.randomUUID());
   if(!next)throw Error('Enter the measured room depth.');
   if((room.floor||activeWalls(room).length)&&!window.confirm('Replace the geometry on this active floor? Other floors and designed cabinets stay.'))return;
   apply(next);setMessage('Editable room geometry created. Verify every dimension before fabrication.');
  }catch(e){setMessage(e instanceof Error?e.message:'Could not create the plan.');}
 }
 return <div className="dj-quick-fields">
  <label>Image type<select value={mode} onChange={e=>{setMode(e.target.value as 'photo'|'plan');setPoints([]);}}><option value="photo">Room photo / camera reference</option><option value="plan">Overhead plan image (scaled tracing)</option></select></label>
  <input type="file" accept="image/*" capture={mode==='photo'?'environment':undefined} aria-label="Upload room photo or plan" onChange={e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>20*1024*1024){setMessage('Choose an image below 20 MB.');return;}setImage(URL.createObjectURL(f));setPoints([]);setMessage('');}}/>
  {image&&<div style={{position:'relative',width:'100%',lineHeight:0,cursor:mode==='plan'?'crosshair':'default'}}>
   <img ref={img} src={image} alt={mode==='plan'?'Imported plan reference':'Room reference photo'} style={{display:'block',width:'100%',height:'auto',maxHeight:420,objectFit:'contain'}} onLoad={e=>setNatural([e.currentTarget.naturalWidth,e.currentTarget.naturalHeight])} onClick={e=>{if(mode!=='plan')return;const r=e.currentTarget.getBoundingClientRect();const fit=Math.min(r.width/natural[0],r.height/natural[1]);const ox=(r.width-natural[0]*fit)/2,oy=(r.height-natural[1]*fit)/2;const x=(e.clientX-r.left-ox)/fit,z=(e.clientY-r.top-oy)/fit;if(x>=0&&z>=0&&x<=natural[0]&&z<=natural[1])setPoints(p=>p.length<80?[...p,[x,z]]:p);}}/>
   {mode==='plan'&&<svg viewBox={`0 0 ${natural[0]} ${natural[1]}`} preserveAspectRatio="xMidYMid meet" style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'}}><polygon points={points.map(p=>p.join(',')).join(' ')} fill="#33a6dc35" stroke="#1b9fdd" strokeWidth={Math.max(natural[0],natural[1])/160}/>{points.map(([x,z],i)=><circle key={i} cx={x} cy={z} r={Math.max(natural[0],natural[1])/100} fill={i<2?'#fbbf24':'#1b9fdd'}/>)}</svg>}
  </div>}
  {mode==='plan'?<><p>Click the corners in order. The first two points must correspond to a known measured wall length.</p><div className="dj-reference-actions"><button type="button" disabled={!image} onClick={detect}>Suggest outer rectangle</button><button type="button" onClick={()=>setPoints(p=>p.slice(0,-1))}>Undo corner</button><button type="button" onClick={()=>setPoints([])}>Clear trace</button></div><Num label="Measured first edge (mm)" value={known} onChange={setKnown} min={1}/></>:<><small>A perspective photo is a visual reference, not a measured survey. Input the actual room width and depth.</small><Num label="Measured room width (mm)" value={known} onChange={setKnown} min={1}/><Num label="Measured room depth (mm)" value={depth} onChange={setDepth} min={1}/></>}
  <Num label="Wall height (mm)" value={height} onChange={setHeight} min={1}/><Num label="Wall thickness (mm)" value={thickness} onChange={setThickness} min={1}/>
  <button type="button" disabled={mode==='plan'&&points.length<3} onClick={create}>Create editable floor plan</button>
  {message&&<small role="status">{message}</small>}
 </div>;
}
function Power({room,onChange}:{room:RoomLayout;onChange:Change}){
 const p=room.power??defaultPowerPlan,sim=powerPreview(p),[selected,setSelected]=useState(''),[from,setFrom]=useState(''),[to,setTo]=useState(''),[linkId,setLinkId]=useState(''),[note,setNote]=useState('');
 const n=p.nodes.find(x=>x.id===selected),link=p.links.find(x=>x.id===linkId);
 const change=(fn:(v:PowerPlan)=>PowerPlan)=>onChange(r=>({...r,power:fn(r.power??{...defaultPowerPlan,nodes:[],links:[]})}));
 const add=(kind:PowerNode['kind'])=>{const id=crypto.randomUUID(),f=room.floor;change(v=>({...v,xray:true,nodes:[...v.nodes,{id,kind,label:(kind==='board'?'Distribution board':kind==='lamp'?'Light':'Switch')+' '+(v.nodes.filter(x=>x.kind===kind).length+1),x:(f?.x??0)+(f?.width??2000)/2,y:(f?.elevation??0)+(kind==='lamp'?2200:1000),z:(f?.z??0)+(f?.depth??2000)/2,on:kind==='board'}]}));setSelected(id);};
 const edit=(key:keyof PowerNode,value:string|number|boolean)=>{if(typeof value==='number'&&!Number.isFinite(value))return;change(v=>({...v,nodes:v.nodes.map(x=>x.id===selected?{...x,[key]:value}:x)}));};
 const updateLink=(fn:(l:PowerLink)=>PowerLink)=>change(v=>({...v,links:v.links.map(l=>l.id===linkId?fn(l):l)}));
 return <div className="dj-quick-fields">
 <label className="dj-reference-check"><input type="checkbox" checked={p.xray} onChange={e=>change(v=>({...v,xray:e.target.checked}))}/>Power X-ray (conceptual routes)</label>
 <small>Visual control simulation only. This is not a mains wiring diagram, safety test, or certification against I.S. 10101. A lit symbol means only that the declared control relationship is active.</small>
 <div className="dj-reference-actions">{(['board','switch','lamp'] as const).map(k=><button type="button" key={k} onClick={()=>add(k)}>Add {k==='board'?'distribution board':k==='lamp'?'light':k}</button>)}</div>
 {p.nodes.map(x=><div key={x.id} className="dj-reference-actions"><button type="button" aria-pressed={x.id===selected} onClick={()=>setSelected(x.id)}>{x.label} · {x.kind==='lamp'?(sim.active.has(x.id)?'ON (simulation)':'OFF'):x.on?'Enabled':'Off'}</button>{x.kind!=='lamp'&&<button type="button" onClick={()=>change(v=>({...v,nodes:v.nodes.map(a=>a.id===x.id?{...a,on:!a.on}:a)}))}>{x.on?'Turn off':'Turn on'}</button>}</div>)}
 {n&&<div className="dj-reference-dimensions" key={n.id}>
 <label>Name<input value={n.label} onChange={e=>edit('label',e.target.value)}/></label>
 {(['x','z','y'] as const).map(k=><Num key={k} label={k==='y'?'Absolute height (mm)':k.toUpperCase()+' (mm)'} value={n[k]} onChange={v=>edit(k,v)}/>)}
 <label>Place at wall centre<select value="" onChange={e=>{const w=room.walls.find(a=>a.id===e.target.value);if(!w)return;const pos=wallPoint(w,w.length/2);change(v=>({...v,nodes:v.nodes.map(a=>a.id===n.id?{...a,x:roundRoomMm(pos.x),z:roundRoomMm(pos.z)}:a)}));}}><option value="">Choose wall</option>{activeWalls(room).map((w,i)=><option value={w.id} key={w.id}>Wall {i+1}</option>)}</select></label>
 <button type="button" onClick={()=>{change(v=>({...v,nodes:v.nodes.filter(a=>a.id!==n.id),links:v.links.filter(l=>l.from!==n.id&&l.to!==n.id)}));setSelected('');}}>Remove symbol</button>
 </div>}
 <strong>Logical control links</strong>
 <label>Controller<select value={from} onChange={e=>setFrom(e.target.value)}><option value="">Choose symbol</option>{p.nodes.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}</select></label>
 <label>Controlled symbol<select value={to} onChange={e=>setTo(e.target.value)}><option value="">Choose symbol</option>{p.nodes.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}</select></label>
 <button type="button" disabled={!from||!to||from===to} onClick={()=>{const id=crypto.randomUUID();change(v=>({...v,links:[...v.links,{id,from,to,via:[]}]}));setLinkId(id);setNote('Route markers are visual only. They do not specify physical wiring.');}}>Add control link</button>
 {p.links.map(l=><button type="button" key={l.id} aria-pressed={l.id===linkId} onClick={()=>setLinkId(l.id)}>{p.nodes.find(n=>n.id===l.from)?.label??'Missing'} → {p.nodes.find(n=>n.id===l.to)?.label??'Missing'} · {sim.invalid.has(l.id)?'Invalid relationship':'Defined'}</button>)}
 {link&&<div className="dj-quick-fields"><strong>Visual route waypoints</strong>{link.via.map((v,i)=><div key={i} className="dj-reference-dimensions">{(['x','y','z'] as const).map(k=><Num key={k} label={k.toUpperCase()+' (mm)'} value={v[k]} onChange={a=>{if(Number.isFinite(a))updateLink(l=>({...l,via:l.via.map((q,j)=>i===j?{...q,[k]:a}:q)}));}}/>)}<button type="button" onClick={()=>updateLink(l=>({...l,via:l.via.filter((_,j)=>j!==i)}))}>Remove waypoint</button></div>)}<button type="button" onClick={()=>{const a=p.nodes.find(n=>n.id===link.from);if(a&&link.via.length<50)updateLink(l=>({...l,via:[...l.via,{x:a.x,y:a.y,z:a.z}]}));}}>Add waypoint</button><button type="button" onClick={()=>{change(v=>({...v,links:v.links.filter(a=>a.id!==linkId)}));setLinkId('');}}>Remove control link</button></div>}
 {(sim.invalid.size>0||sim.unassigned.length>0)&&<p role="status">{sim.invalid.size} invalid control relationships; {sim.unassigned.length} unassigned symbols. Incomplete/invalid logical relationships remain off.</p>}
 {note&&<small>{note}</small>}
 <small>Irish electrical installation rules: <a href="https://www.nsai.ie/standards/sectors/electrotechnical-standards/national-wiring-rules-faqs/" target="_blank" rel="noreferrer">NSAI I.S. 10101</a>. Real installations require assessment and certification by a <a href="https://www.cru.ie/en-ie/consumer-information/home-energy-safety/electrical-safety-in-your-home/safe-electric-scheme/" target="_blank" rel="noreferrer">Registered Electrical Contractor</a>.</small>
 </div>;
}
export default function ArchitectTools({room,onChange,onSelect,onView}:{room:RoomLayout;onChange:Change;onSelect:(id:string|null)=>void;onView:(view:'top'|'isometric')=>void}){
 const [step,setStep]=useState(2800),[error,setError]=useState(''),[opening,setOpening]=useState<FloorOpening>({id:'',x:500,z:500,width:1000,depth:2000}),f=room.floor;
 const apply=(r:RoomLayout)=>{onChange(old=>replaceActiveRoom(old,r));onSelect('floor');onView('top');};
 function level(delta:number){try{const next=addFloorLevel(room,delta,crypto.randomUUID());onChange(()=>next);onSelect('floor');onView('top');setError('');}catch(e){setError(e instanceof Error?e.message:'Could not create level.');}}
 function saveOpening(){if(!f)return;const h={...opening,id:opening.id||crypto.randomUUID()};if(!openingValid(f,h)){setError('The opening must fit inside the floor without intersecting existing openings.');return;}onChange(r=>r.floor?{...r,floor:{...r.floor,holes:[...(r.floor.holes??[]).filter(o=>o.id!==h.id),h]}}:r);setOpening({...h});setError('');onView('top');}
 return <>
 <details open><summary>Architecture · floors and openings</summary><div className="dj-quick-fields">
 {f&&<><label>Active floor name<input value={f.name??'Ground floor'} onChange={e=>onChange(r=>r.floor?{...r,floor:{...r.floor,name:e.target.value}}:r)}/></label>
 <label>Active floor<select value={f.id??'ground'} onChange={e=>{onChange(r=>switchFloor(r,e.target.value));onSelect('floor');onView('top');}}>{allFloors(room).sort((a,b)=>(a.elevation??0)-(b.elevation??0)).map((p,i)=><option key={p.id??i} value={p.id??'ground'}>{p.name??'Ground floor'} · {p.elevation??0} mm</option>)}</select></label>
 <Num label="Floor-to-floor difference (mm)" value={step} onChange={setStep} min={100}/><div className="dj-reference-actions"><button type="button" onClick={()=>level(step)}>Add upper floor</button><button type="button" onClick={()=>level(-step)}>Add lower floor</button></div>
 <label className="dj-reference-check"><input type="checkbox" checked={room.isolateLevel??true} onChange={e=>onChange(r=>({...r,isolateLevel:e.target.checked}))}/>Isolate active floor in 3D</label>
 <strong>Floor / stairwell openings</strong>{(f.holes??[]).map(h=><div key={h.id} className="dj-reference-actions"><button type="button" onClick={()=>setOpening(h)}>Opening {h.width} × {h.depth}</button><button type="button" onClick={()=>{onChange(r=>r.floor?{...r,floor:{...r.floor,holes:r.floor.holes?.filter(a=>a.id!==h.id)}}:r);setOpening({...opening,id:''});}}>Remove</button></div>)}
 <div className="dj-reference-dimensions">{(['x','z','width','depth'] as const).map(k=><Num key={k} label={k+' (mm from floor origin)'} value={opening[k]} onChange={v=>setOpening(p=>({...p,[k]:v}))} min={0}/>)}</div>
 <div className="dj-reference-actions"><button type="button" onClick={saveOpening}>{opening.id?'Update opening':'Add rectangular opening'}</button>{opening.id&&<button type="button" onClick={()=>setOpening({...opening,id:''})}>New opening</button>}</div></>}
 {!f&&<small>Create the first floor below before adding storeys.</small>}
 {error&&<small role="alert">{error}</small>}
 </div></details>
 <details><summary>Photo / plan import</summary><Trace room={room} apply={apply}/></details>
 <details><summary>Electrical · Power X-ray</summary><Power room={room} onChange={onChange}/></details>
 </>;
}

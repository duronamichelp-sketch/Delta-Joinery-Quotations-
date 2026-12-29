'use client';
import {useEffect,useRef,useState,useReducer} from 'react';
import MeshTools,{ProfileDesigner} from './FreeBuildMeshTools';
import {commitMesh,inspectMesh,geometryTriangles,meshForPart,pickMesh,type MeshSelection} from '../../../lib/freeBuildMesh';
import {solidBoolean,type BooleanOperation} from '../../../lib/freeBuildBoolean';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {OBJLoader} from 'three/examples/jsm/loaders/OBJLoader.js';
import {STLLoader} from 'three/examples/jsm/loaders/STLLoader.js';
import {parseCabtrixAsset,serializeCabtrixAsset,meshPartFromGeometry,freeBuildPrintData} from '../../../lib/freeBuildFiles';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {buildMaterials,freeShapes,roundShape,hingePreset,buildFreeAsset,disposeFreeAsset,newAsset,defaultPart,validateFreeBuild,canWeld,type FreeBuildAsset,type FreeBuildPlacement,type FreePart,type Bore,type Vec3,type BuildMaterial} from '../../../lib/freeBuild';
type Target='room'|'unit';
export type Installed={placement:FreeBuildPlacement;target:Target;label:string};
type Driver={id:string;label:string};
function Num({label,value,onChange,min,max}:{label:string;value:number;onChange:(n:number)=>void;min?:number;max?:number}){
 return <label>{label}<input type="number" step=".05" min={min} max={max} value={value} onChange={e=>{const n=Number(e.target.value);if(Number.isFinite(n))onChange(n);}}/></label>;
}
function Vector({label,value,onChange}:{label:string;value:Vec3;onChange:(v:Vec3)=>void}){
 return <div><small>{label}</small><div className="fb-three">{value.map((n,i)=><Num key={i} label={['X','Y','Z'][i]} value={n} onChange={v=>onChange(value.map((x,j)=>i===j?v:x) as Vec3)}/>)}</div></div>;
}
function Preview({asset,progress,selected,onSelect,onMove,onEditStart,snap,meshMode,meshSelection,onMeshPick}:{asset:FreeBuildAsset;progress:number;selected:string;onSelect:(id:string)=>void;onMove:(id:string,position:Vec3)=>void;onEditStart:()=>void;snap:number;meshMode:'object'|MeshSelection['kind'];meshSelection:MeshSelection|null;onMeshPick:(id:string,face:number,point:Vec3)=>void}){
 const host=useRef<HTMLDivElement>(null),runtime=useRef<{scene:THREE.Scene;camera:THREE.PerspectiveCamera;controls:OrbitControls;root?:THREE.Group;fit:()=>void;view:(direction:Vec3)=>void}|null>(null);
 const latest=useRef({asset,progress,selected,onSelect,onMove,onEditStart,snap,meshMode,meshSelection,onMeshPick});latest.current={asset,progress,selected,onSelect,onMove,onEditStart,snap,meshMode,meshSelection,onMeshPick};
 const dragging=useRef<{id:string;pointer:number;start:THREE.Vector3;origin:THREE.Vector3;plane:THREE.Plane;next:Vec3}|null>(null);
 const [wire,setWire]=useState(false);const previousCount=useRef(0);const [failed,setFailed]=useState(false);
 useEffect(()=>{
  if(!host.current)return;const el=host.current;let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true});}catch{setFailed(true);return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));el.appendChild(renderer.domElement);
  const scene=new THREE.Scene();scene.background=new THREE.Color('#101821');renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;const pmrem=new THREE.PMREMGenerator(renderer),environment=new RoomEnvironment(),env=pmrem.fromScene(environment,.04);environment.dispose();scene.environment=env.texture;
  const camera=new THREE.PerspectiveCamera(40,1,.05,100000);camera.position.set(190,150,230);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;
  const light=new THREE.DirectionalLight('#fff8e7',3);light.position.set(140,200,100);scene.add(light,new THREE.HemisphereLight('#e4f0ff','#53616e',2.1));
  scene.add(new THREE.GridHelper(1000,50,'#455664','#293845'),new THREE.AxesHelper(55));
  const view=(direction:Vec3)=>{const r=runtime.current;if(!r?.root)return;const box=new THREE.Box3().setFromObject(r.root);if(box.isEmpty())return;const c=box.getCenter(new THREE.Vector3()),s=box.getSize(new THREE.Vector3()),d=Math.max(50,s.length()*1.45);controls.target.copy(c);camera.position.copy(c).add(new THREE.Vector3(...direction).normalize().multiplyScalar(d));controls.update();};
  const fit=()=>view([.85,.65,1]);
  runtime.current={scene,camera,controls,fit,view};const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};const ro=new ResizeObserver(resize);ro.observe(el);resize();
  const canvas=renderer.domElement,ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
  const cast=(e:PointerEvent)=>{const b=canvas.getBoundingClientRect();ndc.set((e.clientX-b.left)/b.width*2-1,-((e.clientY-b.top)/b.height)*2+1);ray.setFromCamera(ndc,camera);};
  const group=(id:string)=>{let g:THREE.Object3D|undefined;runtime.current?.root?.traverse(o=>{if(o.userData.freeBuildPartGroup===id)g=o;});return g;};
  const down=(e:PointerEvent)=>{if(e.button!==0||!runtime.current?.root)return;cast(e);const hit=ray.intersectObject(runtime.current.root,true).find(h=>h.object.userData.freeBuildPart);if(!hit)return;const id=hit.object.userData.freeBuildPart as string,p=latest.current.asset.parts.find(p=>p.id===id);if(!p)return;
   e.preventDefault();e.stopImmediatePropagation();latest.current.onEditStart();if(latest.current.meshMode!=='object'&&p.shape==='mesh'){latest.current.onMeshPick(id,hit.faceIndex??0,hit.object.worldToLocal(hit.point.clone()).toArray() as Vec3);return;}latest.current.onSelect(id);if(latest.current.progress!==0||latest.current.meshMode!=='object')return;
   const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()),hit.point);
   dragging.current={id,pointer:e.pointerId,start:hit.point.clone(),origin:new THREE.Vector3(...p.position),plane,next:[...p.position]};controls.enabled=false;canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';};
  const move=(e:PointerEvent)=>{const d=dragging.current;if(!d||e.pointerId!==d.pointer)return;e.preventDefault();e.stopImmediatePropagation();cast(e);const point=ray.ray.intersectPlane(d.plane,new THREE.Vector3());if(!point)return;const snap=latest.current.snap;const next=point.sub(d.start).add(d.origin);d.next=next.toArray().map(n=>snap?Math.round(n/snap)*snap:Math.round(n*100)/100) as Vec3;group(d.id)?.position.set(...d.next);};
  const finish=(e:PointerEvent)=>{const d=dragging.current;if(!d||e.pointerId!==d.pointer)return;e.stopImmediatePropagation();dragging.current=null;controls.enabled=true;canvas.style.cursor='grab';if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);if(e.type==='pointerup')latest.current.onMove(d.id,d.next);else group(d.id)?.position.copy(d.origin);};
  canvas.style.cursor='grab';canvas.addEventListener('pointerdown',down,true);canvas.addEventListener('pointermove',move,true);canvas.addEventListener('pointerup',finish,true);canvas.addEventListener('pointercancel',finish,true);canvas.addEventListener('lostpointercapture',finish,true);
  renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera);});
  return()=>{canvas.removeEventListener('pointerdown',down,true);canvas.removeEventListener('pointermove',move,true);canvas.removeEventListener('pointerup',finish,true);canvas.removeEventListener('pointercancel',finish,true);canvas.removeEventListener('lostpointercapture',finish,true);renderer.setAnimationLoop(null);ro.disconnect();controls.dispose();if(runtime.current?.root)disposeFreeAsset(runtime.current.root);scene.traverse(o=>{if(o instanceof THREE.GridHelper||o instanceof THREE.AxesHelper){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());}});env.dispose();pmrem.dispose();renderer.dispose();canvas.remove();runtime.current=null;};
 },[]);
 useEffect(()=>{const r=runtime.current;if(!r)return;const first=!r.root||new THREE.Box3().setFromObject(r.root).isEmpty();if(r.root){r.scene.remove(r.root);disposeFreeAsset(r.root);}r.root=buildFreeAsset(asset,progress,selected);r.scene.add(r.root);if(wire)r.root.traverse(o=>{if(o instanceof THREE.Mesh&&!Array.isArray(o.material))o.material.wireframe=true;});
 const p=asset.parts.find(p=>p.id===selected);if(meshSelection&&meshMode!=='object'&&p?.shape==='mesh'){const m=meshForPart(p);let group:THREE.Object3D|undefined;r.root.traverse(o=>{if(o.userData.freeBuildPartGroup===p.id)group=o;});if(group){const yellow='#ffcf53',positions:number[]=[],material=new THREE.MeshBasicMaterial({color:yellow,depthTest:false,transparent:true,opacity:.65,side:THREE.DoubleSide});material.userData.freeBuildOwned=true;
 if(meshSelection.kind==='face'){meshSelection.ids.forEach(i=>m.faces[i]?.forEach(k=>positions.push(...m.vertices[k])));if(positions.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.userData.machiningOwned=true;const mesh=new THREE.Mesh(g,material);mesh.renderOrder=10;group.add(mesh);}else material.dispose();}
 else if(meshSelection.kind==='edge'&&meshSelection.ids.length===2){meshSelection.ids.forEach(i=>{if(m.vertices[i])positions.push(...m.vertices[i]);});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.userData.machiningOwned=true;const mat=new THREE.LineBasicMaterial({color:yellow,depthTest:false});mat.userData.freeBuildOwned=true;const line=new THREE.Line(g,mat);line.renderOrder=11;group.add(line);material.dispose();}
 else{meshSelection.ids.forEach(i=>{const v=m.vertices[i];if(!v)return;const g=new THREE.SphereGeometry(Math.max(.12,Math.min(...p.size)*.035),10,8);g.userData.machiningOwned=true;const mesh=new THREE.Mesh(g,material);mesh.position.set(...v);mesh.renderOrder=12;group!.add(mesh);});}
 }}
const d=dragging.current;if(d)r.root.traverse(o=>{if(o.userData.freeBuildPartGroup===d.id)o.position.set(...d.next);});if(first||previousCount.current!==asset.parts.length)r.fit();previousCount.current=asset.parts.length;},[asset,progress,selected,meshMode,meshSelection,wire]);
 return <div className="fb-view"><div ref={host} className="fb-canvas"/>{failed?<p>WebGL unavailable. You can still edit the dimensions.</p>:<div className="fb-views"><button type="button" onClick={()=>runtime.current?.fit()}>Iso / fit</button><button type="button" onClick={()=>runtime.current?.view([0,0,1])}>Front</button><button type="button" onClick={()=>runtime.current?.view([0,1,.001])}>Top</button><button type="button" onClick={()=>runtime.current?.view([1,0,0])}>Side</button><button onClick={()=>runtime.current?.view([0,-1,.001])}>Bottom</button><button aria-pressed={wire} onClick={()=>setWire(v=>!v)}>Wireframe</button></div>}<div className="fb-hint">{meshMode==='object'?'Drag solids · drag empty space to orbit · scroll to zoom':'Click a '+meshMode+' · drag empty space to orbit'}</div></div>;
}
// Split triangles on shared planes before deforming, including large flat faces.
function deformSolid(part:FreePart,kind:string,axis:number,across:number,value:number,divisions:number){
 const m=meshForPart(part), length=part.size[axis], half=length/2;
 if(!Number.isFinite(value)||!value||Math.abs(value)>180||kind==='Taper'&&value<=-100)throw Error('Use a non-zero amount within the indicated range.');
 if(!Number.isInteger(divisions)||divisions<2||divisions>64)throw Error('Choose 2–64 segments.');
 if(m.faces.length>40000)throw Error('Use a mesh with up to 40,000 triangles for shaping.');
 const rad=value*Math.PI/180,r=length/rad;
 if(kind==='Bend'&&Math.abs(r)<=part.size[across]/2+.01)throw Error('Bend radius is too tight. Reduce the angle or choose a thinner direction.');
 const vertices=m.vertices.slice(),faces:typeof m.faces=[];
 const cuts=new Map<string,number>();
 const slice=(poly:number[],u:number,k:number)=>{
  const left:number[]=[],right:number[]=[];
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],x=vertices[a][axis]-u,y=vertices[b][axis]-u;
   if(x<=1e-8)left.push(a);
   if(x>=-1e-8)right.push(a);
   if((x>1e-8&&y< -1e-8)||(y>1e-8&&x< -1e-8)){
    const key=Math.min(a,b)+':'+Math.max(a,b)+':'+k;
    let id=cuts.get(key);
    if(id===undefined){
     id=vertices.length;cuts.set(key,id);
     vertices.push(vertices[a].map((v,j)=>j===axis?u:v+(vertices[b][j]-v)*x/(x-y)) as Vec3);
    }
    left.push(id);right.push(id);
   }
  }
  return [left,right];
 };
 const emit=(p:number[])=>{for(let i=2;i<p.length;i++)faces.push([p[0],p[i-1],p[i]]);if(faces.length>40000)throw Error('Reduce segments to stay below 40,000 triangles.');};
 for(const f of m.faces){
  let poly:number[]=f;
  const min=Math.min(...f.map(i=>vertices[i][axis])),max=Math.max(...f.map(i=>vertices[i][axis]));
  for(let k=1;k<divisions;k++){
   const u=length*k/divisions-half;
   if(u<=min+1e-8||u>=max-1e-8)continue;
   const [low,high]=slice(poly,u,k);emit(low);poly=high;
  }
  emit(poly);
 }
 const shaped=vertices.map(v=>{
  const q=v.slice() as Vec3,t=v[axis]/length,a=t*rad,c=Math.cos(a),s=Math.sin(a),j=(axis+1)%3,k=(axis+2)%3;
  if(kind==='Bend'){q[axis]=(r-v[across])*s;q[across]=r*(1-c)+v[across]*c;}
  else if(kind==='Twist'){q[j]=v[j]*c-v[k]*s;q[k]=v[j]*s+v[k]*c;}
  else {const factor=1+(t+.5)*value/100;q[j]*=factor;q[k]*=factor;}
  return q;
 });
 const out={vertices:shaped,faces};
 if(!inspectMesh(out).closed)throw Error('Open mesh detected. Use Mesh → Mesh repair before shaping.');
 return commitMesh(part,out);
}
function FormTools({part,apply}:{part:FreePart;apply:(v:FreePart)=>void}){
 const [kind,choose]=useState('Bend'),[axis,setAxis]=useState(0),[direction,setDirection]=useState(2),[amount,setAmount]=useState(45),[steps,setSteps]=useState(24),[note,setNote]=useState('');
 const axes=['X','Y','Z'];
 return <div className="fb-form">
 <h3>Shape a solid</h3>
 <div className="fb-three">{['Bend','Twist','Taper'].map(x=><button key={x} aria-pressed={kind===x} onClick={()=>{choose(x);setNote('');}}>{x}</button>)}</div>
 <div className="fb-two"><label>Along axis<select value={axis} onChange={e=>{const n=Number(e.target.value);setAxis(n);if(n===direction)setDirection((n+1)%3);}}>{axes.map((v,i)=><option key={v} value={i}>{v}</option>)}</select></label>
 {kind==='Bend'&&<label>Curve towards<select value={direction} onChange={e=>setDirection(Number(e.target.value))}>{axes.map((v,i)=>i!==axis&&<option key={v} value={i}>{v}</option>)}</select></label>}</div>
 <div className="fb-two"><Num label={kind==='Taper'?'End change (%)':'Angle (°)'} value={amount} min={kind==='Taper'?-99:-180} max={180} onChange={setAmount}/><Num label="Segments" value={steps} min={2} max={64} onChange={setSteps}/></div>
 <small>{kind==='Bend'&&amount?'Centre radius '+(part.size[axis]*180/Math.PI/Math.abs(amount)).toFixed(2)+' mm · ':''}Negative values reverse the effect. Applying converts the solid to a mesh. Undo restores it.</small>
 <button className="fb-primary" onClick={()=>{try{apply(deformSolid(part,kind,axis,direction,amount,steps));setNote(kind+' applied.');}catch(e){setNote(e instanceof Error?e.message:'Check the dimensions.');}}}>Apply {kind.toLowerCase()}</button>
 {note&&<small role="status">{note}</small>}
 </div>;
}

function DrawerOrganiser(){
 const dialog=useRef<HTMLDialogElement>(null);
 const [loaded,setLoaded]=useState(false);
 return <>
  <button type="button" aria-haspopup="dialog" style={{background:'#76e3cc',color:'#092720',fontWeight:700,width:'auto',whiteSpace:'nowrap'}} onClick={()=>{setLoaded(true);dialog.current?.showModal();}}>Drawer Organiser</button>
  <dialog ref={dialog} aria-label="Drawer Organiser" className="fb-organiser" onCancel={e=>e.stopPropagation()} onKeyDown={e=>e.stopPropagation()}>
   <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'6px 12px',gap:8}}>
    <strong>Drawer Organiser</strong>
    <button type="button" style={{width:'auto'}} onClick={()=>dialog.current?.close()}>Back to Free Build</button>
   </div>
   {loaded&&<iframe title="Drawer Organiser" style={{display:'block',width:'100%',flex:'1 1 0',minHeight:0,border:0}} src="/drawer-organiser.html"/>}
  </dialog>
 </>;
}
export default function FreeBuild({name,initial,library,installed,drivers,canUnit,canRoom,onSave,onPlace,onRemove,onClose}:{name:string;initial?:FreeBuildAsset;library:FreeBuildAsset[];installed:Installed[];drivers:Driver[];canUnit:boolean;canRoom:boolean;onSave:(a:FreeBuildAsset)=>Promise<void>;onPlace:(p:FreeBuildPlacement,target:Target,replace?:string)=>void;onRemove:(target:Target,id:string)=>void;onClose:()=>void}){
 const [history,dispatch]=useReducer((h:{present:FreeBuildAsset;past:FreeBuildAsset[];future:FreeBuildAsset[]},a:{type:'edit';value:FreeBuildAsset|((old:FreeBuildAsset)=>FreeBuildAsset)}|{type:'undo'}|{type:'redo'})=>{if(a.type==='undo'){if(!h.past.length)return h;return {present:h.past[h.past.length-1],past:h.past.slice(0,-1),future:[h.present,...h.future]};}if(a.type==='redo'){if(!h.future.length)return h;return {present:h.future[0],past:[...h.past,h.present],future:h.future.slice(1)};}const value=typeof a.value==='function'?a.value(h.present):a.value;return {present:value,past:[...h.past.slice(-19),h.present],future:[]};},{present:initial??({...newAsset(crypto.randomUUID(),name||'New model'),parts:[]}),past:[],future:[]});
 const asset=history.present,setAsset=(value:FreeBuildAsset|((old:FreeBuildAsset)=>FreeBuildAsset))=>dispatch({type:'edit',value});
 const [meshMode,setMeshMode]=useState<'object'|MeshSelection['kind']>('object'),[meshSelection,setMeshSelection]=useState<MeshSelection|null>(null),[region,setRegion]=useState(true);

 const fileInput=useRef<HTMLInputElement>(null);
 const [printSetup,setPrintSetup]=useState(false),[bed,setBed]=useState<Vec3>([220,220,250]),[printScale,setPrintScale]=useState(100);
 const [tab,setTab]=useState<'shape'|'form'|'position'|'holes'|'mesh'|'profile'|'mechanism'>('shape'),[leftTab,setLeftTab]=useState<'parts'|'library'>('parts'),[printWarnings,setPrintWarnings]=useState<string[]>([]);
 const [selected,setSelected]=useState(asset.parts[0]?.id??'');
 const [snap,setSnap]=useState(1);const [shape,setShape]=useState<FreePart['shape']>('plate');const [hinge,setHinge]=useState<'butt'|'piano'|'pivot'>('butt');const [progress,setProgress]=useState(0),[playing,setPlaying]=useState(false);
 const [target,setTarget]=useState<Target>(canUnit?'unit':'room');
 const [position,setPosition]=useState<Vec3>([0,0,0]),[rotation,setRotation]=useState<Vec3>([0,0,0]),[driver,setDriver]=useState('');
 const [replace,setReplace]=useState<string|undefined>(),[status,setStatus]=useState(''),[saving,setSaving]=useState(false);
 function downloadFile(value:Blob,name:string){const url=URL.createObjectURL(value),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
 const filename=asset.name.trim().replace(/[^a-zA-Z0-9 _-]/g,'-')||'Cabtrix';
 async function importFile(file:File){try{if(file.size>50000000)throw Error('File exceeds the 50 MB import limit.');if(/\.(stl|obj)$/i.test(file.name)){if(asset.parts.length>=100)throw Error('Maximum 100 solids.');let g:THREE.BufferGeometry;if(/\.obj$/i.test(file.name)){const root=new OBJLoader().parse(await file.text());root.updateMatrixWorld(true);const positions:number[]=[];root.traverse(o=>{if(o instanceof THREE.Mesh){geometryTriangles(o.geometry,o.matrixWorld).forEach(n=>positions.push(n));o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());}});g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));}else g=new STLLoader().parse(await file.arrayBuffer()).rotateX(-Math.PI/2);try{const p=meshPartFromGeometry(g,crypto.randomUUID(),file.name.replace(/\.(stl|obj)$/i,''));if(asset.parts.length){
 const scene=buildFreeAsset(asset,0),bounds=new THREE.Box3().setFromObject(scene);disposeFreeAsset(scene);
 if(!bounds.isEmpty())p.position=[bounds.max.x+5+p.size[0]/2,bounds.min.y+p.size[1]/2,0];
 }
 setAsset(a=>({...a,parts:[...a.parts,p]}));setSelected(p.id);setLeftTab('parts');setMeshSelection(null);setTab('shape');setStatus(p.name+' · '+p.size.map(n=>Number(n.toFixed(2))).join(' × ')+' mm (width × height × depth) · '+(p.mesh!.length/9).toLocaleString()+' triangles');}finally{g.dispose();}}else{if(asset.parts.length&&!window.confirm('Open this model and replace the current unsaved workspace?'))return;load(parseCabtrixAsset(await file.text()));setStatus('Editable CABTRIX model opened.');}}catch(e){setStatus(e instanceof Error?e.message:'Unable to import.');}}
 function exportStl(){try{const result=freeBuildPrintData(asset,{bed,scale:printScale/100,zUp:true});setPrintWarnings(result.warnings);if(result.warnings.length&&!window.confirm(result.warnings.join('\n')+'\nExport anyway for slicer review?'))return;downloadFile(new Blob([result.data],{type:'model/stl'}),filename+'.stl');setPrintSetup(false);setStatus('STL exported in millimetres, Z-up and on the build plate. Open in your printer slicer.');}catch(e){setStatus(e instanceof Error?e.message:'STL export failed.');}}
 const part=asset.parts.find(p=>p.id===selected),error=validateFreeBuild(asset);
 useEffect(()=>{setMeshSelection(null);if(!asset.parts.some(p=>p.id===selected))setSelected(asset.parts[0]?.id??'');},[asset]);
 useEffect(()=>{if(tab!=='mesh'){setMeshMode('object');setMeshSelection(null);}},[tab]);
 function replacePart(p:FreePart){setPlaying(false);setProgress(0);setAsset(a=>({...a,parts:a.parts.map(q=>q.id===p.id?p:q)}));setMeshSelection(null);}
 function meshPick(id:string,face:number,point:Vec3){const p=asset.parts.find(p=>p.id===id);if(!p||p.shape!=='mesh'||meshMode==='object')return;setSelected(id);setMeshSelection(pickMesh(meshForPart(p),face,point,meshMode,region));}
 function applyBoolean(tool:string,op:BooleanOperation){try{const other=asset.parts.find(p=>p.id===tool);if(!part||!other)throw Error('Select two solids.');if(part.moving!==other.moving||part.weldTo||other.weldTo||asset.parts.some(p=>p.weldTo===other.id||p.weldTo===part.id))throw Error('Unlink the two mechanism objects before solid operations.');const result=solidBoolean(part,other,op);setAsset(a=>({...a,parts:a.parts.filter(p=>p.id!==other.id).map(p=>p.id===part.id?result:p)}));setMeshMode('object');setMeshSelection(null);setStatus('Solid operation completed and topology checked. Undo restores both originals.');}catch(e){setStatus(e instanceof Error?e.message:'Solid operation failed.');}}

 useEffect(()=>{if(!playing)return;const start=performance.now();const t=setInterval(()=>setProgress((1-Math.cos((performance.now()-start)/700))/2),40);return()=>clearInterval(t);},[playing]);
 const edit=(change:Partial<FreePart>)=>setAsset(a=>({...a,parts:a.parts.map(p=>p.id===selected?{...p,...change}:p)}));
 const updateBore=(id:string,v:Partial<Bore>)=>{if(part)edit({holes:part.holes.map(b=>b.id===id?{...b,...v}:b)});};
 function add(shape:FreePart['shape']){if(shape==='mesh'){fileInput.current?.click();return;}const id=crypto.randomUUID(),preset=freeShapes[shape],p=defaultPart(id,preset.label);setAsset(a=>({...a,parts:[...a.parts,{...p,shape,profile:shape==='profile'?[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]:undefined,size:[...preset.size],position:[a.parts.length*20,0,0]}]}));setSelected(id);setTab(shape==='profile'?'profile':'shape');setLeftTab('parts');setPlaying(false);setProgress(0);}
 function addHinge(){if(asset.motion.kind!=='fixed'){setStatus('Only one mechanism is supported per assembly. Save this hardware or start a new one before adding a hinge.');return;}const x=asset.parts.length?Math.max(...asset.parts.map(p=>p.position[0]+p.size[0]/2))+50:0;const preset=hingePreset(()=>crypto.randomUUID(),hinge,x);if(asset.parts.length+preset.parts.length>100)return;setAsset(a=>({...a,parts:[...a.parts.map(p=>({...p,moving:false})),...preset.parts],motion:preset.motion}));setPlaying(false);setProgress(0);setSelected(preset.parts[0].id);setStatus('Hinge inserted. Use the movement controls to test it.');}
 function load(a:FreeBuildAsset){setPrintWarnings([]);setAsset(a);setSelected(a.parts[0]?.id??'');setPlaying(false);setProgress(0);setReplace(undefined);setStatus('');}
 function editInstalled(i:Installed){load(i.placement.asset);setTarget(i.target);setPosition(i.placement.position);setRotation(i.placement.rotation);setProgress(i.placement.progress);setDriver(i.placement.driverPart??'');setReplace(i.placement.id);}
 const motion=(m:Partial<FreeBuildAsset['motion']>)=>setAsset(a=>({...a,motion:{...a.motion,...m}}));
 return <div className="fb" onDragOver={e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault();}} onDrop={e=>{if(e.dataTransfer.files.length){e.preventDefault();void importFile(e.dataTransfer.files[0]);}}}><style>{styles}</style>
 <header className="fb-toolbar"><label>Model name<input value={asset.name} maxLength={100} onChange={e=>setAsset(a=>({...a,name:e.target.value}))}/></label><DrawerOrganiser/><label>Add primitive<select value={shape} onChange={e=>setShape(e.target.value as FreePart['shape'])}>{Object.entries(freeShapes).filter(([id])=>id!=='mesh').map(([id,p])=><option key={id} value={id}>{p.label}</option>)}</select></label><button className="fb-add" onClick={()=>add(shape)} disabled={asset.parts.length>=100}>+ Add</button><label>Snap (mm)<select value={snap} onChange={e=>setSnap(Number(e.target.value))}>{[0,.05,.5,1,5,10].map(v=><option key={v} value={v}>{v||'Off'}</option>)}</select></label><button onClick={()=>{if(window.confirm('Start a new empty model? Unsaved edits will be discarded.'))load({...newAsset(crypto.randomUUID(),'New model'),parts:[]});}}>New</button><input ref={fileInput} hidden type="file" accept=".cabtrix,.json,.stl,.obj" onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void importFile(f);}}/><button onClick={()=>fileInput.current?.click()}>Open file</button><button disabled={!history.past.length} onClick={()=>dispatch({type:'undo'})}>Undo</button><button disabled={!history.future.length} onClick={()=>dispatch({type:'redo'})}>Redo</button><button disabled={!!error} onClick={()=>downloadFile(new Blob([serializeCabtrixAsset(asset)],{type:'application/json'}),filename+'.cabtrix')}>Save file</button><button disabled={!!error} onClick={()=>setPrintSetup(v=>!v)}>Export STL</button><button disabled={!!error||saving} onClick={async()=>{setSaving(true);try{await onSave(asset);setStatus('Saved to your model library.');}catch(e){setStatus(e instanceof Error?e.message:'Save failed.');}finally{setSaving(false);}}}>{saving?'Saving…':'Save project'}</button><button onClick={onClose}>Close</button></header>
 {printSetup&&<div className="fb-toolbar" style={{borderBottom:'1px solid #494d51'}}><strong>3D print setup (mm)</strong>{(['Bed X','Bed Y','Height'] as const).map((label,i)=><label key={label}>{label}<input type="number" min="1" value={bed[i]} onChange={e=>setBed(old=>old.map((n,j)=>j===i?Number(e.target.value):n) as Vec3)}/></label>)}<label>Scale %<input type="number" min="1" max="1000" value={printScale} onChange={e=>setPrintScale(Number(e.target.value))}/></label><button onClick={exportStl}>Check and export STL</button><button onClick={()=>setPrintSetup(false)}>Close</button><small>Enter your printer's actual build volume. Preview and slice in your printer software.</small></div>}
 <div className="fb-layout">
  <aside className="fb-left"><div className="fb-tabs"><button aria-pressed={leftTab==='parts'} onClick={()=>setLeftTab('parts')}>Objects</button><button aria-pressed={leftTab==='library'} onClick={()=>setLeftTab('library')}>Library</button></div>{leftTab==='parts'&&<><h3>Solids · {asset.parts.length}</h3>{!asset.parts.length&&<div className="fb-empty">Drop a model onto the workspace or use Open file.</div>}{asset.parts.map(p=><button key={p.id} aria-pressed={p.id===selected} onClick={()=>{setSelected(p.id);setMeshSelection(null);}}>{p.name} {p.weldTo?'· welded':p.moving?'· moving':''}</button>)}
   {part&&<div className="fb-two"><button disabled={asset.parts.length>=100} onClick={()=>{const id=crypto.randomUUID();setAsset(a=>({...a,parts:[...a.parts,{...part,id,name:part.name+' copy',position:[part.position[0]+10,part.position[1],part.position[2]],holes:part.holes.map(b=>({...b,id:crypto.randomUUID()}))}]}));setSelected(id);}}>Duplicate</button><button onClick={()=>{setAsset(a=>({...a,parts:a.parts.filter(p=>p.id!==part.id).map(p=>p.weldTo===part.id?{...p,weldTo:undefined}:p)}));setSelected(asset.parts.find(p=>p.id!==part.id)?.id??'');}}>Delete</button></div>}
   </>}{leftTab==='library'&&<><h3>Saved models</h3>{library.length?library.map(a=><button key={a.id} onClick={()=>load(a)}>{a.name}</button>):<small>No saved models yet.</small>}
   {installed.length>0&&<><h3>Installed in drawing</h3>{installed.map(i=><div key={i.placement.id} className="fb-two"><button onClick={()=>editInstalled(i)}>{i.placement.asset.name} · {i.label}</button><button onClick={()=>{onRemove(i.target,i.placement.id);if(replace===i.placement.id)setReplace(undefined);}}>Remove</button></div>)}</>}
  </>}
  </aside>
  <div className="fb-centre"><Preview meshMode={meshMode} meshSelection={meshSelection} onMeshPick={meshPick} asset={asset} progress={progress} selected={selected} snap={snap} onSelect={id=>{setSelected(id);setMeshSelection(null);}} onEditStart={()=>{setPlaying(false);setProgress(0);}} onMove={(id,position)=>setAsset(a=>({...a,parts:a.parts.map(p=>p.id===id?{...p,position}:p)}))}/>{asset.motion.kind!=='fixed'&&<div className="fb-motion"><button onClick={()=>setPlaying(v=>!v)}>{playing?'Pause':'Play movement'}</button><button onClick={()=>{setPlaying(false);setProgress(0);}}>Closed</button><input aria-label="Movement position" type="range" min="0" max="1" step=".01" value={progress} onChange={e=>{setPlaying(false);setProgress(Number(e.target.value));}}/><button onClick={()=>{setPlaying(false);setProgress(1);}}>Open</button><small>{Math.round(progress*100)}%</small></div>}
   <details className="fb-insert"><summary>Transfer to drawing</summary><div className="fb-transfer"><div className="fb-two"><label>Destination<select value={target} onChange={e=>{setTarget(e.target.value as Target);setReplace(undefined);setDriver('');}}><option value="unit" disabled={!canUnit}>Selected unit</option><option value="room" disabled={!canRoom}>Active room</option></select></label>{target==='unit'&&<label>Link movement to<select value={driver} onChange={e=>setDriver(e.target.value)}><option value="">Independent</option>{drivers.map(d=><option key={d.id} value={d.id}>{d.label}</option>)}</select></label>}</div>
    <Vector label="Placement (mm)" value={position} onChange={setPosition}/><Vector label="Placement rotation (°)" value={rotation} onChange={setRotation}/>
    <button className="fb-primary" disabled={!!error||!(target==='unit'?canUnit:canRoom)} onClick={()=>{onPlace({id:replace??crypto.randomUUID(),asset,position,rotation,progress,driverPart:target==='unit'?driver||undefined:undefined},target,replace);setStatus(replace?'Placement updated.':'Model inserted.');setReplace(undefined);}}>{replace?'Update installed hardware':'Insert into '+(target==='unit'?'unit':'room')}</button>
    {!(canUnit||canRoom)&&<small>Open a unit or room drawing, then open Free Build to insert saved hardware.</small>}
   </div></details>
  </div>
  <aside className="fb-right"><div className="fb-tabs">{(['shape','position','form','holes','mesh','profile','mechanism'] as const).map(t=><button key={t} aria-pressed={t===tab} onClick={()=>setTab(t)}>{({shape:'Solid properties',form:'Bend',position:'Transform',holes:'Bores',mesh:'Mesh',profile:'Sketch',mechanism:'Motion'})[t]}</button>)}</div>{!part&&<div className="fb-empty">Add a shape or open an STL or OBJ to start editing. Select a solid to adjust its dimensions, rotate it or edit its mesh.</div>}{part&&<>{tab==='form'&&<FormTools key={part.id} part={part} apply={replacePart}/>}{tab==='shape'&&<><h3>Selected solid</h3><label>Part name<input value={part.name} onChange={e=>edit({name:e.target.value})}/></label>
   <label>Shape<select value={part.shape} disabled={part.shape==='mesh'} onChange={e=>{const shape=e.target.value as FreePart['shape'];if(shape==='mesh')return;if(part.holes.length&&!window.confirm('Changing the shape will remove its existing bores. Continue?'))return;edit({shape,profile:shape==='profile'?[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]:undefined,size:roundShape(shape)?[part.size[0],part.size[0],part.size[2]]:part.size,holes:[]});}}>{Object.entries(freeShapes).filter(([id])=>id!=='mesh'||part.shape==='mesh').map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</select></label><label>Material<select value={part.material} onChange={e=>edit({material:e.target.value as BuildMaterial,color:undefined})}>{Object.entries(buildMaterials).map(([k,m])=><option key={k} value={k}>{m.label}</option>)}</select></label>
   <div className="fb-three">{part.size.map((n,i)=>i===1&&roundShape(part.shape)?null:<Num key={i} label={roundShape(part.shape)?i===0?'Diameter':'Length':['Width','Height','Depth'][i]} value={n} min={.05} onChange={v=>edit({size:part.size.map((x,j)=>i===j||i===0&&roundShape(part.shape)&&j===1?Math.max(.05,v):x) as Vec3})}/>)}</div>
   <label>Colour<input type="color" value={part.color??buildMaterials[part.material].color} onChange={e=>edit({color:e.target.value})}/></label><button onClick={()=>edit({color:undefined})}>Use material colour</button>
   {part.shape==='rounded'&&<Num label="Corner radius (mm)" value={part.radius??Math.min(part.size[0],part.size[1])*.15} min={.025} onChange={radius=>edit({radius})}/>}
   {part.shape==='thread'&&<Num label="Pitch (mm)" value={part.pitch??1.5} min={.2} onChange={pitch=>edit({pitch})}/>}
   {part.shape==='thread'&&<small>Printable approximate external thread; verify fit and tolerance in your slicer.</small>}
   </>}{tab==='mesh'&&<MeshTools part={part} parts={asset.parts} mode={meshMode} selection={meshSelection} region={region} onMode={m=>{setMeshMode(m);setMeshSelection(null);}} onRegion={setRegion} onApply={replacePart} onBoolean={applyBoolean} onMessage={setStatus}/>}
   {tab==='profile'&&<ProfileDesigner key={part.id} part={part} onApply={p=>{if(part.holes.length&&!window.confirm('Replace this shape and its bores with the sketched solid?'))return;replacePart(p);}}/>}{tab==='position'&&<><h3>Quick rotation</h3><div className="fb-three">{['X','Y','Z'].map((a,i)=><button key={a} onClick={()=>edit({rotation:part.rotation.map((n,j)=>i===j?(n+90)%360:n) as Vec3})}>{a} +90°</button>)}</div>
 <div className="fb-three">{['X','Y','Z'].map((a,i)=><button key={a} onClick={()=>edit({rotation:part.rotation.map((n,j)=>i===j?(n-90)%360:n) as Vec3})}>{a} −90°</button>)}</div>
 <button onClick={()=>edit({rotation:[0,0,0]})}>Reset rotation</button>
 <Vector label="Position (mm)" value={part.position} onChange={position=>edit({position})}/><Vector label="Rotation (°)" value={part.rotation} onChange={rotation=>edit({rotation})}/>
   </>}{tab==='mechanism'&&<><label>Weld to<select value={part.weldTo??''} onChange={e=>edit({weldTo:e.target.value||undefined})}><option value="">Independent solid</option>{asset.parts.filter(p=>p.id!==part.id&&canWeld(asset,part.id,p.id)).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
   <label className="fb-check"><input type="checkbox" checked={part.moving} disabled={!!part.weldTo} onChange={e=>edit({moving:e.target.checked})}/> Moving component</label>
   </>}{tab==='holes'&&<><h3>Holes & bores</h3><button disabled={part.holes.length>=30||['sphere','thread','mesh'].includes(part.shape)} onClick={()=>edit({holes:[...part.holes,{id:crypto.randomUUID(),x:0,y:0,diameter:Math.min(5,part.size[0]/4,part.size[1]/4),depth:0}]})}>+ Add bore</button>
   <small>XY measured from solid centre. Depth 0 = through-hole.</small>{part.holes.map((b,i)=><div className="fb-bore" key={b.id}><div className="fb-two"><strong>Bore {i+1}</strong><button onClick={()=>edit({holes:part.holes.filter(h=>h.id!==b.id)})}>Remove</button></div><div className="fb-two">{(['x','y','diameter','depth'] as const).map(k=><Num key={k} label={k} value={b[k]} onChange={v=>updateBore(b.id,{[k]:v})}/>)}</div></div>)}</>}
   </>}{tab==='mechanism'&&<><h3>Mechanism (optional)</h3><div className="fb-two"><label>Hinge preset<select value={hinge} onChange={e=>setHinge(e.target.value as typeof hinge)}><option value="butt">Butt hinge</option><option value="piano">Piano hinge</option><option value="pivot">Compact pivot hinge</option></select></label><button onClick={addHinge}>Add hinge</button></div><label>Motion<select value={asset.motion.kind} onChange={e=>motion({kind:e.target.value as FreeBuildAsset['motion']['kind']})}><option value="fixed">Fixed</option><option value="slide">Sliding</option><option value="rotate">Hinge / opening</option></select></label>
   {asset.motion.kind!=='fixed'&&<><label>Axis<select value={asset.motion.axis} onChange={e=>motion({axis:Number(e.target.value) as 0|1|2})}>{['X','Y','Z'].map((a,i)=><option value={i} key={i}>{a}</option>)}</select></label><Num label={asset.motion.kind==='slide'?'Travel (mm)':'Opening (°)'} value={asset.motion.amount} onChange={amount=>motion({amount})}/><Vector label="Pivot (mm)" value={asset.motion.pivot} onChange={pivot=>motion({pivot})}/></>}
   <small>Welded pieces follow their parent. Motion is a visual mechanism, not a load or collision simulation.</small></>}
  </aside>
 </div>{printWarnings.length>0&&<div className="fb-status">{printWarnings.map(w=><p key={w}>{w}</p>)}</div>}{(error||status)&&<p role="status" className="fb-status">{error||status}</p>}</div>;
}
const styles=`
.fb{width:100%;display:grid;gap:8px;color:#e3edf8}.fb h3{font-size:13px;margin:9px 0 3px;color:#d4e4f6}.fb-toolbar{display:flex;flex-wrap:wrap;align-items:end;gap:6px}.fb-toolbar label{min-width:100px}.fb-toolbar label:first-child{flex:1;min-width:150px}.fb-layout{display:grid;grid-template-columns:200px minmax(270px,1fr) 300px;gap:10px;min-height:0}.fb-left,.fb-right,.fb-centre{min-width:0;display:grid;align-content:start;gap:6px}.fb-left,.fb-right{max-height:calc(100dvh - 180px);overflow:auto;padding-right:4px}.fb label{display:grid;gap:3px;font-size:12px;color:#b9c9dc}.fb input,.fb select,.fb button{min-width:0;width:100%;box-sizing:border-box;font:inherit;border:1px solid #53687f;border-radius:6px;background:#243446;color:#eff8ff;padding:7px}.fb-toolbar button{width:auto}.fb-mesh-tools,.fb-profile-editor{display:grid;gap:8px}.fb-mesh-tools details,.fb-profile-editor details{border:1px solid #465765;border-radius:6px;padding:8px;display:grid;gap:6px}.fb-mesh-tools summary,.fb-profile-editor summary{cursor:pointer;padding:4px 0;font-weight:600}.fb-mesh-tools details>*:not(summary){margin-top:5px}.fb-mesh-status{background:#1b3338;padding:8px;color:#c1eee0;border-radius:5px;font-size:12px}.fb-mesh-status[data-warning=true]{background:#4b3b19;color:#ffdc84}.fb dialog.fb-organiser{position:fixed;inset:0;margin:auto;padding:0;width:98vw;height:97dvh;max-width:98vw;max-height:97dvh;background:#101925;color:white;border:1px solid #415368;border-radius:12px;overflow:hidden}.fb dialog.fb-organiser[open]{display:flex;flex-direction:column}.fb dialog.fb-organiser:not([open]){display:none}.fb dialog.fb-organiser::backdrop{background:#030912cc}.fb .fb-right .fb-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.fb .fb-right .fb-tabs button{font-size:12px!important;padding:5px 2px!important;white-space:normal;overflow-wrap:anywhere}.fb-tabs{display:flex;gap:3px;flex-wrap:wrap}.fb-tabs button{flex:1;width:auto;min-width:0}.fb input[hidden]{display:none!important}.fb .fb-toolbar label:first-child{max-width:320px}.fb .fb-right label{margin-bottom:4px}.fb button{cursor:pointer;font-size:12px}.fb button:disabled{opacity:.45;cursor:not-allowed}.fb button[aria-pressed=true],.fb .fb-primary{background:#1b6c92;border-color:#85ceff}.fb .fb-check{display:flex;align-items:center;gap:6px}.fb .fb-check input{width:auto}.fb-two,.fb-three{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.fb-three{grid-template-columns:repeat(3,minmax(0,1fr))}.fb-view{position:relative;min-height:320px;height:calc(100dvh - 188px);background:#101821;border:1px solid #40566b;border-radius:8px;overflow:hidden}.fb-canvas{position:absolute;inset:0}.fb-canvas canvas{display:block;width:100%;height:100%;touch-action:none}.fb-views{position:absolute;right:10px;top:10px;display:flex;gap:5px}.fb-views button{width:auto}.fb-hint{position:absolute;left:12px;bottom:10px;font-size:12px;background:#1a2939df;padding:5px 9px;border-radius:4px;pointer-events:none}.fb-transfer{display:grid;gap:6px;margin-top:8px}.fb-insert summary{cursor:pointer;font-size:13px;font-weight:600}.fb-motion{display:flex;align-items:center;gap:5px}.fb-motion button{width:auto;white-space:nowrap}.fb-motion input{flex:1}.fb-insert{display:grid;gap:6px;padding:8px;border:1px solid #40566b;border-radius:8px}.fb-bore{padding:7px;border:1px solid #40566b;border-radius:6px}.fb-status{margin:0;color:#ffc77e}.fb small{font-size:11px;color:#aabed2}.dj-quick-project-dialog:has(.fb){width:calc(100vw - 28px)!important;max-width:none!important;height:calc(100dvh - 28px)!important;max-height:none!important;margin:auto!important;overflow:auto!important}.fb .fb-two button{font-size:11px}@media(max-width:850px){.fb-layout{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.fb-centre{grid-column:1/-1;grid-row:1}.fb-right,.fb-left{max-height:none}.fb-view{height:36vh;min-height:240px}}.fb{--accent:#77e3cc;--line:#344356;--panel:#151f2c;font:13px/1.45 system-ui,sans-serif;background:#0b111a;padding:10px;box-sizing:border-box;border-radius:12px;gap:12px}
.fb .fb-toolbar,.fb .fb-left,.fb .fb-right{border:1px solid var(--line);background:var(--panel);border-radius:11px;padding:12px;box-sizing:border-box;gap:9px}
.fb .fb-toolbar{padding:10px 12px;gap:7px}
.fb .fb-toolbar label:first-child{max-width:215px}
.fb .fb-toolbar label:has(select){min-width:76px}
.fb .fb-toolbar button,.fb .fb-views button,.fb .fb-left button,.fb .fb-right button{font:600 12px/1.25 system-ui!important;min-height:34px!important;padding:8px 10px!important;border-radius:7px!important;border:1px solid #3a4b60!important;background:#202e40!important;color:#e3edf8!important;cursor:pointer;transition:background .12s}
.fb .fb-toolbar input,.fb .fb-toolbar select,.fb .fb-right input:not([type=checkbox]),.fb .fb-right select{background:#0b1421!important;border:1px solid #3a4b60!important;border-radius:6px!important;padding:7px 8px!important;color:#edf6ff!important;min-height:34px!important;font:13px system-ui!important}
.fb .fb-toolbar button[aria-haspopup=dialog],.fb .fb-toolbar button.fb-add,.fb .fb-right button.fb-primary{background:var(--accent)!important;color:#082c28!important;border-color:transparent!important}
.fb .fb-layout button[aria-pressed=true]{color:var(--accent)!important;background:#163e40!important;border-color:#40837c!important}
.fb .fb-layout button:hover:not(:disabled),.fb .fb-toolbar button:hover:not(:disabled){border-color:var(--accent)!important;filter:brightness(1.13)}
.fb .fb-layout button:disabled,.fb .fb-toolbar button:disabled{opacity:.42;cursor:default}
.fb .fb-layout .fb-tabs{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
.fb .fb-layout .fb-right>.fb-tabs{grid-template-columns:repeat(3,minmax(0,1fr))}
.fb .fb-layout .fb-right>.fb-tabs button:first-child{grid-column:span 3}
.fb .fb-left>button{text-align:left;overflow-wrap:anywhere}
.fb .fb-layout h3,.fb .fb-toolbar label,.fb .fb-left>small{font-size:11px;letter-spacing:.065em;color:#a6bad1}
.fb .fb-layout h3,.fb .fb-left>small{text-transform:uppercase}
.fb .fb-form,.fb .fb-mesh-tools{display:grid;gap:10px;min-width:0}
.fb .fb-layout details{border:1px solid #36475c;border-radius:7px;padding:9px;background:#101926}
.fb .fb-layout summary{cursor:pointer;color:#d4e5f7;font-weight:600}
.fb .fb-view{height:calc(100dvh - 230px);border-color:#314055}
.fb .fb-views{left:10px;right:auto;flex-wrap:wrap;max-width:94%}
.fb .fb-layout .fb-views button{background:#101b2cee!important}
.fb .fb-left,.fb .fb-right{max-height:calc(100dvh - 192px)}
.fb .fb-status{margin:0;padding:9px 14px;border:1px solid #49617e;border-radius:7px}
.fb .fb-empty{color:#afc1d5;line-height:1.55;border:1px dashed #41526b;padding:12px;border-radius:7px}
@media(min-width:1050px){.fb .fb-layout{grid-template-columns:196px minmax(0,1fr) 320px;gap:12px}}
@media(max-width:850px){.fb .fb-left,.fb .fb-right{max-height:none}.fb .fb-view{height:45vh}.fb .fb-layout .fb-right>.fb-tabs{grid-template-columns:repeat(2,minmax(0,1fr))}.fb .fb-layout .fb-right>.fb-tabs button:first-child{grid-column:span 2}}
@media(max-width:580px){.fb .fb-layout{grid-template-columns:minmax(0,1fr)}}
`;

'use client';
import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import type {RoomDoorSpec} from '../../../lib/quickDrawRoomDoor';
import {roomDoorMachining,doorCutFace,doorCutPosition,type DoorMachinedPart,type DoorCut} from '../../../lib/quickDrawRoomDoorMachining';
import {roomDoorPartGeometry} from './roomDoorLeafGeometry';
const mm=(v:number)=>String(Math.round(v*100)/100);
const faces=[{axis:'x',sign:-1,label:'Left edge'},{axis:'x',sign:1,label:'Right edge'},{axis:'z',sign:1,label:'Front face'},{axis:'z',sign:-1,label:'Back face'}] as const;
function DoorPart3D({part,face,cut}:{part:DoorMachinedPart;face:typeof faces[number];cut?:DoorCut}){
 const ref=useRef<HTMLDivElement>(null),[failed,setFailed]=useState(false);
 const key=JSON.stringify(part);
 useEffect(()=>{
  const host=ref.current;if(!host)return;let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true});}catch{setFailed(true);return;}
  renderer.setClearColor(0x101821);renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';renderer.domElement.style.touchAction='none';host.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,100000),controls=new OrbitControls(camera,renderer.domElement);
  const geo=roomDoorPartGeometry(part),mat=new THREE.MeshStandardMaterial({color:part.finish,roughness:.7,side:THREE.DoubleSide}),cutMat=new THREE.MeshStandardMaterial({color:new THREE.Color(part.finish).lerp(new THREE.Color('#57412a'),.58),roughness:.92,side:THREE.DoubleSide});
  scene.add(new THREE.Mesh(geo,[mat,cutMat]),new THREE.HemisphereLight(0xffffff,0x596573,2.4));
  const light=new THREE.DirectionalLight(0xffffff,2.2);light.position.set(-3,6,7);scene.add(light);
  const fill=new THREE.DirectionalLight(0xe5edff,1.4);fill.position.set(5,2,-5);scene.add(fill);
  const target=new THREE.Vector3(...(cut?.centre??part.centre)),span=cut?Math.max(cut.height,cut.width,cut.depth,60)*2.1:Math.max(...part.size)*1.12;
  const dir=new THREE.Vector3(face.axis==='x'?face.sign:.25, .16, face.axis==='z'?face.sign:.25).normalize();
  controls.target.copy(target);camera.position.copy(target.clone().addScaledVector(dir,Math.max(...part.size)*2));controls.enablePan=true;controls.enableZoom=true;controls.minZoom=.12;controls.maxZoom=20;controls.update();
  function render(){renderer.render(scene,camera);}
  function resize(){const w=Math.max(1,host!.clientWidth),h=Math.max(1,host!.clientHeight),aspect=w/h,scale=span*Math.max(1,.56/aspect);camera.left=-scale*aspect/2;camera.right=scale*aspect/2;camera.top=scale/2;camera.bottom=-scale/2;camera.updateProjectionMatrix();renderer.setSize(w,h,false);render();}
  const ro=new ResizeObserver(resize);ro.observe(host);controls.addEventListener('change',render);resize();
  return()=>{ro.disconnect();controls.removeEventListener('change',render);controls.dispose();geo.dispose();mat.dispose();cutMat.dispose();renderer.dispose();renderer.domElement.remove();};
 },[key,face,cut?.id]);
 return failed?<p role="status">3D is unavailable on this device. Choose 2D machining for all cut positions.</p>:<div ref={ref} style={{width:'100%',height:'100%',minHeight:340}} aria-label="Interactive cut timber component, drag to orbit, scroll to zoom"/>;
}
function TechnicalView({part,face,selected,onPick}:{part:DoorMachinedPart;face:typeof faces[number];selected?:DoorCut;onPick:(c:DoorCut)=>void}){
 const width=part.size[face.axis==='x'?2:0],height=part.size[1],cuts=part.cuts.filter(c=>c.axis===face.axis&&(c.sign===face.sign||c.axis==='z'&&c.depth>=part.size[2]));
 const focus=selected&&cuts.includes(selected)?selected:undefined,p=focus?doorCutPosition(part,focus):undefined;
 const view=p&&focus?{x:p.across-Math.max(focus.width,70)*.85,y:height-p.up-Math.max(focus.height,70)*.9,w:Math.max(focus.width,70)*1.7,h:Math.max(focus.height,70)*1.8}:{x:-width*.12,y:-height*.035,w:width*1.24,h:height*1.07};
 return <svg className="dj-door-tech-svg" viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} role="img" aria-label="Machining elevation with actual recess and bore outlines" preserveAspectRatio="xMidYMid meet">
  <rect x="0" y="0" width={width} height={height} fill={part.finish} stroke="#8da8bf" vectorEffect="non-scaling-stroke"/>
  {cuts.slice().sort((a,b)=>a.depth-b.depth).map(c=>{const {across,up}=doorCutPosition(part,c),active=focus?.id===c.id,common={fill:c.fixing?'#171d25':c.shape==='circle'?'#17232d':'#586f80',fillOpacity:active?1:.72,stroke:active?'#ffb65c':'#d7e4f0',strokeWidth:active?2:1,vectorEffect:'non-scaling-stroke' as const,onClick:()=>onPick(c),style:{cursor:'pointer'}};return c.shape==='circle'?<circle key={c.id} cx={across} cy={height-up} r={c.width/2} {...common}/>:<rect key={c.id} x={across-c.width/2} y={height-up-c.height/2} width={c.width} height={c.height} {...common}/>;})}
 </svg>;
}
export default function RoomDoorDissect({spec}:{spec:RoomDoorSpec}){
 const parts=roomDoorMachining(spec),[partId,setPart]=useState('leaf'),[faceIndex,setFace]=useState(spec.hinges==='left'?0:1),[selected,setSelected]=useState<string|null>(null),[view,setView]=useState<'2d'|'3d'>('3d');
 const part=parts.find(p=>p.id===partId)??parts[0],face=faces[faceIndex],cut=part.cuts.find(c=>c.id===selected),entry=cut?part.size[cut.axis==='x'?0:2]/2-cut.sign*(cut.centre[cut.axis==='x'?0:2]-part.centre[cut.axis==='x'?0:2]):0,cuts=part.cuts.filter(c=>c.axis===face.axis&&(c.sign===face.sign||c.axis==='z'&&c.depth>=part.size[2]));
 function choosePart(p:DoorMachinedPart){setPart(p.id);setSelected(null);const first=p.cuts[0];if(first)setFace(faces.findIndex(f=>f.axis===first.axis&&f.sign===first.sign));}
 function chooseCut(c:DoorCut){setSelected(c.id);setFace(faces.findIndex(f=>f.axis===c.axis&&f.sign===c.sign));}
 return <div className="dj-quick-fields dj-tech-workspace">
  <div className="dj-door-dissect-layout">
   <aside className="dj-tech-tree dj-door-dissect-list"><strong>Door & frame parts</strong>{parts.map(p=><button type="button" key={p.id} aria-pressed={p.id===part.id} onClick={()=>choosePart(p)}><span>{p.name}</span><small>{p.cuts.length} cuts / bores</small></button>)}</aside>
   <section className="dj-tech-stage">
    <div className="dj-tech-stage-head"><div><strong>{part.name}</strong><small>{part.size.map(mm).join(' × ')} mm (W × H × D)</small></div><select aria-label="Machining face" value={faceIndex} onChange={e=>{setFace(Number(e.target.value));setSelected(null);}}>{faces.map((f,i)=><option key={f.label} value={i}>{f.label}</option>)}</select></div>
    <div className="dj-reference-actions dj-door-dissect-controls"><button type="button" aria-pressed={view==='3d'} onClick={()=>setView('3d')}>3D cut timber</button><button type="button" aria-pressed={view==='2d'} onClick={()=>setView('2d')}>2D machining</button><button type="button" onClick={()=>setSelected(null)}>Fit full part</button></div>
    <div className="dj-tech-stage-body">{view==='3d'?<DoorPart3D part={part} face={face} cut={cut}/>:<TechnicalView part={part} face={face} selected={cut} onPick={chooseCut}/>}</div>
    <small className="dj-door-dissect-datum">{face.axis==='x'?'Across = from rear of timber (−Z)':'Across = from left of timber (−X)'} · Height = from part bottom · Depth = from cut entry</small>
   </section>
   <aside className="dj-tech-properties dj-door-dissect-list"><strong>Machining details</strong>{cut?<div className="dj-door-dissect-detail"><strong>{cut.name}</strong><span>{doorCutFace(cut)}</span><span>{cut.shape==='circle'?'Diameter '+mm(cut.width):mm(cut.width)+' wide × '+mm(cut.height)+' high'} mm</span><span>Depth: {mm(cut.depth)} mm</span>{entry>.001&&<span>Entry: {mm(entry)} mm below original surface</span>}<span>Centre: {mm(doorCutPosition(part,cut).across)} across / {mm(doorCutPosition(part,cut).up)} up</span>{cut.fixing&&<small>Nominal screw-diameter reference; confirm actual pilot size.</small>}</div>:<small>Select a cut to zoom in and see its measurements.</small>}
    <strong>Selected face ({cuts.length})</strong>{cuts.length?cuts.map(c=><button type="button" key={c.id} aria-pressed={selected===c.id} onClick={()=>chooseCut(c)}><span>{c.name}</span><small>{mm(c.depth)} mm deep · {mm(doorCutPosition(part,c).up)} mm up</small></button>):<small>No machining on this face.</small>}
    <strong>Other faces</strong>{part.cuts.filter(c=>!cuts.includes(c)).map(c=><button type="button" key={c.id} onClick={()=>chooseCut(c)}><span>{c.name}</span><small>{doorCutFace(c)}</small></button>)}
   </aside>
  </div>
  <small>Hardware is intentionally hidden in Dissect. These are geometric cutouts derived from the editable hardware settings, not certified manufacturing templates. Verify the actual hardware and pilot sizes before routing; room doors are not included in cabinet CNC exports.</small>
 </div>;
}

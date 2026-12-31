'use client';
import {useState} from 'react';
import {drawerFace,drawerFaceOutline,doorHandleSide,shelfMm,unitDimensions,drawerGroupUnits,type DrawerFaceStyle,type PlanUnit,type ReferenceDesign,type UnitDimensions} from '../../../lib/quickDrawings';
import {defaultDrawerSetback,drawerCabinetEligible,drawerStackHeight,drawerStackUsesOpening,drawerOpenings,drawerStackPlacement,initialDrawerStack,addDrawerFitting,positionAddedFitting,type DrawerStackDesign,type StagedDrawerStack} from '../../../lib/quickDrawDrawerBank';
import {drawerBoxGeometry,movingParts,drawerMotion,updateMotion} from '../../../lib/quickDrawMotion';
import {blumRunnerPair} from '../../../lib/blumHardware';

type Props={items:PlanUnit[];initialIndex:number;sourceIndex?:number;initialDraft?:DrawerStackDesign;onCancel:()=>void;onStage:(stage:StagedDrawerStack,targetIndex:number)=>void;onInstall:(stage:StagedDrawerStack,targetIndex:number)=>string|void};
const n=(x:number)=>Number.isFinite(x)?shelfMm(x):'—';
function StackPreview({draft,item}:{draft:DrawerStackDesign;item:PlanUnit}){
 const {unit,size}=item,{width:w,thickness:t,depth:d}=size;
 const internal=draft.mode==='internal',flush=draft.mode==='external'&&draft.externalFlush===true,opening=drawerStackUsesOpening(draft),l=internal?(draft.leftFiller??(size.doors!==1||doorHandleSide(unit,0)==='right'?35:0)):0,r=internal?(draft.rightFiller??(size.doors!==1||doorHandleSide(unit,0)==='left'?35:0)):0,side=opening?t:2.5;
 const h=Math.max(1,drawerStackHeight(draft)),fw=Math.max(1,w-2*side-l-r-(opening?2*draft.gap:0));
 const scale=Math.min(340/w,300/h),x=190-w*scale/2,y=22+(300-h*scale)/2,faceX=x+(side+l+(opening?draft.gap:0))*scale;
 const frontSetback=internal?draft.setback:0;
 let top=draft.gap;
 return <div className="dj-drawer-visual">
  <svg viewBox="0 0 380 354" role="img" aria-label="Front elevation of the drawer stack with side fillers and separate drawer fronts">
   <rect x={x} y={y} width={w*scale} height={h*scale} rx="2" fill="#222b37" stroke="#8da2b7" strokeWidth="1.5"/>
   {opening&&<><rect x={x} y={y} width={t*scale} height={h*scale} fill="#8a959d"/><rect x={x+w*scale-t*scale} y={y} width={t*scale} height={h*scale} fill="#8a959d"/><rect x={x+t*scale} y={y} width={Math.max(0,l)*scale} height={h*scale} fill="#c6a785" stroke="#7b684f"/><rect x={x+(w-t-r)*scale} y={y} width={Math.max(0,r)*scale} height={h*scale} fill="#c6a785" stroke="#7b684f"/></>}
   {draft.capShelf!==false&&<rect x={x+t*scale} y={Math.max(0,y-t*scale)} width={Math.max(0,w-2*t)*scale} height={t*scale} fill="#b5bdc6" stroke="#8da2b7"/>}
   {draft.heights.map((height,i)=>{const a=top,hh=Math.max(1,height)*scale,face=drawerFace({drawerFaces:draft.faces,drawerInserts:draft.inserts},i);top+=height+draft.gap;const points=drawerFaceOutline(face,fw,height).map(([px,py])=>(faceX+px*scale)+','+(y+a*scale+(height-py)*scale)).join(' ');return <g key={i}><polygon points={points} fill={face.style==='glass'?'#9ec9cb':'#e1dfd7'} stroke="#a29f95" strokeWidth=".7"/>{face.style==='glass'&&<rect x={faceX+3} y={y+a*scale+3} width={Math.max(0,fw*scale-6)} height={Math.max(0,hh-6)} fill="none" stroke="#d7e8e9" strokeWidth="4"/>}{(face.style==='handle'||face.style==='glass')&&<rect x={faceX+fw*scale*.41} y={y+a*scale+Math.max(3,hh*.31)} width={fw*scale*.18} height={Math.min(4,hh*.12)} rx="1.5" fill="#4a5359"/>}{hh>23&&<text x={faceX+fw*scale/2} y={y+a*scale+hh*.76} textAnchor="middle" fill="#4a5359" fontSize="11">{n(height)} mm</text>}</g>})}
   <path d={'M '+x+' '+(y+h*scale+12)+' H '+(x+w*scale)+' M '+x+' '+(y+h*scale+6)+' v 12 M '+(x+w*scale)+' '+(y+h*scale+6)+' v 12'} stroke="#a8bacd" fill="none"/>
   <text x="190" y={y+h*scale+29} textAnchor="middle" fontSize="12" fill="#dbe7f3">{n(fw)} mm drawer front width</text>
  </svg>
  <div className="dj-drawer-side" aria-label="Top view showing front setback">
   <span>Top view · hinge clearance</span>
   <div className="dj-drawer-depth-track">
    <i className="dj-drawer-hinge-zone" style={{width:Math.min(100,Math.max(0,frontSetback/d*100))+'%'}}/>
    <i className="dj-drawer-depth-box" style={{left:Math.min(100,Math.max(0,frontSetback/d*100))+'%',right:Math.max(0,100-Math.min(100,(frontSetback+(draft.boxDepth??Math.max(0,d-t-size.backThickness-frontSetback-5))+t)/d*100))+'%'}}/>
    <i className="dj-drawer-depth-lock left" style={{left:Math.min(95,Math.max(0,frontSetback/d*100+5))+'%'}}/><i className="dj-drawer-depth-lock right" style={{left:Math.min(95,Math.max(0,frontSetback/d*100+5))+'%'}}/>
   </div>
   <div className="dj-drawer-key"><span><i className="clearance"/> {internal?n(draft.setback)+' mm setback':flush?'Flush with carcass front':'External overlay'}</span><span><i className="lock"/> Blum locking devices</span></div>
  </div>
 </div>;
}
export default function DrawerDesigner({items,initialIndex,sourceIndex,initialDraft,onCancel,onStage,onInstall}:Props){
 const preset=initialDraft?.preset===true,source=items.find(i=>i.index===sourceIndex);
 const eligible=items.filter(i=>drawerCabinetEligible(i.unit,i.size)&&(preset||sourceIndex===undefined||(source?.unit.drawerGroups?.length?i.index===sourceIndex:!Number(i.unit.drawers)||i.index===sourceIndex)));
 const start=eligible.find(i=>i.index===initialIndex)??eligible[0];
 const [installError,setInstallError]=useState<string|undefined>();
 const [target,setTarget]=useState(start?.index??-1);
 const [draft,setDraft]=useState<DrawerStackDesign>(()=>{const initial=initialDraft??(start?initialDrawerStack(start.unit,start.size):{mode:'internal' as const,heights:[150,150,150,150],gap:3,setback:defaultDrawerSetback,offset:0});return sourceIndex===undefined?{...initial,independent:true,sourceSlots:undefined,groupIndex:undefined}:initial;});
 const [equal,setEqual]=useState(()=>!preset&&!draft.accessoryPosition&&draft.heights.every(h=>Math.abs(h-draft.heights[0])<.05));
 const item=eligible.find(i=>i.index===target)??start;
 const result=item?drawerStackPlacement(item.unit,draft):{error:'Place a cabinet before adding drawers.'};
 const placement=result.placement;
 const patch=(p:Partial<DrawerStackDesign>)=>{setInstallError(undefined);setDraft(d=>({...d,...p}));};
 const editingSource=preset?(draft.independent?undefined:item?.index):sourceIndex;
 const stage:StagedDrawerStack={design:draft,sourceIndex:editingSource,sourceId:editingSource===undefined?undefined:items.find(i=>i.index===editingSource)?.unit.id};
 const groupCount=item?.unit.drawerGroups?.length??(Number(item?.unit.drawers)>0?1:0);
 const chooseConnection=(connect:boolean,groupIndex=draft.groupIndex??0)=>{
  if(!item||!initialDraft||!connect&&draft.independent)return;
  const newIndex=draft.independent?0:Math.max(0,draft.sourceSlots?.indexOf(null)??0);
  const height=draft.heights[newIndex]??initialDraft.heights[0],insert=draft.inserts?.[newIndex]??'plain',face=drawerFace({drawerFaces:draft.faces,drawerInserts:draft.inserts},newIndex);
  setEqual(false);
  if(connect)patch({...addDrawerFitting(initialDrawerStack(item.unit,item.size,groupIndex),height,insert,face,'above'),preset:true,independent:false});
  else patch({...initialDraft,preset:true,independent:true,groupIndex:undefined,sourceSlots:undefined,accessoryPosition:undefined,heights:[height],inserts:[insert],faces:[face]});
 };
 const add=(position:'above'|'below')=>{
  setEqual(false);
  patch(addDrawerFitting(draft,draft.heights[position==='above'?0:draft.heights.length-1]??150,'plain',{style:'handle'},position));
 };
 const remove=(i:number)=>patch({sourceSlots:draft.sourceSlots?.filter((_,j)=>j!==i),faces:draft.heights.map((_,j)=>drawerFace({drawerFaces:draft.faces,drawerInserts:draft.inserts},j)).filter((_,j)=>i!==j),inserts:draft.inserts?.filter((_,j)=>j!==i),heights:draft.heights.filter((_,index)=>index!==i)});
 const setHeight=(i:number,height:number)=>patch({heights:draft.heights.map((h,index)=>equal||i===index?height:h)});
 const canStage=eligible.some(i=>Boolean(drawerStackPlacement(i.unit,draft).placement));
 const fitDraft=(()=>{if(!item||item.unit.drawerGroups?.length||draft.independent&&Number(item.unit.drawers)>0)return undefined;const bay=drawerOpenings(item.unit,item.size,draft.mode,Boolean(draft.externalFlush)).sort((a,b)=>(b.end-b.start)-(a.end-a.start))[0];if(!bay)return undefined;const usable=bay.end-bay.start-(draft.heights.length+(drawerStackUsesOpening(draft)?1:0))*draft.gap,old=draft.heights.reduce((n,h)=>n+h,0);if(usable<65*draft.heights.length||old<=0)return undefined;const heights=draft.heights.map(h=>Math.floor(h*usable/old*20)/20),next={...draft,heights,offset:bay.start};return drawerStackPlacement(item.unit,next).placement?next:undefined;})();
 const fittedSize=placement?unitDimensions(placement.unit):null;
 const box=placement&&fittedSize?movingParts(placement.unit,fittedSize).find(p=>p.kind==='drawer'&&(!placement.frontIds||placement.frontIds.includes(p.id))):undefined;
 const boxSize=box&&placement&&fittedSize?drawerBoxGeometry(placement.unit,fittedSize,box):undefined;
 const fittingNames={plain:'Drawer',tray:'Accessory tray',glass:'Glass drawer',rack:'Trouser rack',shoe:'Shoe rack',basket:'Laundry basket',clothes:'Clothes drawer'} as const;
 const sourceItem=preset?item:source,singleAddition=draft.sourceSlots?.filter(i=>i===null).length===1&&draft.sourceSlots.some(i=>i!==null)&&draft.accessoryPosition;

 if(!item)return <div className="dj-quick-fields"><p>No compatible cabinet is available for this fitting. Select a standard wardrobe or cabinet rather than a loose panel or custom layout.</p><button type="button" onClick={onCancel}>Close</button></div>;
 return <div className="dj-drawer-designer">
  <section className="dj-drawer-preview">
   <div className="dj-drawer-preview-title"><strong>{draft.heights.length} drawers</strong><span>{n(drawerStackHeight(draft))} mm stack height</span></div>
   <StackPreview draft={draft} item={item}/>
   <small>Top to bottom: {draft.heights.map((_,i)=>fittingNames[draft.inserts?.[i]??'plain']).join(' · ')}</small>
   {placement&&<div className="dj-drawer-summary"><div><small>Front width</small><strong>{n(placement.frontWidth)} mm</strong></div><div><small>Box size (W × H × D)</small><strong>{boxSize?n(boxSize.boxW)+' × '+n(boxSize.boxH)+' × '+n(boxSize.boxD):n(placement.boxDepth)} mm</strong></div><div><small>Stack base</small><strong>{n(placement.offset)} mm</strong></div></div>}
  </section>
  <section className="dj-drawer-controls">
   <label>Preview / fit to cabinet<select value={item.index} onChange={e=>{const index=Number(e.target.value);setTarget(index);const dest=eligible.find(i=>i.index===index);if(preset&&!draft.independent)chooseConnection(false);if(dest&&sourceIndex===undefined&&!initialDraft)patch({mode:dest.size.doors?'internal':'external',externalFlush:!dest.size.doors});}}>{eligible.map(i=><option key={i.index} value={i.index}>Unit {i.index+1} {i.unit.componentName?('· '+i.unit.componentName):('· '+i.unit.type)} · {n(i.size.width)} × {n(i.size.height)} mm</option>)}</select></label>
   {preset&&groupCount>0&&<div className="dj-quick-fields"><strong>Connect to existing fitting?</strong><div className="dj-reference-actions"><button type="button" aria-pressed={!!draft.independent} onClick={()=>chooseConnection(false)}>No — install separately</button><button type="button" aria-pressed={!draft.independent} onClick={()=>chooseConnection(true)}>Yes — connect</button></div></div>}
   {groupCount>1&&!draft.independent&&<label>Existing fitting<select value={draft.groupIndex??0} onChange={e=>{const index=Number(e.target.value);if(preset)chooseConnection(true,index);else{setEqual(false);patch(initialDrawerStack(item.unit,item.size,index));}}}>{drawerGroupUnits(item.unit).map(g=><option key={g.index} value={g.index}>Fitting {g.index+1} · {g.unit.drawerInserts?.map(i=>fittingNames[i]).join(' + ')||'Drawers'} · {n(Number(g.unit.drawerOffset)||0)} mm</option>)}</select></label>}
   {singleAddition&&sourceItem&&<div className="dj-quick-fields"><strong>Place new fitting</strong><div className="dj-reference-actions"><button type="button" aria-pressed={draft.accessoryPosition==='above'} onClick={()=>patch(positionAddedFitting(draft,'above',initialDrawerStack(sourceItem.unit,sourceItem.size,draft.groupIndex??0).offset))}>Above existing</button><button type="button" aria-pressed={draft.accessoryPosition==='below'} onClick={()=>patch(positionAddedFitting(draft,'below',initialDrawerStack(sourceItem.unit,sourceItem.size,draft.groupIndex??0).offset))}>Below existing</button></div><small>The stack only moves upward if needed to fit a fitting below.</small></div>}
   <label>Where should the drawer fronts sit?
    <select value={draft.mode==='internal'?'internal':draft.externalFlush?'flush':'overlay'} onChange={e=>{
     const v=e.target.value;patch({mode:v==='internal'?'internal':'external',externalFlush:v==='flush'});
    }}>
     <option disabled={item.size.doors>0} value="flush">Flush inside the unit · no fillers</option>
     <option disabled={item.size.doors>0} value="overlay">Over the unit edges · no fillers</option>
     <option value="internal">Behind doors · hinge clearance</option>
    </select>
   </label>
   <small>{item.size.doors?'This unit has doors. Remove them first for exposed drawers.':draft.mode==='internal'?'Set back from the cabinet face. Adjust fillers below.':draft.externalFlush?'Fronts sit between the sides, level with their front edges.':'Fronts cover the sides and project by one board thickness.'}</small>
   <details className="cbx-drawer-advanced"><summary>Wardrobe fittings · top to bottom</summary>
   {draft.heights.map((_,i)=><label key={i}>Drawer {i+1}<select value={draft.inserts?.[i]??'plain'} onChange={e=>{
    const inserts=draft.heights.map((_,j)=>draft.inserts?.[j]??'plain');
    inserts[i]=e.target.value as typeof inserts[number];const faces=draft.heights.map((_,j)=>drawerFace({drawerFaces:draft.faces,drawerInserts:draft.inserts},j));if(['rack','shoe','basket'].includes(inserts[i])&&faces[i].style==='glass')faces[i]={style:'handle'};patch({inserts,faces});
   }}><option value="plain">Standard drawer</option><option value="tray">Divided accessory tray</option><option value="glass">Glass front</option><option value="rack">Pull-out trouser rack</option><option value="shoe">Pull-out shoe rack</option><option value="basket">Pull-out laundry basket</option><option value="clothes">Clothes drawer</option></select></label>)}
   <small>Pull-out racks and laundry baskets have a separate, editable drawer front and working runners. Bought-in fittings are visual previews; confirm hardware sizes before cutting.</small></details>
   <details className="cbx-drawer-advanced" open><summary>Drawer face styles · top to bottom</summary>
   {draft.heights.map((_,i)=>{const face=drawerFace({drawerFaces:draft.faces,drawerInserts:draft.inserts},i);const change=(v:Partial<typeof face>)=>{const faces=draft.heights.map((_,j)=>drawerFace({drawerFaces:draft.faces,drawerInserts:draft.inserts},j));faces[i]={...face,...v};patch({faces});};return <div key={i} style={{display:'grid',gap:6,marginBottom:8}}><label>Drawer {i+1} face<select value={face.style} onChange={e=>change({style:e.target.value as DrawerFaceStyle})}><option value="handle">Applied handle</option><option value="handleless">Handleless</option><option value="push">Push to open</option><option value="notch">CNC pull notch</option><option value="glass">Glass front</option></select></label>{face.style==='notch'&&<div className="dj-drawer-fields-pair"><label>Notch width (mm)<input type="number" min="10" step=".5" value={face.notchWidth??100} onChange={e=>change({notchWidth:Number(e.target.value)})}/></label><label>Notch depth (mm)<input type="number" min="3" step=".5" value={face.notchDepth??20} onChange={e=>change({notchDepth:Number(e.target.value)})}/></label></div>}</div>})}
   <small>Push-to-open is a face style; select compatible hardware. CNC notch uses a centred top-edge profile.</small></details>
   <label className="dj-reference-check"><input type="checkbox" checked={draft.capShelf!==false} onChange={e=>patch({capShelf:e.target.checked})}/> Closing shelf above drawers</label>
   <div className="dj-drawer-stack-heading"><strong>Drawer fronts</strong>{!(preset&&draft.independent)&&<div className="dj-reference-actions"><button type="button" disabled={draft.heights.length>=12} onClick={()=>add('above')}>+ Above</button><button type="button" disabled={draft.heights.length>=12} onClick={()=>add('below')}>+ Below</button></div>}</div>
   {fitDraft&&<button type="button" onClick={()=>patch(fitDraft)}>Fill available opening</button>}
   <label className="dj-reference-check"><input type="checkbox" checked={equal} onChange={e=>{setEqual(e.target.checked);if(e.target.checked)patch({heights:draft.heights.map(()=>draft.heights[0])});}}/> Equal drawer heights</label>
   {equal?<div className="dj-drawer-size-row"><label>Drawer height (mm)<input type="number" step=".05" min="65" value={draft.heights[0]} onChange={e=>setHeight(0,Number(e.target.value))}/></label><button type="button" disabled={draft.heights.length<=1} onClick={()=>remove(draft.heights.length-1)}>− Remove drawer</button></div>:<div className="dj-drawer-height-list">{draft.heights.map((height,i)=><div className="dj-drawer-size-row" key={i}><label>Drawer {i+1} height (mm)<input type="number" min="65" step=".05" value={height} onChange={e=>setHeight(i,Number(e.target.value))}/></label><button type="button" aria-label={'Remove drawer '+(i+1)} disabled={draft.heights.length<=1} onClick={()=>remove(i)}>Remove</button></div>)}</div>}
   <div className="dj-drawer-fields-pair"><label>Gap (mm)<input type="number" min="0" max="15" step=".5" value={draft.gap} onChange={e=>patch({gap:Number(e.target.value)})}/></label><label>Base above inside bottom (mm)<input type="number" min="0" step=".05" value={draft.offset} onChange={e=>patch({offset:Number(e.target.value)})}/></label></div>
   <details className="cbx-drawer-advanced"><summary>Drawer box &amp; runner settings</summary><label>Box depth (mm)<input type="number" min="60" step=".5" value={draft.boxDepth??''} placeholder="Auto — available" onChange={e=>patch({boxDepth:e.target.value===''?undefined:Number(e.target.value)})}/></label>{draft.mode==='internal'&&<><div className="dj-drawer-fields-pair"><label>Hinge setback (mm)<input type="number" min="0" step=".5" value={draft.setback} onChange={e=>patch({setback:Number(e.target.value)})}/></label></div>
    <div className="dj-drawer-fields-pair"><label>Left filler (mm)<input type="number" min="0" step=".5" value={draft.leftFiller??''} placeholder={String(item.size.doors!==1||doorHandleSide(item.unit,0)==='right'?35:0)} onChange={e=>patch({leftFiller:e.target.value===''?undefined:Number(e.target.value)})}/></label><label>Right filler (mm)<input type="number" min="0" step=".5" value={draft.rightFiller??''} placeholder={String(item.size.doors!==1||doorHandleSide(item.unit,0)==='left'?35:0)} onChange={e=>patch({rightFiller:e.target.value===''?undefined:Number(e.target.value)})}/></label></div>
    <small>Standard drawers use the supplied Blum runner pair and locking clips where the CAD fits. Wardrobe pull-outs use side-mounted telescopic runners by default. Confirm the actual hinge and runner specifications.</small>
   </>}</details>
   {(result.error||installError)&&<p role="alert" className="dj-drawer-error">{result.error||installError}</p>}
   {placement?.snapped&&<small>Placement will snap into the nearest clear shelf opening at {n(placement.offset)} mm above the inside bottom.</small>}
   {placement?.warnings.map(w=><small key={w} className="dj-drawer-warning">{w}</small>)}
   <div className="dj-drawer-actions"><button type="button" onClick={()=>setInstallError(onInstall(stage,item.index)||undefined)} disabled={!placement}>{editingSource===undefined?'Install in selected unit':'Apply to selected unit'}</button><button type="button" onClick={()=>onStage(stage,item.index)} disabled={!canStage}>Design &amp; drag to place</button></div>
  </section>
 </div>;
}
export function DrawerOperation({unit,size,onChange,onPreview}:{unit:ReferenceDesign;size:UnitDimensions;onChange:(update:(unit:ReferenceDesign)=>ReferenceDesign)=>void;onPreview:()=>void}){
 const parts=movingParts(unit,size),drawers=parts.filter(p=>p.kind==='drawer');
 const apply=(id:string|null,value:number|'toggle')=>{onChange(current=>{const dims=unitDimensions(current);if(!dims)return current;const all=movingParts(current,dims);return all.filter(p=>p.kind==='drawer'&&(id===null||p.id===id)).reduce((next,p)=>updateMotion(next,all,p,value==='toggle'?(drawerMotion(next,p).extension>0?0:100):value),current);});onPreview();};
 return <div className="dj-drawer-operation">
  <div className="dj-reference-actions"><button type="button" onClick={()=>apply(null,100)}>Open all</button><button type="button" onClick={()=>apply(null,0)}>Close all</button></div>
  {drawers.map(p=>{const m=drawerMotion(unit,p);const box=drawerBoxGeometry(unit,size,p);return <div className="dj-drawer-operating-row" key={p.id}><div><strong>{p.label}</strong><small>{n(p.height)} mm · {n(m.travel)} mm extended{box.runner===blumRunnerPair.id?' · Blum':''}</small></div><button type="button" onClick={()=>apply(p.id,'toggle')}>{m.extension>0?'Close':'Open'}</button><label className="dj-drawer-extension"><span>Extension %</span><input aria-label={p.label+' extension percentage'} type="number" min="0" max="100" step="5" key={p.id+':'+m.extension} defaultValue={m.extension} onBlur={e=>{const v=Number(e.currentTarget.value);if(Number.isFinite(v)&&v!==m.extension)apply(p.id,Math.max(0,Math.min(100,v)));}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/></label></div>})}
 </div>;
}




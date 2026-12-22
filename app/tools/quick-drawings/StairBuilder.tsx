'use client';
import {useMemo,useState} from 'react';
import {useStaffTranslation} from '../../staffLanguage';
import {constructionComponents,defaultStairs,defaultUnderstairs,stringerDimensions,type ConstructionSpec,type StairSpec,type StairSection,type UnderstairsSpec} from '../../../lib/cabtrixStairs';
import {unitDimensions,drawingCutParts,floorPlan} from '../../../lib/quickDrawings';
type StairFit={id:string;label:string;high:number;low:number;width:number;highSide:UnderstairsSpec['highSide'];depth:number};
export default function StairBuilder({kind,initial,onPlace,stairFits=[]}:{kind:ConstructionSpec['kind'];initial?:ConstructionSpec;onPlace:(spec:ConstructionSpec,replace:boolean)=>void;stairFits?:StairFit[]}){
 const tr=useStaffTranslation(),[stair,setStair]=useState<StairSpec>(initial?.kind==='stairs'?initial.values:defaultStairs),[under,setUnder]=useState<UnderstairsSpec>(initial?.kind==='under-stairs'?initial.values:defaultUnderstairs);
 const linked=stairFits.find(f=>f.id===under.sourceStairId);
 const fitted=linked?{...under,high:linked.high,low:linked.low,width:linked.width,highSide:linked.highSide,depth:Math.min(under.depth,linked.depth)}:under;
 const spec:ConstructionSpec=kind==='stairs'?{kind,values:stair}:{kind,values:fitted};
 const result=useMemo(()=>{let n=0;try{return {data:constructionComponents(spec,()=>String(++n)),error:''};}catch(e){return {data:null,error:e instanceof Error?e.message:'Check dimensions.'};}},[kind,stair,under,linked?.high,linked?.low,linked?.width,linked?.highSide,linked?.depth]);
 const field=(label:string,value:number,onChange:(n:number)=>void,step='.05')=><label key={label}>{tr(label)}<input type="number" step={step} value={Number.isFinite(value)?value:''} onChange={e=>onChange(e.target.value.trim()?Number(e.target.value):NaN)} /></label>;
 const toggle=(label:string,value:boolean,onChange:(v:boolean)=>void)=><label key={label} className="dj-reference-check"><input type="checkbox" checked={value} onChange={e=>onChange(e.target.checked)}/>{tr(label)}</label>;
 const sf=(key:keyof StairSpec,label:string,step?:string)=>field(label,Number(stair[key]),v=>setStair(p=>({...p,[key]:v})),step);
 const uf=(key:keyof UnderstairsSpec,label:string,step?:string)=>field(label,Number(fitted[key]),v=>setUnder(p=>({...p,[key]:v})),step);
 const f=result.data?.units??[];
 const flightPlan=kind==='stairs'&&f.length?floorPlan({...f[0],adjacentUnits:f.slice(1)}):null;
 const stringer=f.map(stringerDimensions).find(Boolean);
 const customFlight=kind==='stairs'&&Boolean(stair.sections?.length||stair.balusters?.style&&stair.balusters.style!=='none');
 const W=kind==='stairs'?stair.run+stair.landing+stair.nosing:fitted.width,H=kind==='stairs'?stair.rise:fitted.high;
 const scale=Math.min(300/Math.max(W,1),170/Math.max(H,1)),base=202,x0=22;
 function download(){
  const rows=[['Component','Part','Quantity','Blank length mm','Blank width mm','Thickness mm','Finish','Notes'],...f.flatMap(u=>drawingCutParts(u,unitDimensions(u)!).map(p=>[u.componentName??u.name,p.name,p.quantity,p.length,p.width,p.thickness,u.finishes?.body??'',p.note]))];
  const csv=rows.map(row=>row.map(x=>'"'+String(x??'').replace(/"/g,'""')+'"').join(',')).join('\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=kind+'-reference-blanks.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
 }
 return <section className="dj-quick-fields" aria-label={tr(kind==='stairs'?'Stair designer':'Under-stairs cabinets')}>
 <div className="dj-reference-dimensions">
 {kind==='stairs'?<>
 {sf('rise','Total rise (mm)')}{!stair.sections?.length&&sf('run','Total horizontal run (mm)')}{sf('width','Stair width (mm)')}{!stair.sections?.length&&sf('steps','Number of risers','1')}{sf('tread','Tread thickness (mm)')}{sf('nosing','Nosing (mm)')}{toggle('Closed risers',stair.closed,v=>setStair(p=>({...p,closed:v})))}{stair.closed&&sf('riser','Riser thickness (mm)')}{toggle(customFlight?'Stringer references (sectioned flights)':'Housed stringers',stair.stringers,v=>setStair(p=>({...p,stringers:v})))}{stair.stringers&&<>{sf('stringerThickness','Stringer thickness (mm)')}{sf('stringerHeight','Stringer vertical height (mm)')}{!stair.sections?.length&&(!stair.balusters||stair.balusters.style==='none')&&field('Tread / riser housing depth (mm)',stair.housingDepth??Math.min(12,stair.stringerThickness/3),v=>setStair(p=>({...p,housingDepth:v})))}</>}{sf('landing','Top landing depth (mm)')}
 <label>{tr('Ascending direction')}<select value={stair.direction} onChange={e=>setStair(p=>({...p,direction:e.target.value as StairSpec['direction']}))}><option value="right">Right</option><option value="left">Left</option></select></label>
 <details open={Boolean(stair.sections?.length)}><summary>Stair sections · curved & straight</summary>
 <div className="dj-quick-fields">
 {(stair.sections??[]).map((sec,i)=><div key={i} style={{padding:8,border:'1px solid #536979',borderRadius:5}}><strong>Section {i+1}</strong>
 <label>Section type<select value={sec.kind} onChange={e=>setStair(p=>({...p,sections:p.sections?.map((q,j)=>i===j?{...q,kind:e.target.value as StairSection['kind']}:q)}))}><option value="straight">Straight</option><option value="curve">Curved / winder</option></select></label>
 {field('Treads in section',sec.steps,v=>setStair(p=>({...p,sections:p.sections?.map((q,j)=>i===j?{...q,steps:v}:q)})),'1')}
 {sec.kind==='straight'?field('Section run (mm)',sec.length,v=>setStair(p=>({...p,sections:p.sections?.map((q,j)=>i===j?{...q,length:v}:q)}))):<>
 {field('Centreline radius (mm)',sec.radius,v=>setStair(p=>({...p,sections:p.sections?.map((q,j)=>i===j?{...q,radius:v}:q)})))}
 {field('Signed turn (°)',sec.sweep,v=>setStair(p=>({...p,sections:p.sections?.map((q,j)=>i===j?{...q,sweep:v}:q)})))}<small>Positive / negative sweep turns in opposite directions.</small></>}
 <button type="button" onClick={()=>setStair(p=>({...p,sections:p.sections?.filter((_,j)=>i!==j)}))}>Remove section</button>
 </div>)}
 <div className="dj-reference-actions"><button type="button" onClick={()=>setStair(p=>({...p,sections:[...(p.sections?.length?p.sections:[{kind:'straight' as const,length:p.run,steps:p.steps-1,radius:p.width, sweep:90}]),{kind:'straight',length:1200,steps:4,radius:p.width,sweep:90}]}))}>Add straight section</button>
 <button type="button" onClick={()=>setStair(p=>({...p,sections:[...(p.sections?.length?p.sections:[{kind:'straight' as const,length:p.run,steps:p.steps-1,radius:p.width,sweep:90}]),{kind:'curve',length:1200,steps:4,radius:Math.max(p.width,650),sweep:90}]}))}>Add curved section</button>
 {!stair.sections?.length&&<button type="button" onClick={()=>setStair(p=>({...p,sections:[{kind:'curve',length:p.run,steps:p.steps-1,radius:Math.max(p.width,900),sweep:180}]}))}>Start with curved flight</button>}
 </div><small>Rise is distributed uniformly over all sections. Check inner and outer going, headroom and structure with a qualified designer.</small>
 </div></details>
 <details><summary>Spindles & railing references</summary><div className="dj-quick-fields">
 <label>Spindle profile<select value={stair.balusters?.style??'none'} onChange={e=>setStair(p=>({...p,balusters:{side:'both',height:900,size:40,spacing:200,rail:55,...p.balusters,style:e.target.value as 'none'|'square'|'round'}}))}><option value="none">None</option><option value="square">Square</option><option value="round">Round</option></select></label>
 {stair.balusters&&stair.balusters.style!=='none'&&<><label>Side<select value={stair.balusters.side} onChange={e=>setStair(p=>({...p,balusters:{...p.balusters!,side:e.target.value as 'left'|'right'|'both'}}))}><option value="left">Left</option><option value="right">Right</option><option value="both">Both</option></select></label>
 {(['height','size','spacing','rail'] as const).map(k=>field(k==='rail'?'Handrail reference diameter (mm)':'Spindle '+k+' (mm)',stair.balusters![k],v=>setStair(p=>({...p,balusters:{...p.balusters!,[k]:v}}))))}</>}
 </div></details>
 <details><summary>Component materials</summary><div className="dj-reference-dimensions">{(['tread','riser','stringer','baluster','rail'] as const).map(k=><label key={k}>{k==='baluster'?'Spindles':k[0].toUpperCase()+k.slice(1)}<select value={stair.materials?.[k]??''} onChange={e=>setStair(p=>({...p,materials:{...p.materials,[k]:e.target.value||undefined}}))}><option value="">Default</option>{[['solid-oak','Solid oak timber'],['paint-white','Painted white'],['paint-black','Painted black'],['lissa-oak','Lissa oak'],['cambrian-oak','Cambrian oak'],['olmo-sabi','Olmo Sabi'],['oak-veneer','Oak veneer'],['walnut-veneer','Walnut veneer'],['paint-charcoal','Charcoal']].map(([id,label])=><option value={id} key={id}>{label}</option>)}</select></label>)}</div><small>Use Materials after placement for the entire finish library.</small></details>
 </>:<>
 <label>Fit to staircase<select value={under.sourceStairId??''} onChange={e=>{const fit=stairFits.find(f=>f.id===e.target.value);setUnder(p=>fit?{...p,sourceStairId:fit.id,high:fit.high,low:fit.low,width:fit.width,highSide:fit.highSide,depth:Math.min(p.depth,fit.depth)}:{...p,sourceStairId:undefined});}}><option value="">Manual dimensions</option>{stairFits.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select></label>
 {linked?<p>Matching stringer: {fitted.high} / {fitted.low} mm high · {fitted.width} mm wide · {Math.round(Math.atan2(fitted.high-fitted.low,fitted.width)*180/Math.PI*100)/100}°</p>:<>{uf('high','Highest height (mm)')}{uf('low','Lowest height (mm)')}{uf('width','Total width (mm)')}
 <label>{tr('Highest side')}<select value={fitted.highSide} onChange={e=>setUnder(p=>({...p,highSide:e.target.value as UnderstairsSpec['highSide']}))}><option value="right">Right</option><option value="left">Left</option></select></label></>}
 {uf('depth','Cabinet depth (mm)')}
 {uf('maxBay','Maximum cabinet width (mm)')}{uf('thickness','Board thickness (mm)')}{uf('back','Back thickness (mm)')}{uf('legs','Leg height (mm)')}{uf('clearance','Top clearance (mm)')}{toggle('Front plinth',!!under.plinth,v=>setUnder(p=>({...p,plinth:v,legs:v&&p.legs===0?100:p.legs})))}
 {field('Left scribe filler (mm)',under.leftFiller??0,v=>setUnder(p=>({...p,leftFiller:v})))}{field('Right scribe filler (mm)',under.rightFiller??0,v=>setUnder(p=>({...p,rightFiller:v})))}{toggle('Add sloping top filler (height = top clearance)',!!under.topFiller,v=>setUnder(p=>({...p,topFiller:v})))}{uf('shelves','Shelves per unit','1')}{toggle('Sloped doors',under.doors,v=>setUnder(p=>({...p,doors:v})))}
 </>}
 </div>
 {result.error?<p role="alert">{result.error}</p>:<>
 {customFlight&&flightPlan?<svg viewBox={`${flightPlan.minX-200} ${flightPlan.minZ-200} ${flightPlan.width+400} ${flightPlan.depth+400}`} role="img" aria-label="Editable staircase plan preview" style={{width:'100%',height:245,background:'#18242e',border:'1px solid #536979',borderRadius:6}}>{flightPlan.items.filter(i=>i.unit.componentName?.startsWith('Tread')||i.unit.componentName?.startsWith('Spindle')||i.unit.componentName==='Top landing').map(i=><polygon key={i.index} points={i.corners.map(p=>p.join(',')).join(' ')} fill={i.unit.componentName?.startsWith('Spindle')?'#f1ae43':'#afcfe1'} stroke="#2e5b72" strokeWidth={12}/>)}</svg>:<svg viewBox="0 0 350 230" role="img" aria-label="Measured front elevation" style={{width:'100%',background:'#18242e',border:'1px solid #536979',borderRadius:6}}>
 <path d="M22 202H328" stroke="#718494" fill="none"/>
 {kind==='under-stairs'?<>
 <path d={`M${x0} ${base-(fitted.highSide==='left'?fitted.high:fitted.low)*scale} L${x0+fitted.width*scale} ${base-(fitted.highSide==='left'?fitted.low:fitted.high)*scale}`} stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="5 3" fill="none"/>
 {f.map((u,i)=>{const s=unitDimensions(u)!,x=x0+(fitted.width-(u.placement?.x??0)-s.width)*scale,y=base-s.legHeight*scale,w=s.width*scale;if(u.profileOutline)return <polygon key={i} points={u.profileOutline.map(([px,py])=>`${x+w-px*scale},${base-(s.elevation+py)*scale}`).join(' ')} fill="#d9b06a" stroke="#f59e0b"/>;return <g key={i}><polygon points={`${x},${y} ${x+w},${y} ${x+w},${y-s.leftHeight*scale} ${x},${y-s.rightHeight*scale}`} fill="#bad6e6" fillOpacity=".22" stroke="#a9d8fa"/>{s.shelfLevels.map((v,j)=><path key={j} d={`M${x} ${y-(s.height-v)*scale}H${x+w}`} stroke="#81a7c3" strokeDasharray="3 3"/>)}<text x={x+w/2} y={base+13} fill="#b9d1e0" fontSize="9" textAnchor="middle">{s.width}</text></g>;})}
 </>:Array.from({length:stair.steps-1},(_,i)=>{const run=stair.run/(stair.steps-1),r=stair.rise/stair.steps,x=x0+(stair.direction==='right'?i*run:stair.run-(i+1)*run)*scale,y=base-(i+1)*r*scale;return <rect key={i} x={x} y={y} width={run*scale} height={Math.max(1,stair.tread*scale)} fill="#c6dce9" stroke="#8bbcd9"/>;})}
 <text x="22" y="15" fontSize="11" fill="#dbeaf3">{kind==='stairs'?stair.rise:fitted.high} mm</text>
 <text x="175" y="225" textAnchor="middle" fontSize="11" fill="#dbeaf3">{kind==='stairs'?stair.run:fitted.width} mm</text>
 </svg>}
 <p role="status">{result.data?.message}</p>
 {kind==='stairs'&&<div className="dj-reference-plan-summary">
  <strong>Staircase measurements (mm)</strong>
  <div>{customFlight?'Centreline run':'Horizontal flight run'}: {customFlight?Math.round((stair.sections?.length?stair.sections.reduce((sum,q)=>sum+(q.kind==='curve'?Math.abs(q.sweep)*Math.PI/180*q.radius:q.length),0):stair.run)*20)/20:stair.run} mm</div>
  {!customFlight&&<div>Full horizontal footprint: {flightPlan?Math.round(flightPlan.width*20)/20:stair.run} mm (including ends / landing)</div>}
  {stringer&&<><div>Stringer board width (across pitch): {stringer.boardWidth} mm</div><div>Stringer full blank length: {stringer.blankLength} mm</div><div>Sloping edge length: {stringer.slopeLength} mm</div><div>Stringer horizontal run: {stringer.horizontalRun} mm</div><div>Thickness: {stringer.thickness} mm</div></>}
  {customFlight&&stair.stringers&&<small>Sectioned stringers are segmented references; see individual blank dimensions in the cut schedule.</small>}
 </div>}
 <div className="dj-reference-actions"><button type="button" onClick={()=>onPlace(spec,false)}>{tr(kind==='stairs'?'Build staircase':'Build fitted cabinets')}</button>{initial?.kind===kind&&<button type="button" onClick={()=>onPlace(spec,true)}>{tr('Replace selected assembly')}</button>}<button type="button" onClick={download}>{tr('Download reference cut schedule')}</button></div>
 </>}
 <small>{kind==='stairs'?'Straight-flight housings are design references. Curved/sectioned flights use segmented stringer references. Verify structure, guarding, headroom and regulatory compliance separately.':'The top, back and doors follow the incline. The cut schedule gives blanks and bevel details, not verified CNC programs.'}</small>
 </section>;
}

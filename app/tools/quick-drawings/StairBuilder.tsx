'use client';
import {useMemo,useState} from 'react';
import {useStaffTranslation} from '../../staffLanguage';
import {constructionComponents,defaultStairs,defaultUnderstairs,type ConstructionSpec,type StairSpec,type UnderstairsSpec} from '../../../lib/cabtrixStairs';
import {unitDimensions,drawingCutParts} from '../../../lib/quickDrawings';
export default function StairBuilder({kind,initial,onPlace}:{kind:ConstructionSpec['kind'];initial?:ConstructionSpec;onPlace:(spec:ConstructionSpec,replace:boolean)=>void}){
 const tr=useStaffTranslation(),[stair,setStair]=useState<StairSpec>(initial?.kind==='stairs'?initial.values:defaultStairs),[under,setUnder]=useState<UnderstairsSpec>(initial?.kind==='under-stairs'?initial.values:defaultUnderstairs);
 const spec:ConstructionSpec=kind==='stairs'?{kind,values:stair}:{kind,values:under};
 const result=useMemo(()=>{let n=0;try{return {data:constructionComponents(spec,()=>String(++n)),error:''};}catch(e){return {data:null,error:e instanceof Error?e.message:'Check dimensions.'};}},[kind,stair,under]);
 const field=(label:string,value:number,onChange:(n:number)=>void,step='.05')=><label key={label}>{tr(label)}<input type="number" step={step} value={Number.isFinite(value)?value:''} onChange={e=>onChange(e.target.value.trim()?Number(e.target.value):NaN)} /></label>;
 const toggle=(label:string,value:boolean,onChange:(v:boolean)=>void)=><label key={label} className="dj-reference-check"><input type="checkbox" checked={value} onChange={e=>onChange(e.target.checked)}/>{tr(label)}</label>;
 const sf=(key:keyof StairSpec,label:string,step?:string)=>field(label,Number(stair[key]),v=>setStair(p=>({...p,[key]:v})),step);
 const uf=(key:keyof UnderstairsSpec,label:string,step?:string)=>field(label,Number(under[key]),v=>setUnder(p=>({...p,[key]:v})),step);
 const f=result.data?.units??[];
 const W=kind==='stairs'?stair.run+stair.landing+stair.nosing:under.width,H=kind==='stairs'?stair.rise:under.high;
 const scale=Math.min(300/Math.max(W,1),170/Math.max(H,1)),base=202,x0=22;
 function download(){
  const rows=[['Component','Part','Quantity','Blank length mm','Blank width mm','Thickness mm','Notes'],...f.flatMap(u=>drawingCutParts(u,unitDimensions(u)!).map(p=>[u.componentName??u.name,p.name,p.quantity,p.length,p.width,p.thickness,p.note]))];
  const csv=rows.map(row=>row.map(x=>'"'+String(x??'').replace(/"/g,'""')+'"').join(',')).join('\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=kind+'-reference-blanks.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
 }
 return <section className="dj-quick-fields" aria-label={tr(kind==='stairs'?'Stair designer':'Under-stairs cabinets')}>
 <div className="dj-reference-dimensions">
 {kind==='stairs'?<>
 {sf('rise','Total rise (mm)')}{sf('run','Total horizontal run (mm)')}{sf('width','Stair width (mm)')}{sf('steps','Number of risers','1')}{sf('tread','Tread thickness (mm)')}{sf('nosing','Nosing (mm)')}{toggle('Closed risers',stair.closed,v=>setStair(p=>({...p,closed:v})))}{stair.closed&&sf('riser','Riser thickness (mm)')}{toggle('Stringer references',stair.stringers,v=>setStair(p=>({...p,stringers:v})))}{stair.stringers&&<>{sf('stringerThickness','Stringer thickness (mm)')}{sf('stringerHeight','Stringer reference height (mm)')}</>}{sf('landing','Top landing depth (mm)')}
 <label>{tr('Ascending direction')}<select value={stair.direction} onChange={e=>setStair(p=>({...p,direction:e.target.value as StairSpec['direction']}))}><option value="right">Right</option><option value="left">Left</option></select></label>
 </>:<>
 {uf('high','Highest height (mm)')}{uf('low','Lowest height (mm)')}{uf('width','Total width (mm)')}{uf('depth','Cabinet depth (mm)')}
 <label>{tr('Highest side')}<select value={under.highSide} onChange={e=>setUnder(p=>({...p,highSide:e.target.value as UnderstairsSpec['highSide']}))}><option value="right">Right</option><option value="left">Left</option></select></label>
 {uf('maxBay','Maximum cabinet width (mm)')}{uf('thickness','Board thickness (mm)')}{uf('back','Back thickness (mm)')}{uf('legs','Leg height (mm)')}{uf('clearance','Top clearance (mm)')}{uf('shelves','Shelves per unit','1')}{toggle('Sloped doors',under.doors,v=>setUnder(p=>({...p,doors:v})))}
 </>}
 </div>
 {result.error?<p role="alert">{result.error}</p>:<>
 <svg viewBox="0 0 350 230" role="img" aria-label="Measured front elevation" style={{width:'100%',background:'#18242e',border:'1px solid #536979',borderRadius:6}}>
 <path d="M22 202H328" stroke="#718494" fill="none"/>
 {kind==='under-stairs'?<>
 <path d={`M${x0} ${base-(under.highSide==='left'?under.high:under.low)*scale} L${x0+under.width*scale} ${base-(under.highSide==='left'?under.low:under.high)*scale}`} stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="5 3" fill="none"/>
 {f.map((u,i)=>{const s=unitDimensions(u)!,x=x0+(u.placement?.x??0)*scale,y=base-s.legHeight*scale,w=s.width*scale;return <g key={i}><polygon points={`${x},${y} ${x+w},${y} ${x+w},${y-s.rightHeight*scale} ${x},${y-s.leftHeight*scale}`} fill="#bad6e6" fillOpacity=".22" stroke="#a9d8fa"/>{s.shelfLevels.map((v,j)=><path key={j} d={`M${x} ${y-(s.height-v)*scale}H${x+w}`} stroke="#81a7c3" strokeDasharray="3 3"/>)}<text x={x+w/2} y={base+13} fill="#b9d1e0" fontSize="9" textAnchor="middle">{s.width}</text></g>;})}
 </>:Array.from({length:stair.steps-1},(_,i)=>{const run=stair.run/(stair.steps-1),r=stair.rise/stair.steps,x=x0+(stair.direction==='right'?i*run:stair.run-(i+1)*run)*scale,y=base-(i+1)*r*scale;return <rect key={i} x={x} y={y} width={run*scale} height={Math.max(1,stair.tread*scale)} fill="#c6dce9" stroke="#8bbcd9"/>;})}
 <text x="22" y="15" fontSize="11" fill="#dbeaf3">{kind==='stairs'?stair.rise:under.high} mm</text>
 <text x="175" y="225" textAnchor="middle" fontSize="11" fill="#dbeaf3">{kind==='stairs'?stair.run:under.width} mm</text>
 </svg>
 <p role="status">{result.data?.message}</p>
 <div className="dj-reference-actions"><button type="button" onClick={()=>onPlace(spec,false)}>{tr(kind==='stairs'?'Build staircase':'Build fitted cabinets')}</button>{initial?.kind===kind&&<button type="button" onClick={()=>onPlace(spec,true)}>{tr('Replace selected assembly')}</button>}<button type="button" onClick={download}>{tr('Download reference cut schedule')}</button></div>
 </>}
 <small>{kind==='stairs'?'Straight-flight layout and component dimensions only; verify structural design, guarding, headroom and regulations separately.':'The top, back and doors follow the incline. The cut schedule gives blanks and bevel details, not verified CNC programs.'}</small>
 </section>;
}

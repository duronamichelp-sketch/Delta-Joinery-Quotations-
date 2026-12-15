import TextureImagePicker from './TextureImagePicker';
import type {FinishImage} from '../../../lib/quickDrawTexture';
import {useEffect,useRef,useState} from 'react';
import {preloadVeneerPreviews,veneerPreview,prepareVeneerPreview} from './veneerPreview';
import {drawingFinish,finishGroups,finishSearchKey,finsaProductPage,finsaSuperPanSpec,polyHavenPreviewUrl,polyHavenVeneers,type DrawingFinish,type DrawingFinishes} from '../../../lib/quickDrawFinishes';
import type {ReferenceDesign} from '../../../lib/quickDrawings';

type Target=keyof DrawingFinishes;

export default function FinishPicker({unit,onChange,onImageChange}:{unit:ReferenceDesign;onChange:(target:Target,id:string)=>void;onImageChange:(target:Target,image?:FinishImage)=>void}){
 const [target,setTarget]=useState<Target>('body');
 const [search,setSearch]=useState('');
 const [pending,setPending]=useState<string|null>(null);
 const [loadError,setLoadError]=useState('');
 const request=useRef(0);
 useEffect(()=>{preloadVeneerPreviews(polyHavenVeneers.map(v=>v.asset));return()=>{request.current++;};},[]);
 function cancelPending(){request.current++;setPending(null);setLoadError('');}
 const solid=unit.type==='panel'||unit.type==='worktop';
 const activeTarget=solid?'body':target;
 const selected=drawingFinish(unit.finishes?.[activeTarget]);
 const manufacturer=finsaProductPage(selected?.id??(activeTarget==='front'?unit.finishes?.body:undefined));
 function choose(finish:DrawingFinish){
  cancelPending();
  const chosen=++request.current;
  if(selected?.id===finish.id&&!unit.finishImages?.[activeTarget])return;
  if(!finish.polyHavenAsset){onChange(activeTarget,finish.id);return;}
  const image=veneerPreview(finish.polyHavenAsset);
  if(image?.complete&&image.naturalWidth){onChange(activeTarget,finish.id);return;}
  // Don't swap to a fake or outdated woodgrain while the real diffuse map loads.
  setPending(finish.id);
  void prepareVeneerPreview(finish.polyHavenAsset).then(loaded=>{
   if(chosen!==request.current)return;
   setPending(null);
   if(loaded?.naturalWidth)onChange(activeTarget,finish.id);
   else setLoadError('Could not load '+finish.name+'. Please try again.');
  });
 }
 const terms=finishSearchKey(search.trim()).split(/\s+/).filter(Boolean);
 const groups=finishGroups.map(group=>({...group,finishes:group.finishes.filter(finish=>{
  const label=finishSearchKey([group.label,finish.name,finish.code,finish.texture].join(' '));
  return terms.every(term=>label.includes(term)||term==='lisa'&&finish.id==='lissa-oak');
 })})).filter(group=>group.finishes.length);

 return <>
  {!solid&&<label>Apply to<select value={activeTarget} onChange={event=>{cancelPending();setTarget(event.currentTarget.value as Target);}}>
   <option value="body">Cabinet body and shelves</option>
   <option value="front">Doors and drawer fronts</option>
   <option value="handle">Handles</option>
  </select></label>}
  {activeTarget!=='handle'&&<TextureImagePicker key={activeTarget} image={unit.finishImages?.[activeTarget]}
   onChange={image=>{cancelPending();onImageChange(activeTarget,image);}}/>}
  <label>Search finishes<input type="search" value={search} onChange={event=>setSearch(event.currentTarget.value)} placeholder="Name, FINSA code, Poly Haven or material"/></label>
  <div className="dj-finish-current">
   <span>{selected?.name??(activeTarget==='front'?'Matches cabinet body':'Default finish')}</span>
   {selected&&<button type="button" onClick={()=>{cancelPending();onChange(activeTarget,'');}}>Reset finish</button>}
  </div>
  {pending&&<small role="status">Loading {drawingFinish(pending)?.name??'veneer'}…</small>}
  {loadError&&<small role="alert">{loadError}</small>}
  {manufacturer&&<div className="dj-finish-current">
   <a href={manufacturer} target="_blank" rel="noreferrer">FINSA product information</a>
   <a href={finsaSuperPanSpec} target="_blank" rel="noreferrer">SuperPan Decor data sheet (PDF)</a>
  </div>}
  {selected?.polyHavenAsset&&<div className="dj-finish-current"><a href={'https://polyhaven.com/a/'+selected.polyHavenAsset} target="_blank" rel="noreferrer">Poly Haven original texture and downloads (CC0)</a></div>}
  {groups.length?groups.map(group=><div key={group.label} className="dj-finish-group">
   <h3>{group.label}</h3>
   {group.label.startsWith('Poly Haven')&&<small>Real PBR veneer textures · <a href="https://polyhaven.com/textures/wood" target="_blank" rel="noreferrer">Powered by Poly Haven</a></small>}
   <div className="dj-finish-grid">{group.finishes.map(finish=><button type="button" key={finish.id} aria-pressed={selected?.id===finish.id} onPointerEnter={()=>{if(finish.polyHavenAsset)veneerPreview(finish.polyHavenAsset);}} onFocus={()=>{if(finish.polyHavenAsset)veneerPreview(finish.polyHavenAsset);}} aria-busy={pending===finish.id} onClick={()=>choose(finish)}>
    <span className="dj-finish-chip" aria-hidden="true" data-pattern={finish.polyHavenAsset?undefined:finish.pattern} style={{backgroundColor:finish.polyHavenAsset?'transparent':finish.color,...(finish.polyHavenAsset?{backgroundImage:'url("'+(polyHavenPreviewUrl(finish.polyHavenAsset)??'https://cdn.polyhaven.com/asset_img/thumbs/'+finish.polyHavenAsset+'.png?width=128&height=128')+'")',backgroundSize:'cover',backgroundPosition:'center'}:{})}}/>
    <span>{finish.name}{(finish.code||finish.texture)&&<small>{[finish.code,finish.texture].filter(Boolean).join(' · ')}</small>}</span>
   </button>)}</div>
  </div>):<p role="status">No matching finishes.</p>}
 </>;
}

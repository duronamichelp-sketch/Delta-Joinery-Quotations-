import TextureImagePicker from './TextureImagePicker';
import type {FinishImage} from '../../../lib/quickDrawTexture';
import {useEffect,useRef,useState} from 'react';
import {preloadVeneerPreviews,veneerPreview,prepareVeneerPreview} from './veneerPreview';
import {drawingFinish,finishGroups,finishSearchKey,finsaProductPage,finsaSuperPanSpec,polyHavenPreviewUrl,polyHavenTextures,type DrawingFinish,type DrawingFinishes} from '../../../lib/quickDrawFinishes';
import type {ReferenceDesign} from '../../../lib/quickDrawings';

type Target=keyof DrawingFinishes;

export default function FinishPicker({unit,onChange,onImageChange,onNameChange,initialTarget='body'}:{unit:ReferenceDesign;onNameChange?:(target:Target,name:string)=>void;onChange:(target:Target,id:string)=>void;onImageChange:(target:Target,image?:FinishImage)=>void;initialTarget?:Target}){
 const [target,setTarget]=useState<Target>(initialTarget);
 const [search,setSearch]=useState('');
 const [category,setCategory]=useState(initialTarget==='handle'?'Metal':'MFC / melamine-faced boards');
 const [limit,setLimit]=useState(48);
 const [pending,setPending]=useState<string|null>(null);
 const [loadError,setLoadError]=useState('');
 const request=useRef(0);
 useEffect(()=>{preloadVeneerPreviews(polyHavenTextures.filter(v=>v.preview).map(v=>v.asset));return()=>{request.current++;};},[]);
 function cancelPending(){request.current++;setPending(null);setLoadError('');}
 const solid=unit.type==='panel'||unit.type==='worktop';
 const activeTarget=solid?'body':target;
 const selected=drawingFinish(unit.finishes?.[activeTarget]);
 const manufacturer=finsaProductPage(selected?.id??(activeTarget==='front'?unit.finishes?.body:undefined));
 function choose(finish:DrawingFinish){
  cancelPending();
  const chosen=++request.current;
  // Selection is a design edit, not a network request. Keep it even if the
  // genuine texture is slow or temporarily unavailable.
  onChange(activeTarget,finish.id);
  if(!finish.polyHavenAsset)return;
  const image=veneerPreview(finish.polyHavenAsset);
  if(image?.complete&&image.naturalWidth)return;
  setPending(finish.id);
  void prepareVeneerPreview(finish.polyHavenAsset).then(loaded=>{
   if(chosen!==request.current)return;
   setPending(null);
   if(!loaded?.naturalWidth)setLoadError(finish.name+' is selected, but its texture could not be loaded. Retry texture to try again.');
  });
 }
 const terms=finishSearchKey(search.trim()).split(/\s+/).filter(Boolean);
 const groups=finishGroups.filter(group=>terms.length||category==='All materials'||group.label===category).map(group=>({...group,finishes:group.finishes.filter(finish=>{
  const label=finishSearchKey([group.label,finish.name,finish.source,finish.code,finish.texture].join(' '));
  return terms.every(term=>label.includes(term)||term==='lisa'&&finish.id==='lissa-oak');
 })})).filter(group=>group.finishes.length);

 return <>
  {!solid&&<label>Apply to<select value={activeTarget} onChange={event=>{cancelPending();setTarget(event.currentTarget.value as Target);}}>
   <option value="body">Carcass / internal (shelves and panels)</option>
   <option value="front">External (doors, drawer fronts and plinth)</option>
   <option value="handle">Handle colour</option>
  </select></label>}
  {onNameChange&&<label>Material / product name<input value={unit.finishNames?.[activeTarget]??''} placeholder={selected?.name??'Enter supplier and material name'} onChange={e=>onNameChange(activeTarget,e.target.value)}/></label>}
  {activeTarget!=='handle'&&<TextureImagePicker key={activeTarget} image={unit.finishImages?.[activeTarget]}
   onChange={image=>{cancelPending();onImageChange(activeTarget,image);}}/>}
  <label>Material type<select value={category} onChange={event=>{setCategory(event.currentTarget.value);setSearch('');setLimit(48);}}><option>All materials</option>{finishGroups.map(g=><option key={g.label} value={g.label}>{g.label} ({g.finishes.length})</option>)}</select></label>
  <label>Search finishes<input type="search" value={search} onChange={event=>{setSearch(event.currentTarget.value);setLimit(48);}} placeholder="Name, FINSA code, Poly Haven or material"/></label>
  <small>Real textures supplied by <a href="https://polyhaven.com/textures" target="_blank" rel="noreferrer">Poly Haven (CC0)</a>. Full detail loads only when selected.</small>
  <div className="dj-finish-current">
   <span>{selected?.name??(activeTarget==='front'?'Matches cabinet body':'Default finish')}</span>
   {selected&&<button type="button" onClick={()=>{cancelPending();onChange(activeTarget,'');}}>Reset finish</button>}
  </div>
  {pending&&<small role="status">Loading {drawingFinish(pending)?.name??'texture'}…</small>}
  {loadError&&<div className="dj-finish-current" role="status"><small>{loadError}</small>{selected?.polyHavenAsset&&<button type="button" onClick={()=>choose(selected)}>Retry texture</button>}</div>}
  {manufacturer&&<div className="dj-finish-current">
   <a href={manufacturer} target="_blank" rel="noreferrer">FINSA product information</a>
   <a href={finsaSuperPanSpec} target="_blank" rel="noreferrer">SuperPan Decor data sheet (PDF)</a>
  </div>}
  {selected?.polyHavenAsset&&<div className="dj-finish-current"><a href={'https://polyhaven.com/a/'+selected.polyHavenAsset} target="_blank" rel="noreferrer">Poly Haven original texture and downloads (CC0)</a></div>}
  {groups.length?groups.map(group=><div key={group.label} className="dj-finish-group">
   <h3>{group.label}</h3>
   <div className="dj-finish-grid">{group.finishes.slice(0,limit).map(finish=><button type="button" key={finish.id} aria-pressed={selected?.id===finish.id} onPointerEnter={()=>{if(finish.polyHavenAsset)veneerPreview(finish.polyHavenAsset);}} onFocus={()=>{if(finish.polyHavenAsset)veneerPreview(finish.polyHavenAsset);}} aria-busy={pending===finish.id} onClick={()=>choose(finish)}>
    <span className="dj-finish-chip" aria-hidden="true" data-pattern={finish.polyHavenAsset?undefined:finish.pattern} style={{backgroundColor:finish.polyHavenAsset?'transparent':finish.color,...(finish.polyHavenAsset?{backgroundImage:'url("'+(polyHavenPreviewUrl(finish.polyHavenAsset)??'https://cdn.polyhaven.com/asset_img/thumbs/'+finish.polyHavenAsset+'.png?width=128&height=128')+'")',backgroundSize:'cover',backgroundPosition:'center'}:{})}}/>
    <span>{finish.name}{(finish.source||finish.code||finish.texture)&&<small>{[finish.source,finish.code,finish.texture].filter(Boolean).join(' · ')}</small>}</span>
   </button>)}</div>
   {group.finishes.length>limit&&<button type="button" onClick={()=>setLimit(n=>n+48)}>Show more ({group.finishes.length-limit})</button>}
  </div>):<p role="status">No matching finishes.</p>}
 </>;
}

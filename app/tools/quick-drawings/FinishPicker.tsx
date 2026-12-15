import TextureImagePicker from './TextureImagePicker';
import type {FinishImage} from '../../../lib/quickDrawTexture';
import {useEffect,useState} from 'react';
import {preloadVeneerPreviews,veneerPreview} from './veneerPreview';
import {drawingFinish,finishGroups,finishSearchKey,finsaProductPage,finsaSuperPanSpec,polyHavenPreviewUrl,polyHavenVeneers,type DrawingFinishes} from '../../../lib/quickDrawFinishes';
import type {ReferenceDesign} from '../../../lib/quickDrawings';

type Target=keyof DrawingFinishes;

export default function FinishPicker({unit,onChange,onImageChange}:{unit:ReferenceDesign;onChange:(target:Target,id:string)=>void;onImageChange:(target:Target,image?:FinishImage)=>void}){
 const [target,setTarget]=useState<Target>('body');
 const [search,setSearch]=useState('');
 useEffect(()=>{preloadVeneerPreviews(polyHavenVeneers.map(v=>v.asset));},[]);
 const solid=unit.type==='panel'||unit.type==='worktop';
 const activeTarget=solid?'body':target;
 const selected=drawingFinish(unit.finishes?.[activeTarget]);
 const manufacturer=finsaProductPage(selected?.id??(activeTarget==='front'?unit.finishes?.body:undefined));
 const terms=finishSearchKey(search.trim()).split(/\s+/).filter(Boolean);
 const groups=finishGroups.map(group=>({...group,finishes:group.finishes.filter(finish=>{
  const label=finishSearchKey([group.label,finish.name,finish.code,finish.texture].join(' '));
  return terms.every(term=>label.includes(term)||term==='lisa'&&finish.id==='lissa-oak');
 })})).filter(group=>group.finishes.length);

 return <>
  {!solid&&<label>Apply to<select value={activeTarget} onChange={event=>setTarget(event.currentTarget.value as Target)}>
   <option value="body">Cabinet body and shelves</option>
   <option value="front">Doors and drawer fronts</option>
   <option value="handle">Handles</option>
  </select></label>}
  {activeTarget!=='handle'&&<TextureImagePicker key={activeTarget} image={unit.finishImages?.[activeTarget]}
   onChange={image=>onImageChange(activeTarget,image)}/>}
  <label>Search finishes<input type="search" value={search} onChange={event=>setSearch(event.currentTarget.value)} placeholder="Name, FINSA code, Poly Haven or material"/></label>
  <div className="dj-finish-current">
   <span>{selected?.name??(activeTarget==='front'?'Matches cabinet body':'Default finish')}</span>
   {selected&&<button type="button" onClick={()=>onChange(activeTarget,'')}>Reset finish</button>}
  </div>
  {manufacturer&&<div className="dj-finish-current">
   <a href={manufacturer} target="_blank" rel="noreferrer">FINSA product information</a>
   <a href={finsaSuperPanSpec} target="_blank" rel="noreferrer">SuperPan Decor data sheet (PDF)</a>
  </div>}
  {selected?.polyHavenAsset&&<div className="dj-finish-current"><a href={'https://polyhaven.com/a/'+selected.polyHavenAsset} target="_blank" rel="noreferrer">Poly Haven original texture and downloads (CC0)</a></div>}
  {groups.length?groups.map(group=><div key={group.label} className="dj-finish-group">
   <h3>{group.label}</h3>
   {group.label.startsWith('Poly Haven')&&<small>Real PBR veneer textures · <a href="https://polyhaven.com/textures/wood" target="_blank" rel="noreferrer">Powered by Poly Haven</a></small>}
   <div className="dj-finish-grid">{group.finishes.map(finish=><button type="button" key={finish.id} aria-pressed={selected?.id===finish.id} onPointerEnter={()=>{if(finish.polyHavenAsset)veneerPreview(finish.polyHavenAsset);}} onFocus={()=>{if(finish.polyHavenAsset)veneerPreview(finish.polyHavenAsset);}} onClick={()=>{if(selected?.id!==finish.id)onChange(activeTarget,finish.id);}}>
    <span className="dj-finish-chip" aria-hidden="true" data-pattern={finish.pattern} style={{backgroundColor:finish.color,...(finish.polyHavenAsset?{backgroundImage:'url("'+(polyHavenPreviewUrl(finish.polyHavenAsset)??'https://cdn.polyhaven.com/asset_img/thumbs/'+finish.polyHavenAsset+'.png?width=128&height=128')+'")',backgroundSize:'cover',backgroundPosition:'center'}:{})}}/>
    <span>{finish.name}{(finish.code||finish.texture)&&<small>{[finish.code,finish.texture].filter(Boolean).join(' · ')}</small>}</span>
   </button>)}</div>
  </div>):<p role="status">No matching finishes.</p>}
 </>;
}

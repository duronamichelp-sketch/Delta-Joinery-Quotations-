import {useEffect,useRef,useState,type ChangeEvent} from 'react';
import {readFinishImage,type FinishImage} from '../../../lib/quickDrawTexture';

export default function TextureImagePicker({image,onChange}:{image?:FinishImage;onChange:(image?:FinishImage)=>void}){
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const request=useRef(0);
 useEffect(()=>()=>{request.current++;},[]);

 async function upload(event:ChangeEvent<HTMLInputElement>){
  const file=event.target.files?.[0];
  event.target.value='';
  if(!file)return;
  const id=++request.current;
  setBusy(true);
  setError('');
  try{
   const data=await readFinishImage(file);
   if(id!==request.current)return;
   onChange({width:image?.width??600,height:image?.height??1300,turned:image?.turned??false,data,name:file.name.slice(0,120)});
  }catch(error){
   if(id===request.current)setError(error instanceof Error&&error.name!=='EncodingError'?error.message:'This image could not be opened.');
  }finally{if(id===request.current)setBusy(false);}
 }
 return <div className="dj-quick-fields">
  <label>{image?'Replace texture image':'Use your own texture image'}
   <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={upload}/>
  </label>
  {busy&&<small role="status">Preparing texture…</small>}
  {error&&<small role="alert">{error}</small>}
  {image&&<>
   <div className="dj-finish-current">
    <img className="dj-finish-chip" src={image.data} alt="Uploaded texture"/>
    <span>{image.name}</span>
    <button type="button" disabled={busy} onClick={()=>onChange(undefined)}>Remove image</button>
   </div>
   <div className="dj-reference-dimensions">
    {(['width','height'] as const).map(dimension=><label key={dimension}>Image {dimension} on board (mm)
     <input type="number" min="1" step="any" inputMode="decimal" disabled={busy} key={image[dimension]} defaultValue={image[dimension]}
      onBlur={event=>{const value=Number(event.currentTarget.value);if(!Number.isFinite(value)||value<1){event.currentTarget.value=String(image[dimension]);return;}if(value!==image[dimension])onChange({...image,[dimension]:value});}}
      onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.currentTarget.blur();}}}/>
    </label>)}
   </div>
   <label>Texture direction<select value={image.turned?'rotated':'original'} disabled={busy} onChange={event=>onChange({...image,turned:event.currentTarget.value==='rotated'})}>
    <option value="original">As uploaded</option><option value="rotated">Rotate 90°</option>
   </select></label>
  </>}
 </div>;
}

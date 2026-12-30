'use client';
import {useState} from 'react';
import {parseFurnitureProfile} from '../../../lib/furnitureProfiles';
import {loftFurniture,sweepFurniture} from '../../../lib/furnitureSolids';
import type {FreePart,Vec3} from '../../../lib/freeBuild';
export default function FurnitureSolidEditor({part,onApply,initialMode}:{initialMode?:'loft'|'sweep';part:FreePart;onApply:(part:FreePart)=>void}){
 const [mode,setMode]=useState<'loft'|'sweep'>(initialMode??'loft');
 const [start,setStart]=useState('-40,-10\n40,-10\n40,10\n-40,10'),[end,setEnd]=useState('-20,-5\n20,-5\n20,5\n-20,5'),[depth,setDepth]=useState('100'),[path,setPath]=useState('0,0,0\n0,0,100\n0,50,175\n0,100,200'),[error,setError]=useState('');
 function apply(){
  try{
   const a=parseFurnitureProfile(start);if(!a)throw Error('Enter X,Y profile coordinates, one vertex per line.');
   const b=parseFurnitureProfile(end);
   const result=mode==='loft'?(b?loftFurniture(part,a,b,Number(depth)):(()=>{throw Error('Enter a valid end profile.');})()):sweepFurniture(part,a,path.trim().split(/\n+/).map(line=>line.trim().split(/[,;\s]+/).map(Number) as Vec3));
   if(part.holes.length&&!window.confirm('Replace this solid and its existing bores?'))return;
   onApply(result);setError('');
  }catch(e){setError(e instanceof Error?e.message:'Could not create solid.');}
 }
 return <section><h3>Loft & path extrusion</h3><label>Operation<select value={mode} onChange={e=>setMode(e.target.value as 'loft'|'sweep')}><option value="loft">Loft between profiles</option><option value="sweep">Extrude along a path</option></select></label><label>Start / cross-section profile (X,Y mm)<textarea rows={5} value={start} onChange={e=>setStart(e.target.value)}/></label>
 {mode==='loft'?<><label>End profile (X,Y mm)<textarea rows={5} value={end} onChange={e=>setEnd(e.target.value)}/></label><label>Length (mm)<input type="number" step=".05" min=".05" value={depth} onChange={e=>setDepth(e.target.value)}/></label></>:<label>Path (X,Y,Z mm, one point per line)<textarea rows={6} value={path} onChange={e=>setPath(e.target.value)}/></label>}
 <button type="button" onClick={apply}>Create solid</button>{error&&<p role="alert">{error}</p>}<small>Creates an editable mesh using the existing Free Build tools. Check the shape and clearances before manufacture.</small></section>;
}

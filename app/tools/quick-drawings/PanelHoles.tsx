import {useState} from 'react';
import {shelfMm,unitDimensions,type PanelHole,type ReferenceDesign} from '../../../lib/quickDrawings';

const fields = [['diameter','Diameter (mm)'],['x','Centre from left (mm)'],['y','Centre from bottom / front (mm)']] as const;
const emptyHole = {x:'',y:'',diameter:''};

export default function PanelHoles({panel,onChange}:{panel:ReferenceDesign;onChange:(holes:PanelHole[])=>void}){
  const [values,setValues]=useState(emptyHole);
  const [editing,setEditing]=useState<string|null>(null);
  const [error,setError]=useState('');
  const holes=panel.panelHoles??[];

  function apply(){
    if(fields.some(([key])=>!values[key].trim())){
      setError('Enter the diameter and both centre measurements before adding a hole.');
      return;
    }
    const id=editing??(globalThis.crypto?.randomUUID?.()??`hole-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    const hole={id,x:Number(values.x),y:Number(values.y),diameter:Number(values.diameter)};
    const next=editing?holes.map(item=>item.id===editing?hole:item):[...holes,hole];
    if(!unitDimensions({...panel,panelHoles:next})){
      setError('Enter a diameter and centre that keep the hole inside the panel and clear of other holes.');
      return;
    }
    onChange(next);
    setValues(emptyHole);
    setEditing(null);
    setError('');
  }

  return <div className="dj-quick-fields">
    <p>Round through-holes. For horizontal worktops, measure from the left and front edges; for upright panels, from the left and bottom edges.</p>
    <div className="dj-reference-dimensions">
      {fields.map(([key,label])=><label key={key}>{label}<input type="number" step="any" min="0" value={values[key]}
        onChange={event=>{setValues({...values,[key]:event.target.value});setError('');}}
        onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();apply();}}}/></label>)}
    </div>
    <button type="button" style={{touchAction:'manipulation',minHeight:44}} onClick={apply}>{editing?'Update hole':'Add hole'}</button>
    {error&&<p role="alert" style={{color:'#ffb4a9',fontWeight:600}}>{error}</p>}
    {holes.map((hole,index)=><div key={hole.id} className="dj-quick-fields">
      <small>Hole {index+1} · Ø{shelfMm(hole.diameter)} mm · X {shelfMm(hole.x)} · Y {shelfMm(hole.y)}</small>
      <div className="dj-reference-actions">
        <button type="button" onClick={()=>{setEditing(hole.id);setError('');setValues({x:String(hole.x),y:String(hole.y),diameter:String(hole.diameter)});}}>Edit hole {index+1}</button>
        <button type="button" onClick={()=>{
          onChange(holes.filter(item=>item.id!==hole.id));
          if(editing===hole.id){setEditing(null);setValues(emptyHole);setError('');}
        }}>Remove hole {index+1}</button>
      </div>
    </div>)}
  </div>;
}

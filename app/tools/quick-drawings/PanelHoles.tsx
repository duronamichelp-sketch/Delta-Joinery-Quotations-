import {useState} from 'react';
import {shelfMm,unitDimensions,type PanelHole,type ReferenceDesign} from '../../../lib/quickDrawings';

const fields = [['diameter','Diameter (mm)'],['x','Centre from left (mm)'],['y','Centre from bottom (mm)']] as const;
const emptyHole = {x:'',y:'',diameter:''};

export default function PanelHoles({panel,onChange}:{panel:ReferenceDesign;onChange:(holes:PanelHole[])=>void}){
  const [values,setValues]=useState(emptyHole);
  const [editing,setEditing]=useState<string|null>(null);
  const [error,setError]=useState('');
  const holes=panel.panelHoles??[];

  function apply(){
    const hole={id:editing??crypto.randomUUID(),x:Number(values.x),y:Number(values.y),diameter:Number(values.diameter)};
    const next=editing?holes.map(item=>item.id===editing?hole:item):[...holes,hole];
    if(fields.some(([key])=>!values[key].trim())||!unitDimensions({...panel,panelHoles:next})){
      setError('Enter a diameter and centre that keep the hole inside the panel and clear of other holes.');
      return;
    }
    onChange(next);
    setValues(emptyHole);
    setEditing(null);
    setError('');
  }

  return <div className="dj-quick-fields">
    <p>Round through-holes. Centres are measured from the lower-left corner of the panel.</p>
    <div className="dj-reference-dimensions">
      {fields.map(([key,label])=><label key={key}>{label}<input type="number" step="any" min="0" value={values[key]}
        onChange={event=>{setValues({...values,[key]:event.target.value});setError('');}}
        onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();apply();}}}/></label>)}
    </div>
    <button type="button" onClick={apply}>{editing?'Update hole':'Add hole'}</button>
    {error&&<p role="alert">{error}</p>}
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

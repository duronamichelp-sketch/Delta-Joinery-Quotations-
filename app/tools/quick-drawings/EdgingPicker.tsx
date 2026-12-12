import {useState} from 'react';
import EdgeBandSizePicker from '../EdgeBandSizePicker';
import {partEdges,partEdgeLabels,type EdgeBandSize,type PartEdge} from '../../../lib/cuttingList';
import {drawingCutParts,type ReferenceDesign,type UnitDimensions} from '../../../lib/quickDrawings';

export default function EdgingPicker({unit,size,fillers,onChange}:{unit:ReferenceDesign;size:UnitDimensions;fillers:{height:number;width:number;thickness:number}[];onChange:(key:string,edge:PartEdge,size?:EdgeBandSize)=>void}){
 const [selected,setSelected]=useState('');
 const parts=Array.from(new Map(drawingCutParts(unit,size,fillers).map(part=>[part.edgeKey,part])).values());
 const part=parts.find(item=>item.edgeKey===selected)??parts[0];
 if(!part)return null;
 return <>
  <label>Component type<select value={part.edgeKey} onChange={event=>setSelected(event.currentTarget.value)}>
   {parts.map(item=><option key={item.edgeKey} value={item.edgeKey}>{item.name}</option>)}
  </select></label>
  <small>Sizes are thickness × width in mm. Top and bottom follow the cut length. Left and right follow the cut width.</small>
  <div className="dj-reference-dimensions">
   {partEdges.map(edge=><EdgeBandSizePicker key={part.edgeKey+edge} label={partEdgeLabels[edge]} emptyLabel="No edging"
    size={part.edgingSizes?.[edge]} onChange={value=>onChange(part.edgeKey,edge,value)}/>)}
  </div>
 </>;
}

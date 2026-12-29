import {drawingCutParts,floorPlan,panelProfile,type ReferenceDesign} from './quickDrawings';
import {assertMachiningReady,machiningPanels,featureOutline,featureMark,featureLayer} from './quickDrawMachining';

type Point=[number,number];

export function quickDrawDxf(design:ReferenceDesign){
 assertMachiningReady(design);
 const plan=floorPlan(design);
 if(!plan)return null;
 const layerColours=new Map<string,number>();
 const entities:string[]=[];
 let origin=0;
 let count=0;
 const register=(layer:string,colour:number)=>layerColours.set(layer,colour);
 const entity=(kind:string,layer:string,subclass:string,fields:(string|number)[])=>{
  entities.push(['0',kind,'100','AcDbEntity','8',layer,'100',subclass,...fields].join('\n'));
 };
 const polyline=(layer:string,points:Point[])=>{
  // A rounded corner can meet the next vertex exactly when its radius is half a panel dimension.
  const distinct=points.filter((p,i)=>!i||Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1])>1e-8);
  const a=distinct[0],b=distinct[distinct.length-1];
  if(a&&b&&Math.hypot(a[0]-b[0],a[1]-b[1])<=1e-8)distinct.pop();
  if(distinct.length<3)return;
  entity('LWPOLYLINE',layer,'AcDbPolyline',['90',distinct.length,'70','1',...distinct.flatMap(([x,y])=>['10',x,'20',y])]);
 };
 for(const {unit,size,index} of plan.items){
  const fillers=plan.fillers.filter(filler=>filler.owner===index),parts=drawingCutParts(unit,size,fillers),individual=machiningPanels(unit,size,fillers);
  parts.forEach((part,partIndex)=>{
   const {length,width,thickness}=part;
   if(length<=0||width<=0||thickness<=0)return;
   const profile=size.solid&&unit.panelShape?.type==='round'?panelProfile(unit,size):null;
   const outline:Point[]=profile?.points??[[0,0],[length,0],[length,width],[0,width]];
   const turn=part.grainAxis==='width';
   const blankX=turn?width:length;
   const layerWord=(value:string)=>value.toUpperCase().replace(/[^A-Z0-9._-]+/g,'-');
   for(let copy=0;copy<part.quantity;copy++){
    const id='U'+(index+1)+'-P'+(partIndex+1)+'-'+(copy+1)+'-T'+String(thickness);
    const panel=individual.find(p=>p.rowIndex===partIndex&&p.copy===copy);
    const displayName=panel&&unit.panelNames?.[panel.key]?.trim()?panel.label:part.name;
    const cutLayer='CUT-'+id+'-'+layerWord(displayName).slice(0,100)+(part.grainAxis?'-GRAIN-X':'');
    const place=([x,y]:Point):Point=>turn?[origin+y,length-x]:[origin+x,y];
    register(cutLayer,7);
    polyline(cutLayer,(panel?.outline??outline).map(place));
    if(size.solid)for(const hole of unit.panelHoles??[]){
     const layer='THROUGH-BORE-D'+String(hole.diameter)+'-'+id;
     const [x,y]=place([hole.x,hole.y]);
     register(layer,3);
     entity('CIRCLE',layer,'AcDbCircle',['10',x,'20',y,'30',0,'40',hole.diameter/2]);
    }
    const led=unit.trim;
    if(part.name==='Top panel'&&led?.led){
     const gw=Number(led.grooveWidth??12),gd=Number(led.grooveDepth??6),go=Number(led.grooveOffset??35);
     if(gw>0&&gd>0&&gd<thickness&&go>=0&&go+gw<width){
      const layer='UNDERSIDE-POCKET-DEPTH'+gd+'-'+id;
      const pocket:Point[]=[[0,go],[length,go],[length,go+gw],[0,go+gw]];
      register(layer,5);
      polyline(layer,pocket.map(place));
     }
    }
    panel?.operations.forEach((op,i)=>{
     const layer='REF-'+featureLayer(op,i,thickness)+'-'+id;register(layer,op.kind==='mark'?2:op.through?3:op.face==='B'?6:5);
     if(op.kind==='circle'){const [x,y]=place([op.x,op.y]);entity('CIRCLE',layer,'AcDbCircle',['10',x,'20',y,'30',0,'40',op.diameter/2]);}
     else if(op.kind==='mark'){for(const [a,b] of featureMark(op,length,width)){const [x1,y1]=place(a),[x2,y2]=place(b);entity('LINE',layer,'AcDbLine',['10',x1,'20',y1,'30',0,'11',x2,'21',y2,'31',0]);}}
     else {
      const profile=featureOutline(op);
      // The transform preserves orientation; each arc is a clockwise quarter circle.
      let from=profile.start;
      const vertices=profile.segments.flatMap(seg=>{
       const [x,y]=place(from);from=seg.end;
       return ['10',x,'20',y,'42',seg.kind==='arc'?-Math.tan(Math.PI/8):0];
      });
      entity('LWPOLYLINE',layer,'AcDbPolyline',['90',profile.segments.length,'70','1',...vertices]);
     }
    });
    origin+=blankX+20;
    count++;
   }
  });
 }
 if(!count)return null;
 const layers=Array.from(layerColours).flatMap(([name,colour])=>[
  '0','LAYER','100','AcDbSymbolTableRecord','100','AcDbLayerTableRecord','2',name,'70',0,'62',colour,'6','CONTINUOUS',
 ]);
 return [
  '0','SECTION','2','HEADER','9','$ACADVER','1','AC1015','9','$INSUNITS','70',4,'9','$MEASUREMENT','70',1,'0','ENDSEC',
  '0','SECTION','2','TABLES','0','TABLE','2','LAYER','70',layerColours.size,...layers,'0','ENDTAB','0','ENDSEC',
  '0','SECTION','2','ENTITIES',...entities,'0','ENDSEC','0','EOF','',
 ].join('\n');
}

export function downloadDxf(design:ReferenceDesign){
 const dxf=quickDrawDxf(design);
 if(!dxf)return;
 const name=design.name.trim().replace(/[^\w-]+/g,'-').replace(/^-+|-+$/g,'')||'quick-drawing';
 const url=URL.createObjectURL(new Blob([dxf],{type:'application/dxf'}));
 const link=document.createElement('a');
 link.href=url;link.download=name+'-CNC-mm.dxf';link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}

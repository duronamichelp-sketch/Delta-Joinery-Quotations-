import type {RoomLayout} from './quickDrawings';
import {floorPlan} from './quickDrawings';
import {activeWalls,activeObjects} from './roomArchitect';
import {floorCorners,wallCorners,wallCentreOffset,wallPoint,roomOpening,roomObjectPose,openingInsideSign,windowBoardOffset,roomObjectCorners,scaledRoomPlan,roundRoomMm} from './quickDrawRoom';
const escape=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const polygon=(p:[number,number][],fill:string,stroke:string)=>'<polygon points="'+p.map(a=>a.join(',')).join(' ')+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1" vector-effect="non-scaling-stroke"/>';
export function architecturalPrintSvg(room:RoomLayout,layout:NonNullable<ReturnType<typeof floorPlan>>){
 const ws=activeWalls(room),os=activeObjects(room),level=room.floor?.elevation??0,items=layout.items.filter(i=>Math.abs(i.size.elevation-level)<.1),bounds=scaledRoomPlan({...room,visible:true},items,[]),pad=Math.max(300,Math.max(bounds.width,bounds.depth)*.1),font=Math.max(40,Math.max(bounds.width,bounds.depth)*.014);
 let g=room.floor?polygon(floorCorners(room.floor),'#fafafa','#b4b4b4'):'';
 for(const w of ws){
  const openings=os.map(o=>roomOpening(w,o)).filter((h):h is NonNullable<typeof h>=>!!h).sort((a,b)=>a.x0-b.x0);
  let start=0;for(const h of openings){if(h.x0>start)g+=polygon(wallCorners(w,start,h.x0,room),'#fff','#313238');start=Math.max(start,h.x1);}if(start<w.length)g+=polygon(wallCorners(w,start,w.length,room),'#fff','#313238');
  const side=wallCentreOffset(w,room)>0?-1:1,a=wallPoint(w,0,side*120),b=wallPoint(w,w.length,side*120),m=wallPoint(w,w.length/2,side*(120+font));
  g+='<g stroke="#666" stroke-width="1" fill="#25252b"><line x1="'+a.x+'" y1="'+a.z+'" x2="'+b.x+'" y2="'+b.z+'" vector-effect="non-scaling-stroke"/><text x="'+m.x+'" y="'+m.z+'" stroke="none" text-anchor="middle" font-size="'+font+'">'+roundRoomMm(w.length)+' mm</text></g>';
 }
 for(const o of os.filter(o=>o.kind==='door'||o.kind==='window')){
  const p=roomObjectPose(room,o),w=room.walls.find(w=>w.id===o.wallId),t=w?.thickness??o.depth,half=o.width/2,side=o.roomDoor?.hinges==='right'?-1:1,dir=openingInsideSign(room,o)*(o.roomDoor?.swing==='out'?-1:1),hinge=-half*side,leaf=o.roomDoor?.leafWidth??o.width;
  g+='<g transform="translate('+p.x+' '+p.z+') rotate('+p.angle+')" stroke="#e57926" vector-effect="non-scaling-stroke" fill="none"><rect x="'+(-half)+'" y="'+(-t/2)+'" width="'+o.width+'" height="'+t+'" fill="#ffefd9" stroke-width="1.5" vector-effect="non-scaling-stroke"/>';
  if(o.kind==='door')g+='<path d="M'+hinge+' 0V'+dir*leaf+'M'+hinge+' '+dir*leaf+'A'+leaf+' '+leaf+' 0 0 '+(side*dir>0?0:1)+' '+(hinge+side*leaf)+' 0" vector-effect="non-scaling-stroke"/>';
  else if(o.windowSill)g+='<rect x="'+(-half-o.windowSill.overhang)+'" y="'+(windowBoardOffset(room,o)-o.windowSill.depth/2)+'" width="'+(o.width+2*o.windowSill.overhang)+'" height="'+o.windowSill.depth+'" vector-effect="non-scaling-stroke"/>';
  g+='<text x="0" y="'+(-t/2-font*.4)+'" text-anchor="middle" stroke="none" fill="#b25715" font-size="'+font*.85+'">'+roundRoomMm(o.width)+'</text></g>';
 }
 for(const o of os.filter(o=>o.kind!=='door'&&o.kind!=='window')){const p=roomObjectPose(room,o);g+=polygon(roomObjectCorners(room,o),'#f5f5f5','#9a9a9a')+'<text x="'+p.x+'" y="'+p.z+'" text-anchor="middle" fill="#777" font-size="'+font*.8+'">'+escape(o.label??o.kind)+'</text>';}
 for(const i of items){g+=polygon(i.corners,'#f2f2f2','#686970');const centre=i.corners.reduce((a,b)=>[a[0]+b[0]/i.corners.length,a[1]+b[1]/i.corners.length],[0,0]);g+='<text x="'+centre[0]+'" y="'+centre[1]+'" text-anchor="middle" font-size="'+Math.min(font,i.size.width*.15,i.size.depth*.3)+'" fill="#333">'+escape(i.unit.componentName||'Unit '+(i.index+1))+'</text>';}
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+[bounds.minX-pad,bounds.minZ-pad,Math.max(1,bounds.width+2*pad),Math.max(1,bounds.depth+2*pad)].join(' ')+'" style="max-width:100%;max-height:150mm;width:100%;font-family:Arial">'+g+'</svg>';
}
export function printArchitecturalPlan(room:RoomLayout,layout:NonNullable<ReturnType<typeof floorPlan>>,name:string,notes:string){
 const win=window.open('','_blank');if(!win)return;
 win.document.write('<!doctype html><html><head><title>'+escape(name)+'</title><style>@page{size:A4 landscape;margin:12mm}body{font-family:Arial;color:#242429;margin:0}header{border-bottom:2px solid #e57926;display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}h1{font-size:20px}p{font-size:11px;white-space:pre-wrap}svg{display:block;margin:auto}footer{border-top:1px solid #ccc;padding-top:6px;display:flex;justify-content:space-between;font-size:10px}@media print{button{display:none}}</style></head><body><header><h1>'+escape(name)+' · Floor plan</h1><strong>CABTRIX</strong></header>'+architecturalPrintSvg(room,layout)+'<p>'+escape(notes)+'</p><footer><span>Dimensions in mm · Fit to page (not a fixed printed scale)</span><span>Orange: doors and windows</span></footer><button onclick="window.print()">Print / save PDF</button></body></html>');win.document.close();win.focus();win.print();
}

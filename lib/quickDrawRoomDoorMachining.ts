import {roomDoorGeometry,type RoomDoorSpec} from './quickDrawRoomDoor';
import {defaultHandle,hingeHardware,hingeScrewOffsets,lockLayout} from './quickDrawRoomDoorHardware';

export type DoorPoint=[number,number,number];
export type DoorCut={id:string;name:string;axis:'x'|'z';sign:1|-1;centre:DoorPoint;width:number;height:number;depth:number;shape:'rectangle'|'circle';fixing?:boolean};
export type DoorMachinedPart={id:string;name:string;centre:DoorPoint;size:DoorPoint;finish:string;cuts:DoorCut[];parent:'leaf'|'frame'};
/** One shared machining schedule. Coordinates are in the closed door datum (mm); leaf Y starts at leaf bottom, frame Y at frame base. */
export function roomDoorMachining(s:RoomDoorSpec):DoorMachinedPart[]{
 const g=roomDoorGeometry(s),hh=hingeHardware(s),ha=s.handleSpec??defaultHandle,side=g.side as 1|-1,dir=g.dir as 1|-1,opp=(-side) as 1|-1,t=s.thickness;
 const leaf:DoorMachinedPart={id:'leaf',name:'Door leaf',centre:[0,s.leafHeight/2,0],size:[s.leafWidth,s.leafHeight,t],finish:s.finish,cuts:[],parent:'leaf'};
 const frame=g.frame.map((b):DoorMachinedPart=>({id:b.name,name:b.name,centre:[b.x,b.y,b.z],size:[b.width,b.height,b.depth],finish:b.finish??s.frameFinish,cuts:[],parent:'frame'}));
 const hinge=frame.find(p=>p.id===(s.hinges==='left'?'Left jamb':'Right jamb'))!,latch=frame.find(p=>p.id===(s.hinges==='left'?'Right jamb':'Left jamb'))!;
 const add=(part:DoorMachinedPart,id:string,name:string,axis:DoorCut['axis'],sign:1|-1,x:number,y:number,z:number,width:number,height:number,depth:number,shape:DoorCut['shape']='rectangle',fixing=false)=>{
  if(Math.min(width,height,depth)>0)part.cuts.push({id,name,axis,sign,centre:[x,y,z],width,height,depth,shape,fixing});
 };
 const leafEdge=g.hingeLocalX,jambEdge=g.leafX+leafEdge-side*s.sideGap,latchEdge=side*s.leafWidth/2,faceZ=dir*t/2;
 for(const [i,y] of Array.from(g.hingeCentres.entries())){
  const id='hinge-'+(i+1),name='Hinge '+(i+1),zc=faceZ-dir*s.hingeWidth/2;
  add(leaf,id+'-rebate',name+' leaf recess','x',opp,leafEdge,y,zc,s.hingeWidth,s.hingeHeight,hh.rebateDepth);
  add(hinge,id+'-rebate',name+' jamb recess','x',side,jambEdge,g.bottom+y,g.leafZ+zc,s.hingeWidth,s.hingeHeight,hh.rebateDepth);
  for(const [j,dy] of Array.from(hingeScrewOffsets(s).entries())){
   const z=faceZ-dir*hh.screwFromEdge;
   add(leaf,id+'-screw-'+j,name+' fixing '+(j+1),'x',opp,leafEdge+side*hh.rebateDepth,y+dy,z,hh.screwDiameter,hh.screwDiameter,Math.min(hh.screwLength,s.leafWidth-hh.rebateDepth),'circle',true);
   add(hinge,id+'-screw-'+j,name+' fixing '+(j+1),'x',side,jambEdge-side*hh.rebateDepth,g.bottom+y+dy,g.leafZ+z,hh.screwDiameter,hh.screwDiameter,Math.min(hh.screwLength,hinge.size[0]-hh.rebateDepth),'circle',true);
  }
 }
 for(const [i,h] of Array.from(g.holes.entries()))add(leaf,'face-hole-'+i,h.name+' through bore','z',1,h.x,h.y,t/2,h.diameter,h.diameter,t,'circle');
 if(s.handleVisible)for(const sign of [-1,1] as const)for(const [i,dy] of Array.from([-ha.screwPitch/2,ha.screwPitch/2].entries()))add(leaf,'handle-'+sign+'-'+i,'Handle fixing '+(i+1)+(sign===1?' (front)':' (back)'),'z',sign,g.handleX,s.handleHeight+dy,sign*t/2,ha.screwDiameter,ha.screwDiameter,Math.min(ha.screwLength,t),'circle',true);
 const k=lockLayout(s);
 if(k){const l=k.l;
  add(leaf,'forend','Lock forend recess','x',side,latchEdge,k.centre,0,l.forendWidth,l.forendHeight,l.forendDepth);
  add(leaf,'mortice','Lock body mortice','x',side,latchEdge,k.centre,0,l.caseWidth+2*l.clearance,l.caseHeight+2*l.clearance,l.caseDepth+l.clearance);
  for(const [i,y] of Array.from([k.forendBottom+8,k.forendTop-8].entries()))add(leaf,'forend-screw-'+i,'Forend fixing '+(i+1),'x',side,latchEdge-side*l.forendDepth,y,0,4,4,Math.min(l.screwLength,s.leafWidth-l.forendDepth),'circle',true);
  add(latch,'strike','Strike plate recess','x',opp,g.latchJambX,g.bottom+k.centre,g.leafZ,l.strikeWidth,l.strikeHeight,l.strikeDepth);
  const receiver=(id:string,name:string,y:number,h:number)=>add(latch,id,name,'x',opp,g.latchJambX,g.bottom+y,g.leafZ,Math.min(l.strikeWidth-4,l.caseWidth+4),h,l.keepDepth);
  receiver('latch-keep','Latch receiver pocket',k.latchY,Math.min(18,l.caseHeight));
  if(l.kind!=='latch')receiver('bolt-keep','Deadbolt receiver pocket',k.deadboltY,16);
  for(const [i,y] of Array.from([k.strikeBottom+8,k.strikeTop-8].entries()))add(latch,'strike-screw-'+i,'Strike fixing '+(i+1),'x',opp,g.latchJambX+side*l.strikeDepth,g.bottom+y,g.leafZ,4,4,Math.min(l.screwLength,latch.size[0]-l.strikeDepth),'circle',true);
 }
 return [leaf,...frame];
}
export function doorCutFace(c:DoorCut){return c.axis==='x'?(c.sign===1?'Right edge':'Left edge'):(c.sign===1?'Front face':'Back face');}
export function doorCutPosition(p:DoorMachinedPart,c:DoorCut){const h=c.axis==='x'?2:0;return {across:c.centre[h]-p.centre[h]+p.size[h]/2,up:c.centre[1]-p.centre[1]+p.size[1]/2};}

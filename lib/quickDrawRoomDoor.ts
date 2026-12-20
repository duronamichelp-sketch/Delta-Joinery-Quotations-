import type {RoomObject,RoomLayout} from './quickDrawings';
import {hingeHardware,lockLayout,handleStyles,defaultHandle,type RoomLock,type RoomHandle,type RoomHingeHardware} from './quickDrawRoomDoorHardware';
export type ArchitraveSpec={left:number;right:number;head:number;depth:number;finish:string};
export type RoomDoorSpec={
 use:'internal'|'external';leafWidth:number;leafHeight:number;thickness:number;jamb:number;liningDepth:number;sideGap:number;headGap:number;bottomGap:number;threshold:number;
 stopWidth:number;stopDepth:number;architrave:number;architraveDepth:number;hinges:'left'|'right';swing:'in'|'out';angle:number;hingeCount:number;hingeOffset:number;hingeHeight:number;hingeWidth:number;hingeThickness:number;
 handleHeight:number;backset:number;spindleDiameter:number;lockDiameter:number;lockDrop:number;handleVisible:boolean;finish:string;frameFinish:string;
 jambLeft?:number;jambRight?:number;headLining?:number;frontArchitrave?:ArchitraveSpec;backArchitrave?:ArchitraveSpec;hingeHardware?:RoomHingeHardware;handleSpec?:RoomHandle;lockSpec?:RoomLock;xray?:boolean;
};
export function defaultRoomDoor(use:RoomDoorSpec['use']='internal'):RoomDoorSpec{
 const external=use==='external';
 return {use,leafWidth:external?914:826,leafHeight:2040,thickness:external?54:44,jamb:32,liningDepth:external?150:115,sideGap:3,headGap:3,bottomGap:external?4:8,threshold:external?20:0,stopWidth:12,stopDepth:20,architrave:60,architraveDepth:15,hinges:'left',swing:'in',angle:0,hingeCount:3,hingeOffset:180,hingeHeight:102,hingeWidth:31,hingeThickness:3,handleHeight:1000,backset:57,spindleDiameter:20,lockDiameter:0,lockDrop:72,handleVisible:true,finish:'#b99a72',frameFinish:'#e7e4dc'};
}
export type DoorBlock={name:string;x:number;y:number;z:number;width:number;height:number;depth:number;finish?:string};
export function roomDoorFrame(s:RoomDoorSpec){const fallback={left:s.architrave,right:s.architrave,head:s.architrave,depth:s.architraveDepth,finish:s.frameFinish};return {left:s.jambLeft??s.jamb,right:s.jambRight??s.jamb,head:s.headLining??s.jamb,front:s.frontArchitrave??fallback,back:s.backArchitrave??fallback};}
export function roomDoorSize(s:RoomDoorSpec){const f=roomDoorFrame(s);return {width:s.leafWidth+f.left+f.right+2*s.sideGap,height:s.leafHeight+s.headGap+f.head+s.bottomGap+s.threshold,depth:s.liningDepth};}
export function roomDoorGeometry(s:RoomDoorSpec){
 const {width:w,height:h}=roomDoorSize(s),{leafWidth:lw,leafHeight:lh,thickness:t,liningDepth:d,threshold:th,sideGap:gap,bottomGap:bg,stopWidth:sw,stopDepth:sd}=s;
 const f=roomDoorFrame(s),left=f.left,right=f.right,head=f.head,leafX=(left-right)/2;
 const side=s.hinges==='left'?1:-1,dir=s.swing==='in'?1:-1,bottom=th+bg,face=dir*d/2,leafZ=face-dir*t/2;
 const frame:DoorBlock[]=[];
 const add=(name:string,x:number,y:number,z:number,width:number,height:number,depth:number,finish=s.frameFinish)=>{if(Math.min(width,height,depth)>0)frame.push({name,x,y,z,width,height,depth,finish});};
 const opening=w-left-right;
 add('Left jamb',-w/2+left/2,h/2,0,left,h,d);add('Right jamb',w/2-right/2,h/2,0,right,h,d);
 add('Head lining',leafX,h-head/2,0,opening,head,d);add('Threshold',leafX,th/2,0,opening,th,d);
 const sz=face-dir*(t+sd/2);
 add('Left stop',-w/2+left+sw/2,(h-head+th)/2,sz,sw,h-head-th,sd);
 add('Right stop',w/2-right-sw/2,(h-head+th)/2,sz,sw,h-head-th,sd);
 add('Head stop',leafX,h-head-sw/2,sz,opening-2*sw,sw,sd);
 for(const sign of [-1,1]){
  const a=sign===1?f.front:f.back,z=sign*(d+a.depth)/2,label=sign===1?'Front':'Back';
  add(label+' Architrave left',-w/2-a.left/2,h/2,z,a.left,h,a.depth,a.finish);
  add(label+' Architrave right',w/2+a.right/2,h/2,z,a.right,h,a.depth,a.finish);
  add(label+' Architrave head',(a.right-a.left)/2,h+a.head/2,z,w+a.left+a.right,a.head,a.depth,a.finish);
 }
 const hingeLocalX=-side*lw/2,pivotX=leafX+hingeLocalX-side*gap/2,pivotZ=face+dir*hingeHardware(s).pinDiameter/2,rotation=-side*dir*s.angle*Math.PI/180,latchJambX=leafX+side*(lw/2+gap);
 const handleX=side*(lw/2-s.backset);
 const holes=[{name:'Handle spindle',x:handleX,y:s.handleHeight,diameter:s.spindleDiameter},...(s.lockDiameter>0?[{name:'Lock / cylinder',x:handleX,y:s.handleHeight-s.lockDrop,diameter:s.lockDiameter}]:[])].filter(h=>h.diameter>0);
 const hingeCentres=s.hingeHardware?.positions??Array.from({length:s.hingeCount},(_,i)=>s.hingeCount===1?lh/2:s.hingeOffset+i*(lh-2*s.hingeOffset)/(s.hingeCount-1));
 return {frame,side,dir,bottom,leafX,leafZ,pivotX,pivotZ,hingeLocalX,latchJambX,rotation,handleX,holes,hingeCentres,leafWidth:lw,leafHeight:lh,thickness:t};
}
export function roomDoorIssue(s:RoomDoorSpec):string|undefined{
 const nums=Object.values(s).filter(v=>typeof v==='number') as number[];
 if(!nums.every(Number.isFinite)||nums.some(n=>n<0))return 'All dimensions must be finite and non-negative.';
 if(s.leafWidth<300||s.leafWidth>1600||s.leafHeight<800||s.leafHeight>3000||s.thickness<20||s.thickness>100)return 'Door leaf dimensions are outside the supported full-size range.';
 const f=roomDoorFrame(s);if(![f.left,f.right,f.head,...[f.front,f.back].flatMap(a=>[a.left,a.right,a.head,a.depth])].every(n=>Number.isFinite(n)&&n>=0)||Math.min(f.left,f.right,f.head)<10||s.jamb<10||s.sideGap<.5||s.headGap<.5||s.liningDepth<s.thickness+s.stopDepth||s.liningDepth>500||s.stopWidth>Math.min(f.left,f.right,f.head)+s.sideGap||s.stopWidth<=s.sideGap||s.stopDepth<=0)return 'Check lining depth, clearances and stop size. The stop must overlap the leaf and fit behind it.';
 if(s.angle>90||!['left','right'].includes(s.hinges)||!['in','out'].includes(s.swing)||!['internal','external'].includes(s.use))return 'Invalid swing settings.';
 if(!Number.isInteger(s.hingeCount)||s.hingeCount<2||s.hingeCount>5||s.hingeHeight<20||s.hingeWidth<5||s.hingeWidth>s.thickness||s.hingeThickness<=0||s.hingeThickness>s.sideGap||s.hingeOffset<s.hingeHeight/2||s.leafHeight-2*s.hingeOffset<(s.hingeCount-1)*s.hingeHeight)return 'Hinges must fit the leaf and be spaced without overlap.';
 const g=roomDoorGeometry(s),hh=hingeHardware(s),ha=s.handleSpec??defaultHandle;
 const validColor=(v:string)=>/^#[0-9a-f]{6}$/i.test(v);
 if(![hh.pinDiameter,hh.screwCount,hh.screwDiameter,hh.screwLength,hh.rebateDepth,hh.screwFromEdge,hh.screwInset].every(n=>Number.isFinite(n)&&n>0)||!Number.isInteger(hh.screwCount)||hh.screwCount<2||hh.screwCount>6||hh.pinDiameter>30||hh.rebateDepth>Math.min(s.thickness/2,(s.hinges==='left'?f.left:f.right)-1)||hh.screwFromEdge<hh.screwDiameter/2||hh.screwFromEdge>s.hingeWidth-hh.screwDiameter/2||hh.screwInset<hh.screwDiameter/2||hh.screwInset>=s.hingeHeight/2||!validColor(hh.finish))return 'Check hinge pin, rebate and fixing dimensions.';
 if(g.hingeCentres.length!==s.hingeCount||g.hingeCentres.some((n,i)=>!Number.isFinite(n)||n<s.hingeHeight/2||n>s.leafHeight-s.hingeHeight/2||(i>0&&n-g.hingeCentres[i-1]<s.hingeHeight)))return 'Individual hinge centres must be ascending and clear each other and the door ends.';
 if(!handleStyles.some(x=>x.id===ha.style)||![ha.length,ha.projection,ha.roseWidth,ha.grip,ha.screwPitch,ha.screwDiameter,ha.screwLength].every(n=>Number.isFinite(n)&&n>0)||ha.length>400||ha.projection>150||ha.roseWidth>120||ha.screwPitch>=ha.roseWidth||!validColor(ha.finish))return 'Check the handle size and mounting pattern.';
 if(!validColor(f.front.finish)||!validColor(f.back.finish))return 'Choose valid architrave colours.';
 const k=lockLayout(s);
 if(k){const l=k.l;
  if(![l.caseDepth,l.caseHeight,l.caseWidth,l.spindleFromTop,l.forendHeight,l.forendWidth,l.forendDepth,l.clearance,l.strikeHeight,l.strikeWidth,l.strikeDepth,l.keepDepth,l.boltThrow,l.screwLength].every(n=>Number.isFinite(n)&&n>=0)||l.caseDepth<=s.backset+s.spindleDiameter/2||l.caseDepth>=s.leafWidth/2||l.caseWidth+2*l.clearance>=s.thickness||l.caseHeight<15||l.forendHeight<l.caseHeight||l.forendWidth>s.thickness||l.forendWidth<l.caseWidth||l.forendDepth<=0||l.forendDepth>=l.caseDepth||k.forendBottom<0||k.forendTop>s.leafHeight||k.bottom<0||k.top>s.leafHeight||l.strikeWidth>s.liningDepth||l.keepDepth>Math.min(f.left,f.right)||l.strikeDepth<=0||l.strikeHeight<20||l.boltThrow<0||l.boltThrow>s.sideGap+l.keepDepth||l.screwLength<=0)return 'Lock case, forend or keep does not fit the door/frame. Check your measured dimensions.';
  if(s.handleHeight-s.spindleDiameter/2<k.bottom-l.clearance||s.handleHeight+s.spindleDiameter/2>k.top+l.clearance||k.forendBottom>k.bottom-l.clearance||k.forendTop<k.top+l.clearance)return 'The spindle and mortice clearance must fit within the case and forend.';
  if(l.kind!=='latch'&&(k.deadboltY-s.lockDiameter/2<k.bottom-l.clearance||k.deadboltY+s.lockDiameter/2>k.top+l.clearance||s.lockDiameter<=0))return 'The lower lock hole must align inside the lock case.';
 }
 if(s.spindleDiameter<=0||s.backset<=0||s.backset>=s.leafWidth||s.handleHeight<=0||s.handleHeight>=s.leafHeight)return 'Handle spindle must be within the door.';
 for(const h of g.holes){const r=h.diameter/2;if(Math.abs(h.x)+r>=s.leafWidth/2||h.y-r<=0||h.y+r>=s.leafHeight)return h.name+' hole does not fit the door.';}
 if(g.holes.length===2&&s.lockDrop<=(s.spindleDiameter+s.lockDiameter)/2)return 'Spindle and lock holes overlap.';
 if(!/^#[0-9a-f]{6}$/i.test(s.finish)||!/^#[0-9a-f]{6}$/i.test(s.frameFinish))return 'Choose valid finishes.';
 return undefined;
}
export function roomDoorObject(id:string,spec:RoomDoorSpec,pose:{x:number;z:number;elevation:number;angle:number}):RoomObject{
 return {id,kind:'door',...pose,...roomDoorSize(spec),label:spec.use==='internal'?'Internal room door':'External entrance door',roomDoor:{...spec}};
}
export function updateRoomDoor(room:RoomLayout,id:string,spec:RoomDoorSpec):{room?:RoomLayout;error?:string}{
 const error=roomDoorIssue(spec);if(error)return {error};
 const existing=room.objects?.find(o=>o.id===id);if(!existing)return {error:'Select a room door.'};
 const next={...existing,...roomDoorSize(spec),roomDoor:{...spec},label:spec.use==='internal'?'Internal room door':'External entrance door'};
 const wall=room.walls.find(w=>w.id===next.wallId);
 if(wall&&(wall.curveSweep||next.offset===undefined||next.offset-next.width/2<0||next.offset+next.width/2>wall.length||next.elevation<(wall.elevation??0)||next.elevation+next.height>(wall.elevation??0)+wall.height))return {error:'The frame does not fit the selected wall opening. Move or detach it first.'};
 return {room:{...room,visible:true,objects:room.objects?.map(o=>o.id===id?next:o)}};
}
/** Position of leaf-local X/Z in the frame coordinates, including its out-of-plane opening. */
export function roomDoorSwingPoint(s:RoomDoorSpec,x:number,z:number):[number,number]{
 const g=roomDoorGeometry(s),dx=g.leafX+x-g.pivotX,dz=z+g.leafZ-g.pivotZ,c=Math.cos(g.rotation),sin=Math.sin(g.rotation);
 return [g.pivotX+dx*c+dz*sin,g.pivotZ-dx*sin+dz*c];
}
export function roomDoorPlan(s:RoomDoorSpec):[number,number][]{
 return ([[-s.leafWidth/2,-s.thickness/2],[s.leafWidth/2,-s.thickness/2],[s.leafWidth/2,s.thickness/2],[-s.leafWidth/2,s.thickness/2]] as [number,number][]).map(([x,z])=>roomDoorSwingPoint(s,x,z));
}

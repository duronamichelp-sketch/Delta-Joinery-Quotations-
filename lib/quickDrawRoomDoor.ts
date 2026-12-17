import type {RoomObject,RoomLayout} from './quickDrawings';
export type RoomDoorSpec={
 use:'internal'|'external';leafWidth:number;leafHeight:number;thickness:number;jamb:number;liningDepth:number;sideGap:number;headGap:number;bottomGap:number;threshold:number;
 stopWidth:number;stopDepth:number;architrave:number;architraveDepth:number;hinges:'left'|'right';swing:'in'|'out';angle:number;hingeCount:number;hingeOffset:number;hingeHeight:number;hingeWidth:number;hingeThickness:number;
 handleHeight:number;backset:number;spindleDiameter:number;lockDiameter:number;lockDrop:number;handleVisible:boolean;finish:string;frameFinish:string;
};
export function defaultRoomDoor(use:RoomDoorSpec['use']='internal'):RoomDoorSpec{
 const external=use==='external';
 return {use,leafWidth:external?914:826,leafHeight:2040,thickness:external?54:44,jamb:32,liningDepth:external?150:115,sideGap:3,headGap:3,bottomGap:external?4:8,threshold:external?20:0,stopWidth:12,stopDepth:20,architrave:60,architraveDepth:15,hinges:'left',swing:'in',angle:0,hingeCount:3,hingeOffset:180,hingeHeight:102,hingeWidth:30,hingeThickness:3,handleHeight:1000,backset:57,spindleDiameter:20,lockDiameter:0,lockDrop:72,handleVisible:true,finish:'#b99a72',frameFinish:'#e7e4dc'};
}
export type DoorBlock={name:string;x:number;y:number;z:number;width:number;height:number;depth:number};
export function roomDoorSize(s:RoomDoorSpec){return {width:s.leafWidth+2*(s.jamb+s.sideGap),height:s.leafHeight+s.headGap+s.jamb+s.bottomGap+s.threshold,depth:s.liningDepth};}
export function roomDoorGeometry(s:RoomDoorSpec){
 const {width:w,height:h}=roomDoorSize(s),{leafWidth:lw,leafHeight:lh,thickness:t,jamb:j,liningDepth:d,threshold:th,sideGap:gap,bottomGap:bg,headGap:hg,stopWidth:sw,stopDepth:sd,architrave:a,architraveDepth:ad}=s;
 const side=s.hinges==='left'?1:-1,dir=s.swing==='in'?1:-1,bottom=th+bg,face=dir*d/2,leafZ=face-dir*t/2;
 const frame:DoorBlock[]=[];
 const add=(name:string,x:number,y:number,z:number,width:number,height:number,depth:number)=>{if(Math.min(width,height,depth)>0)frame.push({name,x,y,z,width,height,depth});};
 add('Left jamb',-w/2+j/2,h/2,0,j,h,d);add('Right jamb',w/2-j/2,h/2,0,j,h,d);
 add('Head lining',0,h-j/2,0,w-2*j,j,d);add('Threshold',0,th/2,0,w-2*j,th,d);
 // Stops sit behind the closing face; the leaf opens away from them.
 const sz=face-dir*(t+sd/2);
 add('Left stop',-w/2+j+sw/2,(h-j+th)/2,sz,sw,h-j-th,sd);
 add('Right stop',w/2-j-sw/2,(h-j+th)/2,sz,sw,h-j-th,sd);
 add('Head stop',0,h-j-sw/2,sz,w-2*j-2*sw,sw,sd);
 for(const sign of [-1,1]){
  const z=sign*(d+ad)/2;
  add('Architrave left',-w/2-a/2,h/2,z,a,h,ad);add('Architrave right',w/2+a/2,h/2,z,a,h,ad);
  add('Architrave head',0,h+a/2,z,w+2*a,a,ad);
 }
 const pivotX=-side*lw/2,pivotZ=face,rotation=-side*dir*s.angle*Math.PI/180;
 const handleX=side*(lw/2-s.backset);
 const holes=[{name:'Handle spindle',x:handleX,y:s.handleHeight,diameter:s.spindleDiameter},...(s.lockDiameter>0?[{name:'Lock / cylinder',x:handleX,y:s.handleHeight-s.lockDrop,diameter:s.lockDiameter}]:[])].filter(h=>h.diameter>0);
 const hingeCentres=Array.from({length:s.hingeCount},(_,i)=>s.hingeCount===1?lh/2:s.hingeOffset+i*(lh-2*s.hingeOffset)/(s.hingeCount-1));
 return {frame,side,dir,bottom,leafZ,pivotX,pivotZ,rotation,handleX,holes,hingeCentres,leafWidth:lw,leafHeight:lh,thickness:t};
}
export function roomDoorIssue(s:RoomDoorSpec):string|undefined{
 const nums=Object.values(s).filter(v=>typeof v==='number') as number[];
 if(!nums.every(Number.isFinite)||nums.some(n=>n<0))return 'All dimensions must be finite and non-negative.';
 if(s.leafWidth<300||s.leafWidth>1600||s.leafHeight<800||s.leafHeight>3000||s.thickness<20||s.thickness>100)return 'Door leaf dimensions are outside the supported full-size range.';
 if(s.jamb<10||s.sideGap<.5||s.headGap<.5||s.liningDepth<s.thickness+s.stopDepth||s.liningDepth>500||s.stopWidth>s.jamb+s.sideGap||s.stopWidth<=s.sideGap||s.stopDepth<=0)return 'Check lining depth, clearances and stop size. The stop must overlap the leaf and fit behind it.';
 if(s.angle>90||!['left','right'].includes(s.hinges)||!['in','out'].includes(s.swing)||!['internal','external'].includes(s.use))return 'Invalid swing settings.';
 if(!Number.isInteger(s.hingeCount)||s.hingeCount<2||s.hingeCount>5||s.hingeHeight<20||s.hingeWidth<5||s.hingeWidth>s.thickness||s.hingeThickness<=0||s.hingeThickness>s.sideGap||s.hingeOffset<s.hingeHeight/2||s.leafHeight-2*s.hingeOffset<(s.hingeCount-1)*s.hingeHeight)return 'Hinges must fit the leaf and be spaced without overlap.';
 const g=roomDoorGeometry(s);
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
 if(wall&&(next.offset===undefined||next.offset-next.width/2<0||next.offset+next.width/2>wall.length||next.elevation<(wall.elevation??0)||next.elevation+next.height>(wall.elevation??0)+wall.height))return {error:'The frame does not fit the selected wall opening. Move or detach it first.'};
 return {room:{...room,visible:true,objects:room.objects?.map(o=>o.id===id?next:o)}};
}
/** Position of leaf-local X/Z in the frame coordinates, including its out-of-plane opening. */
export function roomDoorSwingPoint(s:RoomDoorSpec,x:number,z:number):[number,number]{
 const g=roomDoorGeometry(s),dx=x-g.pivotX,dz=z+g.leafZ-g.pivotZ,c=Math.cos(g.rotation),sin=Math.sin(g.rotation);
 return [g.pivotX+dx*c+dz*sin,g.pivotZ-dx*sin+dz*c];
}
export function roomDoorPlan(s:RoomDoorSpec):[number,number][]{
 return ([[-s.leafWidth/2,-s.thickness/2],[s.leafWidth/2,-s.thickness/2],[s.leafWidth/2,s.thickness/2],[-s.leafWidth/2,s.thickness/2]] as [number,number][]).map(([x,z])=>roomDoorSwingPoint(s,x,z));
}

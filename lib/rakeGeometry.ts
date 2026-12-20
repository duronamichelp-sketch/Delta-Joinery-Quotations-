/** Cabinet coordinates in mm, x from left, y from carcass base, z from front. */
export type RakePoint=[number,number];
export type RakeBoard={key:string;label:string;outline:RakePoint[];z:number;depth:number;blankLength:number;blankWidth:number;thickness:number;note:string};
type Size={width:number;height:number;depth:number;thickness:number;backThickness:number;shelfDepth:number;leftHeight:number;rightHeight:number;shelfLevels:number[]};
export function rakeMetrics(w:number,left:number,right:number,t:number){
 const slope=(right-left)/w,angle=Math.atan(slope),factor=Math.hypot(1,slope),vertical=t*factor;
 return {slope,angle:angle*180/Math.PI,factor,vertical,at:(x:number)=>left+slope*x};
}
export function rakedBoards(s:Size):RakeBoard[]{
 const {width:w,depth:d,thickness:t,leftHeight:l,rightHeight:r,backThickness:bt}=s;
 const m=rakeMetrics(w,l,r,t),a=m.at(t),b=m.at(w-t),inside=w-2*t;
 const round=(n:number)=>Math.round(n*20)/20;
 const board=(key:string,label:string,outline:RakePoint[],z:number,depth:number,blankLength:number,blankWidth:number,thickness:number,note:string):RakeBoard=>({key,label,outline,z,depth,blankLength:round(blankLength),blankWidth:round(blankWidth),thickness,note});
 const rect=(x:number,y:number,width:number,height:number):RakePoint[]=>[[x,y],[x+width,y],[x+width,y+height],[x,y+height]];
 return [
 board('left','Left gable',[[0,0],[t,0],[t,a],[0,l]],0,d,Math.max(l,a),d,t,'Bevel top '+round(m.angle)+'°; heights '+round(l)+' / '+round(a)),
 board('right','Right gable',[[w-t,0],[w,0],[w,r],[w-t,b]],0,d,Math.max(r,b),d,t,'Bevel top '+round(m.angle)+'°; heights '+round(b)+' / '+round(r)),
 board('top','Sloping top',[[t,a-m.vertical],[w-t,b-m.vertical],[w-t,b],[t,a]],0,d,inside*m.factor+Math.abs(t*m.slope),d,t,'Slope '+round(m.angle)+'°; bevel both ends; finished top face '+round(inside*m.factor)+' mm'),
 board('base','Bottom panel',rect(t,0,inside,t),0,d,inside,d,t,'Between gables'),
 board('back','Sloping inset back',[[t,t],[w-t,t],[w-t,b-m.vertical],[t,a-m.vertical]],d-bt,bt,Math.max(a,b)-m.vertical-t,inside,bt,'Sloped upper edge; left '+round(a-m.vertical-t)+' / right '+round(b-m.vertical-t)+' mm'),
 ...s.shelfLevels.map((level,i)=>board('shelf-'+i,'Shelf '+(i+1),rect(t,s.height-level-t,inside,t),d-bt-s.shelfDepth,s.shelfDepth,inside,s.shelfDepth,t,'5 mm nominal front recess'))
 ];
}
/** True angled top edge of each overlay leaf. Clearance is perpendicular to slope. */
export function rakeDoorHeights(s:Size,x:number,w:number,bottom:number,gap:number):[number,number]{
 const m=rakeMetrics(s.width,s.leftHeight,s.rightHeight,s.thickness);
 return [m.at(x)-gap/2*m.factor-bottom,m.at(x+w)-gap/2*m.factor-bottom];
}

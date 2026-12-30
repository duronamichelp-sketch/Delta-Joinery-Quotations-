import type {MovingPart} from './quickDrawMotion';
import type {UnitDimensions} from './quickDrawings';
export type FurnitureDoorMode='swing'|'slide'|'fold'|'pocket'|'lift';
export type FurnitureDoorStyle='flat'|'glass'|'fluted'|'curved';
export type FurnitureDoorPreview={mode:FurnitureDoorMode;style:FurnitureDoorStyle;open:number;curveRadius?:number};
export type FurnitureDoorLeaf={x:number;y:number;z:number;rx:number;ry:number;left:number;bottom:number;width:number;height:number};
export function furnitureDoorLeaves(size:UnitDimensions,part:MovingPart,index:number,count:number,preview:FurnitureDoorPreview):FurnitureDoorLeaf[]{
 const t=size.thickness,w=part.width,h=part.height,progress=Math.max(0,Math.min(1,preview.open/100)),right=part.hingeSide==='right',dir=right?-1:1,edge=part.x+(right?w:0),angle=progress*Math.PI/2;
 const leaf=(x:number,y:number,z:number,rx=0,ry=0,left=0,bottom=0,width=w):FurnitureDoorLeaf=>({x,y,z,rx,ry,left,bottom,width,height:h});
 switch(preview.mode){
  case 'slide':return [leaf(part.x+(count===2?(index===0?1:-1):dir)*w*progress,part.y,part.frontZ-t-(index%2)*(t+3))];
  case 'lift':return [leaf(part.x,part.y+h,part.frontZ,angle,0,0,-h)];
  case 'fold':{
   const half=(w-2)/2,offset=right?-half:0;
   return [leaf(edge,part.y,part.frontZ,0,dir*angle,offset,0,half),leaf(edge+dir*(half+2)*Math.cos(angle),part.y,part.frontZ-(half+2)*Math.sin(angle),0,-dir*angle,offset,0,half)];
  }
  case 'pocket':{
   const a=Math.min(1,progress*2)*Math.PI/2,travel=Math.max(0,progress*2-1)*Math.max(0,Math.min(size.depth-t*2,w));
   return [leaf(edge+dir*t*Math.sin(a),part.y,part.frontZ+travel,0,dir*a,right?-w:0)];
  }
  default:return [leaf(edge,part.y,part.frontZ,0,dir*angle,right?-w:0)];
 }
}

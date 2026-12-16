import {Vector3,MathUtils} from 'three';

export type WorkspaceCameraAngle='isometric'|'front'|'side'|'top'|'bottom';
export type ReportAngle='current'|'front-left'|'front-right'|'rear'|'top'|'front'|'side'|'bottom';

// Camera vectors describe where the camera sits, relative to the same scene
// centre. -Z is the front of the constructed furniture; Y is vertical.
export function workspaceCameraDirection(angle:WorkspaceCameraAngle):Vector3{
 switch(angle){
  case 'front':return new Vector3(0,0,-1);
  case 'side':return new Vector3(1,0,0);
  // A tiny frontward component keeps the up vector well-defined at the poles.
  case 'top':return new Vector3(0,1,-.005).normalize();
  case 'bottom':return new Vector3(0,-1,-.005).normalize();
  default:return new Vector3(.82,.64,-1).normalize();
 }
}
export function reportCameraDirection(angle:Exclude<ReportAngle,'current'>):Vector3{
 switch(angle){
  case 'front-left':return new Vector3(-.85,.65,-1).normalize();
  case 'front-right':return new Vector3(.85,.65,-1).normalize();
  case 'rear':return new Vector3(.8,.6,1).normalize();
  default:return workspaceCameraDirection(angle);
 }
}
// Fit the actual projected 3D bounds to the perspective camera. This accounts
// for the viewport aspect ratio and every corner (including its depth).
export function fitCameraDistance(size:Vector3,direction:Vector3,fov:number,aspect:number):number{
 const axis=direction.clone().normalize();
 const right=new Vector3(0,1,0).cross(axis).normalize();
 const up=axis.clone().cross(right).normalize();
 const tanV=Math.tan(MathUtils.degToRad(fov/2)),tanH=tanV*Math.max(.01,aspect);
 let distance=500;
 for(const x of [-size.x/2,size.x/2])for(const y of [-size.y/2,size.y/2])for(const z of [-size.z/2,size.z/2]){
  const corner=new Vector3(x,y,z);
  const projected=Math.max(Math.abs(corner.dot(right))/tanH,Math.abs(corner.dot(up))/tanV);
  distance=Math.max(distance,corner.dot(axis)+projected*1.14+20);
 }
 return distance;
}


export type ReportOrbit={yaw:number;pitch:number;zoom:number;panX?:number;panY?:number};
export const defaultReportOrbit:ReportOrbit={yaw:0,pitch:0,zoom:1,panX:0,panY:0};
/** Camera-relative orbit in radians. Guard the poles and keep finite bounds. */
export function orbitReportDirection(base:Vector3,orbit:ReportOrbit):Vector3{
 const direction=base.clone().normalize();
 const theta=Math.atan2(direction.x,direction.z)+(Number.isFinite(orbit.yaw)?orbit.yaw:0);
 const phi=MathUtils.clamp(Math.acos(MathUtils.clamp(direction.y,-1,1))+(Number.isFinite(orbit.pitch)?orbit.pitch:0),.005,Math.PI-.005);
 return new Vector3(Math.sin(phi)*Math.sin(theta),Math.cos(phi),Math.sin(phi)*Math.cos(theta)).normalize();
}
/** Convert a pointer in an object-fit:contain image to normalized image UV.
 * Reject the letterbox margins rather than selecting geometry outside the view. */
export function reportImagePoint(x:number,y:number,width:number,height:number,imageWidth:number,imageHeight:number){
 if(Math.min(width,height,imageWidth,imageHeight)<=0)return null;
 const scale=Math.min(width/imageWidth,height/imageHeight);
 const w=imageWidth*scale,h=imageHeight*scale,left=(width-w)/2,top=(height-h)/2;
 const u=(x-left)/w,v=(y-top)/h;
 return u>=0&&u<=1&&v>=0&&v<=1?{u,v,width:w,height:h}:null;
}


/** Shift camera and target together in the camera's screen plane, in fitted-frame units. */
export function reportPanOffset(direction:Vector3,distance:number,fov:number,aspect:number,orbit:ReportOrbit):Vector3{
 const right=new Vector3(0,1,0).cross(direction).normalize();
 const up=direction.clone().cross(right).normalize();
 const height=2*distance*Math.tan(MathUtils.degToRad(fov/2));
 return right.multiplyScalar((orbit.panX??0)*height*aspect).addScaledVector(up,(orbit.panY??0)*height);
}

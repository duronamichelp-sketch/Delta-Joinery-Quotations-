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

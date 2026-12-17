import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {roomDoorGeometry,type RoomDoorSpec} from '../../../lib/quickDrawRoomDoor';
import {hingeHardware,lockLayout} from '../../../lib/quickDrawRoomDoorHardware';
/** Extrude a stepped profile through the thickness, leaving the central edge mortice and shallow forend rebate. */
export function roomDoorLeafGeometry(s:RoomDoorSpec){
 const g=roomDoorGeometry(s),k=lockLayout(s),w=s.leafWidth,h=s.leafHeight,t=s.thickness,side=g.side;
 const forend=k?Math.min(t,k.l.forendWidth):0,core=k?Math.min(forend,k.l.caseWidth+2*k.l.clearance):0;
 const hh=hingeHardware(s),hingeBoundary=g.dir*(t/2-s.hingeWidth);
 const levels=Array.from(new Set([-t/2,-forend/2,-core/2,core/2,forend/2,t/2,hingeBoundary])).sort((a,b)=>a-b);
 const meshes:THREE.BufferGeometry[]=[];
 for(let i=1;i<levels.length;i++){
  const z0=levels[i-1],z1=levels[i],depth=z1-z0;if(depth<.0001)continue;
  const mid=(z0+z1)/2,rebate=k&&Math.abs(mid)<forend/2+1e-6&&forend>0,mortice=k&&Math.abs(mid)<core/2+1e-6&&core>0;
  const r=k?.l.forendDepth??0,c=k?(k.l.caseDepth+k.l.clearance):0,b=k?Math.max(0,k.bottom-k.l.clearance):0,top=k?Math.min(h,k.top+k.l.clearance):h;
  const path:[number,number][]=[[-w/2,0],[w/2,0]];
  if(k&&rebate){path.push([w/2,k.forendBottom],[w/2-r,k.forendBottom]);if(mortice){path.push([w/2-r,b],[w/2-c,b],[w/2-c,top],[w/2-r,top]);}path.push([w/2-r,k.forendTop],[w/2,k.forendTop]);}
  path.push([w/2,h],[-w/2,h]);
  if(g.dir*mid>=g.dir*hingeBoundary){for(const y of g.hingeCentres.slice().reverse()){const high=y+s.hingeHeight/2,low=y-s.hingeHeight/2;path.push([-w/2,high],[-w/2+hh.rebateDepth,high],[-w/2+hh.rebateDepth,low],[-w/2,low]);}}
  const shape=new THREE.Shape();path.forEach(([x,y],j)=>j?shape.lineTo(side*x,y):shape.moveTo(side*x,y));shape.closePath();
  for(const hole of g.holes){
   // The central mortice is already empty where the spindle passes through it.
   if(mortice&&hole.y-hole.diameter/2>=b&&hole.y+hole.diameter/2<=top&&side*hole.x-hole.diameter/2>=w/2-c)continue;
   const circle=new THREE.Path();circle.absarc(hole.x,hole.y,hole.diameter/2,0,Math.PI*2,true);shape.holes.push(circle);
  }
  const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:24});geo.translate(0,0,z0);geo.clearGroups();meshes.push(geo);
 }
 const result=mergeGeometries(meshes,false);meshes.forEach(m=>m.dispose());if(!result)throw Error('Could not construct door leaf.');return result;
}

// User-supplied Blum CAD assembly. Export ID, not a confirmed ordering article number.
export const blumHingeCad={
 id:'blum-cad40172150',label:'Blum hinge — CAD 40172150',
 url:'/hardware/blum/cad40172150.glb',source:'cad40172150_hinge_1_cad_bau_$sall_$acaddae_$v1.dae',
 width:36.983,height:57,depth:78.2,triangles:7052,instances:7,
 // Native CAD orientation: Y up. The cup flange spans source Z=35..38.2 mm.
 // Z=38.2 is its underside, not Z=35. The bowl and screws enter the door.
 // These mesh-derived anchors are visual only, not installation specifications.
 cupAnchor:[-6.5,0,38.2] as const,
 cupClearance:.25,
 fixedAnchor:[-13.491,0,22.495] as const,
 cupComponents:['bau0016620249-1','bau0059100308-1','bau0059100308-2'] as const,
 fixedComponents:['bau0022543710-1'] as const,
 linkComponents:['bau0016620276-1','bau0016620337-1','bau0016768053-1'] as const,
} as const;

export const blumRunnerNegative={
 "id": "blum-cad44449735",
 "label": "Blum drawer runner — CAD 44449735",
 "source": "cad44449735_runner_1_cad_bau_$sall_$acaddae_$v1.dae",
 "url": "/hardware/blum/cad44449735.glb",
 "width": 67.275,
 "height": 51.025,
 "depth": 250.495,
 "boundsMin": [
  -67.275,
  -38.1,
  -215.495
 ],
 "boundsMax": [
  0,
  12.925,
  35
 ],
 "instances": 2,
 "triangles": 3464,
 "meshCount": 2
} as const;

export const blumRunnerPositive={
 "id": "blum-cad44182964",
 "label": "Blum drawer runner — CAD 44182964",
 "source": "cad44182964_runner_1_cad_bau_$sall_$acaddae_$v1.dae",
 "url": "/hardware/blum/cad44182964.glb",
 "width": 67.275,
 "height": 51.025,
 "depth": 250.495,
 "boundsMin": [
  0,
  -38.1,
  -215.495
 ],
 "boundsMax": [
  67.275,
  12.925,
  35
 ],
 "instances": 2,
 "triangles": 3508,
 "meshCount": 2
} as const;

export const blumDrawerLock={
 "id": "blum-cad43107713",
 "label": "Blum locking device — CAD 43107713",
 "source": "cad43107713_lockdev_1_cad_bau_$sall_$acaddae_$v1.dae",
 "url": "/hardware/blum/cad43107713.glb",
 "width": 80.539,
 "height": 15.355,
 "depth": 88.497,
 "boundsMin": [
  -101.539,
  -24.93,
  -51.497
 ],
 "boundsMax": [
  -21,
  -9.575,
  37
 ],
 "instances": 1,
 "triangles": 748,
 "meshCount": 1
} as const;

// The two supplied runner exports have mirrored source X coordinates.
export const blumRunnerPair={id:'blum-cad-runner-pair',label:'Blum runner pair — CAD 44449735 / 44182964',width:Math.max(blumRunnerNegative.width,blumRunnerPositive.width),height:Math.max(blumRunnerNegative.height,blumRunnerPositive.height),depth:Math.max(blumRunnerNegative.depth,blumRunnerPositive.depth)} as const;
export const blumHardwareCatalogue=[blumHingeCad,blumRunnerNegative,blumRunnerPositive,blumDrawerLock] as const;
export function runnerCadFits(width:number,height:number,depth:number){return width>=2*blumRunnerPair.width&&height>=blumRunnerPair.height&&depth>=blumRunnerPair.depth;}

// Pure, millimetre-space preview geometry. The real cup follows the door;
// the fixed arm is flush with the inside gable. No disconnected CAD links
// are independently interpolated. The bridge is a schematic, not Blum
// kinematics, and is never part of machining output.
export function blumHingePreviewGeometry({width,thickness,pivotX,cupX,leafX,frontZ,angle,right}:{width:number;thickness:number;pivotX:number;cupX:number;leafX:number;frontZ:number;angle:number;right:boolean}){
 const hand=right?-1:1,theta=hand*angle*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta);
 const local=[cupX,blumHingeCad.cupClearance] as const;
 const cup:[number,number]=[leafX+local[0]*c+local[1]*s,frontZ-local[0]*s+local[1]*c];
 const mount:[number,number]=[right?width-thickness-.25:thickness+.25,frontZ+12];
 // A pin lies on the exposed cup face (source flange projects 3.2 mm).
 // Place the connected bridge outside the door, not inside its material.
 const cupPin:[number,number]=[cup[0]+s*4,cup[1]+c*4];
 const fixedPin:[number,number]=[mount[0]+hand*5.5,mount[1]+4];
 return {cup,mount,cupPin,fixedPin,hand,local,span:Math.hypot(cupPin[0]-fixedPin[0],cupPin[1]-fixedPin[1])};
}

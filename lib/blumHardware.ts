// User-supplied Blum CAD assembly. Export ID, not a confirmed ordering article number.
export const blumHingeCad={
 id:'blum-cad40172150',label:'Blum hinge — CAD 40172150',
 url:'/hardware/blum/cad40172150.glb',source:'cad40172150_hinge_1_cad_bau_$sall_$acaddae_$v1.dae',
 width:36.983,height:57,depth:78.2,triangles:7052,instances:7,
 // Native CAD orientation: Y up. Cup mounting plane inferred from the source mesh.
 // Visual only; not a verified installation coordinate or drilling schedule.
 cupAnchor:[-6.5,0,35] as const,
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

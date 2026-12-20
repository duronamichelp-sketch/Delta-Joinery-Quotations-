import {strict as assert} from 'node:assert';
import {constructionComponents,defaultUnderstairs,defaultStairs,constructionHasSpecial} from './cabtrixStairs';
import {unitDimensions,floorPlan,doorFronts,drawingCutParts,panelProfile,wallView} from './quickDrawings';
import {movingParts,doorMotion} from './quickDrawMotion';
import {rakedBoards,rakeMetrics} from './rakeGeometry';
let n=0,id=()=>String(++n);
for(const highSide of ['left','right'] as const){
 const p={...defaultUnderstairs,highSide};
 const result=constructionComponents({kind:'under-stairs',values:p},id);
 assert.equal(result.units.length,5);
 let last=0;
 for(const u of result.units){
  const s=unitDimensions(u)!;assert.ok(s.raked);assert.ok(Math.abs(s.leftHeight-s.rightHeight)>0);
  assert.equal(u.placement?.x,last);last+=s.width;
  assert.ok(rakedBoards(s).every(b=>b.outline.every(([x,y])=>x>=0&&y>=0&&y<=rakeMetrics(s.width,s.leftHeight,s.rightHeight,s.thickness).at(x)+1e-6)));
  assert.ok(doorFronts(s)[0].rakeHeights);assert.ok(movingParts(u,s)[0].rakeHeights);
  assert.ok(doorMotion(u,movingParts(u,s)[0]).positions.length>=2);
  assert.ok(drawingCutParts(u,s).some(p=>p.name==='Sloping top'));
 }
 assert.equal(last,p.width);
 const design={...result.units[0],adjacentUnits:result.units.slice(1)};
 assert.equal(floorPlan(design)?.collisions.length,0);assert.ok(wallView(design,'front',true)?.faces.length);assert.ok(wallView(design,'isometric',true)?.faces.length);assert.ok(constructionHasSpecial(design));
}
const low=constructionComponents({kind:'under-stairs',values:{...defaultUnderstairs,low:0}},id);assert.ok(low.units[0].placement!.x>0);
for(const direction of ['left','right'] as const){
 const r=constructionComponents({kind:'stairs',values:{...defaultStairs,direction}},id);
 assert.equal(r.units.length,defaultStairs.steps*2+1);
 assert.ok(r.units.every(u=>unitDimensions(u)));
 const prof=r.units.filter(u=>u.profileOutline);
 assert.equal(prof.length,2);assert.equal(panelProfile(prof[0],unitDimensions(prof[0])!)?.points.length,4);
 assert.equal(floorPlan({...r.units[0],adjacentUnits:r.units.slice(1)})?.collisions.length,0);
}
console.log('PASS: mirrored sloped cabinets, true board and door profiles, full-width division, usable low-end wedge, stairs components, collision grouping, elevation views');

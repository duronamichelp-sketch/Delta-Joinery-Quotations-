import {floorPlan,placeUnit,unitDimensions,type ReferenceDesign} from './quickDrawings';
export type RepeatAxis='x'|'y'|'z';
export function portableFurnitureComponent(unit:ReferenceDesign):ReferenceDesign|null{
 if(unit.constructionKind||unit.freeBuildAsset||!unitDimensions(unit))return null;
 const {adjacentUnits,room,measurements,placement,turn,cornerClearance,assemblyGroup,cuttingSetup,workspaceEmpty,workspaceCategory,constructionSpec,...component}=unit;
 const copy=JSON.parse(JSON.stringify(component)) as ReferenceDesign;
 if(copy.panelMachining)for(const key of Object.keys(copy.panelMachining))if(/^corner-filler(?:-fixing-return)?:/.test(key))delete copy.panelMachining[key];
 return {...copy,id:'',name:'',locked:false};
}
export function repeatFurniture(design:ReferenceDesign,index:number,count:number,step:number,axis:RepeatAxis,newId:()=>string){
 if(!Number.isInteger(count)||count<1||count>30||!Number.isFinite(step)||Math.abs(step)<.05||Math.abs(step)>10000||!['x','y','z'].includes(axis))return null;
 const plan=floorPlan(design),source=plan?.items[index];
 if(!plan||!source)return null;
 const component=portableFurnitureComponent(source.unit);
 if(!component)return null;
 const anchored=placeUnit(design,plan,-1,{x:0,y:0},undefined,false);
 const inserted:ReferenceDesign[]=[];
 for(let i=1;i<=count;i++){
  const elevation=source.size.elevation+(axis==='y'?i*step:0);
  if(elevation<0)return null;
  inserted.push({...JSON.parse(JSON.stringify(component)) as ReferenceDesign,id:newId(),componentName:(source.unit.componentName||source.unit.type)+' · '+i,elevation:String(elevation),placement:{x:source.origin[0]+(axis==='x'?i*step:0),y:source.origin[1]+(axis==='z'?i*step:0),angle:source.angle}});
 }
 const next={...anchored,adjacentUnits:[...(anchored.adjacentUnits??[]),...inserted]};
 const check=floorPlan(next);
 if(!check||check.collisions.some(c=>!plan.collisions.includes(c)))return null;
 return {design:next,index:check.items.length-1};
}
export function pasteFurnitureComponent(design:ReferenceDesign,component:ReferenceDesign,empty:boolean,newId:()=>string){
 const copy=portableFurnitureComponent(component);if(!copy)return null;
 const plan=floorPlan(design);if(!plan)return null;
 const placed={...copy,id:newId(),elevation:'0',placement:{x:empty?0:plan.maxX+350,y:empty?0:plan.minZ,angle:0}};
 const anchored=placeUnit(design,plan,-1,{x:0,y:0},undefined,false);
 const next=empty?{...placed,id:design.id,name:design.name,room:design.room,notes:design.notes,workspaceCategory:design.workspaceCategory,workspaceEmpty:false}:{
  ...anchored,adjacentUnits:[...(anchored.adjacentUnits??[]),placed]
 };
 const checked=floorPlan(next);return checked?{design:next,index:checked.items.length-1}:null;
}

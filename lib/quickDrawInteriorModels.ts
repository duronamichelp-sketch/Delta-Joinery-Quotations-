import roomModels from './polyHavenRoomModels.json';
export type InteriorModel={asset:string;name:string;group:string;dimensions?:number[]};
export const interiorModels=roomModels as InteriorModel[];
// Poly Haven's documented metadata is millimetres. Its source axes are X/Y/Z;
// the model viewer converts to width/height/depth using its glTF bounding box.
export function interiorModelSize(m:InteriorModel):[number,number,number]{
 const d=m.dimensions;
 if(d&&d.length>=3&&d.slice(0,3).every(n=>Number.isFinite(n)&&n>=1&&n<=20000))return [d[0],d[2],d[1]];
 return m.group==='Furniture'?[600,850,600]:m.group==='Plants'?[350,900,350]:[300,300,300];
}

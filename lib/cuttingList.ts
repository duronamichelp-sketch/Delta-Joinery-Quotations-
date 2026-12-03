export const partEdges = ['top', 'right', 'bottom', 'left'] as const;
export type PartEdge = typeof partEdges[number];
export type Part={id:string;name:string;length:string;width:string;qty:string;grain:boolean;grainAxis?:'width';rotate:boolean;edging?:boolean;edgingSides?:PartEdge[]};
export const startCorners={
 'top-left':'Top left',
 'top-right':'Top right',
 'bottom-left':'Bottom left',
 'bottom-right':'Bottom right',
} as const;
export type StartCorner=keyof typeof startCorners;
export type Settings={project:string;material:string;length:string;width:string;kerf:string;trim:string;grainEnabled?:boolean;startCorner?:StartCorner};
export type Position={x:number;y:number};
export type PlacementEdit=Position&{turned?:boolean;quarterTurns?:number};
export type Placement=Position&{id:string;name:string;w:number;h:number;sheet:number;grain:boolean;quarterTurns:number;edgingSides:PartEdge[]};
export function edgesOnSheet(piece:Placement):PartEdge[]{
 return piece.edgingSides.map(edge=>partEdges[(partEdges.indexOf(edge)+piece.quarterTurns)%4]);
}

const T=20; // 0.05 mm exact integer ticks
export const ticks=(x:string)=>Math.round(Number(x)*T);
export const fmt=(x:number)=>(x/T).toFixed(2);
export function optimize(settings:Settings,parts:Part[]){
 const L=ticks(settings.length),W=ticks(settings.width),K=ticks(settings.kerf),trim=ticks(settings.trim);
 if(!Number.isSafeInteger(L)||!Number.isSafeInteger(W)||!Number.isSafeInteger(K)||!Number.isSafeInteger(trim)||L<=0||W<=0||K<0||trim<0||trim*2>=Math.min(L,W))return {sheets:[] as Placement[][],missing:['Invalid sheet dimensions, blade kerf or edge trim'],usableL:0,usableW:0};
 const usableL=L-2*trim,usableW=W-2*trim;
 const expanded:(Omit<Placement,'x'|'y'|'sheet'>&{rotate:boolean})[]=[];const missing:string[]=[];
 for(const p of parts){
  const length=ticks(p.length),width=ticks(p.width),quantity=Number(p.qty);
  if(!(length>0&&width>0&&Number.isSafeInteger(length)&&Number.isSafeInteger(width)&&Number.isInteger(quantity)&&quantity>0&&quantity<=1000)){
   missing.push(p.name+': invalid size or quantity');continue;
  }
  if(expanded.length+quantity>3000){missing.push('Maximum 3000 pieces per project');break}
  // The packing x-axis follows the sheet grain from left to right.
  const grain=settings.grainEnabled!==false&&p.grain;
  const acrossPartLength=grain&&p.grainAxis==='width';
  const w=acrossPartLength?width:length,h=acrossPartLength?length:width;
  const edgingSides=partEdges.filter(edge=>p.edgingSides?.includes(edge));
  for(let i=0;i<quantity;i++)expanded.push({id:p.id+':'+i,name:p.name||'Unnamed',w,h,rotate:p.rotate&&!grain,grain,quarterTurns:acrossPartLength?1:0,edgingSides});
 }
 expanded.sort((a,b)=>Math.max(b.w,b.h)-Math.max(a.w,a.h)||b.w*b.h-a.w*a.h);
 type Shelf={y:number;height:number;nextX:number;items:Placement[]};
 const pages:{shelves:Shelf[];nextY:number}[]=[];
 for(const {rotate,...p} of expanded){
  let found=false;
  for(let z=0;z<=pages.length;z++){if(z===pages.length)pages.push({shelves:[],nextY:0});const page=pages[z];
   const rotations=[[p.w,p.h,p.quarterTurns]];if(rotate&&p.w!==p.h)rotations.push([p.h,p.w,p.quarterTurns+1]);
   for(const [w,h,quarterTurns] of rotations){
    const placement={...p,w,h,quarterTurns,sheet:z};
    const shelf=page.shelves.find(s=>h<=s.height&&s.nextX+(s.nextX?K:0)+w<=usableL);
    if(shelf){const x=shelf.nextX+(shelf.nextX?K:0);shelf.items.push({...placement,x,y:shelf.y});shelf.nextX=x+w;found=true;break}
    if(w<=usableL&&page.nextY+(page.shelves.length?K:0)+h<=usableW){const y=page.nextY+(page.shelves.length?K:0);page.shelves.push({y,height:h,nextX:w,items:[{...placement,x:0,y}]});page.nextY=y+h;found=true;break}
   }
   if(found)break;
   if(z===pages.length-1&&page.shelves.length===0){pages.pop();missing.push(p.name+' ('+fmt(p.w)+' × '+fmt(p.h)+' mm): too large for usable sheet');break}
  }
 }
 return {sheets:pages.map(p=>p.shelves.flatMap(s=>s.items)),missing,usableL,usableW};
}

type SheetBounds={usableL:number;usableW:number;kerf:number};

function fitsAt(piece:Placement,at:Position,sheet:Placement[],bounds:SheetBounds){
 const {x,y}=at;
 if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y)||x<0||y<0||x+piece.w>bounds.usableL||y+piece.h>bounds.usableW)return false;
 const gap=bounds.kerf;
 return sheet.every(other=>other.id===piece.id
  || x+piece.w+gap<=other.x || other.x+other.w+gap<=x
  || y+piece.h+gap<=other.y || other.y+other.h+gap<=y);
}

export function snapPosition(piece:Placement,target:Position,sheet:Placement[],bounds:SheetBounds,range:number,lock?:Partial<Position>):Position|null{
 const maxX=bounds.usableL-piece.w,maxY=bounds.usableW-piece.h;
 if(target.x < -range || target.y < -range || target.x > maxX+range || target.y > maxY+range)return null;
 const x=Math.max(0,Math.min(maxX,Math.round(target.x)));
 const y=Math.max(0,Math.min(maxY,Math.round(target.y)));
 const xs=[0,maxX],ys=[0,maxY];
 for(const other of sheet){
  if(other.id===piece.id)continue;
  if(y<=other.y+other.h+range&&y+piece.h>=other.y-range){
   xs.push(other.x,other.x+other.w-piece.w,other.x-piece.w-bounds.kerf,other.x+other.w+bounds.kerf);
  }
  if(x<=other.x+other.w+range&&x+piece.w>=other.x-range){
   ys.push(other.y,other.y+other.h-piece.h,other.y-piece.h-bounds.kerf,other.y+other.h+bounds.kerf);
  }
 }
 const nearest=(values:number[],origin:number,max:number)=>Array.from(new Set(values))
  .filter(value=>value>=0&&value<=max&&Math.abs(value-origin)<=range)
  .sort((a,b)=>Math.abs(a-origin)-Math.abs(b-origin)).slice(0,6);
 const snapX=nearest(xs,x,maxX),snapY=nearest(ys,y,maxY);
 const candidates=snapX.flatMap(a=>snapY.map(b=>({x:a,y:b})))
  .sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));
 // Retain a selected edge through small pointer movements before releasing it.
 const lockedX=lock?.x!==undefined&&Math.abs(lock.x-x)<=range*1.4?lock.x:undefined;
 const lockedY=lock?.y!==undefined&&Math.abs(lock.y-y)<=range*1.4?lock.y:undefined;
 const held={x:lockedX??snapX[0]??x,y:lockedY??snapY[0]??y};
 if((lockedX!==undefined||lockedY!==undefined)&&fitsAt(piece,held,sheet,bounds))return held;
 const singleAxis=[...snapX.map(a=>({x:a,y})),...snapY.map(b=>({x,y:b}))]
  .sort((a,b)=>Math.abs(a.x-x)+Math.abs(a.y-y)-Math.abs(b.x-x)-Math.abs(b.y-y));
 return [...candidates,...singleAxis,{x,y}].find(point=>fitsAt(piece,point,sheet,bounds))??null;
}

export function positionFromCorner(piece:Pick<Placement,'x'|'y'|'w'|'h'>,bounds:Pick<SheetBounds,'usableL'|'usableW'>,corner:StartCorner):Position{
 return {
  x:corner.endsWith('right')?bounds.usableL-piece.x-piece.w:piece.x,
  y:corner.startsWith('bottom')?bounds.usableW-piece.y-piece.h:piece.y,
 };
}

export function canTurnPlacement(piece:Placement){
 return !piece.grain&&(piece.w!==piece.h||piece.edgingSides.length>0);
}

export function turnPlacement(piece:Placement,sheet:Placement[],bounds:SheetBounds):Placement|null{
 if(!canTurnPlacement(piece))return null;
 const turned={...piece,w:piece.h,h:piece.w,quarterTurns:(piece.quarterTurns+1)%4};
 const maxX=bounds.usableL-turned.w,maxY=bounds.usableW-turned.h;
 if(maxX<0||maxY<0)return null;
 const centerX=Math.round(piece.x+(piece.w-turned.w)/2);
 const centerY=Math.round(piece.y+(piece.h-turned.h)/2);
 const clamp=(value:number,max:number)=>Math.max(0,Math.min(max,value));
 const xs=[centerX,piece.x,piece.x+piece.w-turned.w].map(x=>clamp(x,maxX));
 const ys=[centerY,piece.y,piece.y+piece.h-turned.h].map(y=>clamp(y,maxY));
 const candidates=xs.flatMap(x=>ys.map(y=>({x,y})))
  .sort((a,b)=>Math.hypot(a.x-centerX,a.y-centerY)-Math.hypot(b.x-centerX,b.y-centerY));
 const position=candidates.find(point=>fitsAt(turned,point,sheet,bounds));
 return position?{...turned,...position}:null;
}

export function restorePositions(sheet:Placement[],positions:Record<string,PlacementEdit>,bounds:SheetBounds):Placement[]{
 const moved=sheet.filter(piece=>Object.hasOwn(positions,piece.id));
 if(!moved.length)return sheet;
 const updated=sheet.map(piece=>{
  const edit=positions[piece.id];
  if(!edit)return piece;
  const savedTurns=edit.quarterTurns??(edit.turned?1:0);
  const turns=piece.grain||!Number.isInteger(savedTurns)||savedTurns<0||savedTurns>3?0:savedTurns;
  const swap=turns%2===1;
  return {...piece,x:edit.x,y:edit.y,w:swap?piece.h:piece.w,h:swap?piece.w:piece.h,quarterTurns:(piece.quarterTurns+turns)%4};
 });
 const movedIds=new Set(moved.map(piece=>piece.id));
 return updated.every(piece=>!movedIds.has(piece.id)||fitsAt(piece,piece,updated,bounds))?updated:sheet;
}

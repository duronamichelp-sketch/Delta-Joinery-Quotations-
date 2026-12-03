export const templates = {
  cabinet: { label: 'Cabinet', width: 600, height: 720, depth: 550, shelves: 1, doors: 2 },
  wardrobe: { label: 'Wardrobe', width: 1200, height: 2100, depth: 600, shelves: 2, doors: 2 },
  shelving: { label: 'Open shelving', width: 900, height: 1500, depth: 350, shelves: 3, doors: 0 },
} as const;

export type UnitType = keyof typeof templates;
export type View = 'front' | 'side' | 'top' | 'isometric';
export type Turn = 'straight'|'left'|'right';
export const layoutTools = { shelf:'Shelf', divider:'Divider', drawer:'Drawer', door:'Door' } as const;
export type PieceType = keyof typeof layoutTools;
export type LayoutPiece = { id:string; type:PieceType; x:number; y:number; width:number; height:number };
export type DrawingPoint = { x:number; y:number };
export type ReferenceDesign = {
  id: string;
  name: string;
  type: UnitType;
  width: string;
  height: string;
  depth: string;
  thickness: string;
  backThickness?: string;
  shelves: string;
  doors: string;
  notes: string;
  custom?: boolean;
  pieces?: LayoutPiece[];
  shelfHeights?: string[];
  adjacentUnits?: ReferenceDesign[];
  turn?: Turn;
  cornerClearance?: string;
};
type Point = [number, number];
type Face = { points: Point[]; fill: string; dashed?: boolean };
export type PlanUnit={index:number;size:UnitDimensions;unit:ReferenceDesign;origin:Point;u:Point;v:Point;corners:Point[];angle:number};

export function fromTemplate(type: UnitType): ReferenceDesign {
  const size = templates[type];
  return { id: '', name: '', type, width: String(size.width), height: String(size.height),
    depth: String(size.depth), thickness: '18', shelves: String(size.shelves), doors: String(size.doors), notes: '' };
}

export function unitDimensions(design: ReferenceDesign) {
  const { width, height, depth, thickness, shelves, doors } = Object.fromEntries(
    (['width', 'height', 'depth', 'thickness', 'shelves', 'doors'] as const).map(key => [key, Number(design[key])]),
  );
  if (![width, height, depth, thickness].every(value => Number.isFinite(value) && value >= 1 && value <= 10000)) return null;
  if (!design.custom && (!design.shelves.trim() || !Number.isInteger(shelves) || shelves < 0 || shelves > 20 || ![0, 1, 2].includes(doors))) return null;
  if (width <= 2 * thickness || height <= (2 + (design.custom ? 0 : shelves)) * thickness || depth <= thickness) return null;
  const backThickness=Number(design.backThickness??design.thickness);
  if(!Number.isFinite(backThickness)||backThickness<=0||backThickness>=depth)return null;
  const shelfDepth=depth-backThickness;
  const count=design.custom?0:shelves;
  // Stored heights reference the top face, in top-to-bottom order.
  // Manual positions are anchors. Equal clear gaps fill every span between anchors.
  const anchors:{i:number;centre:number}[]=[{i:-1,centre:thickness/2}];
  for(let i=0;i<count;i++){
   const stored=design.shelfHeights?.[count-1-i]?.trim();
   if(stored)anchors.push({i,centre:Number(stored)-thickness/2});
  }
  anchors.push({i:count,centre:height-thickness/2});
  const centres:number[]=[];
  for(let k=1;k<anchors.length;k++){
   const low=anchors[k-1],high=anchors[k],step=(high.centre-low.centre)/(high.i-low.i);
   if(!Number.isFinite(step)||step<thickness-1e-8)return null;
   for(let i=low.i+1;i<=high.i&&i<count;i++)centres[i]=low.centre+(i-low.i)*step;
  }
  return {width,height,depth,thickness,backThickness,shelfDepth,shelves:count,doors:design.custom?0:doors,shelfLevels:centres.map(c=>height-c-thickness/2).reverse()};
}

export type UnitDimensions=NonNullable<ReturnType<typeof unitDimensions>>;

export function makePiece(type:PieceType,from:DrawingPoint,to:DrawingPoint,size:UnitDimensions):Omit<LayoutPiece,'id'>|null {
  const {width,height,thickness:t}=size;
  const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,Math.round(n*20)/20));
  const x=clamp(Math.min(from.x,to.x),t,width-t);
  const y=clamp(Math.min(from.y,to.y),t,height-t);
  const right=clamp(Math.max(from.x,to.x),t,width-t);
  const bottom=clamp(Math.max(from.y,to.y),t,height-t);
  const piece={
    type,
    x:type==='divider'?clamp(from.x,t,width-2*t):x,
    y:type==='shelf'?clamp(from.y,t,height-2*t):y,
    width:type==='divider'?t:right-x,
    height:type==='shelf'?t:bottom-y,
  };
  return piece.width>=1&&piece.height>=1&&pieceFits(piece,size)?piece:null;
}

export function pieceFits(piece:Omit<LayoutPiece,'id'>,size:UnitDimensions){
  const t=size.thickness;
  return [piece.x,piece.y,piece.width,piece.height].every(Number.isFinite)
    && piece.width>=1 && piece.height>=1 && piece.x>=t && piece.y>=t
    && piece.x+piece.width<=size.width-t+1e-8 && piece.y+piece.height<=size.height-t+1e-8;
}

export function unitView(size:UnitDimensions, view: View, showDoors: boolean, pieces:LayoutPiece[] = [], transparentWalls = false) {
  const {width:w, height:h, depth:d, thickness:t, shelves, doors, shelfDepth:sd} = size;
  const diagonal = Math.sqrt(3) / 2;
  const project = (x:number,y:number,z:number): Point => view === 'isometric'
    ? [(x + z) * diagonal, y + (x + d - z) / 2] : view === 'side' ? [z,y] : [x,y];
  const faces: Face[] = [];
  const face = (fill:string, points: [number,number,number][], dashed = false) => faces.push({ fill, points: points.map(point => project(...point)), dashed });
  const front = (x:number,y:number,right:number,bottom:number,fill:string,dashed = false) => face(fill,
    [[x,y,0],[right,y,0],[right,bottom,0],[x,bottom,0]], dashed);
  const gap = (h - (2 + shelves)*t) / (shelves+1);
  const levels = size.shelfLevels ?? Array.from({length:shelves}, (_,i) => t + gap + i * (gap+t));

  if (view === 'side') {
    face('#e8f0f0', [[0,0,0],[0,0,d],[0,h,d],[0,h,0]]);
    if(transparentWalls)for (const y of levels) face('none', [[0,y,0],[0,y,d],[0,y+t,d],[0,y+t,0]], true);
    for(const piece of pieces){
      if(!transparentWalls||!pieceFits(piece,size)||piece.type==='door'&&!showDoors)continue;
      const {y,height}=piece;
      const end=piece.type==='door'?t:d;
      face('none', [[0,y,0],[0,y,end],[0,y+height,end],[0,y+height,0]],true);
    }
  } else {
    if (view === 'isometric') {
      face('#e6eded', [[t,t,sd],[w-t,t,sd],[w-t,h-t,sd],[t,h-t,sd]]);
      face('#c2d7db', [[w,0,0],[w,0,d],[w,h,d],[w,h,0]]);
      face('#cfe1e4', [[0,0,0],[0,0,d],[0,h,d],[0,h,0]]);
      face('#e5eeee', [[t,h-t,0],[w-t,h-t,0],[w-t,h-t,d],[t,h-t,d]]);
      for (const y of [...levels].reverse()) face('#d8e6e8', [[t,y,0],[w-t,y,0],[w-t,y,sd],[t,y,sd]]);
      face('#eef4f3', [[t,0,0],[w-t,0,0],[w-t,0,d],[t,0,d]]);
      face('#cfe1e4', [[0,0,0],[t,0,0],[t,0,d],[0,0,d]]);
      face('#c2d7db', [[w-t,0,0],[w,0,0],[w,0,d],[w-t,0,d]]);
    } else front(t,t,w-t,h-t,'#f1f5f4');
    front(t,0,w-t,t,'#c7dde1');
    front(t,h-t,w-t,h,'#c7dde1');
    front(0,0,t,h,'#c7dde1');
    front(w-t,0,w,h,'#bdd4da');
    for (const y of levels) front(t,y,w-t,y+t,'#c7dde1');
    const visiblePieces=pieces.filter(piece=>pieceFits(piece,size)&&(showDoors||piece.type!=='door'));
    const interior=visiblePieces.filter(piece=>piece.type==='shelf'||piece.type==='divider');
    const fronts=visiblePieces.filter(piece=>piece.type==='drawer'||piece.type==='door');
    for(const piece of [...interior,...fronts]){
      const {x,y,width,height,type}=piece;
      const right=x+width,bottom=y+height;
      if(view==='isometric'&&type==='shelf')face('#d8e6e8',[[x,y,0],[right,y,0],[right,y,sd],[x,y,sd]]);
      if(view==='isometric'&&type==='divider')face('#d8e6e8',[[right,y,0],[right,y,d],[right,bottom,d],[right,bottom,0]]);
      front(x,y,right,bottom,type==='drawer'?'#dce4ef':type==='door'?'#d7e5df':'#c7dde1');
      if(type==='drawer')front(x+width*.38,y+height*.43,x+width*.62,y+height*.57,'#46615c');
      if(type==='door')front(x+width*.84,y+height*.42,x+width*.89,y+height*.58,'#46615c');
    }
    // The visible gable must cover shelf geometry behind it in solid mode.
    if(view==='isometric'&&!transparentWalls){
      face('#c2d7db', [[w,0,0],[w,0,d],[w,h,d],[w,h,0]]);
      face('#c2d7db', [[w-t,0,0],[w,0,0],[w,0,d],[w-t,0,d]]);
      front(w-t,0,w,h,'#bdd4da');
    }
    if (showDoors && doors > 0) {
      for (let i=0;i<doors;i++) {
        const left=w*i/doors+2.5, right=w*(i+1)/doors-2.5;
        if (right<=left || h<=5) continue;
        front(left,2.5,right,h-2.5,'#d7e5df');
        const handleX=doors===2 && i===1 ? left+(right-left)*0.13 : right-(right-left)*0.13;
        const handleWidth=Math.min(9,(right-left)*0.08);
        front(handleX-handleWidth,h*0.43,handleX+handleWidth,h*0.57,'#46615c');
      }
    }
  }

  return { faces, width: view==='side'?d:view==='isometric'?(w+d)*diagonal:w,
    height: view==='isometric'?h+(w+d)/2:h };
}

export function floorPlan(design:ReferenceDesign){
 const units=[design,...(design.adjacentUnits??[])];
 const sizes=units.map(unitDimensions);
 if(sizes.some(s=>!s))return null;
 const items:PlanUnit[]=[];
 let angle=0,origin:Point=[0,0];
 const axes:Point[]=[[1,0],[0,1],[-1,0],[0,-1]];
 const move=(p:Point,a:Point,n:number):Point=>[p[0]+a[0]*n,p[1]+a[1]*n];
 for(let i=0;i<units.length;i++){
  const unit=units[i],size=sizes[i]!;
  if(i){
   const prev=items[i-1],end=move(prev.origin,prev.u,prev.size.width);
   const turn=unit.turn??'straight',gap=turn==='straight'?0:Number(unit.cornerClearance??'50');
   if(!Number.isFinite(gap)||gap<0||gap>10000)return null;
   if(turn==='right'){
    origin=move(end,prev.u,size.depth+gap);
    angle=(angle+1)%4;
   }else if(turn==='left'){
    origin=move(move(end,prev.u,-size.depth),prev.v,-gap);
    angle=(angle+3)%4;
   }else origin=end;
  }
  const u=axes[angle],v=axes[(angle+1)%4];
  const corners=[origin,move(origin,u,size.width),move(move(origin,u,size.width),v,size.depth),move(origin,v,size.depth)];
  items.push({index:i,size,unit,origin,u,v,corners,angle});
 }
 const bounds=(points:Point[])=>({minX:Math.min(...points.map(p=>p[0])),maxX:Math.max(...points.map(p=>p[0])),minZ:Math.min(...points.map(p=>p[1])),maxZ:Math.max(...points.map(p=>p[1]))});
 const b=bounds(items.flatMap(item=>item.corners));
 const collisions:string[]=[];
 items.forEach((a,i)=>items.slice(i+1).forEach(c=>{
  const x=bounds(a.corners),z=bounds(c.corners);
  if(Math.min(x.maxX,z.maxX)-Math.max(x.minX,z.minX)>1e-6&&Math.min(x.maxZ,z.maxZ)-Math.max(x.minZ,z.minZ)>1e-6)collisions.push('Units '+(a.index+1)+' and '+(c.index+1)+' overlap');
 }));
 const runs:{angle:number;length:number;units:number[]}[]=[];
 items.forEach(item=>{const last=runs[runs.length-1];if(last&&last.angle===item.angle){last.length+=item.size.width;last.units.push(item.index+1);}else runs.push({angle:item.angle,length:item.size.width,units:[item.index+1]});});
 return {items,...b,width:b.maxX-b.minX,depth:b.maxZ-b.minZ,collisions,runs,hasCorners:items.some(item=>item.angle!==0||item.unit.turn&&item.unit.turn!=='straight')};
}

function cornerIsometric(plan:NonNullable<ReturnType<typeof floorPlan>>,showDoors:boolean,transparentWalls:boolean){
 const diagonal=Math.sqrt(3)/2,height=Math.max(...plan.items.map(i=>i.size.height));
 type Surface={points:[number,number,number][];fill:string;order:number};
 const surfaces:Surface[]=[];
 for(const item of plan.items){
  const {size:s,unit,origin,u,v}=item;
  const {width:w,depth:d,height:h,thickness:t,shelfDepth:sd,backThickness:bt}=s;
  const world=(x:number,y:number,z:number):[number,number,number]=>[origin[0]+u[0]*x+v[0]*z,height-h+y,origin[1]+u[1]*x+v[1]*z];
  const box=(x:number,y:number,z:number,ww:number,hh:number,dd:number,fill:string)=>{
   if(ww<=0||hh<=0||dd<=0)return;
   const face=(points:[number,number,number][],color:string)=>{
    const pts=points.map(p=>world(...p));
    const order=pts.reduce((a,p)=>a+p[0]-p[2]+p[1]*.04,0)/pts.length;
    surfaces.push({points:pts,fill:color,order});
   };
   const r=x+ww,b=y+hh,k=z+dd;
   face([[x,y,z],[r,y,z],[r,y,k],[x,y,k]],'#eef4f3');
   if(u[0]-u[1]>0)face([[r,y,z],[r,y,k],[r,b,k],[r,b,z]],fill);
   else face([[x,y,z],[x,y,k],[x,b,k],[x,b,z]],fill);
   if(v[0]-v[1]<0)face([[x,y,z],[r,y,z],[r,b,z],[x,b,z]],fill);
   else face([[x,y,k],[r,y,k],[r,b,k],[x,b,k]],fill);
  };
  if(!transparentWalls||u[0]-u[1]>0)box(0,0,0,t,h,d,'#c7dde1');
  if(!transparentWalls||u[0]-u[1]<0)box(w-t,0,0,t,h,d,'#c2d7db');
  box(t,t,sd,w-2*t,h-2*t,bt,'#e6eded');
  box(t,0,0,w-2*t,t,d,'#c7dde1');box(t,h-t,0,w-2*t,t,d,'#c7dde1');
  s.shelfLevels.forEach(y=>box(t,y,0,w-2*t,t,sd,'#d8e6e8'));
  if(unit.custom)for(const p of unit.pieces??[]){if(pieceFits(p,s)&&(p.type!=='door'||showDoors))box(p.x,p.y,p.type==='door'?-t:0,p.width,p.height,p.type==='door'||p.type==='drawer'?t:sd,'#d7e5df');}
  if(showDoors&&s.doors)for(let n=0;n<s.doors;n++)box(w*n/s.doors+2.5,2.5,-t,w/s.doors-5,h-5,t,'#d7e5df');
 }
 surfaces.sort((a,b)=>a.order-b.order);
 const faces:Face[]=surfaces.map(s=>({fill:s.fill,points:s.points.map(([x,y,z]):Point=>[(x+z)*diagonal,y+(x-z)/2])}));
 const points=faces.flatMap(f=>f.points);
 const minX=Math.min(...points.map(p=>p[0])),minY=Math.min(...points.map(p=>p[1]));
 const width=Math.max(...points.map(p=>p[0]))-minX,ph=Math.max(...points.map(p=>p[1]))-minY;
 return {faces:faces.map(f=>({...f,points:f.points.map(([x,y]):Point=>[x-minX,y-minY])})),width,height:ph,wallWidth:plan.width,wallHeight:height,wallDepth:plan.depth};
}

export function wallView(design:ReferenceDesign,view:View,showDoors:boolean,transparentWalls=false){
 const plan=floorPlan(design);
 if(!plan)return null;
 if(view==='top'){
  const faces:Face[]=plan.items.map(item=>({fill:'#dceae2',points:item.corners.map(([x,z]):Point=>[x-plan.minX,z-plan.minZ])}));
  for(const item of plan.items){
   const {origin,u,v,size}=item;
   const p=(x:number,z:number):Point=>[origin[0]+u[0]*x+v[0]*z-plan.minX,origin[1]+u[1]*x+v[1]*z-plan.minZ];
   faces.push({fill:'#a6c5b4',points:[p(0,0),p(size.width,0),p(size.width,Math.min(size.thickness,size.depth)),p(0,Math.min(size.thickness,size.depth))]});
  }
  return {faces,width:plan.width,height:plan.depth,wallWidth:plan.width,wallHeight:Math.max(...plan.items.map(i=>i.size.height)),wallDepth:plan.depth};
 }
 if(view==='isometric'&&plan.hasCorners)return cornerIsometric(plan,showDoors,transparentWalls);
 const units=[design,...(design.adjacentUnits??[])];
 const sizes=units.map(unitDimensions);
 if(sizes.some(size=>!size))return null;
 const valid=sizes as UnitDimensions[];
 const height=Math.max(...valid.map(s=>s.height)),depth=Math.max(...valid.map(s=>s.depth)),width=valid.reduce((sum,s)=>sum+s.width,0);
 const diagonal=Math.sqrt(3)/2;
 const faces:Face[]=[];
 let offset=0;
 // Draw left to right: the next unit's front occludes the preceding shared gable.
 const positions=valid.map(s=>{const x=offset;offset+=s.width;return x;});
 const order=valid.map((_,i)=>i);

 if(view==='side')order.splice(0,order.length,valid.length-1);
 for(const i of order){
  const size=valid[i],x=positions[i],unit=units[i];
  const image=unitView(size,view,showDoors,unit.custom?unit.pieces:undefined,transparentWalls);
  const dx=view==='isometric'?x*diagonal:view==='front'?x:0;
  const dy=height-size.height+(view==='isometric'?(x+depth-size.depth)/2:0);
  faces.push(...image.faces.map(face=>({...face,points:face.points.map(([px,py]):Point=>[px+dx,py+dy])})));
 }
 return {faces,width:view==='side'?depth:view==='isometric'?(width+depth)*diagonal:width,height:view==='isometric'?height+(width+depth)/2:height,wallWidth:width,wallHeight:height,wallDepth:depth};
}

export const shelfMm=(n:number)=>String(Math.round(n*100)/100);
export function shelfMeasurements(design:ReferenceDesign){
 const size=unitDimensions(design);
 if(!size||design.custom)return [];
 return [...size.shelfLevels].reverse().map((y,i,levels)=>{
  const centre=size.height-y-size.thickness/2;
  const previous=i?size.height-levels[i-1]-size.thickness/2:0;
  return {centre,spacing:centre-previous,clearGap:centre-previous-(i?size.thickness:1.5*size.thickness),y:y+size.thickness/2};
 });
}
export function shelfAnnotations(design:ReferenceDesign){
 const units=[design,...(design.adjacentUnits??[])];
 const sizes=units.map(unitDimensions);
 if(sizes.some(s=>!s))return [];
 const height=Math.max(...sizes.map(s=>s!.height));
 let offset=0;
 return units.flatMap((unit,i)=>{
  const size=sizes[i]!,x=offset;offset+=size.width;
  const rows=shelfMeasurements(unit);
  return rows.map((row,j)=>({x:x+size.width*.22,labelX:x+size.width*.55,y:height-size.height+row.y,previousY:j?height-size.height+rows[j-1].y:height,centre:row.centre,spacing:row.spacing,font:Math.min(size.width/16,size.height/(Math.max(rows.length,1)*5),42),unit:i,index:j}));
 });
}

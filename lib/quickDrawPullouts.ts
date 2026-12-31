/** Dimension-driven preview of bought-in wardrobe pull-outs.
 * Coordinates are drawer-local mm; the drawer's existing front and runners
 * remain separate and travel together. No insert parts are CNC board blanks.
 */
export type PulloutKind='rack'|'shoe'|'basket';
type Finish='timber'|'steel'|'bronze'|'plastic';
type Box={kind:'box';x:number;y:number;z:number;width:number;height:number;depth:number;finish:Finish;name:string};
type Rod={kind:'rod';x:number;y:number;z:number;axis:'x'|'y'|'z';radius:number;length:number;finish:Finish;name:string};
export type PulloutPart=Box|Rod;
type Envelope={boxW:number;boxH:number;boxD:number;left:number;base:number};

export function pulloutKind(unit:{drawerInserts?:readonly string[]},partId:string):PulloutKind|null{
 const match=/^drawer-(\d+)$/.exec(partId);
 const value=match?unit.drawerInserts?.[Number(match[1])]:undefined;
 return value==='rack'||value==='shoe'||value==='basket'?value:null;
}
export const pulloutNames:Record<PulloutKind,string>={
 rack:'Pull-out trouser rack',shoe:'Pull-out shoe rack',basket:'Pull-out laundry basket',
};

/** Shallow trouser frame mounts near the top edge of its separate drawer
 * front, so the open space underneath remains free for hanging garments. */
export function pulloutBase(kind:PulloutKind|null,frontHeight:number,desiredBase:number){
 if(kind!=='rack')return desiredBase;
 return Math.max(desiredBase,frontHeight-Math.min(42,Math.max(22,frontHeight*.33))-8);
}

export function pulloutParts(kind:PulloutKind,box:Envelope,frontThickness:number):PulloutPart[]{
 const {boxW:w,boxH:h,boxD:d,left:x,base:y}=box,z=frontThickness;
 if(![w,h,d,x,y,z].every(Number.isFinite)||w<24||d<24||h<8)return [];
 const out:PulloutPart[]=[];
 const rect=(name:string,finish:Finish,x:number,y:number,z:number,width:number,height:number,depth:number)=>{
  if(Math.min(width,height,depth)>0)out.push({kind:'box',name,finish,x,y,z,width,height,depth});
 };
 const rod=(name:string,finish:Finish,axis:Rod['axis'],x:number,y:number,z:number,radius:number,length:number)=>{
  if(radius>0&&length>0)out.push({kind:'rod',name,finish,axis,x,y,z,radius,length});
 };
 if(kind==='rack'){
  const frameH=Math.min(40,h),wall=Math.min(19,w/6,d/6),inner=w-2*wall;
  // Four low perimeter rails; no drawer bottom or full-height box.
  rect('Left trouser frame','timber',x,y,z,wall,frameH,d);
  rect('Right trouser frame','timber',x+w-wall,y,z,wall,frameH,d);
  rect('Front trouser frame','timber',x+wall,y,z,inner,frameH,wall);
  rect('Rear trouser frame','timber',x+wall,y,z+d-wall,inner,frameH,wall);
  const count=Math.max(2,Math.min(14,Math.floor(inner/70))),step=inner/count;
  const radius=Math.min(7,frameH*.23,step*.21);
  const centreY=y+frameH*.64;
  for(let i=0;i<count;i++){
   const cx=x+wall+step*(i+.5);
   // Front-to-back bars seat into both ends of the open frame.
   rod('Trouser hanging bar '+(i+1),'bronze','z',cx,centreY,z+d/2,radius,d-wall);
  }
  return out;
 }
 const deck=Math.min(15,h*.24);
 rect(kind==='shoe'?'Shoe tray platform':'Laundry pull-out platform','timber',x,y,z,w,deck,d);
 if(kind==='shoe'){
  const guardH=Math.min(48,h-deck),edge=Math.min(12,w/7,d/7),lipH=Math.min(19,guardH*.4);
  rect('Left low tray lip','timber',x,y+deck,z,edge,lipH,d);
  rect('Right low tray lip','timber',x+w-edge,y+deck,z,edge,lipH,d);
  const r=Math.min(3,guardH/8,edge/4),inset=Math.max(edge,r*2),cross=w-2*inset,run=d-2*inset;
  if(cross>0&&run>0&&guardH>r*4){
   const high=y+deck+guardH-r,mid=y+deck+guardH*.5;
   // Low chrome guard rails span the front/rear and both sides of the tray.
   for(const at of [z+inset,z+d-inset]){
    for(const level of [mid,high])rod('Shoe guard cross rail','steel','x',x+w/2,level,at,r,cross);
    const count=Math.max(2,Math.min(5,Math.ceil(cross/220)+1));
    for(let i=0;i<count;i++)rod('Shoe rail upright','steel','y',x+inset+cross*i/(count-1),y+deck+(guardH-r)/2,at,r,guardH-r);
   }
   for(const at of [x+inset,x+w-inset])rod('Shoe side guard','steel','z',at,high,z+d/2,r,run);
  }
  return out;
 }
 // A removable open-top ventilated basket on a separate pull-out platform.
 const inset=Math.min(12,w*.08,d*.08),bx=x+inset,bz=z+inset,bw=w-2*inset,bd=d-2*inset;
 const by=y+deck,bh=Math.min(380,h-deck);
 if(bw<16||bd<16||bh<6)return out;
 const wall=Math.min(5,bw/9,bd/9,bh/5),rim=Math.min(13,bh*.18),solid=Math.min(34,bh*.22),rib=Math.min(6,bh*.1);
 rect('Basket floor','plastic',bx,by,bz,bw,wall,bd);
 // Solid lower skirt and thicker open-top rim. A lattice between the two
 // makes genuine see-through vents rather than painted-on holes.
 const wallAt=(axis:'x'|'z',position:number,length:number)=>{
  const segment=(name:string,a:number,level:number,span:number,height:number,thickness=wall)=>{
   if(axis==='x')rect(name,'plastic',bx+a,by+level,position,span,height,thickness);
   else rect(name,'plastic',position,by+level,bz+a,thickness,height,span);
  };
  segment('Basket lower skirt',0,0,length,solid);
  segment('Basket upper rim',0,bh-rim,length,rim);
  const clear=bh-solid-rim;
  if(clear<=0)return;
  const columns=Math.max(3,Math.min(16,Math.ceil(length/42)));
  const rows=Math.max(1,Math.min(6,Math.ceil(clear/45)));
  const step=(length-rib)/columns;
  for(let i=0;i<=columns;i++)segment('Basket vertical ventilation rib',step*i,solid,rib,clear);
  for(let i=1;i<rows;i++)segment('Basket horizontal ventilation rib',0,solid+clear*i/rows-rib/2,length,rib);
 };
 wallAt('x',bz,bw);wallAt('x',bz+bd-wall,bw);wallAt('z',bx,bd);wallAt('z',bx+bw-wall,bd);
 return out;
}

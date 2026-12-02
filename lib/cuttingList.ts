export type Part={id:string;name:string;length:string;width:string;qty:string;grain:boolean;grainAxis?:'width';rotate:boolean};
export type Settings={project:string;material:string;length:string;width:string;kerf:string;trim:string;grainEnabled?:boolean};
export type Placement={name:string;x:number;y:number;w:number;h:number;sheet:number;grain:boolean};
const T=20; // 0.05 mm exact integer ticks
export const ticks=(x:string)=>Math.round(Number(x)*T);
export const fmt=(x:number)=>(x/T).toFixed(2);
export function optimize(settings:Settings,parts:Part[]){
 const L=ticks(settings.length),W=ticks(settings.width),K=ticks(settings.kerf),trim=ticks(settings.trim);
 if(!Number.isSafeInteger(L)||!Number.isSafeInteger(W)||!Number.isSafeInteger(K)||!Number.isSafeInteger(trim)||L<=0||W<=0||K<0||trim<0||trim*2>=Math.min(L,W))return {sheets:[] as Placement[][],missing:['Invalid sheet dimensions, blade kerf or edge trim'],usableL:0,usableW:0};
 const usableL=L-2*trim,usableW=W-2*trim;
 const expanded:{name:string;w:number;h:number;rotate:boolean;grain:boolean}[]=[];const missing:string[]=[];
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
  for(let i=0;i<quantity;i++)expanded.push({name:p.name||'Unnamed',w,h,rotate:p.rotate&&!grain,grain});
 }
 expanded.sort((a,b)=>Math.max(b.w,b.h)-Math.max(a.w,a.h)||b.w*b.h-a.w*a.h);
 type Shelf={y:number;height:number;nextX:number;items:Placement[]};
 const pages:{shelves:Shelf[];nextY:number}[]=[];
 for(const p of expanded){
  let found=false;
  for(let z=0;z<=pages.length;z++){if(z===pages.length)pages.push({shelves:[],nextY:0});const page=pages[z];
   const rotations:[number,number][]=[[p.w,p.h]];if(p.rotate&&p.w!==p.h)rotations.push([p.h,p.w]);
   for(const [w,h] of rotations){
    const shelf=page.shelves.find(s=>h<=s.height&&s.nextX+(s.nextX?K:0)+w<=usableL);
    if(shelf){const x=shelf.nextX+(shelf.nextX?K:0);shelf.items.push({name:p.name,x,y:shelf.y,w,h,sheet:z,grain:p.grain});shelf.nextX=x+w;found=true;break}
    if(w<=usableL&&page.nextY+(page.shelves.length?K:0)+h<=usableW){const y=page.nextY+(page.shelves.length?K:0);page.shelves.push({y,height:h,nextX:w,items:[{name:p.name,x:0,y,w,h,sheet:z,grain:p.grain}]});page.nextY=y+h;found=true;break}
   }
   if(found)break;
   if(z===pages.length-1&&page.shelves.length===0){pages.pop();missing.push(p.name+' ('+fmt(p.w)+' × '+fmt(p.h)+' mm): too large for usable sheet');break}
  }
 }
 return {sheets:pages.map(p=>p.shelves.flatMap(s=>s.items)),missing,usableL,usableW};
}

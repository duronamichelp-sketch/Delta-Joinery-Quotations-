import type {RoomDoorSpec} from './quickDrawRoomDoor';
export type LockKind='none'|'latch'|'sash'|'privacy'|'euro'|'custom';
export type RoomLock={kind:LockKind;preset:string;caseDepth:number;caseHeight:number;caseWidth:number;spindleFromTop:number;forendHeight:number;forendWidth:number;forendDepth:number;clearance:number;strikeHeight:number;strikeWidth:number;strikeDepth:number;keepDepth:number;boltThrow:number;screwLength:number};
export const lockPresets=[
 {id:'none',label:'No mortice lock',kind:'none',depth:65,backset:44.5,h:108,drop:57},
 {id:'latch64',label:'Tubular latch · 64 mm / 44 mm',kind:'latch',depth:64,backset:44,h:19,drop:0},
 {id:'latch78',label:'Tubular latch · 78 mm / 57 mm',kind:'latch',depth:78,backset:57,h:19,drop:0},
 {id:'sash65',label:'Internal sashlock · 65 mm / 44.5 mm',kind:'sash',depth:65,backset:44.5,h:108,drop:57},
 {id:'sash775',label:'Internal sashlock · 77.5 mm / 57 mm',kind:'sash',depth:77.5,backset:57,h:108,drop:57},
 {id:'privacy',label:'Bathroom privacy mortice · 76 mm',kind:'privacy',depth:76,backset:57,h:108,drop:57},
 {id:'euro',label:'Euro-cylinder mortice · 85 mm',kind:'euro',depth:85,backset:57,h:160,drop:72},
 {id:'custom',label:'Custom mortice lock',kind:'custom',depth:65,backset:44.5,h:108,drop:57},
] as const;
export function lockPreset(id:string):Partial<RoomDoorSpec>{
 const p=lockPresets.find(x=>x.id===id)??lockPresets[3],latch=p.kind==='latch',euro=p.kind==='euro';
 return {backset:p.backset,lockDrop:p.drop,lockDiameter:p.kind==='none'||latch?0:euro?18:14,spindleDiameter:20,lockSpec:{kind:p.kind,preset:p.id,caseDepth:p.depth,caseHeight:p.h,caseWidth:latch?15:14.5,spindleFromTop:latch?9.5:24,forendHeight:latch?60:euro?210:152.5,forendWidth:latch?25:25.5,forendDepth:3,clearance:1,strikeHeight:latch?65:euro?195:140,strikeWidth:25.5,strikeDepth:2,keepDepth:16,boltThrow:12.5,screwLength:25}};
}
export const hingePresets=[{id:'102',label:'Ball-bearing 102 × 76 × 3 mm',length:102,width:31,thickness:3,pin:14,screws:4},{id:'76',label:'Washered 76 × 50 × 2 mm',length:76,width:21,thickness:2,pin:8,screws:3},{id:'100',label:'Washered 100 × 66 × 2 mm',length:100,width:29,thickness:2,pin:8,screws:4}] as const;
export const handleStyles=[
 {id:'round-lever',label:'Straight lever / round rose',shape:'lever',rose:'round'},
 {id:'square-lever',label:'Straight lever / square rose',shape:'lever',rose:'square'},
 {id:'return-lever',label:'Return-to-door lever',shape:'return',rose:'round'},
 {id:'curved-lever',label:'Curved lever / round rose',shape:'curve',rose:'round'},
 {id:'flat-lever',label:'Flat slab lever / square rose',shape:'flat',rose:'square'},
 {id:'plate-lever',label:'Lever on long backplate',shape:'lever',rose:'plate'},
 {id:'plate-return',label:'Return lever on backplate',shape:'return',rose:'plate'},
 {id:'round-knob',label:'Round knob',shape:'knob',rose:'round'},
 {id:'square-knob',label:'Square knob',shape:'knob',rose:'square'},
 {id:'pull-bar',label:'Vertical bar pull',shape:'pull',rose:'round'},
] as const;
export type RoomHandle={style:string;finish:string;length:number;projection:number;roseWidth:number;grip:number;screwPitch:number;screwDiameter:number;screwLength:number;partNumber?:string};
export const handleFinishes=[{label:'Satin nickel',color:'#b8b9b6'},{label:'Polished chrome',color:'#e4e6e9'},{label:'Satin brass',color:'#b9a06a'},{label:'Matt black',color:'#343438'},{label:'Bronze',color:'#80624e'},{label:'Brushed stainless',color:'#909ca1'}];
export const defaultHandle:RoomHandle={style:'round-lever',finish:'#b8b9b6',length:120,projection:50,roseWidth:52,grip:18,screwPitch:38,screwDiameter:4,screwLength:25};
export type RoomHingeHardware={pinDiameter:number;screwCount:number;screwDiameter:number;screwLength:number;rebateDepth:number;screwFromEdge:number;screwInset:number;positions?:number[];finish:string};
export function hingeHardware(s:RoomDoorSpec):RoomHingeHardware{return s.hingeHardware??{pinDiameter:14,screwCount:4,screwDiameter:4.5,screwLength:30,rebateDepth:s.hingeThickness,screwFromEdge:s.hingeWidth*.65,screwInset:12,finish:'#a7adb3'};}
export const hardwareSources=[
 {label:'Häfele architectural butt-hinge technical sheet',url:'https://files.hafele.co.uk/catalogfiles/www/16a3-25.pdf'},
 {label:'UNION 2277 technical drawing and size options',url:'https://www.assaabloy.com/nz/en/product-assets/door-hardware/hinged-doors/mortice-locks/union-mortice-locks/union-2277-3-lever-mortice-sashlock/assets/documents/union-2277technicalflyer.pdf'},
 {label:"Woodie’s Yale internal sashlock",url:'https://www.woodies.ie/yale-3-lever-internal-sashlock-2-5-brass-1022145'},
 {label:"Woodie’s round-rose lever",url:'https://www.woodies.ie/velino-lever-on-round-rose-matt-black'},
 {label:"Woodie’s backplate lever",url:'https://www.woodies.ie/beautmont-chrome-door-handle-1197077'},
 {label:'BIMobject architectural handles and locks (manufacturer CAD/BIM)',url:'https://www.bimobject.com/en-US/categories/doors/door-hardware'},
 {label:'Häfele wooden-door lever model (BIMobject)',url:'https://www.bimobject.com/en-US/hafele/product/hafele_wooden_swing_door_lever_handle_pc_lev_hdl_br_sh'},
];
export type HardwarePrimitive={name:string;parent:'leaf'|'frame';shape:'box'|'cylinder';axis?:'x'|'y'|'z';x:number;y:number;z:number;w:number;h:number;d:number;color:string;internal?:boolean};
export type DoorHardwareDatum={side:number;dir:number;bottom:number;leafX:number;leafZ:number;pivotX:number;pivotZ:number;hingeLocalX:number;handleX:number;hingeCentres:number[];latchJambX:number};
export function lockLayout(s:RoomDoorSpec){
 const l=s.lockSpec;if(!l||l.kind==='none')return;
 const top=s.handleHeight+l.spindleFromTop,bottom=top-l.caseHeight,centre=(top+bottom)/2,forendTop=centre+l.forendHeight/2,forendBottom=centre-l.forendHeight/2;
 return {l,top,bottom,centre,forendTop,forendBottom,latchY:s.handleHeight,deadboltY:s.handleHeight-s.lockDrop,strikeTop:centre+l.strikeHeight/2,strikeBottom:centre-l.strikeHeight/2};
}
export function hingeScrewOffsets(s:RoomDoorSpec){const h=hingeHardware(s);return Array.from({length:h.screwCount},(_,i)=>-s.hingeHeight/2+h.screwInset+i*(s.hingeHeight-2*h.screwInset)/Math.max(1,h.screwCount-1));}
export function hardwarePrimitives(s:RoomDoorSpec,g:DoorHardwareDatum):HardwarePrimitive[]{
 const out:HardwarePrimitive[]=[],h=hingeHardware(s),ha=s.handleSpec??defaultHandle,style=handleStyles.find(t=>t.id===ha.style)??handleStyles[0],t=s.thickness,metal=h.finish,orange='#d77d32',side=g.side,dir=g.dir,edge=side*s.leafWidth/2;
 const add=(name:string,parent:HardwarePrimitive['parent'],shape:HardwarePrimitive['shape'],x:number,y:number,z:number,w:number,ht:number,d:number,color:string,axis?:HardwarePrimitive['axis'],internal=false)=>{if(Math.min(w,ht,d)>0)out.push({name,parent,shape,x,y,z,w,h:ht,d,color,axis,internal});};
 const b=(name:string,p:HardwarePrimitive['parent'],x:number,y:number,z:number,w:number,ht:number,d:number,c:string,inside=false)=>add(name,p,'box',x,y,z,w,ht,d,c,undefined,inside);
 const c=(name:string,p:HardwarePrimitive['parent'],x:number,y:number,z:number,diam:number,length:number,axis:HardwarePrimitive['axis'],color:string,inside=false)=>add(name,p,'cylinder',x,y,z,axis==='x'?length:diam,axis==='y'?length:diam,axis==='z'?length:diam,color,axis,inside);
 const screw=(name:string,p:HardwarePrimitive['parent'],x:number,y:number,z:number,diam:number,len:number,axis:'x'|'z',direction:number,headOffset=0)=>{
  c(name+' shaft',p,x+(axis==='x'?direction*len/2:0),y,z+(axis==='z'?direction*len/2:0),diam,len,axis,orange,true);
  c(name+' head',p,x-(axis==='x'?direction*headOffset:0),y,z-(axis==='z'?direction*headOffset:0),diam*1.8,1.2,axis,metal);
 };
 for(const [i,y] of Array.from(g.hingeCentres.entries())){
  const name='Hinge '+(i+1),leafEdge=g.hingeLocalX,jambEdge=g.leafX+leafEdge-side*s.sideGap,
   fX=jambEdge-side*(h.rebateDepth-s.hingeThickness/2),lX=leafEdge+side*(h.rebateDepth-s.hingeThickness/2),
   face=dir*t/2,leafPinX=g.pivotX-g.leafX,leafPinZ=g.pivotZ-g.leafZ,r=h.pinDiameter/2;
  b(name+' frame leaf','frame',fX,g.bottom+y,g.leafZ+face-dir*s.hingeWidth/2,s.hingeThickness,s.hingeHeight,s.hingeWidth,metal);
  b(name+' door leaf','leaf',lX,y,face-dir*s.hingeWidth/2,s.hingeThickness,s.hingeHeight,s.hingeWidth,metal);
  const seg=s.hingeHeight/5;
  for(let n=0;n<5;n++){
   const cy=y-s.hingeHeight/2+(n+.5)*seg,stationary=n%2===0;
   // Alternating knuckles share one fixed pivot axis at every swing angle.
   if(stationary){
    c(name+' frame knuckle','frame',g.pivotX,g.bottom+cy,g.pivotZ,h.pinDiameter,seg-.6,'y',metal);
    b(name+' frame knuckle neck','frame',(fX+g.pivotX)/2,g.bottom+cy,g.leafZ+face+dir*r/2,Math.abs(fX-g.pivotX)+s.hingeThickness,seg-.6,r+1,metal);
   }else{
    c(name+' moving knuckle','leaf',leafPinX,cy,leafPinZ,h.pinDiameter,seg-.6,'y',metal);
    b(name+' moving knuckle neck','leaf',(lX+leafPinX)/2,cy,face+dir*r/2,Math.abs(lX-leafPinX)+s.hingeThickness,seg-.6,r+1,metal);
   }
  }
  c(name+' pin','frame',g.pivotX,g.bottom+y,g.pivotZ,h.pinDiameter*.45,s.hingeHeight+2,'y','#737d83');
  for(const [j,dy] of Array.from(hingeScrewOffsets(s).entries())){
   const z=face-dir*h.screwFromEdge;
   screw(name+' door screw '+(j+1),'leaf',leafEdge+side*h.rebateDepth,y+dy,z,h.screwDiameter,h.screwLength,'x',side,s.hingeThickness-.6);
   screw(name+' jamb screw '+(j+1),'frame',jambEdge-side*h.rebateDepth,g.bottom+y+dy,g.leafZ+z,h.screwDiameter,h.screwLength,'x',-side,s.hingeThickness-.6);
  }
 }
 if(s.handleVisible){
  for(const sign of [-1,1]){
   const base=t/2+3,z=sign*(t/2+ha.projection-ha.grip/2),x=g.handleX,y=s.handleHeight,rose=ha.roseWidth,color=ha.finish;
   if(style.rose==='round')c('Handle round rose','leaf',x,y,sign*base,rose,6,'z',color);
   else b('Handle backplate','leaf',x,y-(style.rose==='plate'?s.lockDrop/2:0),sign*base,rose,style.rose==='plate'?Math.max(160,s.lockDrop+90):rose,6,color);
   if(style.shape==='knob'){c('Knob stem','leaf',x,y,sign*(t/2+ha.projection/2),ha.grip,ha.projection,'z',color);if(style.rose==='round')c('Round knob','leaf',x,y,z,ha.length/2,ha.grip,'z',color);else b('Square knob','leaf',x,y,z,ha.length/2,ha.length/2,ha.grip,color);}
   else if(style.shape==='pull'){for(const dy of [-ha.length/2,ha.length/2])c('Pull fixing','leaf',x,y+dy,sign*(t/2+ha.projection/2),ha.grip,ha.projection,'z',color);c('Pull bar','leaf',x,y,z,ha.grip,ha.length+ha.grip,'y',color);}
   else{
    c('Lever stem','leaf',x,y,sign*(t/2+ha.projection/2),ha.grip,ha.projection,'z',color);
    if(style.shape==='flat')b('Flat lever','leaf',x-side*ha.length/2,y,z,ha.length,ha.grip*.6,ha.grip*1.4,color);
    else if(style.shape==='curve'){for(let i=0;i<5;i++)c('Curved lever','leaf',x-side*ha.length*(i+.5)/5,y+Math.sin((i+.5)*Math.PI/5)*ha.grip*.5,z,ha.grip,ha.length/5+2,'x',color);}
    else c('Straight lever','leaf',x-side*ha.length/2,y,z,ha.grip,ha.length,'x',color);
    if(style.shape==='return')c('Lever return','leaf',x-side*ha.length,y,sign*(t/2+ha.projection*.7),ha.grip,ha.projection*.5,'z',color);
   }
   for(const dy of [-ha.screwPitch/2,ha.screwPitch/2])screw('Handle mounting screw','leaf',x,y+dy,sign*(t/2+1),ha.screwDiameter,ha.screwLength,'z',-sign);
  }
  c('Handle spindle','leaf',g.handleX,s.handleHeight,0,8,t+10,'z','#85919a',true);
 }
 const k=lockLayout(s);
 if(k){
  const l=k.l,caseX=edge-side*l.caseDepth/2,plateX=edge-side*l.forendDepth/2;
  b('Mortice lock body','leaf',caseX,k.centre,0,l.caseDepth,l.caseHeight,l.caseWidth,'#66879b',true);
  b('Lock forend plate','leaf',plateX,k.centre,0,l.forendDepth,l.forendHeight,l.forendWidth,ha.finish);
  c('Spindle follower','leaf',g.handleX,k.latchY,0,17,l.caseWidth+2,'z','#c8b279',true);
  for(const y of [k.forendBottom+8,k.forendTop-8])screw('Lock forend screw','leaf',edge-side*l.forendDepth,y,0,4,l.screwLength,'x',-side,l.forendDepth-.6);
  b('Latch tongue','leaf',edge+side*(l.boltThrow/2),k.latchY,0,l.boltThrow,Math.min(14,l.caseHeight*.65),Math.min(12,l.caseWidth),'#b2a06f');
  if(l.kind!=='latch'){
   b('Lock bolt (retracted)','leaf',edge-side*5,k.deadboltY,0,10,12,Math.min(12,l.caseWidth),'#baaa80',true);
   c('Lock turn/key aperture insert','leaf',g.handleX,k.deadboltY,0,Math.max(4,s.lockDiameter*.8),l.caseWidth+1,'z','#8d9496',true);
  }
  b('Strike keep','frame',g.latchJambX+side*l.strikeDepth/2,g.bottom+k.centre,g.leafZ,l.strikeDepth,l.strikeHeight,l.strikeWidth,ha.finish);
  for(const y of [k.strikeBottom+8,k.strikeTop-8])screw('Keep fixing screw','frame',g.latchJambX+side*l.strikeDepth,g.bottom+y,g.leafZ,4,l.screwLength,'x',side,l.strikeDepth-.6);
 }
 return out;
}
/** Simple original parametric meshes, mm units, printable as a Wavefront OBJ reference. */
export function hardwareOBJ(items:HardwarePrimitive[]):string{
 let lines=['# Delta Joinery parametric hardware references; units mm; not manufacturer CAD'],offset=0;
 for(const p of items){
  lines.push('o '+p.name.replace(/[^\w-]/g,'_'));
  const pts:number[][]=[],faces:number[][]=[];
  if(p.shape==='box'){
   for(const [x,y,z] of [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]])pts.push([p.x+x*p.w/2,p.y+y*p.h/2,p.z+z*p.d/2]);
   faces.push([1,4,3,2],[5,6,7,8],[1,2,6,5],[2,3,7,6],[3,4,8,7],[4,1,5,8]);
  }else{
   const n=20;
   for(const end of [-1,1])for(let i=0;i<n;i++){const a=i*Math.PI*2/n,c=Math.cos(a),s=Math.sin(a);pts.push(p.axis==='x'?[p.x+end*p.w/2,p.y+c*p.h/2,p.z+s*p.d/2]:p.axis==='z'?[p.x+c*p.w/2,p.y+s*p.h/2,p.z+end*p.d/2]:[p.x+c*p.w/2,p.y+end*p.h/2,p.z+s*p.d/2]);}
   faces.push(Array.from({length:n},(_,i)=>n-i),Array.from({length:n},(_,i)=>n+i+1));
   for(let i=0;i<n;i++){const j=(i+1)%n;faces.push([i+1,j+1,j+n+1,i+n+1]);}
  }
  lines.push(...pts.map(v=>'v '+v.map(n=>n.toFixed(5)).join(' ')),...faces.map(f=>'f '+f.map(i=>offset+i).join(' ')));offset+=pts.length;
 }
 return lines.join('\n')+'\n';
}

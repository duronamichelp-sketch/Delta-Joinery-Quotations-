import {roomDoorFrame,roomDoorGeometry,roomDoorIssue,roomDoorSize} from './quickDrawRoomDoor';
import {defaultHandle,handleStyles,hingeHardware,hingeScrewOffsets,lockLayout,hardwarePrimitives} from './quickDrawRoomDoorHardware';
import type {RoomObject} from './quickDrawings';
const mm=(n:number)=>String(Math.round(n*20)/20);
export async function makeRoomDoorPdf(doors:RoomObject[],project='Room doors'){
 const {jsPDF}=await import('jspdf');
 const doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a4'});
 let page=0;
 const title=(name:string,sub:string)=>{
  if(page++)doc.addPage();doc.setFillColor('#153f36');doc.rect(0,0,297,23,'F');doc.setTextColor('#ffffff');doc.setFont('helvetica','bold');doc.setFontSize(15);doc.text('DELTA JOINERY | '+name,12,14);
  doc.setTextColor('#253a42');doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text(doc.splitTextToSize(sub,270).slice(0,2),12,31);
 };
 const rows=(data:[string,string][],x:number,y:number,width:number,spacing=7)=>{
  doc.setFontSize(9);
  for(const [i,[label,value]] of Array.from(data.entries())){
   if(i%2===0){doc.setFillColor('#eef2f3');doc.rect(x,y-4,width,spacing,'F');}
   doc.setTextColor('#21343a');doc.setFontSize(8);doc.setFont('helvetica','bold');const labels=doc.splitTextToSize(label,width*.49-4);doc.text(labels,x+2,y-(labels.length>1?1.5:0));doc.setFont('helvetica','normal');const values=doc.splitTextToSize(value,width*.51-4);doc.text(values,x+width-2,y-(values.length>1?1.5:0),{align:'right'});y+=spacing;
  }return y;
 };
 const subtitle=(t:string,x:number,y:number)=>{doc.setFont('helvetica','bold');doc.setFontSize(11);doc.setTextColor('#153f36');doc.text(t,x,y);};
 for(const [index,o] of Array.from(doors.entries())){
  const s=o.roomDoor;if(!s)continue;const issue=roomDoorIssue(s);if(issue)throw Error(issue);
  const number=index+1,g=roomDoorGeometry(s),size=roomDoorSize(s),f=roomDoorFrame(s),hh=hingeHardware(s),ha=s.handleSpec??defaultHandle,lock=lockLayout(s),label=project+' | Door '+number+' - '+(o.label??s.use)+' | All dimensions in mm';
  title('DOOR SET ELEVATION',label);
  const scale=Math.min(103/(size.width+Math.max(f.front.left,f.back.left)+Math.max(f.front.right,f.back.right)),143/(size.height+Math.max(f.front.head,f.back.head))),cx=75,base=188;
  const box=(x:number,y:number,w:number,h:number,fill:string)=>{doc.setFillColor(fill);doc.setDrawColor('#56646a');doc.rect(cx+(x-w/2)*scale,base-(y+h/2)*scale,w*scale,h*scale,'FD');};
  // Display the visible front architraves, not the rear duplicated profiles.
  for(const b of g.frame.filter(b=>!b.name.startsWith('Back Architrave')&&!b.name.includes('stop')))box(b.x,b.y,b.width,b.height,b.finish??s.frameFinish);
  box(g.leafX,g.bottom+s.leafHeight/2,s.leafWidth,s.leafHeight,s.finish);
  doc.setDrawColor('#ad3535');doc.setTextColor('#ad3535');doc.setFontSize(8);
  for(const [i,y] of Array.from(g.hingeCentres.entries())){
   const px=cx+g.pivotX*scale,py=base-(g.bottom+y)*scale;
   doc.setFillColor('#858f94');doc.rect(px-1.1,py-s.hingeHeight*scale/2,2.2,s.hingeHeight*scale,'F');
   const end=g.side===1?px-12:px+12;doc.line(px,py,end,py);doc.text('H'+(i+1),end+(g.side===1?-1:1),py-1,{align:g.side===1?'right':'left'});
  }
  for(const hole of g.holes){const x=cx+(g.leafX+hole.x)*scale,y=base-(g.bottom+hole.y)*scale;doc.setDrawColor('#353535');doc.circle(x,y,Math.max(.7,hole.diameter*scale/2),'S');}
  doc.setDrawColor('#ad3535');doc.line(cx-size.width*scale/2,base+4,cx+size.width*scale/2,base+4);doc.text(mm(size.width)+' frame width',cx,base+8,{align:'center'});
  subtitle('Door and opening dimensions',142,44);
  rows([['Leaf W × H × T',mm(s.leafWidth)+' × '+mm(s.leafHeight)+' × '+mm(s.thickness)],['Outside frame W × H × D',mm(size.width)+' × '+mm(size.height)+' × '+mm(size.depth)],['Clear lining opening W × H',mm(s.leafWidth+2*s.sideGap)+' × '+mm(s.leafHeight+s.headGap+s.bottomGap)],['Side / head / bottom gaps', [s.sideGap,s.headGap,s.bottomGap].map(mm).join(' / ')],['Threshold',mm(s.threshold)],['Hinged side / opening',s.hinges+' / '+s.swing],['Current swing angle',s.angle+' degrees'],['Leaf floor clearance',mm(g.bottom)],['Installed base elevation',mm(o.elevation)],['Handle centre from leaf bottom',mm(s.handleHeight)],['Handle above frame base',mm(g.bottom+s.handleHeight)],['Lock preset',s.lockSpec?.preset??'No mortice body selected'],['Handle style',handleStyles.find(t=>t.id===ha.style)?.label??ha.style],['Handle finish / frame finish',ha.finish+' / '+s.frameFinish]],142,53,143,8);
  doc.setFontSize(8);doc.setTextColor('#526369');doc.text('Elevation is schematic; use stated dimensions, not PDF scale.',12,201);
  title('FRAME & ARCHITRAVE CUT SCHEDULE',label);
  subtitle('Individual timber / lining components',12,44);
  rows(g.frame.map(b=>[b.name,mm(b.width)+' W × '+mm(b.height)+' H × '+mm(b.depth)+' D']),12,53,145,7.3);
  subtitle('Frame and finish details',169,44);
  rows([['Left jamb thickness',mm(f.left)],['Right jamb thickness',mm(f.right)],['Head lining thickness',mm(f.head)],['Lining depth',mm(s.liningDepth)],['Stop width / depth',mm(s.stopWidth)+' / '+mm(s.stopDepth)],['Front arch L / R / H',[f.front.left,f.front.right,f.front.head].map(mm).join(' / ')],['Front arch thickness',mm(f.front.depth)],['Front arch finish',f.front.finish],['Back arch L / R / H',[f.back.left,f.back.right,f.back.head].map(mm).join(' / ')],['Back arch thickness',mm(f.back.depth)],['Back arch finish',f.back.finish],['Frame finish',s.frameFinish]],169,53,116,8);
  doc.setFontSize(8);doc.setTextColor('#526369');doc.text('Schedule uses square-ended jambs and trims; allow mitre / scribe / fitting allowances separately.',12,193);
  title('HINGE SETTING OUT & FIXINGS',label);
  subtitle('Hinge positions - measured from the leaf bottom and top',12,44);
  rows(g.hingeCentres.map((centre,i)=>['H'+(i+1)+' centre / centre from top / rebate start',mm(centre)+' / '+mm(s.leafHeight-centre)+' / '+mm(centre-s.hingeHeight/2)]),12,53,139,8);
  subtitle('Hinge details (each leaf)',12,105);
  rows([['Height / leaf width / thickness',[s.hingeHeight,s.hingeWidth,s.hingeThickness].map(mm).join(' / ')],['Pin diameter',mm(hh.pinDiameter)],['Rebate depth',mm(hh.rebateDepth)],['Screw size / qty per hinge leaf',mm(hh.screwDiameter)+' × '+mm(hh.screwLength)+' / '+hh.screwCount],['Screw offset from swing face',mm(hh.screwFromEdge)],['Screw end inset',mm(hh.screwInset)],['Total hinge screws',String(s.hingeCount*hh.screwCount*2)]],12,114,139,8);
  subtitle('Hinge edge detail (one hinge)',165,44);
  const hs=Math.min(105/s.hingeHeight,75/s.hingeWidth),hx=203,hy=55;doc.setFillColor('#dce2e5');doc.setDrawColor('#596468');doc.rect(hx,hy,s.hingeWidth*hs,s.hingeHeight*hs,'FD');
  for(const dy of hingeScrewOffsets(s)){const sy=hy+(s.hingeHeight/2-dy)*hs,sx=hx+hh.screwFromEdge*hs;doc.setFillColor('#bd7234');doc.circle(sx,sy,hh.screwDiameter*hs/2,'F');}
  rows([['Screw Y offsets from hinge bottom',hingeScrewOffsets(s).map(dy=>mm(dy+s.hingeHeight/2)).join(' / ')],['Pin diameter / rebate depth',mm(hh.pinDiameter)+' / '+mm(hh.rebateDepth)]],158,176,127,7);
  doc.setFontSize(8);doc.setTextColor('#526369');doc.text('Verify fixing pattern, load rating and routing template against the selected hinge before machining.',12,201);
  title('HANDLE, LOCK & STRIKE',label);
  subtitle('Door-face holes (front view, left / bottom datum)',12,44);
  rows(g.holes.map(h=>[h.name,'X '+mm(h.x+s.leafWidth/2)+' / Y '+mm(h.y)+' / Dia '+mm(h.diameter)+' through']),12,53,150,8);
  const hardware=hardwarePrimitives(s,g);
  subtitle('Hardware / fixing dimensions',12,82);
  rows([['Handle backset / height',mm(s.backset)+' / '+mm(s.handleHeight)],['Lever length / projection',mm(ha.length)+' / '+mm(ha.projection)],['Rose width / fixing pitch',mm(ha.roseWidth)+' / '+mm(ha.screwPitch)],['Handle screws',mm(ha.screwDiameter)+' × '+mm(ha.screwLength)],['Handle screw offsets from spindle',mm(-ha.screwPitch/2)+' / '+mm(ha.screwPitch/2)],['Visible screw head count',String(hardware.filter(p=>p.name.endsWith(' head')).length)]],12,91,150,8);
  subtitle('Mortice case and keeper setting out',174,44);
  if(lock){const l=lock.l;
   rows([['Case depth from latch edge',mm(l.caseDepth)],['Case height / thickness',mm(l.caseHeight)+' / '+mm(l.caseWidth)],['Case bottom / top from leaf bottom',mm(lock.bottom)+' / '+mm(lock.top)],['Pocket depth incl clearance',mm(l.caseDepth+l.clearance)],['Pocket height / width incl clearance',mm(l.caseHeight+l.clearance*2)+' / '+mm(l.caseWidth+l.clearance*2)],['Forend H × W × recess',[l.forendHeight,l.forendWidth,l.forendDepth].map(mm).join(' × ')],['Forend bottom / top (leaf)',mm(lock.forendBottom)+' / '+mm(lock.forendTop)],['Strike H × W × recess',[l.strikeHeight,l.strikeWidth,l.strikeDepth].map(mm).join(' × ')],['Strike bottom / top (frame)',mm(g.bottom+lock.strikeBottom)+' / '+mm(g.bottom+lock.strikeTop)],['Strike centre from frame base',mm(g.bottom+lock.centre)],['Keeper recess depth / latch travel',mm(l.keepDepth)+' / '+mm(l.boltThrow)],['Lock fixing length',mm(l.screwLength)],['Lower lock centre (leaf)',l.kind==='latch'?'Not applicable':mm(lock.deadboltY)]],174,53,111,8);
  }else{doc.setFontSize(10);doc.text('No mortice lock body selected.',174,53);}
  if(lock){const l=lock.l,sc=Math.min(24/l.forendHeight,35/l.caseDepth),x=52,y=149;
   doc.setDrawColor('#42606c');doc.setFillColor('#dce7eb');doc.rect(x,y,l.caseDepth*sc,l.caseHeight*sc,'FD');doc.setFillColor('#a4a9ad');doc.rect(x+l.caseDepth*sc-1,y-(l.forendHeight-l.caseHeight)*sc/2,1,l.forendHeight*sc,'F');
   doc.setDrawColor('#b04747');doc.circle(x+(l.caseDepth-s.backset)*sc,y+l.spindleFromTop*sc,1.3,'S');if(l.kind!=='latch')doc.circle(x+(l.caseDepth-s.backset)*sc,y+(l.spindleFromTop+s.lockDrop)*sc,1.2,'S');
   doc.setFontSize(8);doc.setTextColor('#253a42');doc.text('Lock cutaway (schematic)',88,157);doc.text('Case '+mm(l.caseDepth)+' x '+mm(l.caseHeight)+' mm',88,163);doc.text('Backset '+mm(s.backset)+' mm',88,169);
  }
  doc.setFontSize(8);doc.setTextColor('#526369');doc.text(doc.splitTextToSize('Design reference only. Generic hardware models and editable dimensions are not an approved manufacturer routing template. Confirm actual lock, hinge and handle geometry with the specified hardware. Architectural doors are not included in cabinet CNC exports.',270),12,183);
 }
 if(!page)throw Error('Select a room door before printing.');
 for(let i=1;i<=page;i++){doc.setPage(i);doc.setFontSize(8);doc.setTextColor('#526369');doc.text('ROOM DOOR WORKSHOP DRAWING',12,207);doc.text(i+' / '+page,285,207,{align:'right'});}
 return doc;
}
export async function downloadRoomDoorPdf(doors:RoomObject[],project='Room doors'){const doc=await makeRoomDoorPdf(doors,project);doc.save((project||'Room-doors').replace(/[^\w-]+/g,'-')+'-room-door-details.pdf');}

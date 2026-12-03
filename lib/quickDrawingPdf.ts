import {templates,wallView,floorPlan,shelfMeasurements,shelfAnnotations,shelfMm,unitDimensions,type ReferenceDesign,type View} from './quickDrawings';

export async function exportQuickDrawing(design:ReferenceDesign,size:NonNullable<ReturnType<typeof unitDimensions>>,showDoors:boolean,transparentWalls=false){
 const {jsPDF}=await import('jspdf');
 const doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a4'});
 const name=design.name.trim()||'Untitled drawing';
 const plan=floorPlan(design);
 doc.setFont('helvetica','bold');
 doc.setFontSize(18);
 doc.setTextColor('#16363f');
 doc.text('Delta Joinery · Quick Drawing',14,17);
 doc.setFont('helvetica','normal');
 doc.setFontSize(11);
 doc.text(doc.splitTextToSize(name,267).slice(0,2),14,25);
 doc.text(`${(design.adjacentUnits?.length??0)>0?'Wall run: '+(1+(design.adjacentUnits?.length??0))+' units':templates[design.type].label} | ${plan?shelfMm(plan.width)+' x '+shelfMm(plan.depth):size.width+' x '+size.depth} mm footprint | ${size.height} mm first unit height`,14,38);
 doc.setDrawColor('#88a9ad');
 doc.line(14,42,283,42);

 const views:View[]=['front','side','isometric'];
 const pictures=views.map(view=>wallView(design,view,showDoors,transparentWalls)!);
 const scale=Math.min(70/Math.max(...pictures.map(pic=>pic.width)),100/Math.max(...pictures.map(pic=>pic.height)));
 pictures.forEach((pic,index)=>{
  const center=54+index*94;
  const x=center-pic.width*scale/2;
  const y=65+(100-pic.height*scale)/2;
  doc.setFont('helvetica','bold');
  doc.setFontSize(11);
  doc.text([plan?.hasCorners?'Unfolded fronts':'Front elevation','Side elevation','Isometric'][index],center,54,{align:'center'});
  for(const face of pic.faces){
   const [start]=face.points;
   const steps=face.points.slice(1).map((point,i)=>[(point[0]-face.points[i][0])*scale,(point[1]-face.points[i][1])*scale]);
   doc.setDrawColor('#28474f');
   doc.setLineWidth(.3);
   doc.setLineDashPattern(face.dashed?[1,1]:[],0);
   if(face.fill!=='none')doc.setFillColor(face.fill);
   doc.lines(steps,x+start[0]*scale,y+start[1]*scale,[1,1],face.fill==='none'?'S':'FD',true);
  }
  doc.setLineDashPattern([],0);
  doc.setFont('helvetica','normal');
  doc.setFontSize(10);
  const caption=index===0?`${pic.wallWidth} mm wide × ${pic.wallHeight} mm high`:
   index===1?`${pic.wallDepth} mm deep × ${pic.wallHeight} mm high`:`${pic.wallWidth} × ${pic.wallHeight} × ${pic.wallDepth} mm`;
  doc.text(caption,center,172,{align:'center'});
 });
 if(design.notes.trim()){
  doc.setFont('helvetica','bold');
  doc.text('Job notes',14,181);
  doc.setFont('helvetica','normal');
  doc.text(doc.splitTextToSize(design.notes.trim(),268),14,187);
 }
 doc.setFontSize(9);
 doc.text('Reference drawing · Read the marked dimensions in millimetres.',14,203);
 if(plan){
  const pic=wallView(design,'top',false)!;
  doc.addPage();doc.setTextColor('#16363f');doc.setFont('helvetica','bold');doc.setFontSize(16);doc.text('Delta Joinery | Top plan',14,18);
  doc.setFont('helvetica','normal');doc.setFontSize(10);doc.text('Overall footprint: '+shelfMm(plan.width)+' x '+shelfMm(plan.depth)+' mm',14,29);
  const ratio=Math.min(175/pic.width,130/pic.height),x=185-pic.width*ratio/2,y=43;
  for(const face of pic.faces){
   const [p]=face.points;
   const steps=face.points.slice(1).map((q,j)=>[(q[0]-face.points[j][0])*ratio,(q[1]-face.points[j][1])*ratio]);
   doc.setDrawColor('#28474f');doc.setLineWidth(.3);doc.setFillColor(face.fill);
   doc.lines(steps,x+p[0]*ratio,y+p[1]*ratio,[1,1],'FD',true);
  }
  doc.setFontSize(8);
  plan.items.forEach(item=>{const cx=item.corners.reduce((a,p)=>a+p[0],0)/4-plan.minX,cy=item.corners.reduce((a,p)=>a+p[1],0)/4-plan.minZ;doc.text('U'+(item.index+1),x+cx*ratio,y+cy*ratio,{align:'center'});});
  doc.setFontSize(10);doc.setFont('helvetica','bold');doc.text('Carcass runs',14,44);
  doc.setFont('helvetica','normal');doc.setFontSize(9);
  plan.runs.slice(0,14).forEach((run,i)=>doc.text('Run '+(i+1)+': '+shelfMm(run.length)+' mm',14,54+i*7));
  doc.setFontSize(8);doc.text('Green edges indicate unit fronts. Corner allowances must be verified on site.',14,190);
 }
 const units=[design,...(design.adjacentUnits??[])];
 for(let i=0;i<units.length;i++){
  const unit=units[i];
  if(i===0&&!shelfMeasurements(unit).length&&!design.adjacentUnits?.length)continue;
  doc.addPage();doc.setFont('helvetica','bold');doc.setFontSize(16);doc.text('Unit '+(i+1)+' - dimensions and shelf positions',14,18);
  doc.setFont('helvetica','normal');doc.setFontSize(11);doc.text(unit.width+' x '+unit.height+' x '+unit.depth+' mm | '+unit.thickness+' mm panels',14,30);
  const rows=shelfMeasurements(unit);
  const single={...unit,adjacentUnits:[]};
  const front=wallView(single,'front',false);
  if(front){
   const ratio=Math.min(105/front.width,142/front.height),x=210-front.width*ratio/2,y=43;
   for(const face of front.faces){
    const [p]=face.points;
    const steps=face.points.slice(1).map((q,j)=>[(q[0]-face.points[j][0])*ratio,(q[1]-face.points[j][1])*ratio]);
    doc.setDrawColor('#28474f');doc.setLineWidth(.25);
    if(face.fill!=='none')doc.setFillColor(face.fill);
    doc.lines(steps,x+p[0]*ratio,y+p[1]*ratio,[1,1],face.fill==='none'?'S':'FD',true);
   }
   for(const a of shelfAnnotations(single)){
    const xx=x+a.x*ratio,yy=y+a.y*ratio,prev=y+a.previousY*ratio;
    doc.setDrawColor('#477664');doc.line(xx,yy,xx,prev);doc.line(xx-1,yy,xx+1,yy);doc.line(xx-1,prev,xx+1,prev);
    doc.setTextColor('#174936');doc.setFontSize(7);
    doc.text(shelfMm(a.spacing),xx+2,(yy+prev)/2,{angle:90,align:'center'});
    doc.text(shelfMm(a.centre),x+a.labelX*ratio,yy-1,{align:'center'});
   }
  }
  doc.setTextColor('#16363f');doc.setFontSize(9);doc.setFont('helvetica','bold');
  doc.text('Shelf',14,42);doc.text('Centre from base',35,42);doc.text('Clear gap',78,42);doc.text('Thickness',112,42);
  doc.setFont('helvetica','normal');
  rows.forEach((row,n)=>{
   const y=49+n*6.5;
   doc.text(String(n+1),14,y);doc.text(shelfMm(row.centre)+' mm',40,y);doc.text(shelfMm(row.clearGap)+' mm',78,y);doc.text(unit.thickness+' mm',112,y);
  });
  doc.setFontSize(8);doc.text('Centre heights from outside base; table gaps are clear openings. Drawing lines show centre spacing.',14,190);
 }
 const totals:Record<string,number>={'Side panels / gables':0,'Top panel':0,'Bottom panel':0,'Fixed shelves':0,'Doors':0};
 const schedules=units.map((unit,i)=>{
  const u=unitDimensions(unit)!;
  const rows:{label:string;qty:number;size:string;note:string}[]=[];
  const add=(label:string,qty:number,w:number,h:number,note:string)=>{if(qty>0){rows.push({label,qty,size:shelfMm(w)+' x '+shelfMm(h)+' x '+shelfMm(u.thickness),note});totals[label]=(totals[label]??0)+qty;}};
  add('Side panels / gables',2,u.height,u.depth,'Full height');
  add('Top panel',1,u.width-2*u.thickness,u.depth,'Between gables');
  add('Bottom panel',1,u.width-2*u.thickness,u.depth,'Between gables');
  add('Fixed shelves',u.shelves,u.width-2*u.thickness,u.depth,'Fixed shelf allowance');
  add('Doors',u.doors,u.width/u.doors-4,u.height-4,'Nominal drawn overlay size');
  if(unit.custom)for(const p of unit.pieces??[]){
   if(p.type==='shelf')add('Fixed shelves',1,p.width,u.depth,'Custom shelf allowance');
   else if(p.type==='divider')add('Divider',1,p.height,u.depth,'Reference size');
   else add(p.type==='door'?'Doors':'Drawer front',1,p.width,p.height,'Reference size');
  }
  return {i,u,rows};
 });
 const pageHeading=(title:string,subtitle:string)=>{
  doc.addPage();doc.setFillColor('#123d30');doc.rect(0,0,297,30,'F');
  doc.setTextColor('#ffffff');doc.setFont('helvetica','bold');doc.setFontSize(16);doc.text('DELTA JOINERY',14,13);
  doc.setFontSize(10);doc.text(title,283,20,{align:'right'});
  doc.setTextColor('#183f32');doc.setFont('helvetica','normal');doc.setFontSize(10);doc.text(subtitle,14,39);
 };
 for(const schedule of schedules){
  const {i,u,rows}=schedule;
  const heading=()=>{pageHeading('COMPONENT SCHEDULE','Unit '+(i+1)+' | '+u.width+' x '+u.height+' x '+u.depth+' mm');
   doc.setFillColor('#e5eee8');doc.rect(14,47,269,10,'F');
   doc.setFont('helvetica','bold');doc.setFontSize(10);doc.text('Component',18,54);doc.text('Qty',99,54);doc.text('Size (mm)',120,54);doc.text('Construction notes',207,54);};
  heading();let y=57;
  rows.forEach((row,n)=>{
   if(y+10>185){heading();y=57;}
   if(n%2===0){doc.setFillColor('#f2f6f3');doc.rect(14,y,269,10,'F');}
   doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor('#183f32');
   doc.text(row.label,18,y+7);doc.text(String(row.qty),99,y+7);doc.text(row.size,120,y+7);doc.setFontSize(9);doc.text(row.note,207,y+7);y+=10;
  });
  doc.setFont('helvetica','bold');doc.setFontSize(10);doc.text('Total listed components: '+rows.reduce((sum,r)=>sum+r.qty,0),18,y+8);
  if(units.length===1){doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text('Side panels: '+totals['Side panels / gables']+' | Tops: '+totals['Top panel']+' | Bottoms: '+totals['Bottom panel']+' | Fixed shelves: '+totals['Fixed shelves']+' | Doors: '+totals['Doors'],18,y+16);}
  doc.setFont('helvetica','normal');doc.setFontSize(8);doc.text('Reference dimensions only. Verify machining allowances, back construction, door clearances and hardware before cutting.',14,195);
 }
 if(units.length>1){
 pageHeading('WALL RUN TOTALS',units.length+' unit(s) | All listed components');
 let totalY=48;
 Object.keys(totals).forEach((label,i)=>{
  if(totalY+9>185){pageHeading('WALL RUN TOTALS','Continued');totalY=48;}
  if(i%2===0){doc.setFillColor('#f2f6f3');doc.rect(14,totalY,269,9,'F');}
  doc.setFont('helvetica','normal');doc.setFontSize(11);doc.setTextColor('#183f32');doc.text(label,18,totalY+6);doc.text(String(totals[label]),278,totalY+6,{align:'right'});totalY+=9;
 });
 doc.setFont('helvetica','bold');doc.text('Grand total: '+Object.values(totals).reduce((a,b)=>a+b,0),18,totalY+9);
 doc.setFont('helvetica','normal');doc.setFontSize(8);doc.text('Shelves counted as fixed unless separately specified. Back panels and hardware excluded.',14,195);
 }
 const pageCount=doc.getNumberOfPages();
 for(let p=1;p<=pageCount;p++){doc.setPage(p);doc.setTextColor('#52685d');doc.setFontSize(8);doc.setFont('helvetica','normal');doc.text('Delta Joinery | Reference drawing',14,207);doc.text(p+' / '+pageCount,283,207,{align:'right'});}
 doc.save((name.replace(/[^\w-]+/g,'-').replace(/^-+|-+$/g,'')||'quick-drawing')+'.pdf');
}

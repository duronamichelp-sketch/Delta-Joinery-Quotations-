import {templates,wallView,shelfMeasurements,shelfAnnotations,shelfMm,unitDimensions,type ReferenceDesign,type View} from './quickDrawings';

export async function exportQuickDrawing(design:ReferenceDesign,size:NonNullable<ReturnType<typeof unitDimensions>>,showDoors:boolean,transparentWalls=false){
 const {jsPDF}=await import('jspdf');
 const doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a4'});
 const name=design.name.trim()||'Untitled drawing';
 doc.setFont('helvetica','bold');
 doc.setFontSize(18);
 doc.setTextColor('#16363f');
 doc.text('Delta Joinery · Quick Drawing',14,17);
 doc.setFont('helvetica','normal');
 doc.setFontSize(11);
 doc.text(doc.splitTextToSize(name,267).slice(0,2),14,25);
 doc.text(`${(design.adjacentUnits?.length??0)>0?'Wall run: '+(1+(design.adjacentUnits?.length??0))+' units':templates[design.type].label} | ${[design,...(design.adjacentUnits??[])].reduce((sum,u)=>sum+Number(u.width),0)} mm overall width | ${size.height} mm first unit height`,14,38);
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
  doc.text(['Front elevation','Side elevation','Isometric'][index],center,54,{align:'center'});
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
  doc.text('Shelf',14,42);doc.text('Centre from base',40,42);doc.text('From previous centre / base',82,42);
  doc.setFont('helvetica','normal');
  rows.forEach((row,n)=>{
   const y=49+n*6.5;
   doc.text(String(n+1),14,y);doc.text(shelfMm(row.centre)+' mm',40,y);doc.text(shelfMm(row.spacing)+' mm',82,y);
  });
  doc.setFontSize(8);doc.text('All heights measured from outside bottom to shelf centre.',14,190);
 }
 doc.save((name.replace(/[^\w-]+/g,'-').replace(/^-+|-+$/g,'')||'quick-drawing')+'.pdf');
}

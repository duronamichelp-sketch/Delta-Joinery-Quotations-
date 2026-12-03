import {templates,wallView,type ReferenceDesign,type View,type unitDimensions} from './quickDrawings';

export async function exportQuickDrawing(design:ReferenceDesign,size:NonNullable<ReturnType<typeof unitDimensions>>,showDoors:boolean){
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
 const pictures=views.map(view=>wallView(design,view,showDoors)!);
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
  if(i===0&&!unit.shelfHeights?.some(Boolean)&&!design.adjacentUnits?.length)continue;
  doc.addPage();doc.setFont('helvetica','bold');doc.setFontSize(16);doc.text('Unit '+(i+1)+' - dimensions and shelf positions',14,18);
  doc.setFont('helvetica','normal');doc.setFontSize(11);doc.text(unit.width+' x '+unit.height+' x '+unit.depth+' mm | '+unit.thickness+' mm panels',14,30);
  const levels=unit.shelfHeights??[];
  for(let n=0;n<Number(unit.shelves);n++){doc.text('Shelf '+(n+1)+': '+(levels[n]?levels[n]+' mm from outside bottom to top face':'Equal spacing (automatic)'),14,42+n*7);}
 }
 doc.save((name.replace(/[^\w-]+/g,'-').replace(/^-+|-+$/g,'')||'quick-drawing')+'.pdf');
}

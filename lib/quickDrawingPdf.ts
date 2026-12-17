import {printMaterialTotals,printUnitDetails,printWorkshopBreakdown} from './quickDrawPdfDetails';
import {drawingCutParts,elevationWidth,panelHoleAnnotations,templates,wallView,floorPlan,shelfMeasurements,shelfMm,unitDimensions,type ReferenceDesign} from './quickDrawings';
import {assertMachiningReady,machiningPanels,featureDepth,featureSize,featureLabel,featureContour,featureMark,centreDimensions,type MachiningOperation} from './quickDrawMachining';
import {hardwareReferencePositions} from './quickDrawHardwareDrilling';
import type {ReportImage,ReportPlan} from './quickDrawReport';

export type DrawingPdfOptions={images:ReportImage[];technical?:boolean;scopeLabel:string;plan?:ReportPlan;materialPlan?:ReportPlan;materialIndices?:number[];printWindow?:Window};

export async function exportQuickDrawing(design:ReferenceDesign,size:NonNullable<ReturnType<typeof unitDimensions>>,showDoors:boolean,transparentWalls=false,workspaceImage?:{data:string;width:number;height:number},options?:DrawingPdfOptions){
 const {jsPDF}=await import('jspdf');
 if(!options)assertMachiningReady(design);
 const doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a4'});
 const name=design.name.trim()||'Untitled drawing';
 const plan=options?.plan??floorPlan(design);
 if(!options){
 doc.setFont('helvetica','bold');
 doc.setFontSize(18);
 doc.setTextColor('#16363f');
 doc.text('Delta Joinery · Quick Drawing',14,17);
 doc.setFont('helvetica','normal');
 doc.setFontSize(11);
 doc.text(doc.splitTextToSize(name,267).slice(0,2),14,25);
 doc.text(`${(design.adjacentUnits?.length??0)>0?'Wall run: '+(1+(design.adjacentUnits?.length??0))+' units':templates[design.type].label} | ${plan?shelfMm(plan.width)+' x '+shelfMm(plan.depth):size.width+' x '+size.depth} mm footprint | ${size.totalHeight} mm first unit overall height`,14,38);
 doc.setDrawColor('#88a9ad');
 doc.line(14,42,283,42);
 }

 const units=[design,...(design.adjacentUnits??[])];
 const finish=()=>{
  const pageCount=doc.getNumberOfPages();
  for(let p=1;p<=pageCount;p++){doc.setPage(p);doc.setTextColor('#52685d');doc.setFontSize(8);doc.setFont('helvetica','normal');doc.text('Delta Joinery | '+(options?.scopeLabel??'Reference drawing'),14,207);doc.text(p+' / '+pageCount,283,207,{align:'right'});}
  if(options?.printWindow){options.printWindow.location.href=doc.output('bloburl').toString();return;}
  doc.save((name+(options&&options.scopeLabel!=='Full project'?' - '+options.scopeLabel:'')).replace(/[^\w-]+/g,'-').replace(/-+/g,'-').replace(/^-+|-+$/g,'')+'.pdf');
 };
 if(options){
  if(!options.images.length)throw new Error('Choose at least one 3D image for the report.');
  for(const [index,image] of Array.from(options.images.entries())){
   if(index)doc.addPage();
   doc.setFillColor('#123d30');doc.rect(0,0,297,23,'F');
   doc.setTextColor('#ffffff');doc.setFont('helvetica','bold');doc.setFontSize(16);doc.text('DELTA JOINERY | 3D DRAWING',14,14);
   doc.setTextColor('#183f32');doc.setFontSize(11);doc.text(doc.splitTextToSize(name+' | '+image.caption,269).slice(0,2),14,33);
   const scale=Math.min(269/image.width,150/image.height);
   doc.addImage(image.data,'PNG',148.5-image.width*scale/2,44+(150-image.height*scale)/2,image.width*scale,image.height*scale,undefined,'FAST');
  }
  const materialPlan=options.materialPlan??plan;
  if(materialPlan){
   const heading=(title:string,subtitle:string)=>{
    doc.addPage();doc.setFillColor('#123d30');doc.rect(0,0,297,23,'F');doc.setTextColor('#ffffff');doc.setFont('helvetica','bold');doc.setFontSize(15);doc.text('DELTA JOINERY | '+title,14,14);
    doc.setTextColor('#183f32');doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text(doc.splitTextToSize(subtitle,269).slice(0,2),14,33);
   };
   printWorkshopBreakdown(doc,heading,materialPlan,options.materialIndices??materialPlan.items.map(item=>item.index),options.scopeLabel);
  }
  finish();return;
 }else{
 const pic=wallView(design,'isometric',showDoors,transparentWalls)!;
 const scale=Math.min(257/pic.width,118/pic.height);
 const x=148.5-pic.width*scale/2,y=49+(118-pic.height*scale)/2;
 if(workspaceImage){const s=Math.min(257/workspaceImage.width,118/workspaceImage.height);doc.addImage(workspaceImage.data,'PNG',148.5-workspaceImage.width*s/2,49+(118-workspaceImage.height*s)/2,workspaceImage.width*s,workspaceImage.height*s);}
 else for(const face of pic.faces){
  const [p]=face.points;
  const steps=face.points.slice(1).map((q,i)=>[(q[0]-face.points[i][0])*scale,(q[1]-face.points[i][1])*scale]);
  doc.setDrawColor('#28474f');doc.setLineWidth(.25);doc.setLineDashPattern(face.dashed?[1,1]:[],0);
  if(face.fill!=='none')doc.setFillColor(face.fill);
  doc.lines(steps,x+p[0]*scale,y+p[1]*scale,[1,1],face.fill==='none'?'S':'FD',true);
 }
 doc.setLineDashPattern([],0);doc.setFont('helvetica','bold');doc.setFontSize(11);
 doc.text('Complete assembly | '+units.length+' unit(s) | '+shelfMm(pic.wallWidth)+' x '+shelfMm(pic.wallHeight)+' x '+shelfMm(pic.wallDepth)+' mm',148.5,174,{align:'center'});
 if(design.notes.trim()){doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text(doc.splitTextToSize('Notes: '+design.notes.trim(),267).slice(0,4),14,184);}

 }
 // Actual floor plan preserves every placed object's position and rotation.
 if(plan){
 doc.addPage();doc.setFillColor('#123d30');doc.rect(0,0,297,23,'F');doc.setTextColor('#ffffff');doc.setFont('helvetica','bold');doc.setFontSize(15);doc.text('DELTA JOINERY | ACTUAL FLOOR PLAN',14,14);
 doc.setTextColor('#183f32');doc.setFont('helvetica','normal');doc.setFontSize(10);doc.text('Actual layout | '+shelfMm(plan.width)+' x '+shelfMm(plan.depth)+' mm | Unit fronts marked in green',14,31);
 const ps=Math.min(255/Math.max(1,plan.width),145/Math.max(1,plan.depth));const px=148.5-plan.width*ps/2,py=45+(145-plan.depth*ps)/2;
 const project=(p:number[])=>[px+(p[0]-plan.minX)*ps,py+(p[1]-plan.minZ)*ps];
 for(const item of [...plan.items].sort((a,b)=>a.size.elevation-b.size.elevation)){const pts=item.corners.map(project),p=pts[0];doc.setFillColor(item.size.solid?'#f0e2c8':'#dceae2');doc.setDrawColor('#28474f');doc.setLineWidth(.3);doc.lines(pts.slice(1).map((q,i)=>[q[0]-pts[i][0],q[1]-pts[i][1]]),p[0],p[1],[1,1],'FD',true);doc.setDrawColor('#24734d');doc.setLineWidth(.6);doc.line(p[0],p[1],pts[1][0],pts[1][1]);doc.setFontSize(8);doc.text('U'+(item.index+1),pts.reduce((a,q)=>a+q[0]/pts.length,0),pts.reduce((a,q)=>a+q[1]/pts.length,0),{align:'center'});}
 for(const filler of plan.fillers){
  const pts=filler.corners.map(project),p=pts[0];
  doc.setFillColor('#c7dde1');doc.setDrawColor('#28474f');doc.setLineWidth(.3);
  doc.lines(pts.slice(1).map((q,i)=>[q[0]-pts[i][0],q[1]-pts[i][1]]),p[0],p[1],[1,1],'FD',true);
 }

 }
 // Supplemental unfolded elevation for shelf dimensions.
 doc.addPage();
 doc.setFillColor('#123d30');doc.rect(0,0,297,23,'F');
 doc.setTextColor('#ffffff');doc.setFont('helvetica','bold');doc.setFontSize(15);
 doc.text('DELTA JOINERY | '+(plan?.hasCorners||plan?.hasManualPositions?'UNFOLDED COMPONENT ELEVATIONS':'FRONT ELEVATION'),14,14);
 doc.setTextColor('#183f32');doc.setFont('helvetica','normal');doc.setFontSize(9);
 doc.text('Clear shelf openings in mm | Doors hidden to expose shelves'+((plan?.hasCorners||plan?.hasManualPositions)?' | Units unfolded into one elevation':''),14,31);
 const elevation=wallView(design,'front',false)!;
 const es=Math.min(265/elevation.width,145/elevation.height);
 const ex=148.5-elevation.width*es/2,ey=42+(145-elevation.height*es)/2;
 for(const face of elevation.faces){
  const [p]=face.points;
  const steps=face.points.slice(1).map((q,i)=>[(q[0]-face.points[i][0])*es,(q[1]-face.points[i][1])*es]);
  doc.setDrawColor('#28474f');doc.setLineWidth(.16);doc.setLineDashPattern(face.dashed?[1,1]:[],0);
  if(face.fill!=='none')doc.setFillColor(face.fill);
  doc.lines(steps,ex+p[0]*es,ey+p[1]*es,[1,1],face.fill==='none'?'S':'FD',true);
 }
 doc.setLineDashPattern([],0);
 const holes=panelHoleAnnotations(design);
 const drillingHoles=[...holes,...units.flatMap((unit,index)=>unit.type==='worktop'?(unit.panelHoles??[]).map(hole=>({...hole,index})):[])];
 doc.setFillColor('#ffffff');
 for(const hole of holes)doc.ellipse(ex+hole.cx*es,ey+hole.cy*es,hole.rx*es,hole.diameter*es/2,'FD');
 let runX=0;
 units.forEach((unit,i)=>{
  const u=unitDimensions(unit)!;
  const left=ex+runX*es,top=ey+(elevation.wallHeight-u.height-u.legHeight-u.elevation)*es,base=top+u.height*es;
  const visibleWidth=elevationWidth(unit,u);
  const width=visibleWidth*es;
  runX+=visibleWidth;
  doc.setTextColor('#183f32');doc.setFont('helvetica','bold');
  doc.setFontSize(Math.min(9,Math.max(4,width*0.55)));
  doc.text('U'+(i+1),left+width/2,base+4,{align:'center'});
  doc.setFont('helvetica','normal');
  doc.text(shelfMm(visibleWidth),left+width/2,base+8,{align:'center'});
  if(unit.custom||u.solid)return;
  const levels=[...u.shelfLevels].sort((a,b)=>a-b);
  const starts=[u.thickness,...levels.map(y=>y+u.thickness)];
  const ends=[...levels,u.height-u.thickness];
  starts.forEach((start,j)=>{
   const end=ends[j],gap=end-start;
   const a=top+start*es,b=top+end*es;
   const dx=left+width*.28,tx=left+width*.64;
   doc.setDrawColor('#46615c');doc.setLineWidth(.16);
   doc.line(dx,a,dx,b);
   const tick=Math.min(1.2,width*.07);
   doc.line(dx-tick,a,dx+tick,a);doc.line(dx-tick,b,dx+tick,b);
   const label=shelfMm(gap);
   const fs=Math.min(9,Math.max(3,Math.min((b-a)*2.1,width*1.35/Math.max(3,label.length))));
   doc.setFontSize(fs);doc.setTextColor('#183f32');
   doc.text(label,tx,(a+b)/2+fs*.12,{align:'center'});
  });
 });
 doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor('#52685d');
 doc.text('Dimensions are clear openings between panel faces, excluding shelf thickness.',14,200);
 if(units.some(u=>u.custom))doc.text('Custom layouts are shown without automatic opening dimensions.',283,195,{align:'right'});
 const groups=new Map<string,{ids:number[];dimensions:string;panels:string;counts:string;centres:string;gaps:string}>();
 units.forEach((unit,i)=>{
  const u=unitDimensions(unit)!,m=shelfMeasurements(unit);
  const gaps=m.map(r=>shelfMm(r.clearGap));
  if(m.length)gaps.push(shelfMm(u.height-u.thickness-m[m.length-1].centre-u.thickness/2));
  else if(!unit.custom&&!u.solid)gaps.push(shelfMm(u.height-2*u.thickness));
  const row={ids:[i+1],dimensions:[u.width,u.height,u.depth].join(' x '),panels:u.thickness+' / '+u.backThickness,counts:u.shelves+' / '+u.doors,centres:m.map(r=>shelfMm(r.centre)).join(', ')||'None',gaps:u.solid?'Not applicable':gaps.join(', ')||'Not modelled'};
  const key=JSON.stringify([row.dimensions,row.panels,row.counts,row.centres,row.gaps]);
  const existing=groups.get(key);if(existing)existing.ids.push(i+1);else groups.set(key,row);
 });
 const detailHeading=()=>{
  doc.addPage();doc.setFillColor('#123d30');doc.rect(0,0,297,23,'F');doc.setTextColor('#ffffff');doc.setFont('helvetica','bold');doc.setFontSize(15);doc.text('DELTA JOINERY | DRAWING DETAILS',14,14);
  doc.setTextColor('#183f32');doc.setFont('helvetica','normal');doc.setFontSize(9);
  doc.text('All dimensions in mm. Shelf centres from outside base; clear gaps from bottom to top.',14,31);
  doc.setFillColor('#e5eee8');doc.rect(14,37,269,8,'F');doc.setFont('helvetica','bold');doc.setFontSize(8);
  ['Units','W x H x D','Panel / back','Shelves / doors','Shelf centres','Clear openings'].forEach((label,i)=>doc.text(label,[17,46,99,130,165,224][i],42));
 };
 detailHeading();let detailY=45;
 for(const row of Array.from(groups.values())){
  doc.setFont('helvetica','normal');doc.setFontSize(8);
  const cells=[doc.splitTextToSize(row.ids.join(', '),26),doc.splitTextToSize(row.dimensions,50),[row.panels],[row.counts],doc.splitTextToSize(row.centres,56),doc.splitTextToSize(row.gaps,56)];
  const rh=Math.max(9,Math.max(...cells.map(c=>c.length))*3.8+4);
  if(detailY+rh>178){detailHeading();detailY=45;doc.setFont('helvetica','normal');doc.setFontSize(8);}
  doc.setFillColor('#f2f6f3');doc.rect(14,detailY,269,rh,'F');doc.setTextColor('#183f32');
  cells.forEach((c,i)=>doc.text(c,[17,46,99,130,165,224][i],detailY+5));detailY+=rh+1;
 }
 if(plan?.hasCorners&&units.some((u,i)=>i>0&&u.turn&&u.turn!=='straight')){
  const directions=units.flatMap((u,i)=>i&&u.turn&&u.turn!=='straight'?['U'+(i+1)+': 90 '+u.turn+', '+(u.cornerClearance??'50')+' mm clearance']:[]);
  doc.setFont('helvetica','normal');doc.setFontSize(9);
  const lines=doc.splitTextToSize('Returns: '+directions.join(' | '),267);
  if(detailY+lines.length*4+10>195){detailHeading();detailY=45;doc.setFont('helvetica','normal');doc.setFontSize(9);}
  doc.text(lines,14,detailY+6);
 }
 const totals:Record<string,number>={'Side panels / gables':0,'Top panel':0,'Bottom panel':0,'Inset back':0,'Fixed shelves':0,'Doors':0};
 const schedules=units.map((unit,i)=>{
  const u=plan?.items[i]?.size??unitDimensions(unit)!;
  const rows:{label:string;qty:number;size:string;note:string}[]=[];
  const add=(label:string,qty:number,w:number,h:number,note:string,thickness=u.thickness,category=label)=>{if(qty>0){rows.push({label,qty,size:shelfMm(w)+' x '+shelfMm(h)+' x '+shelfMm(thickness),note});totals[category]=(totals[category]??0)+qty;}};
  for(const panel of machiningPanels(unit,u,plan?.fillers.filter(f=>f.owner===i))){
   const part=panel.part,label=unit.panelNames?.[panel.key]?.trim()?panel.label:part.name;
   add(label,1,part.length,part.width,part.note,part.thickness,part.name);
  }
  return {i,u,rows};
 });
 const pageHeading=(title:string,subtitle:string)=>{
  doc.addPage();doc.setFillColor('#123d30');doc.rect(0,0,297,30,'F');
  doc.setTextColor('#ffffff');doc.setFont('helvetica','bold');doc.setFontSize(16);doc.text('DELTA JOINERY',14,13);
  doc.setFontSize(10);doc.text(title,283,20,{align:'right'});
  doc.setTextColor('#183f32');doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text(doc.splitTextToSize(subtitle,267).slice(0,2),14,37);
 };
 for(let offset=0;offset<drillingHoles.length;offset+=22){
  pageHeading('PANEL DRILLING','Round through-holes | Distance from each reference edge to the centre | Dimensions in mm');
  doc.setFont('helvetica','bold');
  doc.text('Panel',14,52);
  doc.text('Diameter',125,52);
  doc.text('Left',157,52);
  doc.text('Right',190,52);
  doc.text('Bottom/front',218,52);
  doc.text('Top/back',260,52);
  doc.setFont('helvetica','normal');
  drillingHoles.slice(offset,offset+22).forEach((hole,row)=>{
   const y=59+row*6;
   const name=units[hole.index].componentName?.trim();
   doc.text(doc.splitTextToSize('U'+(hole.index+1)+(name?'  '+name:''),105)[0],14,y);
   const u=unitDimensions(units[hole.index])!;
   const h=units[hole.index].type==='worktop'?u.depth:u.height;
   doc.text(shelfMm(hole.diameter),125,y);
   doc.text(shelfMm(hole.x),157,y);
   doc.text(shelfMm(u.width-hole.x),190,y);
   doc.text(shelfMm(hole.y),218,y);
   doc.text(shelfMm(h-hole.y),260,y);
  });
 }
 const ledRows=units.flatMap((unit,i)=>{const u=unitDimensions(unit),g=unit.trim;if(!u||u.solid||!g?.led)return [];return [{i,u,gw:Number(g.grooveWidth??12),gd:Number(g.grooveDepth??6),go:Number(g.grooveOffset??35)}];});
 for(const {i,u,gw,gd,go} of ledRows){
  pageHeading('LED GROOVE | U'+(i+1),'Top panel underside | All dimensions in mm | Verify selected LED profile before routing');
  const length=u.width-2*u.thickness,valid=gw>0&&gd>0&&gd<u.thickness&&go>=0&&go+gw<u.depth;
  doc.setFontSize(11);
  if(!valid){doc.text('INVALID GROOVE: correct dimensions before machining.',14,55);continue;}
  doc.text('Panel: '+shelfMm(length)+' x '+shelfMm(u.depth)+' x '+shelfMm(u.thickness),14,53);
  doc.text('Groove: '+shelfMm(gw)+' wide x '+shelfMm(gd)+' deep; full length '+shelfMm(length)+'; offset '+shelfMm(go)+' from front.',14,61);
  doc.setFontSize(9);doc.text('Centreline: '+shelfMm(go+gw/2)+' from front / '+shelfMm(u.depth-go-gw/2)+' from back. Left and right to groove midpoint: '+shelfMm(length/2)+' mm each.',14,69);
  const scale=Math.min(250/length,99/u.depth),x=23,y=83;
  doc.setDrawColor('#28474f');doc.setLineWidth(.3);doc.rect(x,y,length*scale,u.depth*scale);
  doc.setDrawColor('#2976a9');doc.setLineWidth(.5);doc.rect(x,y+go*scale,length*scale,gw*scale);
  doc.setDrawColor('#64748b');doc.setLineDashPattern([1,1],0);doc.line(x,y+(go+gw/2)*scale,x+length*scale,y+(go+gw/2)*scale);doc.setLineDashPattern([],0);
  doc.setFontSize(9);doc.text('FRONT EDGE',x,y-3);doc.text('Underside view | Blue outline = routed channel',14,194);
  doc.text('DXF groove layer identifies depth; not a verified machine toolpath.',14,199);
 }
 if(plan)for(const item of plan.items){
  const panels=machiningPanels(item.unit,item.size,plan.fillers.filter(f=>f.owner===item.index));
  const automatic=hardwareReferencePositions(item.unit,item.size,panels);
  for(const panel of panels){
   const references:MachiningOperation[]=(automatic[panel.key]??[]).map(p=>({id:p.id,kind:'mark',face:p.face,purpose:p.label,x:p.x,y:p.y,diameter:0,width:0,height:0,depth:0,through:false}));
   const all=[...panel.operations,...references];if(!all.length)continue;
   const id='U'+(item.index+1)+'-P'+(panel.rowIndex+1)+'-'+(panel.copy+1),{length:w,width:h,thickness:t}=panel.part;
   const dims=centreDimensions(panel,{x:0,y:0}),dw=dims.width,dh=dims.height;
   for(const face of ['A','B'] as const){
    const ops=all.map((op,i)=>({op,i,tag:i<panel.operations.length?'M'+(i+1):'R'+(i-panel.operations.length+1)})).filter(({op})=>op.face===face||op.through);if(!ops.length)continue;
    for(let offset=0;offset<ops.length;offset+=7){
     pageHeading('DISSECT | '+id+' | FACE '+face,panel.label+' | '+shelfMm(dw)+' x '+shelfMm(dh)+' x '+shelfMm(t)+' mm | '+(face==='A'?panel.faceA:panel.faceB));
     doc.setFontSize(8);doc.text(doc.splitTextToSize(panel.datum+' Both faces use the same reference datum; Face B is not mirrored.',267).slice(0,2),14,49);
     const scale=Math.min(111/dw,106/dh),ox=20+(111-dw*scale)/2,oy=68+(106-dh*scale)/2;
     const at=([x,y]:[number,number]):[number,number]=>{const d=centreDimensions(panel,{x,y});return [ox+d.left*scale,oy+(dh-d.bottom)*scale];};
     const stroke=(points:[number,number][],close=true)=>{for(let k=1;k<points.length;k++){const a=at(points[k-1]),b=at(points[k]);doc.line(a[0],a[1],b[0],b[1]);}if(close&&points.length>2){const a=at(points[points.length-1]),b=at(points[0]);doc.line(a[0],a[1],b[0],b[1]);}};
     doc.setDrawColor('#28474f');doc.setLineWidth(.3);stroke(panel.outline);
     doc.setDrawColor('#8998a5');for(const hole of panel.legacyHoles){const [x,y]=at([hole.x,hole.y]);doc.circle(x,y,hole.diameter*scale/2);}
     const batch=ops.slice(offset,offset+7);
     for(const {op,tag} of batch){
      const [x,y]=at([op.x,op.y]);doc.setDrawColor(op.kind==='mark'?'#96620c':op.through?'#087e83':'#285d9c');doc.setLineWidth(.35);
      if(op.kind==='circle')doc.circle(x,y,op.diameter*scale/2);else if(op.kind==='mark'){for(const seg of featureMark(op,w,h))stroke(seg,false);}else stroke(featureContour(op));
      doc.setDrawColor('#64748b');doc.setLineWidth(.14);
      doc.line(x-1.25,y,x+1.25,y);doc.line(x,y-1.25,x,y+1.25);
      doc.setFontSize(7);doc.setTextColor('#183f32');doc.text(tag,x+1.6,y-1.2);
     }
     if(batch.length===1){
      const {op}=batch[0],d=centreDimensions(panel,op),[x,y]=at([op.x,op.y]),right=ox+dw*scale,bottom=oy+dh*scale;
      doc.setDrawColor('#64748b');doc.setLineWidth(.18);doc.setLineDashPattern([1,1],0);
      doc.line(ox,y,right,y);doc.line(x,oy,x,bottom);doc.line(ox,oy-4,right,oy-4);doc.line(x,y,x,oy-4);doc.line(ox,oy-4,ox,y);doc.line(right,oy-4,right,y);
      doc.line(right+4,oy,right+4,bottom);doc.line(x,y,right+4,y);doc.setLineDashPattern([],0);
      doc.setFontSize(7);doc.text(shelfMm(d.left),ox+(x-ox)/2,oy-5.5,{align:'center'});doc.text(shelfMm(d.right),x+(right-x)/2,oy-5.5,{align:'center'});
      doc.text(shelfMm(d.top),right+5.5,oy+(y-oy)/2);doc.text(shelfMm(d.bottom),right+5.5,y+(bottom-y)/2);
     }
     doc.setFontSize(8);doc.setTextColor('#183f32');
     doc.text('LEFT',ox,oy+dh*scale+4);doc.text('RIGHT',ox+dw*scale,oy+dh*scale+4,{align:'right'});doc.text(dims.farLabel.toUpperCase(),ox,oy-9);
     doc.text(dims.nearLabel.toUpperCase()+' | '+shelfMm(dw)+' mm overall width',ox,oy+dh*scale+8);
     doc.setFont('helvetica','bold');doc.setFontSize(9);doc.text('FEATURE | ALL EDGE DISTANCES TO CENTRE (mm)',154,64);
     doc.setFont('helvetica','normal');doc.setFontSize(8);batch.forEach(({op,tag},r)=>{
      const y=72+r*16,d=centreDimensions(panel,op);
      doc.text(doc.splitTextToSize(tag+' '+featureLabel(op),129)[0],154,y);
      doc.text('Left '+shelfMm(d.left)+' | Right '+shelfMm(d.right)+' | '+d.nearLabel+' '+shelfMm(d.bottom)+' | '+d.farLabel+' '+shelfMm(d.top),154,y+4);
      doc.text('X '+shelfMm(op.x)+' Y '+shelfMm(op.y)+' | '+featureSize(op),154,y+8);
      doc.text(op.kind==='mark'?'POSITION ONLY - NOT A DRILLING INSTRUCTION':(op.through?'THROUGH ':'BLIND ')+shelfMm(featureDepth(op,t))+' mm | Face '+op.face+(op.edged?' | Edged':' | Raw core'),154,y+12);
     });
     doc.setFontSize(8);doc.text('M = saved feature; R = unconfirmed model reference. Verify face, dimensions and depth before machining.',14,195);
    }
   }
  }
 }
 // Combine identical component sizes across every independent carcass.
 const combined:Record<string,{label:string;qty:number;size:string;note:string;units:number[]}>={};
 schedules.forEach(schedule=>schedule.rows.forEach(row=>{
  const key=JSON.stringify([row.label,row.size,row.note]);
  const existing=combined[key];
  if(existing){existing.qty+=row.qty;if(!existing.units.includes(schedule.i+1))existing.units.push(schedule.i+1);}
  else combined[key]={...row,units:[schedule.i+1]};
 }));
 const order=['Side panels / gables','Top panel','Bottom panel','Inset back','Fixed shelves','Doors','Divider','Drawer front'];
 const rows=Object.values(combined).sort((a,b)=>order.indexOf(a.label)-order.indexOf(b.label)||a.size.localeCompare(b.size,undefined,{numeric:true}));
 const grand=Object.values(totals).reduce((a,b)=>a+b,0);
 const perPage=30;
 for(let start=0;start<Math.max(1,rows.length);start+=perPage){
  const batch=rows.slice(start,start+perPage);
  pageHeading('COMPONENT SCHEDULE | '+'FULL DRAWING',units.length+' independent unit(s) | '+grand+' total components | Dimensions in mm');
  doc.setFont('helvetica','bold');doc.setFontSize(9);doc.setTextColor('#183f32');
  doc.text('Gables: '+totals['Side panels / gables']+'    Tops: '+totals['Top panel']+'    Bottoms: '+totals['Bottom panel']+'    Backs: '+totals['Inset back']+'    Fixed shelves: '+totals['Fixed shelves']+'    Doors: '+totals['Doors'],14,47);
  doc.setFillColor('#e5eee8');doc.rect(14,52,269,8,'F');
  doc.text('Component',17,57);doc.text('Qty',86,57,{align:'right'});doc.text('Dimensions (mm)',94,57);doc.text('Construction',175,57);doc.text('Units',243,57);
  const rowH=Math.min(9,126/Math.max(1,batch.length));
  const fontSize=Math.min(9,rowH*1.6);
  batch.forEach((row,n)=>{
   const y=60+n*rowH;
   if(n%2===0){doc.setFillColor('#f2f6f3');doc.rect(14,y,269,rowH,'F');}
   const baseline=y+rowH*.72;
   doc.setFont('helvetica','normal');doc.setFontSize(fontSize);doc.setTextColor('#183f32');
   const fitted=(doc.splitTextToSize(row.label,64) as string[])[0]??'';
   doc.text(fitted===row.label?fitted:fitted.slice(0,-1)+'…',17,baseline);
   doc.setFont('helvetica','bold');doc.text(String(row.qty),86,baseline,{align:'right'});
   doc.setFont('helvetica','normal');doc.text(row.size,94,baseline);
   doc.text(row.note.length>40?row.note.slice(0,37)+'...':row.note,175,baseline);
   const ref=row.units.join(', ');
   doc.text(ref.length>30?row.units.length+' units':ref,243,baseline);
  });
  const bottom=60+batch.length*rowH;
  doc.setDrawColor('#9fb6a8');doc.line(14,bottom,283,bottom);
  doc.setFont('helvetica','bold');doc.setFontSize(10);doc.text('TOTAL COMPONENTS: '+grand,283,Math.min(190,bottom+7),{align:'right'});
  doc.setFont('helvetica','normal');doc.setFontSize(8);doc.text('Identical sizes grouped across the full drawing. Shelves counted as fixed. Inset backs included; hardware excluded.',14,195);
  doc.text('Reference sizes: verify door clearances, machining allowances and site conditions before cutting.',14,199);
 }
 if(plan){
  const fillers=plan.items.map(item=>plan.fillers.filter(filler=>filler.owner===item.index));
  printMaterialTotals(doc,pageHeading,plan.items,fillers,undefined);
  printUnitDetails(doc,pageHeading,plan.items,false);
 }
 finish();
}

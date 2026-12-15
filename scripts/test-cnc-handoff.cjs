// Run geometry and data-retention regression checks without browser or machine access.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,filename);
const {fromTemplate,unitDimensions}=require('../lib/quickDrawings.ts');
const {machiningPanels}=require('../lib/quickDrawMachining.ts');
const {cncXmlParts,createCncPanelXml,cncManufacturingPacket}=require('../lib/quickDrawCncXml.ts');
const unit={...fromTemplate('cabinet'),id:'fixture',name:'CNC regression',material:'Fixture MFC'};
const panels=machiningPanels(unit,unitDimensions(unit));
const left=panels.find(p=>p.label==='Left gable'),right=panels.find(p=>p.label==='Right gable'),door=panels.find(p=>p.label==='Left door');
assert.ok(left&&right&&door,'Fixture must have separate gables and doors');
const hole=(id,purpose,face,x,y,diameter,depth,through=false)=>({id,purpose,kind:'circle',face,x,y,diameter,depth,through,width:0,height:0,edged:false});
unit.panelMachining={
 [left.key]:{signature:left.signature,label:left.label,operations:[hole('shelf-1','Shelf support','A',100,40,5,9),hole('shelf-2','Shelf support','A',200,40,5,9),hole('screw-1','Screw hole','A',300,50,4,12),hole('through-1','Through screw hole','A',400,70,6,18.5,true)]},
 [door.key]:{signature:door.signature,label:door.label,operations:[hole('hinge-1','Hinge cup','B',22,100,35,12.5)]}
};
const parts=cncXmlParts(unit),options={sheetLength:2440,sheetWidth:1220,fallbackMaterial:'',materials:{}};
const g=parts.find(p=>p.panel.key===left.key),d=parts.find(p=>p.panel.key===door.key),other=parts.find(p=>p.panel.key===right.key);
assert.equal(g.panel.operations.length,4);assert.equal(other.panel.operations.length,0);
const xml=createCncPanelXml(g,options,unit.name);
assert.ok(xml.includes('<FACEDRILLING><QTY>3</QTY><QTYSERIALS>2</QTYSERIALS>'));
assert.ok(xml.includes('<STARTDIAM>5</STARTDIAM>')&&xml.includes('<LENGTH>9</LENGTH>'));
assert.ok(xml.includes('<STARTDIAM>4</STARTDIAM>')&&xml.includes('<LENGTH>12</LENGTH>'));
assert.ok(xml.includes('<BASE><X>100</X><Y>40</Y><Z>18.5</Z></BASE>'));
assert.ok(xml.includes('<BASE><X>200</X><Y>40</Y><Z>18.5</Z></BASE>'));
assert.ok(xml.includes('<BASE><X>300</X><Y>50</Y><Z>18.5</Z></BASE>'));
assert.ok(xml.includes('<NOTCH><QTY>1</QTY>'),'Through hole must be included as a cut-out');
assert.throws(()=>createCncPanelXml(d,options,unit.name),/face B/i,'Do not silently remove reverse-face hinge drilling');
const packet=cncManufacturingPacket(parts,options,unit.name);
assert.equal(packet.operationRecords.length,5);
const hinge=packet.operationRecords.find(o=>o.operationId==='hinge-1');
assert.deepEqual([hinge.face,hinge.x,hinge.y,hinge.diameter,hinge.depth,hinge.xmlStatus],['B',22,100,35,12.5,'REVIEW REQUIRED']);
assert.ok(packet.files.find(f=>f.name==='MACHINING-SCHEDULE.csv').data.includes('Hinge cup'));
assert.equal(packet.records.find(r=>r.id===d.id).xmlIncluded,false);
assert.equal(packet.records.find(r=>r.id===g.id).xmlIncluded,true);
assert.throws(()=>cncXmlParts({...unit,height:'730'}),/review/i,'Changed geometry must not carry stale coordinates into XML');
console.log('CNC regression passed: individual panels, screw/shelf-support boring, through hole, reverse-face hinge preservation and stale-geometry blocking.');

// Synthetic dimensions verify the coordinate math; not a manufacturer template.
const {generateHardwareDrilling}=require('../lib/quickDrawHardwareDrilling.ts');
const {movingParts,doorMotion}=require('../lib/quickDrawMotion.ts');
const {fixingPoints}=require('../lib/quickDrawFixings.ts');
const {panelMachiningIssues}=require('../lib/quickDrawMachining.ts');
let hardware={...fromTemplate('cabinet'),id:'hardware-test',name:'Test only',material:'Fixture MFC',fixings:{shelves:'shelf-bracket'}};
let hs=unitDimensions(hardware);
const hingePattern={kind:'hinge',hardwareId:'standard',partNumber:'TEST ONLY',rows:[{x:22.5,y:0,diameter:35,depth:12.5},{x:32,y:24,diameter:5,depth:10},{x:32,y:-24,diameter:5,depth:10}]};
const hr=generateHardwareDrilling(hardware,hs,[],hingePattern);
hardware={...hardware,panelMachining:hr.map};
const doors=movingParts(hardware,hs).filter(p=>p.kind==='door'),hp=machiningPanels(hardware,hs).filter(p=>p.part.name==='Doors');
assert.equal(hr.count,12);
doors.forEach((door,i)=>{
 const p=hp[i],op=p.operations.find(o=>o.purpose==='Hinge 1 cup');
 assert.ok(op);assert.equal(op.face,'B');assert.equal(op.x,door.hingeSide==='right'?p.part.length-22.5:22.5);assert.equal(op.y,doorMotion(hardware,door).positions[0]);assert.equal(op.depth,12.5);
 assert.equal(p.operations.length,6);
 assert.equal(panelMachiningIssues(p).length,0);
});
const changed={...hardware,motion:{doors:{[doors[0].id]:{count:3}}}};
assert.ok(machiningPanels(changed,hs).find(p=>p.part.name==='Doors').operations.length);
assert.ok(panelMachiningIssues(machiningPanels(changed,hs).find(p=>p.part.name==='Doors')).some(s=>s.includes('Regenerate')));
const shelfPattern={kind:'shelf',hardwareId:'shelf-bracket',partNumber:'TEST ONLY',rows:[{x:-12,y:0,diameter:4,depth:9}]};
const sr=generateHardwareDrilling(hardware,hs,[],shelfPattern);
hardware={...hardware,panelMachining:sr.map};
const gables=machiningPanels(hardware,hs).filter(p=>p.key.startsWith('gable:'));
const fp=fixingPoints(hardware,hs).filter(p=>p.zone==='shelves');
assert.equal(sr.count,fp.length);assert.equal(sr.count,4);
for(const point of fp){
 const p=gables.find(g=>g.key===(point.direction[0]>0?'gable:1':'gable:2'));
 assert.ok(p.operations.some(o=>o.face==='A'&&o.diameter===4&&o.depth===9&&Math.abs(o.x-(point.position[1]-hs.legHeight-12))<1e-5&&o.y===point.position[2]));
}
assert.equal(generateHardwareDrilling(hardware,hs,[],shelfPattern).map['gable:1'].operations.length,2);
assert.throws(()=>generateHardwareDrilling(hardware,hs,[],{...hingePattern,rows:[{x:1,y:0,diameter:35,depth:12.5}]}),/fit/i);
assert.throws(()=>generateHardwareDrilling(hardware,hs,[],{...shelfPattern,partNumber:''}),/part number/i);
console.log('Hardware regression passed: mirrored door patterns, actual shelf support locations, no duplicate holes, stale patterns blocked and invalid dimensions rejected.');

const {hardwareReferencePositions}=require('../lib/quickDrawHardwareDrilling.ts');
const fresh={...fromTemplate('cabinet'),id:'auto-reference',fixings:{shelves:'shelf-bracket'}};
const fsizes=unitDimensions(fresh),freshPanels=machiningPanels(fresh,fsizes);
const refs=hardwareReferencePositions(fresh,fsizes,freshPanels);
assert.equal(Object.values(refs).flat().length,8);
assert.equal(refs['doors:1'].length,2);
assert.equal(refs['doors:2'].length,2);
assert.ok(refs['doors:1'].every(p=>p.face==='B'&&p.x===22&&p.diameter===35));
assert.ok(refs['doors:2'].every(p=>p.face==='B'&&p.x===freshPanels.find(p=>p.key==='doors:2').part.length-22));
assert.ok(refs['gable:1'].every(p=>p.face==='A'));
assert.ok(freshPanels.every(p=>p.operations.length===0),'Unconfirmed visual positions must not become executable holes');
const confirmedRefs=hardwareReferencePositions(hardware,hs,machiningPanels(hardware,hs));
assert.equal(Object.values(confirmedRefs).flat().length,0,'Confirmed holes replace automatic reference positions');
console.log('Automatic Dissect references passed: visible on opening, correct faces and mirrored positions, no unconfirmed machining export.');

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

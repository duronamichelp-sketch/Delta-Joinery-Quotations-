const assert=require('node:assert/strict');
const fs=require('node:fs');const os=require('node:os');const path=require('node:path');
const ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,filename);
const {fromTemplate,floorPlan,unitDimensions}=require('../lib/quickDrawings.ts');
const {exportQuickDrawing}=require('../lib/quickDrawingPdf.ts');
const {jsPDF}=require('jspdf');
const unit=(id,x,type='cabinet',sectionName='Shelving')=>({...fromTemplate(type),id,componentName:id,sectionName,placement:{x,y:0,angle:0}});
const design={...unit('left',0),name:'Print regression',adjacentUnits:[unit('panel',900,'panel'),unit('right',1600,'cabinet','Right cabinet')]};
const plan=floorPlan(design);
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAGUlEQVR4nGO88+wOAymAiSTVoxpGNQwpDQAzLAK+VI2o2wAAAABJRU5ErkJggg==';
const chosen=Array.from({length:9},(_,i)=>({data:image,width:1,height:1,caption:'Selected view '+(i+1)}));
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'quick-draw-print-'));
const cwd=process.cwd();
(async()=>{try{
 process.chdir(temp);
 await exportQuickDrawing(design,unitDimensions(design),true,false,undefined,{images:chosen,scopeLabel:'Full project',plan});
 const data=fs.readFileSync('Print-regression.pdf').toString('latin1');
 const pages=(data.match(/\/Type \/Page\b/g)||[]).length;
 assert.ok(pages>=10&&pages<=15,'Unexpected page count '+pages);
 for(const label of ['MATERIAL BREAKDOWN','MATERIAL TOTALS','FIXINGS & HARDWARE','Shelving','Right cabinet','Selected view 9'])assert.ok(data.includes(label),label);
 for(const label of ['ACTUAL FLOOR PLAN','UNFOLDED COMPONENT ELEVATIONS','DISSECT |','SHELF & GABLE DIMENSIONS','FIXING CENTRE LOCATIONS'])assert.ok(!data.includes(label),label);
 console.log('Compact PDF regression passed: nine selected views, grouped material and hardware lists, '+pages+' pages, no automatic drawings.');
 if(process.env.KEEP_PDF)fs.copyFileSync('Print-regression.pdf',process.env.KEEP_PDF);
 }finally{process.chdir(cwd);fs.rmSync(temp,{recursive:true,force:true});}
})().catch(err=>{console.error(err);process.exitCode=1;});

const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
require.extensions['.ts']=(m,p)=>m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,p);
const {newPrinterProfile,validatePrinterProfile,parsePrinterProfiles,printerFit}=require('../lib/freeBuildPrinterProfiles.ts');
const p={...newPrinterProfile('p1'),name:'Workshop',manufacturer:'Example',model:'Example FDM',bed:[220,220,250],nozzle:.4,filament:1.75,connection:'usbSerial',firmware:'marlin',serialBaud:115200};
assert.equal(validatePrinterProfile(p),'');
assert.notEqual(validatePrinterProfile(newPrinterProfile('p2')),'');
assert.notEqual(validatePrinterProfile({...p,bed:[220,0,250]}),'');
assert.notEqual(validatePrinterProfile({...p,nozzle:NaN}),'');
assert.notEqual(validatePrinterProfile({...p,serialBaud:1.5}),'');
assert.notEqual(validatePrinterProfile({...p,firmware:'invalid'}),'');
assert.deepEqual(printerFit(p,[220,220,250]),{fits:true,exceeded:[]});
assert.deepEqual(printerFit(p,[221,120,251]),{fits:false,exceeded:['X','Z']});
assert.deepEqual(parsePrinterProfiles(JSON.stringify({version:1,selectedId:'p1',profiles:[p]})).profiles,[p]);
assert.equal(parsePrinterProfiles(JSON.stringify({version:1,selectedId:'nonexistent',profiles:[p]})).selectedId,'');
assert.throws(()=>parsePrinterProfiles(JSON.stringify({version:1,selectedId:'p1',profiles:[p,p]})));
assert.throws(()=>parsePrinterProfiles('bad JSON'));
const {newAsset,defaultPart}=require('../lib/freeBuild.ts');
const {preparePrint}=require('../lib/freeBuildPrint.ts');
const a=newAsset('a','Asset');
for(const [rotation,expected] of [[[0,0,0],['X']],[[0,0,90],[]]]){
 const part={...defaultPart('x'),size:[230,100,10],rotation};
 const checked=preparePrint(a,part);try{assert.deepEqual(printerFit({...p,bed:[220,220,250]},checked.size).exceeded,expected);}finally{checked.geom.dispose();}
}
console.log('Custom printer profile validation, persistence round-trip, and orientation-aware build volume tests passed.');

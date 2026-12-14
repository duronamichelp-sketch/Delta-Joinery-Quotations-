// Static inspection of the exported geometry, not a CNC simulator.
export const bppProfile='BiesseWorks BPP VER=150 / RoverNET geometry only';
export const requiredVariables='LPX LPY LPZ ORLST SIMMETRY TLCHK TOOLING CUSTSTR FCN XCUT YCUT JIGTH CKOP UNIQUE MATERIAL PUTLST OPPWKRS UNICLAMP CHKCOLL WTPIANI COLLTOOL CALCEDTH ENABLELABEL LOCKWASTE LOADEDGEOPT ITLTYPE RUNPAV'.split(' ');
const sections='HEADER DESCRIPTION VARIABLES PROGRAM VBSCRIPT MACRODATA TDCODES PCF TOOLING SUBPROGS'.split(' ');
type Point=[number,number];
export type Segment={kind:'line'|'arc';start:Point;end:Point;centre?:Point};
export type GeometryPath={id:string;layer:string;start?:Point;segments:Segment[];circle?:{centre:Point;radius:number}};
export type BppValidation={errors:string[];warnings:string[];checks:string[];paths:GeometryPath[];length:number;width:number;thickness:number;commands:string[];variables:string[]};
const near=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1])<=0.00001;
const tokens=(s:string)=>(s.match(/"(?:[^"]*)"|[^,]+/g)??[]).map(x=>x.trim().replace(/^"|"$/g,''));
export function inspectBpp(content:string):BppValidation{
 const errors:string[]=[],warnings:string[]=[],checks:string[]=[],paths:GeometryPath[]=[],commands:string[]=[],variables:string[]=[];
 const fail=(m:string)=>errors.push(m);
 const lines=content.replace(/^\uFEFF/,'').split(/\r?\n/);
 const found=lines.map(l=>l.trim().match(/^\[([A-Z]+)\]$/)?.[1]).filter(Boolean);
 if(found.join('|')!==sections.join('|'))fail('Required sections missing, duplicated or out of order.');else checks.push('Required BPP sections present and ordered');
 if(!lines.includes('TYPE=BPP')||!lines.includes('VER=150'))fail('Expected TYPE=BPP and VER=150.');else checks.push('BPP version 150 header');
 const vars=new Map<string,string>();
 for(const line of lines){const m=line.match(/^PAN=([^|]+)\|([^|]*)\|\|([1-4])\|$/);if(m){if(vars.has(m[1]))fail('Duplicate variable '+m[1]);vars.set(m[1],m[2]);variables.push(m[1]);}}
 for(const v of requiredVariables)if(!vars.has(v))fail('Missing variable '+v);
 if(requiredVariables.every(v=>vars.has(v)))checks.push('All 27 reference panel variables');
 const length=Number(vars.get('LPX')),width=Number(vars.get('LPY')),thickness=Number(vars.get('LPZ'));
 const dims=[length,width,thickness].every(n=>Number.isFinite(n)&&n>0);
 if(!dims)fail('Invalid panel dimensions.');else checks.push('Positive panel length, width and thickness');
 const inside=(p:Point)=>p.every(Number.isFinite)&&dims&&p[0]>=-0.00001&&p[1]>=-0.00001&&p[0]<=length+0.00001&&p[1]<=width+0.00001;
 let active:GeometryPath|undefined,current:Point|undefined;const serials=new Set<string>(),ids=new Set<string>();const edges=new Set<string>();
 const program=lines.slice(lines.indexOf('[PROGRAM]')+1,lines.indexOf('[VBSCRIPT]'));
 for(const raw of program){
  if(!raw.trim())continue;
  const m=raw.trim().match(/^@ ([A-Z_]+), "", "", (\d+), "", 0 :(.*)$/);
  if(!m){fail('Malformed program command: '+raw.slice(0,100));continue;}
  const [,cmd,serial,tail]=m;commands.push(cmd);
  if(serials.has(serial))fail('Duplicate command serial '+serial);serials.add(serial);
  const a=tokens(tail),n=a.map(Number);
  const pt=(i:number):Point=>[n[i],n[i+1]];
  if(cmd==='GEO'){
   if(active)fail('Previous GEO missing ENDPATH.');
   if(a.length!==21||!a[0])fail('Invalid GEO parameters.');
   if(ids.has(a[0]))fail('Duplicate geometry ID '+a[0]);ids.add(a[0]);
   active={id:a[0],layer:a[19]??'',segments:[]};current=undefined;edges.clear();continue;
  }
  if(!active){fail(cmd+' outside GEO.');continue;}
  if(cmd==='START_POINT'){
   if(a.length!==3||!inside(pt(0))||n[2]!==0||active.start||active.circle)fail('Invalid or repeated START_POINT in '+active.id);
   active.start=pt(0);current=pt(0);
  }else if(cmd==='LINE_EP'||cmd==='ARC_EPCE'){
   if(!current){fail(cmd+' missing START_POINT in '+active.id);continue;}
   const end=pt(0),arc=cmd==='ARC_EPCE',centre=arc?pt(2):undefined;
   if(a.length!==(arc?11:9)||!n.every(Number.isFinite)||!inside(end)||near(current,end))fail('Invalid '+cmd+' in '+active.id);
   if(!arc&&n[2]!==0)fail('Unexpected line Z coordinate.');
   if(centre){
    const r=Math.hypot(current[0]-centre[0],current[1]-centre[1]),r2=Math.hypot(end[0]-centre[0],end[1]-centre[1]);
    if(!inside(centre)||r<=0||Math.abs(r-r2)>0.00001)fail('Invalid arc radius or centre in '+active.id);
    // Arc direction/parameter semantics need a machine-native sample.
    warnings.push('Arc macro direction and sweep require operator verification: '+active.id);
   }else{
    const key=[current.map(v=>v.toFixed(5)).join(','),end.map(v=>v.toFixed(5)).join(',')].sort().join('|');
    if(edges.has(key))fail('Duplicate line in '+active.id);edges.add(key);
   }
   active.segments.push({kind:arc?'arc':'line',start:current,end,centre});current=end;
  }else if(cmd==='CIRCLE_CR'){
   const centre=pt(0),radius=n[2];
   if(a.length!==10||!n.every(Number.isFinite)||active.start||active.circle||radius<=0||!inside([centre[0]-radius,centre[1]-radius])||!inside([centre[0]+radius,centre[1]+radius]))fail('Invalid circle or circle outside panel in '+active.id);
   active.circle={centre,radius};warnings.push('Circle macro and drilling face/depth require operator verification: '+active.id);
  }else if(cmd==='ENDPATH'){
   if(a.length)fail('Unexpected ENDPATH arguments.');
   if(!active.circle&&(!active.start||!active.segments.length))fail('Empty geometry '+active.id);
   if(paths.length===0){
    if(active.circle||!active.start||!current||!near(active.start,current))fail('Panel outline is not closed.');
    if(active.segments.every(s=>s.kind==='line')){
     if(active.segments.length!==4)fail('Rectangular outline must have four edges.');
     const corners:Point[]=[[0,0],[0,width],[length,width],[length,0]];
     if(!corners.every(p=>active!.segments.some(s=>near(p,s.start))))fail('Rectangle does not cover panel dimensions.');
     if(active.segments.some(s=>Math.abs(s.start[0]-s.end[0])>0.00001&&Math.abs(s.start[1]-s.end[1])>0.00001))fail('Rectangle contains a diagonal.');
    }
   }
   paths.push(active);active=undefined;current=undefined;
  }else fail('Unsupported or machining command: '+cmd);
 }
 if(active)fail('Missing final ENDPATH.');
 if(!paths.length)fail('Missing panel geometry.');
 if(!errors.length)checks.push('Geometry IDs and command serials unique','Start points and segment endpoints present','Panel contour closed; four edges for rectangle','No duplicate lines within paths','Endpoints, circle bounds and arc centres checked','Geometry-only command allowlist');
 warnings.push('Static format checks only. BiesseWorks import, arc sweep, machining faces, tooling and workholding are not certified.');
 return {errors,warnings:Array.from(new Set(warnings)),checks,paths,length,width,thickness,commands,variables};
}
export function compareBppReference(generated:string,reference:string){
 const a=inspectBpp(generated),b=inspectBpp(reference);
 const missing=b.variables.filter(v=>!a.variables.includes(v));
 const missingCommands=Array.from(new Set(b.commands)).filter(v=>!a.commands.includes(v));
 return {referenceErrors:b.errors,missingVariables:missing,missingCommands,matching:a.errors.length===0&&b.errors.length===0&&!missing.length&&!missingCommands.length};
}
export function bppValidationReport(parts:{filename:string;content:string;notes?:string[]}[]){
 return [bppProfile,'STATIC VALIDATION ONLY - operator import and simulation required.',...parts.flatMap(p=>{const r=inspectBpp(p.content);return ['',p.filename, r.errors.length?'FAIL':'PASS (static checks only)',...r.checks.map(x=>'PASS: '+x),...r.errors.map(x=>'ERROR: '+x),...r.warnings.map(x=>'WARNING: '+x),...(p.notes??[])];})].join('\r\n');
}
export function assertBppValid(content:string){const result=inspectBpp(content);if(result.errors.length)throw new Error('BPP export blocked: '+result.errors.join(' '));return result;}

import polyHavenCatalogue from './polyHavenVeneers.json';
import allPolyHavenTextures from './polyHavenTextures.json';

export type PolyHavenMap='diff'|'nor_gl'|'rough'|'ao'|'metal';
export type PolyHavenVeneer={asset:string;name:string;color:string;localMaps:PolyHavenMap[];remoteMaps:Partial<Record<PolyHavenMap,string>>;preview?:boolean;group?:string};
export const polyHavenVeneers:PolyHavenVeneer[]=polyHavenCatalogue as PolyHavenVeneer[];
export const polyHavenTextures:PolyHavenVeneer[]=[...polyHavenVeneers.map(v=>({...v,group:'Veneer'})),...(allPolyHavenTextures as PolyHavenVeneer[]).filter(v=>!polyHavenVeneers.some(o=>o.asset===v.asset))];
const veneerByAsset=new Map(polyHavenTextures.map(v=>[v.asset,v] as const));
export function polyHavenMapUrl(asset:string,map:PolyHavenMap,local=true,quality:'1k'|'2k'='2k'){
 const entry=veneerByAsset.get(asset);
 if(local&&quality==='2k'&&entry?.localMaps.includes(map))return '/textures/polyhaven/'+asset+'/'+map+'.jpg';
 if(!local&&quality==='2k'&&entry?.remoteMaps[map])return entry.remoteMaps[map]!;
 return '/api/polyhaven/map/'+asset+'/'+map+'?quality='+quality;
}
export function polyHavenPreviewUrl(asset:string){return veneerByAsset.get(asset)?.preview?'/textures/polyhaven/'+asset+'/preview.jpg':undefined;}
const polyHavenAliases:Record<string,string>={'oak-veneer':'oak_veneer_05','walnut-veneer':'walnut_veneer','ash-veneer':'ash_veneer'};
export type FinishPattern='wood'|'textile'|'stone'|'metal'|'fluted'|'melamine';
export type DrawingFinish={
 id:string;
 name:string;
 code?:string;
 texture?:string;
 color:string;
 pattern?:FinishPattern;
 opacity?:number;
 source?:string;
 metalness?:number;
 roughness?:number;
 polyHavenAsset?:string;
};
export type DrawingFinishes=Partial<Record<'body'|'front'|'handle',string>>;
type FinishGroup={label:string;finishes:DrawingFinish[]};
type Sample=[id:string,name:string,color:string,code?:string,texture?:string];

function samples(rows:Sample[],pattern?:FinishPattern):DrawingFinish[]{
 return rows.map(([id,name,color,code,texture])=>({id,name,color,code,texture,pattern}));
}

const legacyGroups:FinishGroup[]=[
 {label:'Painted cabinet colours (visual approximations)',finishes:samples([['paint-cream','Warm cream','#e5ddcb'],['paint-sage','Sage green','#899783'],['paint-olive','Olive green','#646b50'],['paint-forest','Forest green','#344f42'],['paint-navy','Midnight navy','#253b50'],['paint-charcoal','Charcoal','#414449'],['paint-taupe','Taupe','#a29586'],['paint-mushroom','Mushroom','#b4a99b'],['paint-clay','Clay','#b78570'],['paint-black','Soft black','#242629'],['paint-white','Pure white','#f8f7f3'],['paint-dove','Dove grey','#c5c6c3']])},
 {label:'FINSA woodgrain',finishes:samples([
  ['lissa-oak','Lissa Oak','#bb9a71','49D','Mesura'],['cambrian-oak','Cambrian Oak','#b5a08a','03R','Atlas'],
  ['olmo-sabi','Olmo Sabi','#aa8973','4AR','Boreal'],['olmo-grace','Olmo Grace','#a7896c','449B','Etna'],
  ['olmo-bovary','Olmo Bovary','#b28e65','98P','Atlas'],['olmo-volga','Olmo Volga','#9a7958','04R','Atlas'],
  ['olmo-toronto','Olmo Toronto','#a98b71','08R','Etna'],['roble-aurora','Roble Aurora','#b79266','98V','Atlas'],
  ['roble-dafne','Roble Dafne','#c6a575','91Y','Atlas'],['roble-virginia','Roble Virginia','#c0a485','25V','Mesura'],
  ['roble-oasis','Roble Oasis','#b9a082','3AE','Atlas'],['roble-verso','Roble Verso','#aa855f','273B','Atlas'],
  ['roble-poema','Roble Poema','#bd9b73','272B','Atlas'],['roble-bello','Roble Bello','#a98b6f','008','Mesura'],
  ['roble-trigo','Roble Trigo','#c19f76','42B','Etna'],['roble-hera','Roble Hera','#a58460','41G','Sega'],
  ['roble-tostado','Roble Tostado','#866444','73V','Atlas'],['roble-trufa','Roble Trufa','#776251','95Q','Mesura'],
  ['caledonian-oak','Caledonian Oak','#b89870','51S','Atlas'],['old-oak','Old Oak','#826650','79Y','Atlas'],
  ['nogal-siena','Nogal Siena','#806044','81V','Balm'],['nogal-slow','Nogal Slow','#94704e','5AE','Atlas'],
  ['nogal-boheme','Nogal Boheme','#816346','455B','Etna'],['nogal-grove','Nogal Grove','#9b795a','37G','Mesura'],
  ['nogal-canaletto','Nogal Canaletto','#604633','03C','Mesura'],['nogal-victoria','Nogal Victoria','#755742','60U','Atlas'],
  ['fresno-glacial','Fresno Glacial','#d6c6ae','16N','Atlas'],['fresno-taiga','Fresno Taiga','#b8a58d','18N','Etna'],
  ['hickory-frida','Hickory Frida','#b08f71','9AR','Boreal'],['japandi-natural','Japandi Natural','#ceb498','2AR','Boreal'],
  ['bohemian-blanco','Bohemian Blanco','#ded4bf','3AT','Boreal'],['aura-pine','Aura Pine','#c8ae8a','90Y','Moa'],
  ['majestic-acacia','Majestic Acacia','#9f7959','50D','Mesura'],['tivoli-ash','Tivoli Ash','#c9ae8b','688B','Yoku'],
 ],'wood')},
 {label:'FINSA textiles',finishes:samples([
  ['lino-cancun','Lino Cancún','#c7b9a0','12G','Textil'],['lino-habana','Lino Habana','#a69881','13G','Textil'],
  ['lino-esteiro','Lino Esteiro','#d5cbc1','79G','Textil'],['tessuto','Tessuto','#a39b92','70F','Textil'],
  ['espiga-sal','Espiga Sal','#d1c9bb','98Q','Textil'],['espiga-pimienta','Espiga Pimienta','#77716a','97Q','Textil'],
  ['canvas-crudo','Canvas Crudo','#c9b9a0','247B','Ari'],['canvas-greige','Canvas Greige','#aa9f90','246B','Ari'],
  ['canvas-pardo','Canvas Pardo','#958476','248B','Ari'],
 ],'textile')},
 {label:'FINSA stone and concrete',finishes:samples([
  ['pietra-alba','Pietra Alba','#d0c7b8','583B','Moa'],['marmol-blanco','Mármol Blanco','#e8e4de','72Y','Teide'],
  ['marmol-hades','Mármol Hades','#665d57','1AT','Teide'],['marmol-kerala','Mármol Kerala','#c9bbac','676B','Balm'],
  ['cemento-apolo','Cemento Apolo','#96928d','99Q','Teide'],['cemento','Cemento','#7d7772','06F','Teide'],
  ['creta-marfil','Creta Marfil','#d4c6b4','9AS','Teide'],['creta-bronce','Creta Bronce','#88745f','682B','Teide'],
  ['creta-basalto','Creta Basalto','#67615a','683B','Teide'],['creamy-travertino','Creamy Travertino','#d6c2a8','672B','Balm'],
 ],'stone')},
 {label:'FINSA solid colours',finishes:samples([
  ['glaciar','Glaciar','#eeeef0','659B','Soft III'],['gris-vesubio','Gris Vesubio','#5f6161','4AT','Soft III'],
  ['blanco-chic','Blanco Chic','#e2dfd8','10R','Soft III'],['vison-chic','Visón Chic','#a59c8c','11R','Soft III'],
  ['moka-chic','Moka Chic','#6d5f55','53S','Soft III'],
 ])},
 {label:'FINSA metallic décors',finishes:samples([
  ['bronce-salvora','Bronce Sálvora','#9c7d60','8AR','Moon'],['aluminio-cava','Aluminio Cava','#b0a393','8AQ','Moon'],
  ['titanio-tambo','Titanio Tambo','#827970','253B','Moon'],['champan','Champán Metalizado','#b9a689','266B','Moon'],
  ['gris-metalizado','Gris Metalizado','#929397','303','Moon'],
 ],'metal')},
 {label:'Board materials',finishes:[
  ...samples([['birch-ply','Birch Plywood','#d4b68e']],'wood'),
  ...samples([['raw-mdf','Raw MDF','#af906b'],['black-mdf','Black MDF','#343333'],['white-mfc','White MFC','#f7f5ef'],['painted-9010','Painted MDF — RAL 9010','#f1ece1']]),
 ]},
 {label:'Metal',finishes:[
  ...samples([['brushed-brass','Brushed Brass','#bb9353'],['antique-brass','Antique Brass','#947243'],
   ['brushed-copper','Brushed Copper','#aa7055'],['brushed-bronze','Brushed Bronze','#88684c'],
   ['stainless-steel','Brushed Stainless Steel','#a5adb0'],['brushed-aluminium','Brushed Aluminium','#acb3bc'],
   ['blackened-steel','Blackened Steel','#40464b']],'metal'),
  {id:'polished-brass',name:'Polished Brass',color:'#cda55b',roughness:.22},
  {id:'polished-chrome',name:'Polished Chrome',color:'#bac3cd',roughness:.17},
  {id:'matte-black-metal',name:'Matte Black Metal',color:'#25282a',roughness:.82},
 ]},
 {label:'Glass',finishes:[
  {id:'clear-glass',name:'Clear Glass',color:'#b9e8e0',opacity:.18,roughness:.12},
  {id:'low-iron-glass',name:'Low-Iron Glass',color:'#e4f6fb',opacity:.13,roughness:.1},
  {id:'frosted-glass',name:'Frosted Glass',color:'#e1eded',opacity:.58,roughness:.85},
  {id:'smoked-glass',name:'Smoked Grey Glass',color:'#696e74',opacity:.48,roughness:.24},
  {id:'bronze-glass',name:'Bronze Tinted Glass',color:'#9b7557',opacity:.45,roughness:.24},
  {id:'grey-mirror',name:'Grey Mirror',color:'#929ba4',roughness:.15},
  {id:'reeded-glass',name:'Reeded Glass',color:'#c6e5e0',opacity:.4,roughness:.4,pattern:'fluted'},
 ]},
];

// Group by material, not provider. FINSA printed effects are board decors, not solid metal or fabric.
const original=(label:string)=>legacyGroups.find(group=>group.label===label)?.finishes??[];
const board=original('Board materials');
const real=(group:string):DrawingFinish[]=>polyHavenTextures.filter(v=>v.group===group).map(v=>({id:'ph-'+v.asset,name:v.name,color:v.color,source:'Poly Haven',polyHavenAsset:v.asset,pattern:group==='Veneer'||group==='Timber & wood'?'wood':group==='Metal'?'metal':group==='Fabric & leather'?'textile':undefined,metalness:group==='Metal'?.55:undefined}));
const priorities=['Veneer','Metal','Fabric & leather','Timber & wood','Stone','Concrete','Ceramic','Brick & block','Plastic & rubber','Asphalt','Ground & terrain','Paper & card','Organic','Other textures'];
export const finishGroups:FinishGroup[]=[
 {label:'MFC / melamine-faced boards',finishes:[...legacyGroups.filter(g=>g.label.startsWith('FINSA')).flatMap(g=>g.finishes.map(f=>({...f,source:'FINSA'}))),...board.filter(f=>f.id==='white-mfc').map(f=>({...f,pattern:'melamine' as const}))]},
 {label:'MDF / painted and raw',finishes:[...board.filter(f=>['raw-mdf','black-mdf','painted-9010'].includes(f.id)),...original('Painted cabinet colours (visual approximations)')]},
 {label:'Plywood',finishes:board.filter(f=>f.id==='birch-ply')},
 ...priorities.map(label=>({label,finishes:[...real(label),...(label==='Metal'?original('Metal').map(f=>({...f,source:'Illustrative finish'})):label==='Timber & wood'?[{id:'solid-oak',name:'Solid oak',color:'#bca07a',pattern:'wood' as const,source:'Illustrative solid timber'}]:[])]})).filter(g=>g.finishes.length),
 {label:'Glass',finishes:original('Glass')},
];
// Saved drawings using a retired veneer ID resolve directly to its real Poly Haven finish.
// These aliases are not selectable catalogue entries and never create a second material.
const finishes=new Map(finishGroups.flatMap(group=>group.finishes.map(finish=>[finish.id,finish] as const)));
export const drawingFinish=(id?:string)=>id?finishes.get(Object.prototype.hasOwnProperty.call(polyHavenAliases,id)?'ph-'+polyHavenAliases[id]:id):undefined;
export const finishSearchKey=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

const finsaProductPages:Record<string,string>={
 'lino-cancun':'https://www.finsa.com/en/fp/duo-12g-tx/duo/lino-canc%C3%BAn/textil',
 'lino-habana':'https://www.finsa.com/en/fp/duo-13g-tx/duo/lino-habana/textil',
 'olmo-sabi':'https://www.finsa.com/en/fp/duo-4ar-boreal/duo/olmo-sabi/boreal',
 'lissa-oak':'https://www.finsa.com/en/fp/duo-49d-mesura/duo/lissa-oak/mesura',
};
export function finsaProductPage(id?:string){
 if(!id)return undefined;
 return finsaProductPages[id]??(drawingFinish(id)?.source==='FINSA'
  ?'https://www.finsa.com/en/material-selector':undefined);
}
export const finsaSuperPanSpec='https://www.finsa.com/documents/d/guest/superpan-decor.pdf-6';

// Discover every publicly released texture and useful interior reference model.
// High resolution assets are downloaded on demand; don't bulk ship hundreds of maps.
import fs from 'node:fs/promises';
const headers={'User-Agent':'DeltaJoineryWorkstation/1.0 (Poly Haven asset browser)'};
const valid=id=>/^[a-z0-9_]{1,100}$/.test(id);
const read=async file=>JSON.parse(await fs.readFile(file,'utf8'));
const get=async(type)=>{
 const res=await fetch('https://api.polyhaven.com/assets?t='+type,{headers,signal:AbortSignal.timeout(20000)});
 if(!res.ok)throw Error('HTTP '+res.status);
 const data=await res.json();if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid catalogue');
 return Object.entries(data).filter(([id,m])=>valid(id)&&m&&typeof m.name==='string'&&!m.isEarlyAccess&&!m.earlyAccess&&!m.vaultLocked&&(!m.date_published||m.date_published<=Date.now()/1000));
};
const category=m=>typeof m.category==='string'?m.category:Array.isArray(m.categories)?m.categories.join('/'):typeof m.categories==='string'?m.categories:'Other';
function textureGroup(m){
 const c=category(m).toLowerCase(),n=m.name.toLowerCase();
 if(/veneer/.test(c+' '+n))return 'Veneer';
 if(/(^|\/)metal(s)?(\/|$)/.test(c)||/^(metal|brass|copper|steel|aluminium|aluminum|iron)\b/.test(n))return 'Metal';
 if(/textile|fabric|leather/.test(c))return 'Fabric & leather';
 if(/(^|\/)wood(\/|$)/.test(c)||/timber|plank/.test(c))return 'Timber & wood';
 if(/stone|marble|granite/.test(c))return 'Stone';
 if(/concrete/.test(c))return 'Concrete';
 if(/ceramic|tile/.test(c))return 'Ceramic';
 if(/brick|block/.test(c))return 'Brick & block';
 if(/plastic|rubber/.test(c))return 'Plastic & rubber';
 if(/asphalt|bitumen/.test(c))return 'Asphalt';
 if(/ground|terrain/.test(c))return 'Ground & terrain';
 if(/paper|card/.test(c))return 'Paper & card';
 if(/organic/.test(c))return 'Organic';
 return 'Other textures';
}
function modelGroup(m){
 const c=category(m).toLowerCase();
 if(/furniture|seating|tables|beds/.test(c))return 'Furniture';
 if(/decor|art|statue|vase/.test(c))return 'Decor';
 if(/light|lamp/.test(c))return 'Lighting';
 if(/electronic|appliance/.test(c))return 'Appliances';
 if(/food|kitchen/.test(c))return 'Kitchen accessories';
 if(/office|stationery/.test(c))return 'Office accessories';
 if(/nature|plant/.test(c)&&/plant|flower|pot|fern|succulent/.test(m.name.toLowerCase()+' '+c))return 'Plants';
 if(/container|storage/.test(c))return 'Storage';
 return undefined;
}
const old=await read('lib/polyHavenVeneers.json'),ids=new Set(old.map(v=>v.asset));
try{
 const entries=await get('textures');
 const textures=entries.filter(([asset])=>!ids.has(asset)).map(([asset,m])=>({asset,name:m.name,group:textureGroup(m),color:'#ffffff',localMaps:[],remoteMaps:{},preview:false})).sort((a,b)=>a.group.localeCompare(b.group)||a.name.localeCompare(b.name));
 if(!textures.length)throw Error('Empty catalogue');
 await fs.writeFile('lib/polyHavenTextures.json',JSON.stringify(textures,null,2)+'\n');
 console.log('[Poly Haven] '+(textures.length+old.length)+' total textures; '+textures.filter(t=>t.group==='Metal').length+' metals; '+textures.filter(t=>t.group==='Fabric & leather').length+' textiles. Full maps loaded when selected.');
}catch(e){console.warn('[Poly Haven] Texture catalogue unavailable, retaining included snapshot:',e.message);}
try{
 const entries=await get('models');
 const models=entries.flatMap(([asset,m])=>{
  const group=modelGroup(m);if(!group)return [];
  // The documented API dimensions are mm. glTF is independently bounded in the viewer.
  const dim=Array.isArray(m.dimensions)&&m.dimensions.length>=3&&m.dimensions.slice(0,3).every(n=>Number.isFinite(n)&&n>0)?m.dimensions.slice(0,3):undefined;
  return [{asset,name:m.name,group,dimensions:dim}];
 }).sort((a,b)=>a.group.localeCompare(b.group)||a.name.localeCompare(b.name));
 if(!models.length)throw Error('Empty room catalogue');
 await fs.writeFile('lib/polyHavenRoomModels.json',JSON.stringify(models,null,2)+'\n');
 console.log('[Poly Haven] '+models.length+' interior reference models indexed.');
}catch(e){console.warn('[Poly Haven] Model catalogue unavailable, retaining included snapshot:',e.message);}

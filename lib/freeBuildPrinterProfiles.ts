import type {Vec3} from './freeBuild';

export const PRINTER_PROFILE_KEY='cabtrix.freeBuild.printerProfiles.v1';
export const printerConnections={unknown:'Not sure yet',usbSerial:'USB serial (if supported)',usbFile:'USB drive / memory card',network:'Wi-Fi / Ethernet',other:'Other / manufacturer software'} as const;
export const printerFirmware={unknown:'Not sure yet',marlin:'Marlin',klipper:'Klipper',reprap:'RepRapFirmware',other:'Other / proprietary'} as const;
export type PrinterProfile={
 id:string;name:string;manufacturer:string;model:string;bed:Vec3;
 nozzle:number;filament:number;origin:'frontLeft'|'center';
 connection:keyof typeof printerConnections;firmware:keyof typeof printerFirmware;
 serialBaud:number|null;
};
export type PrinterProfileStore={version:1;selectedId:string;profiles:PrinterProfile[]};
export const emptyPrinterProfiles=():PrinterProfileStore=>({version:1,selectedId:'',profiles:[]});
export function newPrinterProfile(id:string):PrinterProfile{
 return {id,name:'',manufacturer:'',model:'',bed:[0,0,0],nozzle:0,filament:0,origin:'frontLeft',connection:'unknown',firmware:'unknown',serialBaud:null};
}
export function validatePrinterProfile(value:unknown):string{
 if(!value||typeof value!=='object')return 'Invalid profile.';
 const p=value as PrinterProfile;
 if(typeof p.id!=='string'||!p.id||p.id.length>100)return 'Invalid profile ID.';
 if(![p.name,p.manufacturer,p.model].every(s=>typeof s==='string'&&s.trim().length>0&&s.length<=100))return 'Enter a profile name, manufacturer and model.';
 if(!Array.isArray(p.bed)||p.bed.length!==3||p.bed.some(n=>typeof n!=='number'||!Number.isFinite(n)||n<=0||n>10000))return 'Enter the usable X, Y and Z build dimensions in millimetres.';
 if(!Number.isFinite(p.nozzle)||p.nozzle<=0||p.nozzle>10||!Number.isFinite(p.filament)||p.filament<=0||p.filament>10)return 'Enter the nozzle and filament diameters in millimetres.';
 if(p.origin!=='frontLeft'&&p.origin!=='center')return 'Select the bed origin.';
 if(!Object.prototype.hasOwnProperty.call(printerConnections,p.connection)||!Object.prototype.hasOwnProperty.call(printerFirmware,p.firmware))return 'Select the connection and firmware.';
 if(p.serialBaud!==null&&(!Number.isSafeInteger(p.serialBaud)||p.serialBaud<1||p.serialBaud>4000000))return 'Enter a valid serial baud rate or leave it blank.';
 return '';
}
export function parsePrinterProfiles(raw:string|null):PrinterProfileStore{
 if(raw===null)return emptyPrinterProfiles();
 const v=JSON.parse(raw) as PrinterProfileStore;
 if(v?.version!==1||!Array.isArray(v.profiles)||v.profiles.length>100||typeof v.selectedId!=='string'||v.profiles.some(p=>!!validatePrinterProfile(p))||new Set(v.profiles.map(p=>p.id)).size!==v.profiles.length)throw new Error('Saved printer profiles are invalid.');
 return {...v,selectedId:v.profiles.some(p=>p.id===v.selectedId)?v.selectedId:''};
}
export function printerFit(profile:PrinterProfile,size:Vec3){
 const error=validatePrinterProfile(profile);if(error)throw new Error(error);
 if(!size.every(n=>Number.isFinite(n)&&n>0))throw new Error('Invalid model dimensions.');
 const axes=['X','Y','Z'] as const;
 const exceeded=axes.filter((_,i)=>size[i]>profile.bed[i]+1e-6);
 return {fits:exceeded.length===0,exceeded};
}

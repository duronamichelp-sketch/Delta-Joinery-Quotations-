const {app,BrowserWindow,shell}=require('electron');
const origin='https://delta-joinery-quotations-veylo-networks.vercel.app';
function sameOrigin(url){try{return new URL(url).origin===origin;}catch{return false;}}
function external(url){try{if(['https:','mailto:','tel:'].includes(new URL(url).protocol))shell.openExternal(url).catch(()=>{});}catch{}}
function open(){
 const win=new BrowserWindow({width:1400,height:900,minWidth:360,minHeight:500,autoHideMenuBar:true,webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}});
 win.webContents.setWindowOpenHandler(({url})=>{if(sameOrigin(url))return {action:'allow',overrideBrowserWindowOptions:{webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}}};external(url);return {action:'deny'};});
 win.webContents.on('will-navigate',(e,url)=>{if(!sameOrigin(url)){e.preventDefault();external(url);}});
 win.webContents.on('will-redirect',(e,url)=>{if(!sameOrigin(url)){e.preventDefault();external(url);}});
 win.webContents.session.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
 win.loadURL(origin).catch(()=>{});
}
app.whenReady().then(()=>{open();app.on('activate',()=>{if(!BrowserWindow.getAllWindows().length)open();});});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
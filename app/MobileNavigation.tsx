'use client';
import {useState} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useDeltaAccount} from './CloudSync';
const links=[{href:'/',label:'Home',icon:'⌂'},{href:'/hours',label:'My Hours',icon:'◷'},{href:'/tools',label:'Tools',icon:'⚒'}];
function NavIcon({name}:{name:string}){
 const paths:Record<string,React.ReactNode>={
 Home:<><path d="M3 10.5 12 3l9 7.5V21H3z"/><path d="M9 21v-7h6v7"/></>,
 'My Hours':<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
 Tools:<><path d="m14 6 4-4 4 4-4 4-3-1-9 12-4-4 12-9z"/><path d="m3 3 5 2 2 4-3 3-4-4zM14 15l6 6 2-2-6-6"/></>,
 Addresses:<><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.5"/></>,
 Measurements:<><rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 7v4m5-4v3m5-3v4"/></>,
 'Cutting List':<><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8 8 13 13M8 16 21 3"/></>,
 'Material List':<><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 10h6m-6 4h6m-6 4h4"/></>,
 'Van Inspector':<><path d="M3 5h12v12H3zM15 10h4l3 4v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></>,
 More:<><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></>
 };
 return <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}
export default function MobileNavigation(){
 const path=usePathname()||'/';
 const [menu,setMenu]=useState(false);
 const [toolsOpen,setToolsOpen]=useState(false);
 const toggleMenu=()=>{setToolsOpen(false);setMenu(x=>!x)};
 const account=useDeltaAccount();
 return <><header className="dj-mobile-header"><button type="button" aria-label="Open menu" aria-expanded={menu} onClick={toggleMenu}>☰</button><Link href="/" onClick={()=>setMenu(false)}><span className="dj-mobile-brand-words">DELTA JOINERY<small>BESPOKE INTERIORS</small></span></Link><Link className="dj-mobile-header-end" href="/tools" aria-label="Open tools">⌕</Link></header><nav className="dj-mobile-tabs dj-mobile-tabs-v5" aria-label="Mobile navigation">{links.map(x=><Link key={x.href} href={x.href} className={path===x.href||(x.href==='/tools'&&path.startsWith('/tools'))?'active':''}><span className="dj-tab-icon"><NavIcon name={x.label}/></span><small>{x.label}</small></Link>)}<button type="button" aria-label="More pages" aria-expanded={menu} className={menu?"active":""} onClick={toggleMenu}><span className="dj-tab-icon"><NavIcon name="More"/></span><small>More</small></button></nav>{menu&&<div className="dj-mobile-menu-backdrop" onClick={()=>setMenu(false)}><aside className="dj-mobile-menu" role="dialog" aria-modal="true" aria-label="Mobile menu" onClick={e=>e.stopPropagation()}><div className="dj-mobile-menu-top"><div className="dj-drawer-brand"><strong>DELTA JOINERY</strong><small>BESPOKE INTERIORS</small></div><button type="button" aria-label="Close menu" onClick={()=>setMenu(false)}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div><div className="dj-drawer-section-label">NAVIGATION</div>{[...links.slice(0,1),{href:'/hours',label:'My Hours',icon:'◷'}].map(x=><Link key={x.href+x.label} href={x.href} onClick={()=>setMenu(false)} aria-current={path===x.href?"page":undefined}><NavIcon name={x.label}/><span>{x.label}</span></Link>)}<button type="button" className="dj-mobile-tools-toggle" aria-expanded={toolsOpen} aria-controls="dj-mobile-tool-links" onClick={()=>setToolsOpen(x=>!x)}><span className="dj-drawer-tool-label"><NavIcon name="Tools"/>Tools</span><svg className="dj-drawer-chevron" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg></button>{toolsOpen&&<div id="dj-mobile-tool-links" className="dj-mobile-tool-links">{[{href:'/tools/addresses',label:'Addresses',icon:'⌖'},{href:'/tools/measurements',label:'Measurements',icon:'▱'},{href:'/tools/cutting-list',label:'Cutting List',icon:'▤'},{href:'/tools/material-list',label:'Material List',icon:'▦'},{href:'/tools/van-inspector',label:'Van Inspector',icon:'▤'}].map(x=><Link key={x.href} href={x.href} onClick={()=>{setMenu(false);setToolsOpen(false)}} aria-current={path===x.href?"page":undefined}><NavIcon name={x.label}/><span>{x.label}</span></Link>)}</div>}{account&&<div className="dj-mobile-account"><small>CLOUD ACCOUNT</small><div className="dj-drawer-profile"><span aria-hidden="true" className="dj-drawer-avatar"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="12" cy="8" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg></span><p>{account.email}</p></div><button type="button" onClick={()=>{setMenu(false);account.signOut()}}>Sign out</button></div>}</aside></div>}</>;
}
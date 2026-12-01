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
 return <><header className="dj-mobile-header"><button type="button" aria-label="Open menu" aria-expanded={menu} onClick={toggleMenu}>☰</button><Link href="/" onClick={()=>setMenu(false)}><span className="dj-mobile-brand-words">DELTA JOINERY<small>BESPOKE INTERIORS</small></span></Link><Link className="dj-mobile-header-end" href="/tools" aria-label="Open tools">⌕</Link></header><nav className="dj-mobile-tabs dj-mobile-tabs-v5" aria-label="Mobile navigation">{links.map(x=><Link key={x.href} href={x.href} className={path===x.href||(x.href==='/tools'&&path.startsWith('/tools'))?'active':''}><span className="dj-tab-icon"><NavIcon name={x.label}/></span><small>{x.label}</small></Link>)}<button type="button" aria-label="More pages" aria-expanded={menu} className={menu?"active":""} onClick={toggleMenu}><span className="dj-tab-icon"><NavIcon name="More"/></span><small>More</small></button></nav>{menu&&<div className="dj-mobile-menu-backdrop" onClick={()=>setMenu(false)}><aside className="dj-mobile-menu" role="dialog" aria-modal="true" aria-label="Mobile menu" onClick={e=>e.stopPropagation()}><div className="dj-mobile-menu-top"><strong>DELTA JOINERY</strong><button type="button" onClick={()=>setMenu(false)}>✕</button></div>{[...links.slice(0,1),{href:'/hours',label:'My Hours',icon:'◷'}].map(x=><Link key={x.href+x.label} href={x.href} onClick={()=>setMenu(false)}>{x.icon} &nbsp; {x.label}</Link>)}<button type="button" className="dj-mobile-tools-toggle" aria-expanded={toolsOpen} aria-controls="dj-mobile-tool-links" onClick={()=>setToolsOpen(x=>!x)}><span>⚒ &nbsp; Tools</span><span aria-hidden="true">{toolsOpen?'⌃':'⌄'}</span></button>{toolsOpen&&<div id="dj-mobile-tool-links" className="dj-mobile-tool-links">{[{href:'/tools/addresses',label:'Addresses',icon:'⌖'},{href:'/tools/measurements',label:'Measurements',icon:'▱'},{href:'/tools/cutting-list',label:'Cutting List',icon:'▤'},{href:'/tools/material-list',label:'Material List',icon:'▦'},{href:'/tools/van-inspector',label:'Van Inspector',icon:'▤'}].map(x=><Link key={x.href} href={x.href} onClick={()=>{setMenu(false);setToolsOpen(false)}}>{x.icon} &nbsp; {x.label}</Link>)}</div>}{account&&<div className="dj-mobile-account"><small>CLOUD ACCOUNT</small><p>{account.email}</p><button type="button" onClick={()=>{setMenu(false);account.signOut()}}>Sign out</button></div>}</aside></div>}</>;
}
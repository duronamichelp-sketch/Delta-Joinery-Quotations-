'use client';
import {useState,useEffect,useRef} from 'react';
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
 const anchor=useRef<HTMLDivElement>(null);
 const more=useRef<HTMLButtonElement>(null);
 const toggleMenu=()=>setMenu(x=>!x);
 useEffect(()=>{setMenu(false)},[path]);
 useEffect(()=>{if(!menu)return;const close=(e:PointerEvent)=>{if(e.target instanceof Node&&!anchor.current?.contains(e.target)&&!more.current?.contains(e.target))setMenu(false)};const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setMenu(false)};document.addEventListener('pointerdown',close);document.addEventListener('keydown',key);return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',key)}},[menu]);
 const account=useDeltaAccount();
 return <><header className="dj-mobile-header"><div ref={anchor} style={{position:'relative',flexShrink:0}}><button type="button" aria-label={menu?'Close account menu':'Open account menu'} aria-expanded={menu} aria-controls={menu?'dj-account-popover':undefined} onClick={toggleMenu} style={{display:'grid',placeItems:'center',width:40,height:40,padding:0}}><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">{menu?<path d="m6 6 12 12M18 6 6 18"/>:<path d="M4 6h16M4 12h16M4 18h16"/>}</svg></button>{menu&&<section id="dj-account-popover" aria-label="Cloud account" style={{position:'absolute',top:'calc(100% + 13px)',left:0,width:'min(300px, calc(100vw - 34px))',boxSizing:'border-box',padding:16,borderRadius:14,background:'#fffefa',color:'#163d2c',border:'1px solid #dfe6df',boxShadow:'0 12px 32px rgba(10,35,25,.22)',zIndex:150}}><span aria-hidden="true" style={{position:'absolute',top:-6,left:14,width:11,height:11,background:'#fffefa',borderTop:'1px solid #dfe6df',borderLeft:'1px solid #dfe6df',transform:'rotate(45deg)'}}/><small style={{display:'block',fontSize:10,fontWeight:700,letterSpacing:'.12em',color:'#687b70'}}>CLOUD ACCOUNT</small>{account?<><p style={{fontSize:14,fontWeight:500,overflowWrap:'anywhere',lineHeight:1.45,margin:'10px 0 14px',color:'#163d2c'}}>{account.email}</p><button type="button" onClick={()=>{setMenu(false);account.signOut()}} style={{width:'100%',minHeight:42,display:'flex',justifyContent:'center',alignItems:'center',gap:8,fontSize:13,fontWeight:600,border:'1px solid #d4dfd5',borderRadius:9,background:'#edf3ee',color:'#163d2c'}}><span style={{color:'#163d2c'}}>Sign out</span></button></>:<p style={{fontSize:13,margin:'10px 0 0'}}>No account signed in.</p>}</section>}</div><Link href="/" onClick={()=>setMenu(false)}><span className="dj-mobile-brand-words">DELTA JOINERY<small>BESPOKE INTERIORS</small></span></Link><Link className="dj-mobile-header-end" href="/tools" aria-label="Open tools">⌕</Link></header><nav className="dj-mobile-tabs dj-mobile-tabs-v5" aria-label="Mobile navigation">{links.map(x=><Link key={x.href} href={x.href} className={path===x.href||(x.href==='/tools'&&path.startsWith('/tools'))?'active':''}><span className="dj-tab-icon"><NavIcon name={x.label}/></span><small>{x.label}</small></Link>)}<button ref={more} type="button" aria-label="Account options" aria-expanded={menu} className={menu?"active":""} onClick={toggleMenu}><span className="dj-tab-icon"><NavIcon name="More"/></span><small>More</small></button></nav></>;
}
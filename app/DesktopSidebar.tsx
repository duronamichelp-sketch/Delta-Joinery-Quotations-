'use client';
import Link from 'next/link';
import {useState} from 'react';
import {usePathname} from 'next/navigation';
import {useDeltaAccount} from './CloudSync';
import {isTeamRoute, teamHref} from '../lib/workspaceRoutes';

export default function DesktopSidebar({active}:{active:'home'|'quote'|'quotes'|'finished'|'library'|'preview'|'hours'|'accepted'|'tools'}){
  const account=useDeltaAccount();
  const pathname=usePathname();
  const team=isTeamRoute(pathname);
  const href=team?teamHref:(path:string)=>path;
  const [expanded,setExpanded]=useState(false);
  const toolsOpen=team||expanded||pathname.startsWith('/tools');

  return <aside className="dj-shared-sidebar">
    <Link className="dj-shared-brand" href={href("/")}>
      <span><b>DELTA JOINERY</b><small>BESPOKE INTERIORS</small></span>
    </Link>
    <nav>
      <Link className={active==='home'?'current':''} href={href('/')}>⌂ <span>Home</span></Link>
      {!team&&<>
        <Link className={active==='quote'?'current':''} href="/quote">▤ <span>New Quotation</span></Link>
        <Link className={active==='quotes'?'current':''} href="/quotes">▤ <span>Saved Quotations</span></Link>
        <Link className={active==='finished'?'current':''} href="/finished-quotes">✓ <span>Finished Quotations</span></Link>
        <Link className={active==='library'?'current':''} href="/units">▣ <span>Price Library</span></Link>
      </>}
      <Link className={active==='hours'?'current':''} href={href("/hours")}>◷ <span>My Hours</span></Link>
      {!team&&<Link className={active==='accepted'?'current':''} href="/accepted-jobs">▣ <span>Accepted Jobs</span></Link>}
      {team?<Link className={active==='tools'?'current':''} href={teamHref('/tools')}>⚒ <span>Tools</span></Link>:<button
        type="button"
        className={'dj-tools-toggle '+(toolsOpen?'current':'')}
        aria-expanded={toolsOpen}
        onClick={()=>setExpanded(v=>!v)}
      >
        <span>⚒ <span>Tools</span></span><span aria-hidden="true">{toolsOpen?'⌃':'⌄'}</span>
      </button>}
      {toolsOpen&&<div className="dj-tools-submenu">
        <Link className={'dj-tool-link '+(pathname===href('/tools/addresses')?'current':'')} href={href("/tools/addresses")}><span>⌖</span><span>Addresses</span></Link>
        <Link className={'dj-tool-link '+(pathname.includes('measurements')?'current':'')} href={href("/tools/measurements")}><span>▱</span><span>Measurements</span></Link>
        <Link className={'dj-tool-link '+(pathname.includes('cutting-list')?'current':'')} href={href("/tools/cutting-list")}><span>▤</span><span>Cutting List</span></Link>
        <Link className={'dj-tool-link '+(pathname.includes('material-list')?'current':'')} href={href("/tools/material-list")}><span>▦</span><span>Material List</span></Link>
        <Link className={'dj-tool-link '+(pathname.includes('van-inspector')?'current':'')} href={href("/tools/van-inspector")}><span>▤</span><span>Van Inspector</span></Link>
      </div>}
    </nav>
    {account&&<div className="dj-sidebar-account">
      <span className="dj-sidebar-account-label">CLOUD ACCOUNT</span>
      <span className="dj-sidebar-account-email" title={account.email}>{account.email}</span>
      <button type="button" onClick={account.signOut}>Sign out</button>
    </div>}
  </aside>;
}

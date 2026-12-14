'use client';
import {useStaffTranslation} from './staffLanguage';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useDeltaAccount} from './CloudSync';
import {isTeamRoute, teamHref} from '../lib/workspaceRoutes';

export default function DesktopSidebar({active}:{active:'home'|'quote'|'quotes'|'finished'|'library'|'preview'|'hours'|'accepted'|'tools'}){
 const tr=useStaffTranslation();

  const account=useDeltaAccount();
  const pathname=usePathname();
  const team=isTeamRoute(pathname);
  const href=team?teamHref:(path:string)=>path;

  return <aside className="dj-shared-sidebar">
    <Link className="dj-shared-brand" href={href("/")}>
      <span><b>DELTA JOINERY</b><small>{tr("BESPOKE INTERIORS")}</small></span>
    </Link>
    <nav>
      <Link className={active==='home'?'current':''} href={href('/')}>⌂ <span>{tr("Home")}</span></Link>
      {!team&&<>
        <Link className={active==='quote'?'current':''} href="/quote">▤ <span>New Quotation</span></Link>
        <Link className={active==='quotes'?'current':''} href="/quotes">▤ <span>Saved Quotations</span></Link>
        <Link className={active==='finished'?'current':''} href="/finished-quotes">✓ <span>Finished Quotations</span></Link>
        <Link className={active==='library'?'current':''} href="/units">▣ <span>Price Library</span></Link>
      </>}
      <Link className={active==='hours'?'current':''} href={href("/hours")}>◷ <span>{tr("My Hours")}</span></Link>
      {!team&&<Link className={active==='accepted'?'current':''} href="/accepted-jobs">▣ <span>Accepted Jobs</span></Link>}
      <Link className={active==='tools'?'current':''} href={href('/tools')}>⚒ <span>{tr("Tools")}</span></Link>
    </nav>
    {account&&<div className="dj-sidebar-account">
      <span className="dj-sidebar-account-label">{tr("CLOUD ACCOUNT")}</span>
      <span className="dj-sidebar-account-email" title={account.email}>{account.email}</span>
      <button type="button" onClick={account.signOut}>{tr("Sign out")}</button>
    </div>}
  </aside>;
}

'use client';
import {useStaffTranslation} from '../staffLanguage';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import DesktopSidebar from '../DesktopSidebar';
import { useLiveNow } from '../useLiveNow';
import { read } from '../../lib/data';
import { entryHours, localDateKey, weekHours, type TimeRecords } from '../../lib/workingHours';
import { teamHref } from '../../lib/workspaceRoutes';

const hoursKey = 'dj_timesheets';
const addressesKey = 'dj_tool_addresses';
const quickTools = [
  { href: '/tools/measurements#slats', icon: '▱', name: 'Slat Wall Calculator' },
  { href: '/tools/measurements#floor', icon: '▦', name: 'Floor Coverage' },
  { href: '/tools/cutting-list', icon: '▤', name: 'Cutting List' },
];

export default function TeamDashboard() {
 const tr=useStaffTranslation();

  const now = useLiveNow();
  const [records, setRecords] = useState<TimeRecords>({});
  const [addressCount, setAddressCount] = useState(0);

  useEffect(() => {
    // CloudSync hydrates these records before showing the signed-in workspace.
    const refresh = () => {
      const hours = read<TimeRecords>(hoursKey, {});
      const addresses = read<unknown>(addressesKey, []);
      setRecords(hours && typeof hours === 'object' && !Array.isArray(hours) ? hours : {});
      setAddressCount(Array.isArray(addresses) ? addresses.length : 0);
    };
    const update = (event: Event) => {
      const key = (event as CustomEvent<string>).detail;
      if (key === hoursKey || key === addressesKey) refresh();
    };
    refresh();
    window.addEventListener('dj-cloud-received', update);
    window.addEventListener('dj-cloud-change', update);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('dj-cloud-received', update);
      window.removeEventListener('dj-cloud-change', update);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const todayKey = localDateKey(now);
  const today = records[todayKey];
  const hoursToday = entryHours(today, todayKey, now);
  const hoursThisWeek = weekHours(records, now);
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <main className="dj-glass-home dj-team-dashboard">
      <DesktopSidebar active="home" />
      <div className="dj-glass-stage">
        <header className="dj-glass-welcome">
          <h1>{tr(greeting)}</h1>
          <p><time dateTime={todayKey}>{now.toLocaleDateString('en-IE', { weekday: 'long', day: 'numeric', month: 'long' })}</time></p>
        </header>
        <section className="dj-glass-cards" aria-label="Workspace shortcuts">
          <Link href={teamHref('/hours')}>
            <span className="gold" aria-hidden="true">◷</span>
            <b>{tr("My Hours")}</b>
            <small>{hoursThisWeek.toFixed(1)} hrs this week</small>
          </Link>
          <Link href={teamHref('/tools/addresses')}>
            <span aria-hidden="true">⌖</span>
            <b>{tr("Addresses")}</b>
            <small>{addressCount} saved {addressCount === 1 ? 'location' : 'locations'}</small>
          </Link>
        </section>
        <div className="dj-team-dashboard-panels">
          <section className="dj-glass-panel hours">
            <h2>{tr("Today’s Hours")}</h2>
            <div className="hours-ring">
              <strong>{hoursToday.toFixed(1)}</strong>
              <small>{tr("Hours")}</small>
            </div>
            <div className="hours-meta">
              <span>{tr("Start")}<br /><b>{today?.start || '—'}</b></span>
              <span>{tr("Finish")}<br /><b>{today?.finish || '—'}</b></span>
            </div>
            <Link href={teamHref('/hours')}>{tr("Add Entry")}</Link>
          </section>
          <section className="dj-glass-panel quick">
            <div className="head"><h2>{tr("Quick Tools")}</h2></div>
            <div className="quick4">
              {quickTools.map(tool => (
                <Link key={tr(tool.name)} href={teamHref(tool.href)}>
                  <span aria-hidden="true">{tool.icon}</span>
                  <b>{tool.name}</b>
                </Link>
              ))}
            </div>
            <Link className="dj-team-all-tools" href={teamHref('/tools')}>{tr("View all tools")}</Link>
          </section>
        </div>
      </div>
    </main>
  );
}

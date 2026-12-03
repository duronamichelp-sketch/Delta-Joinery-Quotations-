import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import TeamDashboard from '../TeamDashboard';
import Hours from '../../hours/page';
import Tools from '../../tools/ToolsClient';
import JoineryDrawings from '../../tools/joinery-drawings/page';
import QuickDrawings from '../../tools/quick-drawings/page';
import CuttingList from '../../tools/cutting-list/page';
import MaterialList from '../../tools/material-list/page';
import VanInspector from '../../tools/van-inspector/page';

export const metadata: Metadata = {
  title: 'Delta Joinery Work Station | Tools',
  description: 'Delta Joinery workshop tools and timesheets.',
};

const pages = {
  hours: Hours,
  'tools/cutting-list': CuttingList,
  'tools/quick-drawings': QuickDrawings,
  'tools/joinery-drawings': JoineryDrawings,
  'tools/material-list': MaterialList,
  'tools/van-inspector': VanInspector,
};

export default function TeamPage({ params }: { params: { section?: string[] } }) {
  const section = params.section?.join('/') ?? '';

  if (section === '') return <TeamDashboard />;
  if (section === 'tools') return <Tools />;
  if (section === 'tools/addresses') return <Tools section="addresses" />;
  if (section === 'tools/measurements') return <Tools section="measurements" />;
  if (!Object.hasOwn(pages, section)) notFound();

  const Page = pages[section as keyof typeof pages];
  return <Page />;
}

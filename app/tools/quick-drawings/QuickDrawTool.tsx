'use client';
import type { ButtonHTMLAttributes } from 'react';
import {useStaffTranslation} from '../../staffLanguage';

const icons = {
  back: 'M20 12H4m7-7-7 7 7 7',
  files: 'M3 7h7l2 2h9v10H3zM3 7V5h7l2 2h7v2',
  file: 'M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6',
  full: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  front: 'M5 4h14v16H5zM12 4v16',
  side: 'M8 4h8v16H8zM8 17h8',
  top: 'M3 7h18v10H3zM3 14h18',
  cube: 'm12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5m-8 4.5L4 7.5m8 4.5v9',
  unit: 'M4 3h16v16H4zm8 0v16M6 19v2m12-2v2m-8-10v2m4-2v2',
  panel: 'm4 8 12-5 4 3v11L8 22l-4-3V8Zm0 0 4 3 12-5M8 11v11',
  worktop: 'm3 9 13-5 5 4-13 5-5-4Zm0 0v4l5 4 13-5V8M8 13v4',
  objects: 'M3 5h4v4H3zm0 10h4v4H3zM11 7h10m-10 10h10',
  dimensions: 'm4 15 11-11 5 5-11 11zm7-7 2 2m-5 1 2 2m4-8 2 2',
  position: 'M12 2v20M2 12h20M9 5l3-3 3 3m-6 14 3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3',
  door: 'M4 21h16M6 21V4h12v17M6 4l9 2v16l-9-1m6-8h.1',
  edging: 'M4 5h16v14H4zM4 9h16M8 5v4m4-4v4m4-4v4',
  finish: 'M4 5h16v14H4zM4 10h16M4 14h16m-12-4v4m8 0v5',
  fixings: 'M8 3h8v4H8zM10 7v12l2 3 2-3V7m-4 3 4 2m-4 2 4 2M8 5h8',
  hinge: 'M10 5H3v14h7m4-14h7v14h-7M10 3h4v18h-4zM10 9h4m-4 6h4M6 8h.1M6 16h.1M18 8h.1M18 16h.1',
  drawer: 'M3 5h18v14H3zm0 7h18M10 8h4m-4 8h4',
  legs: 'M3 5h18v5H3zm3 5v8m12-8v8M4 19h4m8 0h4',
  shelf: 'M4 3h16v18H4zM4 9h16M4 15h16',
  room: 'M3 3h18v18H3zM3 11h7V3m4 18v-6h7',
  bend: 'M4 20V9C9 3 15 3 20 9v11c-5-6-11-6-16 0M8 16V6m8 10V6',
  round: 'M4 20V4h9a7 7 0 0 1 7 7v9z',
  hole: 'M4 4h16v16H4zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  view: 'M2 12c5-9 15-9 20 0-5 9-15 9-20 0Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  fit: 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M8 8h8v8H8z',
  measure: 'M4 4v16h16M4 4h16v16M4 20 20 4M8 16h3m5-8v3',
  axes: 'M11 16V3m0 13 10-5m-10 5-8 5m5-15 3-3 3 3m4 4 3 1-1 3',
  calculator: 'M6 3h12v18H6zM9 6h6v4H9zM9 13h.1m3 0h.1m3 0h.1M9 17h.1m3 0h.1m3 0h.1',
  rotate: 'M3 10a9 9 0 1 1 3 9M3 4v6h6',
  resize: 'M4 4h16v16H4zM8 16l8-8m-5 0h5v5',
  new: 'M12 5v14M5 12h14',
  save: 'M4 3h13l3 3v15H4zM8 3v6h8V3M8 21v-8h8v8',
  pdf: 'M6 3h8l4 4v14H6zM14 3v5h4M9 13h6m-6 4h6',
  copy: 'M8 8h12v12H8zM16 8V4H4v12h4',
  cut: 'M4 4h16v16H4zM4 9h16M12 9v11m0-5h8',
} as const;

export type QuickIcon = keyof typeof icons;

export function QuickDrawTool({icon,label,className='',...props}: ButtonHTMLAttributes<HTMLButtonElement> & {icon:QuickIcon;label:string}) {
  const tr=useStaffTranslation();
  return <button type="button" className={'dj-quick-icon '+className} {...props} aria-label={props['aria-label']?tr(props['aria-label']):undefined} title={props.title?tr(props.title):undefined}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[icon]}/></svg>
    <span>{tr(label)}</span>
  </button>;
}

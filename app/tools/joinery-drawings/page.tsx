'use client';
import {useStaffTranslation} from '../../staffLanguage';

import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import DesktopSidebar from '../../DesktopSidebar';
import { useDeltaAccount } from '../../CloudSync';
import { isTeamRoute, teamHref } from '../../../lib/workspaceRoutes';
import { read } from '../../../lib/data';
import {
  cuttingHandoffKey, cuttingParts, drawingBounds, drawingMaterialGroups, drawingsKey, hardwareTypes,
  roundMillimetres, snapPanel, type CuttingHandoff, type DrawingPanel, type Hardware, type JoineryDrawing,
} from '../../../lib/joineryDrawings';
import './joinery-drawings.css';

type Drawings = Record<string, JoineryDrawing>;
type Drag = { panel: DrawingPanel; x: number; y: number; pointer: number };

const emptyDrawing: JoineryDrawing = { id: '', name: '', panels: [], hardware: [] };

function NumberField({ label, value, onChange, min, integer = false }: {
  label: string; value: number; onChange: (value: number) => void; min?: number; integer?: boolean;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  function commit() {
    const number = Number(text);
    const valid = text.trim() && Number.isFinite(number) && Math.abs(number) <= 1000000
      && (min === undefined || number >= min) && (!integer || Number.isInteger(number));
    const next = valid ? roundMillimetres(number) : value;
    setText(String(next));
    if (next !== value) onChange(next);
  }
  return <label>{label}<input type="number" step={integer ? 1 : 0.05} min={min} value={text}
    onChange={event => setText(event.target.value)} onBlur={commit}
    onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }}/></label>;
}

function DrawingCanvas({ panels, selected, onSelect, onMove, snap }: {
  panels: DrawingPanel[]; selected: string; onSelect: (id: string) => void;
  onMove: (id: string, point: { x: number; y: number }) => void; snap: boolean;
}) {
  const patternId = useId();
  const drag = useRef<Drag | null>(null);
  const [preview, setPreview] = useState<{ id: string; x: number; y: number } | null>(null);
  const bounds = drawingBounds(panels);
  const labelSize = Math.max(bounds.width, bounds.height, 400) / 39;
  const margin = labelSize * 3;
  const width = Math.max(bounds.width, 500);
  const height = Math.max(bounds.height, 330);

  function coordinate(event: PointerEvent<SVGSVGElement>) {
    const matrix = event.currentTarget.getScreenCTM();
    if (!matrix) return null;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return { point, tolerance: Math.hypot(matrix.inverse().a, matrix.inverse().b) * 9 };
  }
  function position(event: PointerEvent<SVGSVGElement>) {
    const current = drag.current;
    const coords = coordinate(event);
    if (!current || current.pointer !== event.pointerId || !coords) return null;
    const x = current.panel.x + coords.point.x - current.x;
    const y = current.panel.y + coords.point.y - current.y;
    return {
      id: current.panel.id,
      ...(snap ? snapPanel(current.panel, x, y, panels, coords.tolerance) : {
        x: roundMillimetres(x), y: roundMillimetres(y),
      }),
    };
  }
  function start(event: PointerEvent<SVGSVGElement>) {
    if (event.button !== 0 || drag.current) return;
    const panelId = (event.target as Element).closest('[data-panel-id]')?.getAttribute('data-panel-id');
    const panel = panels.find(item => item.id === panelId);
    const coords = coordinate(event);
    if (!panel || !coords) return;
    onSelect(panel.id);
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { panel, x: coords.point.x, y: coords.point.y, pointer: event.pointerId };
  }
  function finish(event: PointerEvent<SVGSVGElement>) {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    const next = event.type === 'pointerup' && position(event);
    if (next && (next.x !== current.panel.x || next.y !== current.panel.y)) onMove(next.id, next);
    drag.current = null;
    setPreview(null);
  }
  return <svg className="dj-drawing-canvas" role="group" aria-label="Panel drawing in millimetres"
    viewBox={`${bounds.x-margin} ${bounds.y-margin} ${width+margin*2} ${height+margin*2}`}
    onPointerDown={start} onPointerMove={event => {
      const current = drag.current;
      if (current?.pointer === event.pointerId) setPreview(position(event));
    }}
    onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}>
    <defs><pattern id={patternId} width="100" height="100" patternUnits="userSpaceOnUse">
      <path d="M100 0H0V100" fill="none" stroke="#cedeE3" strokeWidth="1" vectorEffect="non-scaling-stroke"/>
    </pattern></defs>
    <rect x={bounds.x-margin} y={bounds.y-margin} width={width+margin*2} height={height+margin*2} fill={`url(#${patternId})`}/>
    {panels.map(panel => {
      const isSelected = panel.id === selected;
      const moved = preview?.id === panel.id ? preview : panel;
      const size = Math.min(labelSize, panel.height / 4, panel.width / Math.max(12, (panel.name.length+4)*0.63));
      return <g key={panel.id} data-panel-id={panel.id} role="button" tabIndex={0} aria-pressed={isSelected}
        aria-label={`Select ${panel.name || 'Panel'}, ${panel.width} by ${panel.height} millimetres`}
        transform={`translate(${moved.x} ${moved.y})`}
        onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(panel.id); } }}>
        <title>{panel.name} · {panel.width} × {panel.height} × {panel.thickness} mm</title>
        <rect width={panel.width} height={panel.height} fill={isSelected ? '#bcdee5' : '#e1eaec'}
          fillOpacity="0.88" stroke={isSelected ? '#146781' : '#55707b'} strokeWidth={isSelected ? 2 : 1} vectorEffect="non-scaling-stroke"/>
        <g fill="#183640" textAnchor="middle" pointerEvents="none">
          <text x={panel.width/2} y={panel.height/2-size*0.15} fontWeight="700" fontSize={size}>{panel.name || 'Panel'}</text>
          <text x={panel.width/2} y={panel.height/2+size*1.1} fontSize={size}>{panel.width} × {panel.height} mm</text>
        </g>
      </g>;
    })}
  </svg>;
}

export default function JoineryDrawings() {
 const tr=useStaffTranslation();

  const account = useDeltaAccount();
  const router = useRouter();
  const team = isTeamRoute(usePathname());
  const [drawing, setDrawing] = useState<JoineryDrawing>(emptyDrawing);
  const [saved, setSaved] = useState<Drawings>({});
  const [selected, setSelected] = useState('');
  const [snap, setSnap] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [status, setStatus] = useState('');
  const [groupKey, setGroupKey] = useState('');
  const panel = drawing.panels.find(piece => piece.id === selected);
  const groups = drawingMaterialGroups(drawing.panels);
  const group = groups.get(groupKey) ?? Array.from(groups.values())[0];
  const canTransfer = Boolean(group && group.panels.every(item => item.material.trim() && item.quantity <= 1000)
    && group.panels.reduce((total, item) => total + item.quantity, 0) <= 3000);

  useEffect(() => {
    const refresh = () => setSaved(read<Drawings>(drawingsKey, {}));
    const onCloud = (event: Event) => { if ((event as CustomEvent).detail === drawingsKey) refresh(); };
    refresh();
    window.addEventListener('dj-cloud-received', onCloud);
    return () => window.removeEventListener('dj-cloud-received', onCloud);
  }, []);

  function edit(update: (previous: JoineryDrawing) => JoineryDrawing) {
    setDrawing(update);
    setDirty(true);
  }
  function editPanel(id: string, changes: Partial<DrawingPanel>) {
    edit(previous => ({ ...previous, panels: previous.panels.map(item => item.id === id ? { ...item, ...changes } : item) }));
  }
  function editHardware(id: string, changes: Partial<Hardware>) {
    edit(previous => ({ ...previous, hardware: previous.hardware.map(item => item.id === id ? { ...item, ...changes } : item) }));
  }
  function addPanel() {
    const id = crypto.randomUUID();
    edit(previous => {
      const bounds = drawingBounds(previous.panels);
      const next: DrawingPanel = {
        id, name: `Panel ${previous.panels.length+1}`,
        x: previous.panels.length ? bounds.x + bounds.width + 30 : 0, y: previous.panels.length ? bounds.y : 0,
        width: 600, height: 720, thickness: 18, material: 'MFC', quantity: 1, grain: 'none',
      };
      return { ...previous, panels: [...previous.panels, next] };
    });
    setSelected(id);
  }
  function open(next: JoineryDrawing) {
    if (dirty && !window.confirm('Open another drawing and discard unsaved changes?')) return;
    setDrawing(next);
    setSelected(next.panels[0]?.id ?? '');
    setGroupKey('');
    setDirty(false);
    setStatus('');
  }
  async function save() {
    if (saving || !account) return false;
    const name = drawing.name.trim();
    if (!name) { setStatus('Enter a drawing name before saving.'); return false; }
    const next = { ...drawing, name, id: drawing.id || crypto.randomUUID() };
    setSaving(true);
    try {
      await account.saveTool(drawingsKey, { ...read<Drawings>(drawingsKey, {}), [next.id]: next });
      setDrawing(next);
      setDirty(false);
      setStatus('Drawing saved.');
      return true;
    } catch (error) {
      setStatus(error instanceof Error ? 'Could not save: '+error.message : 'Could not save drawing.');
      return false;
    } finally { setSaving(false); }
  }
  async function print() {
    if (printing || !drawing.panels.length) return;
    setPrinting(true);
    try {
      const { exportDrawingPdf } = await import('../../../lib/joineryDrawingPdf');
      await exportDrawingPdf(drawing);
    } catch {
      setStatus('Could not generate the drawing PDF.');
    } finally { setPrinting(false); }
  }
  async function sendToCuttingList() {
    if (!group || !account || !canTransfer) return;
    if ((dirty || !drawing.id) && !await save()) return;
    const handoff: CuttingHandoff = {
      accountEmail: account.email, project: drawing.name.trim() || 'Joinery drawing', material: group.material, parts: cuttingParts(group.panels),
    };
    try {
      sessionStorage.setItem(cuttingHandoffKey, JSON.stringify(handoff));
      router.push(team ? teamHref('/tools/cutting-list') : '/tools/cutting-list');
    } catch {
      setStatus('Could not open the drawing in Cutting List.');
    }
  }

  return <main className="dj-desktop dj-unified-page dj-drawings">
    <DesktopSidebar active="tools"/>
    <div className="dj-unified-content dj-drawing-content">
      <header className="dj-page-header dj-drawing-header">
        <h1>{tr("Joinery Drawings")}</h1>
        <div className="dj-drawing-actions">
          <button type="button" onClick={() => open(emptyDrawing)} disabled={saving}>{tr("New drawing")}</button>
          <button type="button" className="dj-drawing-primary" onClick={save} disabled={saving || !account}>{saving ? 'Saving…' : 'Save drawing'}</button>
          <button type="button" onClick={print} disabled={!drawing.panels.length || printing}>{printing ? 'Preparing PDF…' : 'Download PDF'}</button>
        </div>
      </header>
      <section className="dj-drawing-card dj-drawing-project">
        <label>{tr("Drawing name")}<input value={drawing.name} disabled={saving} placeholder="Job or client name" maxLength={140}
          onChange={event => edit(previous => ({ ...previous, name: event.target.value }))}/></label>
        <label>{tr("Saved drawings")}<select value={Object.hasOwn(saved, drawing.id) ? drawing.id : ''} disabled={saving}
          onChange={event => { const next = saved[event.target.value]; if (next) open(next); }}>
          <option value="">Open a saved drawing</option>
          {Object.values(saved).map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
        </select></label>
        {status && <p role="status">{status}</p>}
      </section>

      <fieldset className="dj-drawing-editor" disabled={saving}>
        <section className="dj-drawing-card">
          <div className="dj-drawing-heading"><h2>{tr("2D drawing")}</h2><div className="dj-drawing-actions">
            <label className="dj-drawing-check"><input type="checkbox" checked={snap} onChange={event => setSnap(event.target.checked)}/> {tr("Snap edges")}</label>
            <button type="button" onClick={addPanel} className="dj-drawing-primary">{tr("Add panel")}</button>
          </div></div>
          {drawing.panels.length ? <DrawingCanvas panels={drawing.panels} selected={selected} onSelect={setSelected}
            onMove={(id, point) => { if (!saving) editPanel(id, { x: point.x, y: point.y }); }} snap={snap}/>
          : <p className="dj-drawing-empty">Add a panel to start drawing.</p>}
        </section>

        <section className="dj-drawing-card">
          <h2>{tr("Panel details")}</h2>
          {drawing.panels.length > 0 && <label>Select panel
            <select value={selected} onChange={event => setSelected(event.target.value)}>
              {drawing.panels.map(item => <option key={item.id} value={item.id}>{item.name || 'Unnamed panel'}</option>)}
            </select>
          </label>}
          {panel && <div className="dj-drawing-fields" key={panel.id}>
            <label>{tr("Panel name")}<input value={panel.name} maxLength={100} onChange={event => editPanel(panel.id, { name: event.target.value })}/></label>
            <label>{tr("Material")}<input value={panel.material} maxLength={100} onChange={event => editPanel(panel.id, { material: event.target.value })}/></label>
            <NumberField label="Width (mm)" value={panel.width} min={0.05} onChange={width => editPanel(panel.id, { width })}/>
            <NumberField label="Height (mm)" value={panel.height} min={0.05} onChange={height => editPanel(panel.id, { height })}/>
            <NumberField label="Thickness (mm)" value={panel.thickness} min={0.05} onChange={thickness => editPanel(panel.id, { thickness })}/>
            <NumberField label="Quantity" value={panel.quantity} min={1} integer onChange={quantity => editPanel(panel.id, { quantity })}/>
            <NumberField label="X position (mm)" value={panel.x} onChange={x => editPanel(panel.id, { x })}/>
            <NumberField label="Y position (mm)" value={panel.y} onChange={y => editPanel(panel.id, { y })}/>
            <label>{tr("Grain direction")}<select value={panel.grain} onChange={event => editPanel(panel.id, { grain: event.target.value as DrawingPanel['grain'] })}>
              <option value="none">{tr("Any direction")}</option><option value="width">{tr("Along width")}</option><option value="height">{tr("Along height")}</option>
            </select></label>
            <button type="button" className="dj-drawing-remove" onClick={() => {
              const next = drawing.panels.filter(item => item.id !== panel.id);
              edit(previous => ({ ...previous, panels: next,
                hardware: previous.hardware.map(item => item.panelId === panel.id ? { ...item, panelId: '' } : item) }));
              setSelected(next[0]?.id ?? '');
            }}>{tr("Remove panel")}</button>
          </div>}
          {!panel && <p>Select a panel to set its dimensions, thickness, and material.</p>}
        </section>
      </fieldset>

      <section className="dj-drawing-card">
        <div className="dj-drawing-heading"><h2>{tr("Hardware")}</h2><button type="button" disabled={saving} onClick={() => edit(previous => ({
          ...previous, hardware: [...previous.hardware, { id: crypto.randomUUID(), type: 'Hinge', specification: '', quantity: 1, panelId: '' }],
        }))}>{tr("Add fitting")}</button></div>
        {drawing.hardware.map(item => <fieldset className="dj-drawing-hardware" key={item.id} disabled={saving}>
          <label>{tr("Fitting")}<select value={item.type} onChange={event => editHardware(item.id, { type: event.target.value as Hardware['type'] })}>
            {hardwareTypes.map(type => <option key={type}>{type}</option>)}
          </select></label>
          <label>{tr("Specification or notes")}<input value={item.specification} maxLength={240} placeholder="e.g. 110° soft-close hinge"
            onChange={event => editHardware(item.id, { specification: event.target.value })}/></label>
          <NumberField label="Quantity" value={item.quantity} min={1} integer onChange={quantity => editHardware(item.id, { quantity })}/>
          <label>Fits to<select value={item.panelId} onChange={event => editHardware(item.id, { panelId: event.target.value })}>
            <option value="">{tr("Whole job")}</option>
            {drawing.panels.map(piece => <option key={piece.id} value={piece.id}>{piece.name || 'Unnamed panel'}</option>)}
          </select></label>
          <button type="button" className="dj-drawing-remove" aria-label={`Remove ${item.type}`} onClick={() => edit(previous => ({
            ...previous, hardware: previous.hardware.filter(entry => entry.id !== item.id),
          }))}>{tr("Remove")}</button>
        </fieldset>)}
      </section>

      {group && <section className="dj-drawing-card dj-drawing-transfer">
        <label>Material for Cutting List<select value={groups.has(groupKey) ? groupKey : groups.keys().next().value}
          onChange={event => setGroupKey(event.target.value)}>
          {Array.from(groups, ([key, item]) => <option key={key} value={key}>{item.material}</option>)}
        </select></label>
        <button type="button" onClick={sendToCuttingList} disabled={saving || !canTransfer}>{tr("Open in Cutting List")}</button>
        {!canTransfer && <p>Enter a material for each panel. Cutting List supports up to 1,000 pieces per row and 3,000 per project.</p>}
      </section>}
    </div>
  </main>;
}

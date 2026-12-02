import type { Part } from './cuttingList';

export const drawingsKey = 'dj_joinery_drawings';
export const cuttingHandoffKey = 'dj_drawing_cutting_handoff';
export const hardwareTypes = ['Hinge', 'Leg', 'Handle', 'Screw', 'Other fitting'] as const;

export type DrawingPanel = {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  thickness: number;
  material: string;
  quantity: number;
  grain: 'none' | 'width' | 'height';
};
export type Hardware = {
  id: string;
  type: (typeof hardwareTypes)[number];
  specification: string;
  quantity: number;
  panelId: string;
};
export type JoineryDrawing = {
  id: string;
  name: string;
  panels: DrawingPanel[];
  hardware: Hardware[];
};
export type CuttingHandoff = { accountEmail: string; project: string; material: string; parts: Part[] };

export const roundMillimetres = (value: number) => Math.round(value * 20) / 20;
export const materialLabel = (panel: DrawingPanel) => `${panel.thickness} mm ${panel.material.trim()}`;

export function drawingBounds(panels: DrawingPanel[]) {
  if (!panels.length) return { x: 0, y: 0, width: 900, height: 600 };
  const x = Math.min(...panels.map(panel => panel.x));
  const y = Math.min(...panels.map(panel => panel.y));
  const right = Math.max(...panels.map(panel => panel.x + panel.width));
  const bottom = Math.max(...panels.map(panel => panel.y + panel.height));
  return { x, y, width: right - x, height: bottom - y };
}

export function snapPanel(panel: DrawingPanel, x: number, y: number, others: DrawingPanel[], tolerance: number) {
  let nearestX = x;
  let nearestY = y;
  let gapX = tolerance;
  let gapY = tolerance;
  for (const other of others) {
    if (other.id === panel.id) continue;
    const right = other.x + other.width;
    const bottom = other.y + other.height;
    if (y <= bottom + tolerance && y + panel.height >= other.y - tolerance) {
      for (const candidate of [other.x, right, other.x - panel.width, right - panel.width]) {
        const gap = Math.abs(candidate - x);
        if (gap < gapX) { gapX = gap; nearestX = candidate; }
      }
    }
    if (x <= right + tolerance && x + panel.width >= other.x - tolerance) {
      for (const candidate of [other.y, bottom, other.y - panel.height, bottom - panel.height]) {
        const gap = Math.abs(candidate - y);
        if (gap < gapY) { gapY = gap; nearestY = candidate; }
      }
    }
  }
  return { x: roundMillimetres(nearestX), y: roundMillimetres(nearestY) };
}

export function drawingMaterialGroups(panels: DrawingPanel[]) {
  const groups = new Map<string, { material: string; panels: DrawingPanel[] }>();
  for (const panel of panels) {
    const material = materialLabel(panel);
    const key = material.toLowerCase();
    const group = groups.get(key);
    if (group) group.panels.push(panel);
    else groups.set(key, { material, panels: [panel] });
  }
  return groups;
}

export function cuttingParts(panels: DrawingPanel[]): Part[] {
  return panels.map(panel => ({
    id: panel.id,
    name: panel.name.trim() || 'Unnamed panel',
    length: String(panel.width),
    width: String(panel.height),
    qty: String(panel.quantity),
    grain: panel.grain !== 'none',
    ...(panel.grain === 'height' ? { grainAxis: 'width' as const } : {}),
    rotate: panel.grain === 'none',
  }));
}

export function drawingPrintScale(width: number, height: number) {
  const required = Math.max(width / 250, height / 131);
  const preset = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000].find(scale => scale >= required);
  return preset ?? Math.ceil(required / 1000) * 1000;
}

export const templates = {
  cabinet: { label: 'Cabinet', width: 600, height: 720, depth: 550, shelves: 1, doors: 2 },
  wardrobe: { label: 'Wardrobe', width: 1200, height: 2100, depth: 600, shelves: 2, doors: 2 },
  shelving: { label: 'Open shelving', width: 900, height: 1500, depth: 350, shelves: 3, doors: 0 },
} as const;

export type UnitType = keyof typeof templates;
export type View = 'front' | 'side' | 'isometric';
export type ReferenceDesign = {
  id: string;
  name: string;
  type: UnitType;
  width: string;
  height: string;
  depth: string;
  thickness: string;
  shelves: string;
  doors: string;
  notes: string;
};
type Point = [number, number];
type Face = { points: Point[]; fill: string; dashed?: boolean };

export function fromTemplate(type: UnitType): ReferenceDesign {
  const size = templates[type];
  return { id: '', name: '', type, width: String(size.width), height: String(size.height),
    depth: String(size.depth), thickness: '18', shelves: String(size.shelves), doors: String(size.doors), notes: '' };
}

export function unitDimensions(design: ReferenceDesign) {
  const { width, height, depth, thickness, shelves, doors } = Object.fromEntries(
    (['width', 'height', 'depth', 'thickness', 'shelves', 'doors'] as const).map(key => [key, Number(design[key])]),
  );
  if (![width, height, depth, thickness].every(value => Number.isFinite(value) && value >= 1 && value <= 10000)) return null;
  if (!design.shelves.trim() || !Number.isInteger(shelves) || shelves < 0 || shelves > 20 || ![0, 1, 2].includes(doors)) return null;
  if (width <= 2 * thickness || height <= (2 + shelves) * thickness || depth <= thickness) return null;
  return { width, height, depth, thickness, shelves, doors };
}

export function unitView(size: NonNullable<ReturnType<typeof unitDimensions>>, view: View, showDoors: boolean) {
  const {width:w, height:h, depth:d, thickness:t, shelves, doors} = size;
  const diagonal = Math.sqrt(3) / 2;
  const project = (x:number,y:number,z:number): Point => view === 'isometric'
    ? [(x + z) * diagonal, y + (x + d - z) / 2] : view === 'side' ? [z,y] : [x,y];
  const faces: Face[] = [];
  const face = (fill:string, points: [number,number,number][], dashed = false) => faces.push({ fill, points: points.map(point => project(...point)), dashed });
  const front = (x:number,y:number,right:number,bottom:number,fill:string,dashed = false) => face(fill,
    [[x,y,0],[right,y,0],[right,bottom,0],[x,bottom,0]], dashed);
  const gap = (h - (2 + shelves)*t) / (shelves+1);
  const levels = Array.from({length:shelves}, (_,i) => t + gap + i * (gap+t));

  if (view === 'side') {
    face('#e8f0f0', [[0,0,0],[0,0,d],[0,h,d],[0,h,0]]);
    for (const y of levels) face('none', [[0,y,0],[0,y,d],[0,y+t,d],[0,y+t,0]], true);
  } else {
    if (view === 'isometric') {
      face('#e6eded', [[0,0,d],[w,0,d],[w,h,d],[0,h,d]]);
      face('#c2d7db', [[w,0,0],[w,0,d],[w,h,d],[w,h,0]]);
      face('#cfe1e4', [[0,0,0],[0,0,d],[0,h,d],[0,h,0]]);
      face('#e5eeee', [[0,h,0],[w,h,0],[w,h,d],[0,h,d]]);
      for (const y of [...levels].reverse()) face('#d8e6e8', [[t,y,0],[w-t,y,0],[w-t,y,d],[t,y,d]]);
      face('#eef4f3', [[0,0,0],[w,0,0],[w,0,d],[0,0,d]]);
    } else front(t,t,w-t,h-t,'#f1f5f4');
    front(0,0,w,t,'#c7dde1');
    front(0,h-t,w,h,'#c7dde1');
    front(0,t,t,h-t,'#c7dde1');
    front(w-t,t,w,h-t,'#bdd4da');
    for (const y of levels) front(t,y,w-t,y+t,'#c7dde1');
    if (showDoors && doors > 0) {
      for (let i=0;i<doors;i++) {
        const left=w*i/doors+2, right=w*(i+1)/doors-2;
        if (right<=left || h<=4) continue;
        front(left,2,right,h-2,'#d7e5df');
        const handleX=doors===2 && i===1 ? left+(right-left)*0.13 : right-(right-left)*0.13;
        const handleWidth=Math.min(9,(right-left)*0.08);
        front(handleX-handleWidth,h*0.43,handleX+handleWidth,h*0.57,'#46615c');
      }
    }
  }

  return { faces, width: view==='side'?d:view==='isometric'?(w+d)*diagonal:w,
    height: view==='isometric'?h+(w+d)/2:h };
}

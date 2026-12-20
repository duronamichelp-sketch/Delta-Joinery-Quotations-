// Stable tool IDs: preferences store identifiers, never labels or callbacks.
export const buildToolGroups=[
 {title:'Construct',tools:[
  ['stairs-builder','worktop','Stair designer'],['under-stairs','unit','Under-stairs cabinets'],
  ['dimensions','unit','Units'],['panel','panel','Panel'],['worktop','worktop','Worktop'],['doors','door','Cabinet doors'],['room-door','door','Room doors'],['drawers','drawer','Drawers'],['shelves','shelf','Shelves'],['hanging-rail','shelf','Hanging rail'],['legs','legs','Legs'],['trim','panel','Trim & LED'],['fixings','fixings','Fixings'],
 ]},
 {title:'Finishes',tools:[['finishes','finish','Materials'],['handles','finish','Handles'],['edging','edging','Edging']]},
 {title:'Rotations & position',tools:[['position','position','Height & position']]},
 {title:'Machining',tools:[['holes','hole','Panel holes']]},
 {title:'Workspace',tools:[['objects','objects','Objects'],['group','objects','Group'],['room','room','Room'],['insert','unit','Insert furniture'],['view','view','View options']]},
 {title:'Production',tools:[['production','file','Material take-off'],['details','file','Details']]},
] as const;
export type BuildTool=(typeof buildToolGroups)[number]['tools'][number][0];
export type ContextToolDefinition={id:string;label:string;group:string};
const native=[
 ['part-motion','Open / close door or drawer','Construct'],['part-edit','Edit door or drawer','Construct'],
 ['lock','Lock / unlock position','Rotations & position'],['duplicate','Duplicate piece','Construct'],['delete','Delete object','Construct'],
 ['move','Move object','Rotations & position'],['dissect','Dissect / machining','Machining'],['dimensions','Edit dimensions','Construct'],['legs','Edit legs','Construct'],
 ['resize','Resize corners','Rotations & position'],['rotate-left','Turn left 90°','Rotations & position'],['rotate-right','Turn right 90°','Rotations & position'],
 ['round','Round corners','Machining'],['bend','Bend panel','Machining'],['lay-flat','Lay flat / stand upright','Rotations & position'],
 ['place-top','Place on top of unit','Rotations & position'],['upside-down','Flip upside down','Rotations & position'],['flip-shape','Flip shape','Rotations & position'],['flip-handles','Flip door handles','Finishes'],
 ['measure','Measure any two points','Precision'],['fit','Fit drawing to screen','Precision'],['axis','Show / hide unit axis','Precision'],
] as const;
const project=[
 ['save','Save drawing','Project'],['saved','Saved projects','Project'],['undo','Undo','Project'],['redo','Redo','Project'],
 ['pdf','Workshop PDF','Production'],['dxf','Download DXF','Production'],['xml','XML Processor','Production'],['bpp','BPP Geometry','Production'],['cutting','Cutting List','Production'],['stickers','Stickers','Production'],
 ['top','Top view','Workspace'],['front','Front view','Workspace'],['side','Side view','Workspace'],['bottom','Bottom view','Workspace'],
] as const;
export const contextTools:ContextToolDefinition[]=[
 ...native.map(([id,label,group])=>({id,label,group})),
 ...buildToolGroups.flatMap(g=>g.tools.map(([id,,label])=>({id:'build:'+id,label,group:g.title}))),
 ...project.map(([id,label,group])=>({id:'project:'+id,label,group})),
];
export const defaultContextTools=['part-motion','part-edit','lock','duplicate','delete','move','dissect','dimensions','legs','resize','rotate-left','rotate-right','round','bend','lay-flat','place-top','upside-down','flip-shape','flip-handles','build:position','build:group'];
const allowed=new Set(contextTools.map(t=>t.id));
export function normalizeContextTools(value:unknown):string[]{
 if(!Array.isArray(value))return [...defaultContextTools];
 return Array.from(new Set(value.filter((id):id is string=>typeof id==='string'&&allowed.has(id))));
}
export const contextPresets=[
 {name:'Workshop',ids:['duplicate','dissect','dimensions','build:holes','round','bend','build:position','measure','build:edging','build:finishes','project:stickers','project:pdf','project:cutting','lock','delete']},
 {name:'Design',ids:['duplicate','dimensions','move','build:position','rotate-left','rotate-right','resize','build:doors','build:drawers','build:shelves','build:finishes','build:handles','build:room','part-motion','measure','fit','lock','delete']},
] as const;

// Use rendered group widths (CSS pixels), not categories or guessed
// viewport breakpoints. Reserve Precision and Project before optional tools.
// Precision remains available whenever it fits; Project stays beside it
// whenever both fit. Retain the core construction, workspace and production
// tools next, then fill any remaining space in original order. Display order
// stays unchanged regardless of the order in which widths are allocated.
export function ribbonOverflowGroups(groups:readonly {id:string;width:number}[],availableWidth:number,gap:number):string[]{
 let remaining=Math.max(0,availableWidth);
 const fitted=new Set<string>();
 const primaryIds=['Precision','Project','Construct','Workspace','Production'];
 const priority=[...primaryIds.flatMap(id=>groups.filter(group=>group.id===id)),...groups.filter(group=>!primaryIds.includes(group.id))];
 for(const group of priority){
  const cost=Math.ceil(group.width)+Math.max(0,gap);
  if(!Number.isFinite(cost)||cost>remaining)continue;
  fitted.add(group.id);
  remaining-=cost;
 }
 return groups.filter(group=>!fitted.has(group.id)).map(group=>group.id);
}

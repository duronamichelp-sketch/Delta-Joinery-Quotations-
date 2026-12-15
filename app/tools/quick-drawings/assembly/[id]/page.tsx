import AssemblyViewer from '../../AssemblyViewer';
export const dynamic='force-dynamic';
export default function Page({params}:{params:{id:string}}){return <AssemblyViewer shareId={params.id}/>;}

import type {Metadata} from 'next';
import StickerViewer from '../../../tools/quick-drawings/StickerViewer';
export const metadata:Metadata={title:'Delta Joinery · Workshop piece',robots:{index:false,follow:false},referrer:'no-referrer'};
export default function PiecePage({params}:{params:{id:string;ref:string}}){return <StickerViewer id={params.id} reference={params.ref.toUpperCase()}/>;}

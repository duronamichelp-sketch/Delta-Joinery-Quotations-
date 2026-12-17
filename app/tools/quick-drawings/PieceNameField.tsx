'use client';
import {useId,useState,type FormEvent} from 'react';

export default function PieceNameField({name,onRename}:{name:string;onRename:(name:string)=>void}){
 const id=useId(),[value,setValue]=useState(name);
 const submit=(event:FormEvent)=>{event.preventDefault();onRename(value);};
 return <form className="dj-piece-name" onSubmit={submit}>
  <label htmlFor={id}>Piece name</label>
  <input id={id} maxLength={100} value={value} onChange={event=>setValue(event.target.value)} placeholder="Enter a piece name"/>
  <button type="submit" disabled={value===name}>Rename</button>
  <button type="button" onClick={()=>{onRename('');setValue(name);}}>Reset name</button>
 </form>;
}

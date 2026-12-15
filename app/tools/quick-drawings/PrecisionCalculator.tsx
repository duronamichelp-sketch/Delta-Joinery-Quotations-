'use client';
import {useEffect,useRef,useState} from 'react';
import {useStaffTranslation} from '../../staffLanguage';
import {calculateExpression,readCalculatorHistory,appendCalculatorHistory,calculatorInputLimit,calculatorHistoryLimit,type CalculatorHistoryEntry} from '../../../lib/quickDrawCalculator';

const keys=['AC','⌫','(',')','7','8','9','÷','4','5','6','×','1','2','3','−','0','.','%','+'];

export default function PrecisionCalculator({open,onClose,storageKey,project}:{open:boolean;onClose:()=>void;storageKey:string;project?:string}){
 const tr=useStaffTranslation();
 const input=useRef<HTMLInputElement>(null);
 const [expression,setExpression]=useState('');
 const [result,setResult]=useState('');
 const [solved,setSolved]=useState(false);
 const [error,setError]=useState('');
 const [storageError,setStorageError]=useState(false);
 const [history,setHistory]=useState<CalculatorHistoryEntry[]>([]);
 const [showHistory,setShowHistory]=useState(false);
 useEffect(()=>{
  const load=()=>{try{setHistory(readCalculatorHistory(localStorage.getItem(storageKey)));setStorageError(false);}catch{setStorageError(true);}};
  load();
  const changed=(event:StorageEvent)=>{if(event.key===storageKey)load();};
  window.addEventListener('storage',changed);return()=>window.removeEventListener('storage',changed);
 },[storageKey]);
 useEffect(()=>{
  if(open&&!showHistory&&window.matchMedia('(pointer: fine)').matches)input.current?.focus({preventScroll:true});
 },[open,showHistory]);
 function persist(rows:CalculatorHistoryEntry[]){
  setHistory(rows);
  try{localStorage.setItem(storageKey,JSON.stringify(rows));setStorageError(false);}catch{setStorageError(true);}
 }
 function solve(){
  if(!expression.trim()||solved)return;
  try{
   const value=calculateExpression(expression),entry={expression:expression.trim(),result:value,time:Date.now(),project:project?.slice(0,120)};
   let prior=history;
   try{const saved=localStorage.getItem(storageKey);if(saved!==null&&!storageError)prior=readCalculatorHistory(saved);}catch{/* Session history still works. */}
   persist(appendCalculatorHistory(prior,entry));setResult(value);setExpression(value);setSolved(true);setError('');
  }catch(e){setError(e instanceof Error?e.message:'Invalid calculation');}
 }
 function press(key:string){
  setError('');
  if(key==='AC'){setExpression('');setResult('');setSolved(false);return;}
  if(key==='⌫'){setExpression(value=>value.slice(0,-1));setSolved(false);return;}
  if(solved&&/^[0-9.(]$/.test(key)){setExpression(key);setResult('');}
  else setExpression(value=>(value+key).slice(0,calculatorInputLimit));
  setSolved(false);
 }
 function reuse(entry:CalculatorHistoryEntry){
  setExpression(entry.result);setResult(entry.result);setSolved(true);setError('');setShowHistory(false);
 }
 function close(){onClose();}
 return <aside id="quick-draw-calculator" className="dj-precision-calculator" role="dialog" aria-modal="false" aria-label={tr('Calculator')} hidden={!open}
  onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}}}
  onContextMenu={event=>event.stopPropagation()}>
  <header className="dj-precision-calculator-header"><strong>{tr('Calculator')}</strong><button type="button" aria-label={tr('Close calculator')} onClick={close}>×</button></header>
  <div className="dj-precision-calculator-tabs" role="group" aria-label={tr('Calculator view')}>
   <button type="button" aria-pressed={!showHistory} onClick={()=>setShowHistory(false)}>{tr('Calculator')}</button>
   <button type="button" aria-pressed={showHistory} onClick={()=>setShowHistory(true)}>{tr('History')} ({history.length})</button>
  </div>
  {showHistory?<section className="dj-precision-history">
   <div className="dj-precision-history-header"><small>{tr('Saved on this device')}</small><button type="button" disabled={!history.length} onClick={()=>{if(window.confirm(tr('Clear all calculator history?')))persist([]);}}>{tr('Clear history')}</button></div>
   {history.length?<ol>{history.map((entry,i)=><li key={entry.time+'-'+i}>
    <button type="button" title={tr('Use result')} onClick={()=>reuse(entry)}>
     <span>{entry.expression} =</span><strong>{entry.result}</strong><small>{new Date(entry.time).toLocaleString(document.documentElement.lang||undefined)}{entry.project?' · '+entry.project:''}</small>
    </button>
   </li>)}</ol>:<p>{tr('No calculations saved yet.')}</p>}
   <small>{tr('Select a result to reuse it.')}</small>
  </section>:<form className="dj-precision-calculator-form" onSubmit={event=>{event.preventDefault();solve();}}>
   <label className="dj-quick-sr-only" htmlFor="quick-draw-calc-expression">{tr('Calculation')}</label>
   <input ref={input} id="quick-draw-calc-expression" className="dj-precision-calc-display" value={expression} placeholder="0" maxLength={calculatorInputLimit} autoComplete="off" spellCheck={false}
    onChange={event=>{setExpression(event.target.value);setSolved(false);setError('');}}
    onKeyDown={event=>{if(event.key==='='){event.preventDefault();solve();}}}/>
   <div className="dj-precision-calc-result" role="status">{error?tr(error):result?tr('Result')+': '+result:'\u00a0'}</div>
   <div className="dj-precision-keypad">
    {keys.map(key=><button type="button" className={/^[0-9.]$/.test(key)?'dj-calc-digit':'dj-calc-operation'} key={key} aria-label={key==='AC'?tr('Clear calculation'):key==='⌫'?tr('Backspace'):key} onClick={()=>press(key)}>{key}</button>)}
    <button type="submit" className="dj-calc-equals">=</button>
   </div>
  </form>}
  {storageError&&<small role="alert">{tr('Browser storage is unavailable. History is session only.')}</small>}
  {!storageError&&!showHistory&&<small className="dj-precision-calc-note">{tr('Calculations saved automatically on this device.')}</small>}
 </aside>;
}

'use client';
import {useEffect,useRef,useState,type PointerEvent as ReactPointerEvent,type KeyboardEvent as ReactKeyboardEvent} from 'react';
import {useStaffTranslation} from '../../staffLanguage';
import {calculateExpression,readCalculatorHistory,appendCalculatorHistory,calculatorInputLimit,calculatorHistoryLimit,clampCalculatorPosition,calculatorNumpadKey,type CalculatorPosition,type CalculatorHistoryEntry} from '../../../lib/quickDrawCalculator';

const keys=['AC','⌫','(',')','7','8','9','÷','4','5','6','×','1','2','3','−','0','.','%','+'];

export default function PrecisionCalculator({open,onClose,storageKey,project}:{open:boolean;onClose:()=>void;storageKey:string;project?:string}){
 const tr=useStaffTranslation();
 const input=useRef<HTMLInputElement>(null);
 const panelRef=useRef<HTMLElement>(null);
 const gripRef=useRef<HTMLButtonElement>(null);
 const [position,setPosition]=useState<CalculatorPosition|null>(null);
 const positionRef=useRef<CalculatorPosition|null>(null);
 const drag=useRef<{pointerId:number;clientX:number;clientY:number;start:CalculatorPosition}|null>(null);
 const [dragging,setDragging]=useState(false);
 function measure(){
  const panel=panelRef.current,parent=panel?.offsetParent;
  if(!panel||!(parent instanceof HTMLElement)||!panel.offsetWidth||!panel.offsetHeight)return null;
  const p=panel.getBoundingClientRect(),b=parent.getBoundingClientRect();
  return {position:{x:p.left-b.left-parent.clientLeft+parent.scrollLeft,y:p.top-b.top-parent.clientTop+parent.scrollTop},workspace:{width:parent.clientWidth,height:parent.clientHeight},panel:{width:p.width,height:p.height}};
 }
 function move(next:CalculatorPosition){
  const bounds=measure();if(!bounds)return;
  const clamped=clampCalculatorPosition(next,bounds.workspace,bounds.panel);
  const prior=positionRef.current;
  if(prior&&prior.x===clamped.x&&prior.y===clamped.y)return;
  positionRef.current=clamped;setPosition(clamped);
 }
 function endDrag(pointerId?:number){
  const active=drag.current;
  if(!active||(pointerId!==undefined&&active.pointerId!==pointerId))return;
  drag.current=null;setDragging(false);
  if(gripRef.current?.hasPointerCapture(active.pointerId))gripRef.current.releasePointerCapture(active.pointerId);
 }
 function resetPosition(){
  endDrag();positionRef.current=null;setPosition(null);
 }
 function startDrag(event:ReactPointerEvent<HTMLButtonElement>){
  if(!event.isPrimary||event.button!==0||drag.current)return;
  const bounds=measure();if(!bounds)return;
  event.preventDefault();event.stopPropagation();
  drag.current={pointerId:event.pointerId,clientX:event.clientX,clientY:event.clientY,start:bounds.position};
  event.currentTarget.setPointerCapture(event.pointerId);setDragging(true);
 }
 function dragMove(event:ReactPointerEvent<HTMLButtonElement>){
  const active=drag.current;if(!active||active.pointerId!==event.pointerId)return;
  event.preventDefault();event.stopPropagation();
  move({x:active.start.x+event.clientX-active.clientX,y:active.start.y+event.clientY-active.clientY});
 }
 function keyboardMove(event:ReactKeyboardEvent<HTMLButtonElement>){
  const directions:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  const direction=directions[event.key];if(!direction)return;
  const bounds=measure();if(!bounds)return;
  event.preventDefault();event.stopPropagation();
  const step=event.shiftKey?30:10;
  move({x:bounds.position.x+direction[0]*step,y:bounds.position.y+direction[1]*step});
 }
 // Re-clamp after viewport rotation or a taller history view. Do not disturb
 // the original CSS dock position when the calculator is reset.
 useEffect(()=>{
  if(!open){endDrag();return;}
  const panel=panelRef.current,parent=panel?.offsetParent;
  if(!panel||!(parent instanceof HTMLElement))return;
  const sync=()=>{if(positionRef.current)move(positionRef.current);};
  sync();
  const observer=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(sync);
  observer?.observe(parent);observer?.observe(panel);
  window.addEventListener('resize',sync);
  return()=>{observer?.disconnect();window.removeEventListener('resize',sync);};
 },[open]);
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
 function press(key:string,keyboard=false){
  setError('');
  if(key==='AC'){setExpression('');setResult('');setSolved(false);return;}
  // Respect an active text selection or caret when using the physical keypad.
  // On-screen buttons and keypad use outside the display append normally.
  const field=input.current,editing=keyboard&&field&&document.activeElement===field;
  const start=editing?(field.selectionStart??expression.length):expression.length;
  const end=editing?(field.selectionEnd??start):start;
  let next:string,cursor:number;
  if(key==='⌫'){
   const at=start===end?Math.max(0,start-1):start;
   next=expression.slice(0,at)+expression.slice(end);cursor=at;
  }else if(solved&&/^[0-9.(]$/.test(key)){next=key;cursor=key.length;setResult('');}
  else{next=(expression.slice(0,start)+key+expression.slice(end)).slice(0,calculatorInputLimit);cursor=Math.min(start+key.length,next.length);}
  setExpression(next);setSolved(false);
  if(editing)requestAnimationFrame(()=>{if(input.current===field&&document.activeElement===field&&field.value===next)field.setSelectionRange(cursor,cursor);});
 }
 // Capture only the physical numeric keypad while the calculator is open.
 // Never take keys away from another dimension input or a modal dialog.
 useEffect(()=>{
  if(!open)return;
  const keydown=(event:KeyboardEvent)=>{
   if(event.defaultPrevented||event.isComposing||event.ctrlKey||event.metaKey||event.altKey)return;
   const key=calculatorNumpadKey(event.code,event.key,event.location);if(!key)return;
   const panel=panelRef.current,target=event.target;
   if(!panel||document.querySelector('dialog[open]'))return;
   if(target instanceof HTMLElement&&!panel.contains(target)&&(target.isContentEditable||target.closest('input,textarea,select,[contenteditable],[role="dialog"]')))return;
   event.preventDefault();event.stopImmediatePropagation();
   if(showHistory)setShowHistory(false);
   if(key==='='){if(!event.repeat)solve();}else press(key,true);
  };
  window.addEventListener('keydown',keydown,true);
  return()=>window.removeEventListener('keydown',keydown,true);
 });
 function reuse(entry:CalculatorHistoryEntry){
  setExpression(entry.result);setResult(entry.result);setSolved(true);setError('');setShowHistory(false);
 }
 function close(){endDrag();onClose();}
 return <aside ref={panelRef} id="quick-draw-calculator" className="dj-precision-calculator" role="dialog" aria-modal="false" aria-label={tr('Calculator')} hidden={!open}
  data-dragging={dragging||undefined} style={position?{left:position.x,top:position.y,right:'auto',bottom:'auto'}:undefined}
  onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}}}
  onContextMenu={event=>event.stopPropagation()}>
  <header className="dj-precision-calculator-header">
   <button ref={gripRef} type="button" className="dj-precision-drag-grip" title={tr('Drag calculator to move it')} aria-label={tr('Move calculator with arrow keys or drag')}
    onPointerDown={startDrag} onPointerMove={dragMove} onPointerUp={event=>endDrag(event.pointerId)} onPointerCancel={event=>endDrag(event.pointerId)} onLostPointerCapture={event=>endDrag(event.pointerId)} onKeyDown={keyboardMove}>
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 1v14M1 8h14M5.5 3.5 8 1l2.5 2.5M5.5 12.5 8 15l2.5-2.5M3.5 5.5 1 8l2.5 2.5M12.5 5.5 15 8l-2.5 2.5"/></svg><strong>{tr('Calculator')}</strong>
   </button>
   <button type="button" className="dj-precision-reset-position" title={tr('Reset calculator position')} aria-label={tr('Reset calculator position')} onClick={resetPosition}>{tr('Reset position')}</button>
   <button type="button" aria-label={tr('Close calculator')} onClick={close}>×</button>
  </header>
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

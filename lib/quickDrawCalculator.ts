// A bounded arithmetic parser, without eval, for workshop measurements.
export type CalculatorHistoryEntry={expression:string;result:string;time:number;project?:string};
export const calculatorHistoryLimit=200;
export const calculatorInputLimit=256;
export function calculateExpression(input:string):string{
 const expression=input.replace(/[\s]/g,'').replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-');
 if(!expression||expression.length>calculatorInputLimit||!(/^[0-9eE.+*/()%\-]+$/).test(expression))throw new Error('Invalid calculation');
 let pos=0;
 const finite=(v:number)=>{if(!Number.isFinite(v))throw new Error('Invalid calculation');return v;};
 function sum():number{
  let value=product();
  while(expression[pos]==='+'||expression[pos]==='-'){
   const op=expression[pos++],next=product();value=finite(op==='+'?value+next:value-next);
  }
  return value;
 }
 function product():number{
  let value=unary();
  while(expression[pos]==='*'||expression[pos]==='/'){
   const op=expression[pos++],next=unary();
   if(op==='/'&&next===0)throw new Error('Cannot divide by zero');
   value=finite(op==='*'?value*next:value/next);
  }
  return value;
 }
 function unary():number{
  if(expression[pos]==='+'){pos++;return unary();}
  if(expression[pos]==='-'){pos++;return -unary();}
  let value:number;
  if(expression[pos]==='('){pos++;value=sum();if(expression[pos++]!==')')throw new Error('Invalid calculation');}
  else{
   const match=expression.slice(pos).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
   if(!match)throw new Error('Invalid calculation');
   pos+=match[0].length;value=finite(Number(match[0]));
  }
  while(expression[pos]==='%'){value/=100;pos++;}
  return value;
 }
 const answer=finite(sum());
 if(pos!==expression.length)throw new Error('Invalid calculation');
 // Keep useful decimal precision without displaying binary floating point noise.
 return String(Number(answer.toPrecision(15)));
}
export function readCalculatorHistory(raw:string|null):CalculatorHistoryEntry[]{
 try{
  const value:unknown=JSON.parse(raw??'[]');
  if(!Array.isArray(value))return [];
  return value.filter((row):row is CalculatorHistoryEntry=>Boolean(row&&typeof row.expression==='string'&&row.expression.length<=calculatorInputLimit&&typeof row.result==='string'&&row.result.length<=40&&Number.isFinite(Number(row.result))&&Number.isFinite(row.time)&&row.time>0&&row.time<=8640000000000000&&(row.project===undefined||typeof row.project==='string'))).slice(0,calculatorHistoryLimit);
 }catch{return [];}
}
export function appendCalculatorHistory(history:CalculatorHistoryEntry[],entry:CalculatorHistoryEntry){
 return [entry,...history].slice(0,calculatorHistoryLimit);
}

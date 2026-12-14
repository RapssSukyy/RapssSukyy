import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function runDemo(script, formID, values, operation) {
  const elements = Object.fromEntries(Object.entries(values).map(([key,value]) => [key,{ valueAsNumber: value }]));
  let listener;
  const classes = new Set();
  const form = { elements, addEventListener(type, fn) { assert.equal(type,'submit'); listener = fn; } };
  const output = { textContent: '', classList: {
    toggle(name, enabled) { enabled ? classes.add(name) : classes.delete(name); },
    add(name) { classes.add(name); }, remove(name) { classes.delete(name); },
  } };
  const document = { getElementById(id) { if (id===formID) return form; if (id==='result') return output; throw Error(id); } };
  vm.runInNewContext(readFileSync(new URL('../docs/demo/'+script, import.meta.url), 'utf8'), {document});
  let prevented=false;
  listener({preventDefault(){prevented=true}, submitter:operation ? {value:operation} : null});
  assert.ok(prevented);
  return {text:output.textContent, error:classes.has('error')};
}
const calc=(first,second,op)=>runDemo('calculator.js','calculator',{number1:first,number2:second},op);
const date=(a,b,c,d)=>runDemo('date-difference.js','date-form',Object.fromEntries([a,b,c,d].map((v,i)=>['date'+(i+1),typeof v==='string'?Date.parse(v):v])));
test('multiply integers',()=>assert.deepEqual(calc(12,3,'multiply'),{text:'36',error:false}));
test('divide integers',()=>assert.deepEqual(calc(12,3,'divide'),{text:'4',error:false}));
test('multiply decimals',()=>assert.deepEqual(calc(2.5,4,'multiply'),{text:'10',error:false}));
test('division by zero',()=>assert.deepEqual(calc(12,0,'divide'),{text:'Cannot divide by zero.',error:true}));
test('invalid input',()=>assert.deepEqual(calc(NaN,3,'multiply'),{text:'Enter two valid numbers.',error:true}));
test('out of range',()=>assert.deepEqual(calc(Number.MAX_VALUE,2,'multiply'),{text:'Result is out of range.',error:true}));
test('implicit keyboard submit defaults to multiply',()=>assert.deepEqual(calc(3,4),{text:'12',error:false}));
test('date pairs including leap day',()=>assert.deepEqual(date('2026-12-01','2026-12-06','2024-02-28','2024-03-01'),{text:'Pair 1: 5 days\nPair 2: 2 days',error:false}));
test('reverse dates and same date',()=>assert.deepEqual(date('2024-03-01','2024-02-28','2026-12-14','2026-12-14'),{text:'Pair 1: 2 days\nPair 2: 0 days',error:false}));
test('singular day',()=>assert.deepEqual(date('2026-12-13','2026-12-14','2026-12-14','2026-12-14'),{text:'Pair 1: 1 day\nPair 2: 0 days',error:false}));
test('invalid date',()=>assert.deepEqual(date(NaN,'2026-12-14','2026-12-01','2026-12-02'),{text:'Enter all four valid dates.',error:true}));

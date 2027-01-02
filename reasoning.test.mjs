import test from 'node:test';
import assert from 'node:assert/strict';
import {arithmeticTask,patternTask,deductionTask} from './reasoning.mjs';
import {validChoices} from './engine.mjs';
// Repeatable random numbers (mulberry32), so a failure can be reproduced.
function seeded(a){return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const same=values=>values.every(v=>v===values[0]);
const diffs=t=>t.slice(1).map((v,i)=>v-t[i]);
// Every simple rule a person might reasonably see, written without using the generator.
const READINGS={
 add(t){const d=diffs(t);return same(d)?t.at(-1)+d[0]:null},
 growing(t){const d=diffs(t),s=diffs(d);return same(s)?t.at(-1)+d.at(-1)+s[0]:null},
 growingTwice(t){const d=diffs(t),s=diffs(d),u=diffs(s);return same(u)?t.at(-1)+d.at(-1)+s.at(-1)+u[0]:null},
 alternating(t){const d=diffs(t);return same(d.filter((_,i)=>i%2===0))&&same(d.filter((_,i)=>i%2))?t.at(-1)+d.at(-2):null},
 multiplyThenAdd(t){if(t[1]===t[0])return null;const m=(t[2]-t[1])/(t[1]-t[0]),c=t[1]-m*t[0];return t.slice(1).every((v,i)=>v===m*t[i]+c)?m*t.at(-1)+c:null},
 twoSequences(t){const odd=t.filter((_,i)=>i%2===0),even=t.filter((_,i)=>i%2);return same(diffs(odd))&&same(diffs(even))?t.at(-2)+odd[1]-odd[0]:null},
 twoMultiplied(t){const odd=t.filter((_,i)=>i%2===0),even=t.filter((_,i)=>i%2);const r=s=>s[1]*s[1]===s[0]*s[2];return r(odd)&&r(even)?odd[2]*odd[1]/odd[0]:null},
 previousTwo(t){return t.slice(2).every((v,i)=>v===t[i]+t[i+1])?t.at(-1)+t.at(-2):null}
};
test('every number sequence has one answer under all simple rules',()=>{
 for(let level=1;level<=4;level++){
  const rng=seeded(level),rules=new Set();
  for(let i=0;i<20000;i++){
   const {prompt,answer,why}=patternTask(level,rng),terms=prompt.replace(', ?','').split(', ').map(Number);
   assert.equal(terms.length,6);assert.ok([...terms,Number(answer)].every(n=>Number.isInteger(n)&&n>0),prompt);
   const found=Object.values(READINGS).map(read=>read(terms)).filter(v=>v!==null);
   assert.ok(found.length,prompt);assert.ok(found.every(v=>String(v)===answer),prompt+' '+answer+' '+found);
   rules.add(why.replace(/\d+/g,'N').replace(/subtract N\.$/,'add N.'));
  }
  assert.equal(rules.size,2,[...rules].join(' | '));
 }
});
test('every sum matches its text and has a whole answer above zero',()=>{
 const sum=(a,sign,b)=>({'+':a+b,'−':a-b,'×':a*b,'÷':a/b})[sign];
 for(let level=1;level<=4;level++){
  const rng=seeded(level),shapes=new Set();
  for(let i=0;i<20000;i++){
   const {prompt,answer}=arithmeticTask(level,rng),[,open,a,sign,b,close,sign2,c]=prompt.match(/^(\()?(\d+) ([+−×÷]) (\d+)(\))?(?: ([+−×]) (\d+))?$/);
   assert.equal(Boolean(open&&close),level===4,prompt);assert.equal(sign2!==undefined,level===4,prompt);
   const first=sum(Number(a),sign,Number(b)),value=sign2?sum(first,sign2,Number(c)):first;
   assert.ok(Number.isInteger(value)&&value>0,prompt);assert.equal(answer,String(value),prompt);
   shapes.add(prompt.replace(/\d+/g,'N'));
  }
  assert.equal(shapes.size,level===4?3:2,[...shapes].join(' | '));
 }
});
const permutations=a=>a.length<2?[a]:a.flatMap((v,i)=>permutations([...a.slice(0,i),...a.slice(i+1)]).map(rest=>[v,...rest]));
// Reads the puzzle text alone and returns every answer that fits.
function solve(prompt,names){
 if(prompt.startsWith('Exactly one')){
  const said=[...prompt.matchAll(/(\w+) says: “(\w+) is (lying|telling the truth)\.”/g)];
  assert.equal(said.length,names.length);
  return names.filter(honest=>said.every(([,speaker,about,claim])=>((about===honest)===(claim==='telling the truth'))===(speaker===honest)));
 }
 const clues=[...prompt.matchAll(/(\w+) is (taller|shorter) than (\w+)\./g)].map(([,a,how,b])=>how==='taller'?[a,b]:[b,a]);
 const [,rank,end]=prompt.match(/Who is the (?:(\w+) )?(tallest|shortest)\?/);
 const place=end==='shortest'?names.length-1:['second','third','fourth','fifth'].indexOf(rank)+1;
 return [...new Set(permutations(names).filter(order=>clues.every(([tall,short])=>order.indexOf(tall)<order.indexOf(short))).map(order=>order[place]))];
}
test('every deduction puzzle has one answer that follows from its text',()=>{
 for(let level=1;level<=4;level++){
  const rng=seeded(level),kinds=new Set(),runs=[3000,3000,1500,400][level-1];
  for(let i=0;i<runs;i++){
   const {prompt,answer,options,why}=deductionTask(level,rng);
   assert.ok(validChoices(options,answer),prompt);assert.ok(why.includes(answer));assert.ok(prompt.length<500);
   assert.deepEqual(solve(prompt,options),[answer],prompt);
   kinds.add(prompt.startsWith('Exactly one'));
  }
  assert.equal(kinds.size,level<3?1:2);
 }
});
test('a constant random source still gives a valid puzzle',()=>{
 for(const value of [0,0.3,0.5,0.7,0.999])for(let level=1;level<=4;level++){
  const {prompt,answer,options}=deductionTask(level,()=>value);assert.deepEqual(solve(prompt,options),[answer],prompt);
  for(const make of [arithmeticTask,patternTask])assert.match(make(level,()=>value).answer,/^\d+$/);
 }
});

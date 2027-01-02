// Generated number sequences and deduction puzzles. Each must have exactly one answer; reasoning.test.mjs solves them independently.
const between=(rng,low,high)=>low+Math.floor(rng()*(high-low+1));
const pick=(rng,items)=>items[Math.floor(rng()*items.length)];
function shuffled(items,rng){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const SHOWN=6;
function grow(first,next){const terms=[...first];while(terms.length<=SHOWN)terms.push(next(terms.at(-1),terms.length,terms));return terms}
const signed=n=>(n<0?'subtract ':'add ')+Math.abs(n);
// Two rules per level, from one repeated step to several steps or two sequences at once.
const RULES=[
 [
  rng=>{const step=between(rng,2,9);return {terms:grow([between(rng,1,20)],t=>t+step),why:'Add '+step+' each time.'}},
  rng=>{const step=between(rng,2,9);return {terms:grow([between(rng,1,20)+SHOWN*step],t=>t-step),why:'Subtract '+step+' each time.'}}
 ],[
  rng=>{const by=between(rng,2,3);return {terms:grow([between(rng,1,5)],t=>t*by),why:'Multiply by '+by+' each time.'}},
  rng=>{const odd=between(rng,3,9),even=pick(rng,[-2,-1,1,2]);return {terms:grow([between(rng,1,20)],(t,i)=>t+(i%2?odd:even)),why:'Two steps take turns: '+signed(odd)+', then '+signed(even)+'.'}}
 ],[
  rng=>{const step=between(rng,1,5),more=between(rng,1,4);return {terms:grow([between(rng,1,20)],(t,i)=>t+step+(i-1)*more),why:'The step grows by '+more+' each time, starting from '+step+'.'}},
  rng=>{const by=between(rng,2,3),plus=between(rng,1,5);return {terms:grow([between(rng,1,4)],t=>t*by+plus),why:'Multiply by '+by+', then add '+plus+', each time.'}}
 ],[
  rng=>{const up=between(rng,2,9),down=between(rng,2,9);return {terms:grow([between(rng,1,20),between(rng,1,20)+3*down],(_,i,terms)=>terms[i-2]+(i%2?-down:up)),why:'Two sequences take turns: one adds '+up+' and the other subtracts '+down+'.'}},
  rng=>({terms:grow([between(rng,1,9),between(rng,1,9)],(t,i,terms)=>t+terms[i-2]),why:'Add the two previous numbers each time.'})
 ]
];
export function patternTask(level,rng=Math.random){
 const {terms,why}=pick(rng,RULES[level-1])(rng);
 return {prompt:terms.slice(0,SHOWN).join(', ')+', ?',answer:String(terms[SHOWN]),why};
}

const NAMES=['Ada','Ben','Cal','Dia','Eli','Fay','Gus','Hana'];
const ORDINAL=['','second ','third ','fourth ','fifth '];
// Every neighbouring pair is compared, so the order is fully determined.
function orderTask(size,rng){
 const order=shuffled(NAMES,rng).slice(0,size);
 const clues=shuffled(order.slice(1).map((shorter,i)=>rng()<0.5?order[i]+' is taller than '+shorter+'.':shorter+' is shorter than '+order[i]+'.'),rng);
 const place=between(rng,0,size-1);
 return {prompt:clues.join('\n')+'\nWho is the '+(place===size-1?'shortest':ORDINAL[place]+'tallest')+'?',answer:order[place],options:[...order].sort(),why:'From tallest to shortest: '+order.join(', ')+'.'};
}
// True when `honest` being the only truthful speaker makes every statement fit: only theirs is true.
const fits=(statements,honest)=>statements.every(({about,lying},speaker)=>((about===honest)!==lying)===(speaker===honest));
function truthTask(size,rng){
 const people=shuffled(NAMES,rng).slice(0,size),honest=between(rng,0,size-1);
 const other=speaker=>{const about=between(rng,0,size-2);return about>=speaker?about+1:about};
 const someone=(speaker)=>({about:other(speaker),lying:true});
 // Liars either accuse the honest person or vouch for another liar.
 const lie=speaker=>{const about=other(speaker);return {about,lying:about===honest}};
 let statements;
 for(let attempt=0;attempt<20;attempt++){
  const candidate=people.map((_,i)=>i===honest?someone(i):lie(i));
  if(people.filter((_,i)=>fits(candidate,i)).length===1){statements=candidate;break}
 }
 // With three or more people this always has one solution, so generation cannot fail or hang.
 statements??=people.map((_,i)=>i===honest?someone(i):{about:honest,lying:true});
 return {prompt:'Exactly one of these '+(size===3?'three':'four')+' people is telling the truth.\n'+statements.map(({about,lying},i)=>people[i]+' says: “'+people[about]+(lying?' is lying.”':' is telling the truth.”')).join('\n')+'\nWho is telling the truth?',
  answer:people[honest],options:[...people].sort(),why:'If anyone other than '+people[honest]+' were the truthful one, the statements would contradict each other.'};
}
export function deductionTask(level,rng=Math.random){
 if(level<3)return orderTask(level+2,rng);
 return rng()<0.5?orderTask(level+2,rng):truthTask(level,rng);
}

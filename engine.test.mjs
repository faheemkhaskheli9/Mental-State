import {explanations} from './question-bank.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {questions,grade,summarize,categories,levels,convertChoices,convertibleCategories,fixedBankSize,validateAliases,validChoices,reviewItem,recentBankUsage,plural} from './engine.mjs';
test('all built-in category levels produce valid tasks',()=>{for(let c of categories.filter(c=>c!=='Personal'))for(let d of levels){let rows=questions(c,d,5);assert.ok(rows.length);for(let q of rows)if(q.kind!=='reaction')assert.equal(grade(q,q.answer),true)}});
test('reflection is unscored',()=>assert.equal(grade({kind:'reflection'},'anything'),null));
test('invalid count rejected',()=>assert.throws(()=>questions('AI','easy',0)));
test('personal difficulty filter',()=>assert.equal(questions('Personal','easy',5,[{difficulty:'hard'}]).length,0));
test('summary excludes reflections',()=>assert.deepEqual(summarize([{correct:true,seconds:2},{correct:null,seconds:3},{correct:false,seconds:1}]),{total:3,scored:2,correct:1,seconds:6}));

test('fixed banks contain ten distinct valid items per difficulty',()=>{for(const c of ['Logic','AI','Programming','Medical'])for(const d of levels){const rows=questions(c,d,20);assert.equal(fixedBankSize(c,d),10);assert.equal(rows.length,10);assert.equal(new Set(rows.map(q=>q.prompt)).size,10);for(const q of rows){if(q.options){assert.ok(q.options.includes(q.answer));assert.equal(new Set(q.options).size,q.options.length)}}}});
test('fixed bank sampling respects count and deterministic random input',()=>{const a=questions('AI','hard',3,[],()=>0.4);assert.equal(a.length,3);assert.deepEqual(a,questions('AI','hard',3,[],()=>0.4));});

test('written recall converts MCQs without changing original items or answers',()=>{for(const c of convertibleCategories.filter(c=>c!=='Personal'))for(const d of levels){const original=questions(c,d,5,[],()=>0.4);const converted=convertChoices(original);for(let i=0;i<original.length;i++){const q=original[i],v=converted[i];assert.equal(v.prompt,q.prompt);assert.equal(v.answer,q.answer);assert.equal(grade(v,' '+q.answer.toUpperCase()+' '),true);if(q.kind==='choice'){assert.ok(q.options.includes(q.answer));assert.equal(v.kind,'text');assert.equal('options' in v,false)}else assert.equal(v,q)}}});
test('custom conversion is temporary and preserves reflections and interactive tasks',()=>{const q={kind:'choice',prompt:'Capital of Pakistan?',answer:'Islamabad',options:['Islamabad','Karachi']};const reflection={kind:'reflection'},grid={kind:'grid'},reaction={kind:'reaction',options:['GO']};const result=convertChoices([q,reflection,grid,reaction]);assert.deepEqual(result,[{kind:'text',prompt:q.prompt,answer:q.answer},reflection,grid,reaction]);assert.equal(q.kind,'choice');assert.equal(grade(result[0],'Karachi'),false)});

test('fixed bank size distinguishes generated and personal tasks',()=>{for(const c of ['Arithmetic','Pattern','Deduction','Memory','Attention','Personal','Reaction'])assert.equal(fixedBankSize(c,'easy'),null);assert.equal(fixedBankSize('AI','invalid'),null);assert.equal(fixedBankSize('toString','easy'),null)});
test('expanded banks support longer written recall sessions',()=>{for(const c of ['Logic','AI','Programming','Medical'])for(const d of levels){const rows=convertChoices(questions(c,d,10,[],()=>0.4));assert.equal(rows.length,10);assert.ok(rows.every(q=>q.kind==='text'&&grade(q,q.answer)&&!('options' in q)))}});

test('written aliases are exact normalized matches, never MCQ answers or reflection scores',()=>{const q={kind:'choice',answer:'BFS',options:['BFS','DFS'],aliases:['Breadth-first search']};assert.equal(grade(q,'Breadth-first search'),false);const [written]=convertChoices([q]);assert.equal(grade(written,' BREADTH-FIRST SEARCH '),true);assert.equal(grade(written,'search'),false);assert.equal(grade(written,'DFS'),false);assert.equal(grade({...written,kind:'reflection'},'BFS'),null);assert.equal(grade({kind:'text',answer:'5'},'5'),true)});
test('curated aliases are valid and available for built-in written questions',()=>{let n=0;for(const c of ['Logic','AI','Programming','Medical'])for(const d of levels)for(const q of questions(c,d,20)){if(!q.aliases)continue;n++;assert.deepEqual(validateAliases(q.aliases,q.answer,q.options,q.kind),q.aliases);for(const a of q.aliases){assert.equal(grade(convertChoices([q])[0],a),true);if(q.kind==='choice')assert.equal(grade(q,a),false)}}assert.equal(n,18)});
test('custom aliases reject duplicates, options, empty values, oversized values and reflections',()=>{assert.deepEqual(validateAliases(['  alternative  '],'main'),['alternative']);for(const a of [['MAIN'],['same','SAME'],['wrong'],[''],['x'.repeat(501)],Array(11).fill('x'),null])assert.throws(()=>validateAliases(a,'main',['wrong']));assert.throws(()=>validateAliases(['x'],'',[],'reflection'));assert.deepEqual(validateAliases([],'',[],'reflection'),[])});

test('review explains generated sequences and deductions',()=>{for(const c of ['Pattern','Deduction'])for(const d of levels)for(const q of questions(c,d,20)){assert.equal(reviewItem(q,{correct:false},'x').explanation,q.why);assert.ok(q.why.length>15)}});
test('review explains generated answers and retains grading outcome',()=>{const q=questions('Arithmetic','easy',1,[],()=>0)[0];const r=reviewItem(q,{correct:false},'99');assert.equal(r.status,'Incorrect');assert.equal(r.expected,q.answer);assert.equal(r.submitted,'99');assert.match(r.explanation,/ = /);assert.equal(reviewItem(q,{skipped:true},'secret').submitted,undefined)});
test('review handles spatial, visual, reaction and private tasks without leaking reflections',()=>{const q=questions('Visual','easy',1,[],()=>0)[0];assert.equal(reviewItem(q,{correct:true},'0').expected,'Row 1, column 1');assert.equal(reviewItem(q,{correct:true},'0').submitted,'Row 1, column 1');const s=questions('Spatial','easy',1,[],()=>0)[0];assert.match(reviewItem(s,{correct:true},s.answer).prompt,/Starting arrow: Up/);const reaction=reviewItem({kind:'reaction',prompt:'Wait'},{correct:false,early:true},'secret');assert.equal(reaction.status,'Too early');assert.equal(reaction.expected,undefined);assert.equal(reaction.submitted,undefined);const personal={category:'Personal',kind:'text',prompt:'Private',answer:'expected',aliases:['alt']};assert.equal(reviewItem(personal,{correct:false},'secret').submitted,undefined);const reflection=reviewItem({...personal,kind:'reflection'},{correct:null},'secret');assert.equal(reflection.expected,undefined);assert.equal(reflection.submitted,undefined);assert.equal(reflection.alternatives,undefined)});
test('all fixed questions have explanations and aggregates contain no review data',()=>{const prompts=new Set();for(const c of ['Logic','AI','Programming','Medical'])for(const d of levels)for(const q of questions(c,d,20)){const review=reviewItem(q,{correct:true},q.answer);assert.ok(review.explanation?.trim().length>15,q.prompt);assert.equal(reviewItem(convertChoices([q])[0],{correct:false}).explanation,review.explanation);prompts.add(q.prompt);assert.equal(review.expected,q.answer);assert.deepEqual(summarize([{correct:true,seconds:2,review}]),{total:1,scored:1,correct:1,seconds:2})}assert.equal(prompts.size,160);assert.deepEqual(new Set(Object.keys(explanations)),prompts)});

test('fixed banks prefer unseen and then least recently used questions across answer formats',()=>{
 const first=questions('AI','easy',5,[],()=>0.4);
 const history=[{category:'AI',difficulty:'easy',answer_format:'standard',question_ids:first.map(q=>q.bankId)}];
 const second=questions('AI','easy',5,[],()=>0.4,recentBankUsage(history,'AI','easy'));
 assert.equal(second.length,5);assert.ok(second.every(q=>!first.some(p=>p.bankId===q.bankId)));
 history.unshift({category:'AI',difficulty:'easy',answer_format:'written',question_ids:second.map(q=>q.bankId)});
 const third=questions('AI','easy',5,[],()=>0.4,recentBankUsage(history,'AI','easy'));
 assert.deepEqual(new Set(third.map(q=>q.bankId)),new Set(first.map(q=>q.bankId)));
 assert.deepEqual(convertChoices(first).map(q=>q.bankId),first.map(q=>q.bankId));
});
test('recency ignores unrelated and legacy sessions and bounds the matching window',()=>{
 const rows=Array.from({length:6},(_,i)=>({category:'Logic',difficulty:'easy',question_ids:[String(i).padStart(8,'0')]}));
 const usage=recentBankUsage([{category:'AI',difficulty:'easy',question_ids:['aaaaaaaa']},{category:'Logic',difficulty:'hard',question_ids:['bbbbbbbb']},{category:'Logic',difficulty:'easy'},...rows],'Logic','easy');
 assert.equal(usage.size,5);assert.equal(usage.get('00000000'),0);assert.equal(usage.get('00000004'),4);assert.equal(usage.has('00000005'),false);
});
test('fixed question identifiers are stable and unique and never assigned to personal tasks',()=>{
 const ids=[];
 for(const c of ['Logic','AI','Programming','Medical'])for(const d of levels){
  const a=questions(c,d,20,[],()=>0.1),b=questions(c,d,20,[],()=>0.9);
  assert.deepEqual(new Set(a.map(q=>q.bankId)),new Set(b.map(q=>q.bankId)));ids.push(...a.map(q=>q.bankId));
 }
 assert.equal(new Set(ids).size,160);
 assert.equal(questions('Personal','easy',1,[{difficulty:'easy',prompt:'secret'}])[0].bankId,undefined);
});
test('generated tasks retry duplicates but do not hang on a constant RNG',()=>{
 let calls=0;const rng=()=>{calls++;return calls<=4?0:calls%2===1?0.9:0};
 const items=questions('Arithmetic','easy',2,[],rng);
 assert.notEqual(items[0].prompt,items[1].prompt);
 for(const c of ['Arithmetic','Pattern','Deduction','Memory','Attention','Spatial','Visual','Reaction']){
  const rows=questions(c,'easy',20,[],()=>0);assert.equal(rows.length,20);assert.ok(rows.every(q=>q.bankId===undefined));
 }
});
test('choices must be distinguishable by case-insensitive grading',()=>{
 assert.equal(validChoices(['Yes','No'],'Yes'),true);
 assert.equal(validChoices(['Yes','yes'],'Yes'),false);
 assert.equal(validChoices(['Yes'],'Yes'),false);
 assert.equal(validChoices(['Yes','No'],'Maybe'),false);
 assert.equal(validChoices(Array.from({length:21},(_,i)=>String(i)),'0'),false);
 for(const c of ['Logic','AI','Programming','Medical'])for(const d of levels)for(const q of questions(c,d,20))if(q.options)assert.ok(validChoices(q.options,q.answer),q.prompt);
});
test('equivalent Unicode spellings of an answer are graded the same',()=>{
 const composed='caf\u00e9',split='cafe\u0301';
 for(const [answer,typed] of [[composed,split],[split,composed]]){
  assert.equal(grade({kind:'text',answer},typed),true);
  assert.equal(grade({kind:'text',answer:'coffee',aliases:[answer]},typed),true);
 }
 assert.equal(grade({kind:'text',answer:composed},'cafe'),false);
 assert.equal(validChoices([composed,split],composed),false);
});
test('a session left open for days keeps a duration the account server accepts',()=>{
 assert.equal(summarize([{correct:true,seconds:200000},{correct:true,seconds:5}]).seconds,86400);
});
test('counts of one are singular',()=>assert.deepEqual([0,1,2].map(n=>plural(n,'check-in')),['0 check-ins','1 check-in','2 check-ins']));

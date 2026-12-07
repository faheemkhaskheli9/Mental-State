import test from 'node:test';import assert from 'node:assert/strict';import {questions,grade,summarize,categories,levels} from './engine.mjs';
test('all built-in category levels produce valid tasks',()=>{for(let c of categories.filter(c=>c!=='Personal'))for(let d of levels){let rows=questions(c,d,5);assert.ok(rows.length);for(let q of rows)if(q.kind!=='reaction')assert.equal(grade(q,q.answer),true)}});
test('reflection is unscored',()=>assert.equal(grade({kind:'reflection'},'anything'),null));
test('invalid count rejected',()=>assert.throws(()=>questions('AI','easy',0)));
test('personal difficulty filter',()=>assert.equal(questions('Personal','easy',5,[{difficulty:'hard'}]).length,0));
test('summary excludes reflections',()=>assert.deepEqual(summarize([{correct:true,seconds:2},{correct:null,seconds:3},{correct:false,seconds:1}]),{total:3,scored:2,correct:1,seconds:6}));

test('fixed banks contain five distinct valid items per difficulty',()=>{for(const c of ['Logic','AI','Programming','Medical'])for(const d of levels){const rows=questions(c,d,20);assert.equal(rows.length,5);assert.equal(new Set(rows.map(q=>q.prompt)).size,5);for(const q of rows){if(q.options){assert.ok(q.options.includes(q.answer));assert.equal(new Set(q.options).size,q.options.length)}}}});
test('fixed bank sampling respects count and deterministic random input',()=>{const a=questions('AI','hard',3,[],()=>0.4);assert.equal(a.length,3);assert.deepEqual(a,questions('AI','hard',3,[],()=>0.4));});

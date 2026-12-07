import test from 'node:test';import assert from 'node:assert/strict';import {questions,grade,summarize,categories,levels} from './engine.mjs';
test('all built-in category levels produce valid tasks',()=>{for(let c of categories.filter(c=>c!=='Personal'))for(let d of levels){let rows=questions(c,d,5);assert.ok(rows.length);for(let q of rows)assert.equal(grade(q,q.answer),true)}});
test('reflection is unscored',()=>assert.equal(grade({kind:'reflection'},'anything'),null));
test('invalid count rejected',()=>assert.throws(()=>questions('AI','easy',0)));
test('personal difficulty filter',()=>assert.equal(questions('Personal','easy',5,[{difficulty:'hard'}]).length,0));
test('summary excludes reflections',()=>assert.deepEqual(summarize([{correct:true,seconds:2},{correct:null,seconds:3},{correct:false,seconds:1}]),{total:3,scored:2,correct:1,seconds:6}));

import test from 'node:test';import assert from 'node:assert/strict';import {baseline,recommend,comparable} from './progress.mjs';
const row=(correct=5,extra={})=>({version:2,category:'AI',difficulty:'medium',total:5,scored:5,correct,seconds:20,skipped:0,...extra});
test('no recommendation from insufficient history',()=>assert.equal(recommend([row(),row()],'AI','medium',5).difficulty,'medium'));
test('consistent high and low accuracy suggest one level',()=>{assert.equal(recommend([row(),row(4),row()],'AI','medium',5).difficulty,'hard');assert.equal(recommend([row(2),row(0),row(1)],'AI','medium',5).difficulty,'easy')});
test('exclude old, skipped, different length, invalid and other category sessions',()=>assert.equal(comparable([row(),row(5,{version:1}),row(5,{skipped:1}),row(5,{total:6}),row(6),row(5,{category:'Medical'})],'AI','medium',5).length,1));
test('baseline uses median and excludes personal tasks',()=>{assert.deepEqual(baseline([row(5),row(3,{seconds:10}),row(4,{seconds:100})],'AI','medium',5),{sessions:3,accuracy:0.8,secondsPerTask:4});assert.equal(baseline([row(),row(),row()],'Personal','medium',5),null)});
test('expert and easy boundaries',()=>{assert.equal(recommend(Array(3).fill(row(5,{difficulty:'expert'})),'AI','expert',5).difficulty,'expert');assert.equal(recommend(Array(3).fill(row(0,{difficulty:'easy'})),'AI','easy',5).difficulty,'easy')});

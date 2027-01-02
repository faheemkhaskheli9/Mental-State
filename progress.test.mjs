import test from 'node:test';import assert from 'node:assert/strict';import {baseline,recommend,comparable,sessionXp,practiceDays,practiceChange} from './progress.mjs';
const row=(correct=5,extra={})=>({version:2,category:'AI',difficulty:'medium',total:5,scored:5,correct,seconds:20,skipped:0,...extra});
test('no recommendation from insufficient history',()=>assert.equal(recommend([row(),row()],'AI','medium',5).difficulty,'medium'));
test('consistent high and low accuracy suggest one level',()=>{assert.equal(recommend([row(),row(4),row()],'AI','medium',5).difficulty,'hard');assert.equal(recommend([row(2),row(0),row(1)],'AI','medium',5).difficulty,'easy')});
test('exclude old, skipped, different length, invalid and other category sessions',()=>assert.equal(comparable([row(),row(5,{version:1}),row(5,{skipped:1}),row(5,{total:6}),row(6),row(5,{category:'Medical'})],'AI','medium',5).length,1));
test('baseline uses median and excludes personal tasks',()=>{assert.deepEqual(baseline([row(5),row(3,{seconds:10}),row(4,{seconds:100})],'AI','medium',5),{sessions:3,accuracy:0.8,secondsPerTask:4});assert.equal(baseline([row(),row(),row()],'Personal','medium',5),null)});
test('expert and easy boundaries',()=>{assert.equal(recommend(Array(3).fill(row(5,{difficulty:'expert'})),'AI','expert',5).difficulty,'expert');assert.equal(recommend(Array(3).fill(row(0,{difficulty:'easy'})),'AI','easy',5).difficulty,'easy')});

test('converted and standard sessions have independent baselines and recommendations',()=>{const history=[row(0,{answer_format:'written'}),row(0,{answer_format:'written'}),row(0,{answer_format:'written'}),row(),row(),row()];assert.equal(recommend(history,'AI','medium',5).difficulty,'hard');assert.equal(recommend(history,'AI','medium',5,'written').difficulty,'easy');assert.equal(baseline(history,'AI','medium',5,'written').accuracy,0);assert.equal(baseline(history,'AI','medium',5).accuracy,1)});

test('sessions from before a task changed are not compared with the new tasks',()=>{const old=Array(3).fill(row(5,{category:'Pattern'})),now=Array(3).fill(row(5,{category:'Pattern',task_version:2}));assert.equal(baseline(old,'Pattern','medium',5),null);assert.equal(recommend(old,'Pattern','medium',5).difficulty,'medium');assert.equal(baseline([...now,...old],'Pattern','medium',5).sessions,3);assert.equal(baseline(Array(3).fill(row(5,{task_version:1})),'AI','medium',5).sessions,3)});
test('first and latest sessions are compared only within one kind of task, and never overlap',()=>{
 // Newest first, as the app keeps them.
 const six=[row(5,{seconds:10}),row(4,{seconds:15}),row(5,{seconds:20}),row(1,{seconds:50}),row(2,{seconds:40}),row(3,{seconds:30})];
 assert.deepEqual(practiceChange(six),[{category:'AI',difficulty:'medium',count:5,format:'standard',sessions:6,first:{accuracy:0.4,secondsPerTask:8},latest:{accuracy:1,secondsPerTask:3}}]);
 assert.deepEqual(practiceChange(six.slice(1)),[]);
 const but=extra=>practiceChange([...six.slice(1),{...six[0],...extra}]);
 for(const extra of [{answer_format:'written'},{difficulty:'hard'},{category:'Logic'},{total:6,scored:6},{skipped:1},{version:1},{task_version:2}])assert.deepEqual(but(extra),[],JSON.stringify(extra));
 for(const extra of [{category:'Personal'},{category:'Reaction'},{total:4,scored:4,correct:1}])assert.deepEqual(practiceChange(six.map(r=>({...r,...extra}))),[]);
 assert.deepEqual(practiceChange([...six.map(r=>({...r,answer_format:'written'})),...six]).map(c=>c.format),['written','standard']);
 const old=six.map(r=>({...r,category:'Arithmetic'}));
 assert.deepEqual(practiceChange(old),[]);assert.equal(practiceChange([...old.map(r=>({...r,task_version:2})),...old])[0].sessions,6);
 assert.deepEqual(practiceChange([null,...six]).length,1);
});
test('XP rewards answers, not skipping',()=>{assert.equal(sessionXp(row(5,{difficulty:'easy'})),75);assert.equal(sessionXp(row(2,{difficulty:'expert',total:2,scored:2})),90);assert.equal(sessionXp(row(0,{skipped:5})),0);assert.equal(sessionXp(row(0,{difficulty:'easy',skipped:4})),25);assert.equal(sessionXp(row(0,{difficulty:'easy',scored:0})),25)});
test('practice days count each of the last seven days once and survive a missed day',()=>{const on=(date,extra)=>row(5,{date,...extra});const today='2027-01-10';assert.equal(practiceDays([],today),0);assert.equal(practiceDays([on('2027-01-10'),on('2027-01-10'),on('2027-01-07'),on('2027-01-04'),on('2027-01-03')],today),3);assert.equal(practiceDays([on('2027-01-10',{correct:0,skipped:5})],today),0)});

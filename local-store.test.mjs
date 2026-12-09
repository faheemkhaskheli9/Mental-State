import test from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory} from 'fake-indexeddb';
import {createLocalStore} from './local-store.mjs';
function fixture(seed={}){
 const data=new Map(Object.entries(seed));let n=0;
 return {factory:new IDBFactory(),storage:{getItem:k=>data.get(k)??null,removeItem:k=>data.delete(k)},id:()=>String(++n),data};
}
test('migration preserves duplicate sessions and removes legacy copies only after commit',async()=>{
 const row={date:'2026-12-07',correct:4};
 const f=fixture({'ms-history':JSON.stringify([row,row]),'ms-custom':'[{"prompt":"test"}]','ms-wellness':'[{"date":"2026-12-07","sleep":7}]'});
 const s=await createLocalStore(f),state=await s.load();
 assert.equal(state.history.length,2);assert.notEqual(state.history[0].record_id,state.history[1].record_id);
 assert.equal(state.custom[0].prompt,'test');assert.equal(state.checkins[0].sleep,7);assert.equal(f.data.size,0);
 s.close();const reopened=await createLocalStore(f);assert.deepEqual(await reopened.load(),state);reopened.close();
});
test('corrupt legacy data aborts migration and retains original keys',async()=>{
 const f=fixture({'ms-history':'bad','ms-custom':'[]'});
 await assert.rejects(createLocalStore(f),/Legacy journal data/);assert.equal(f.data.size,2);
 f.data.set('ms-history','[]');const s=await createLocalStore(f);assert.deepEqual((await s.load()).history,[]);s.close();
});
test('records can be added, replaced and deleted transactionally',async()=>{
 const f=fixture(),s=await createLocalStore(f);
 await s.saveSession({record_id:'s',correct:1});await s.saveSession({record_id:'s',correct:2});
 await s.saveQuestion({record_id:'q'});await s.saveCheckin({date:'2026-12-07',sleep:7});await s.saveCheckin({date:'2026-12-07',sleep:8});
 assert.equal((await s.load()).history.length,1);assert.equal((await s.load()).checkins[0].sleep,8);
 await s.removeQuestion('q');await s.removeCheckin('2026-12-07');assert.equal((await s.load()).custom.length,0);
 await s.saveCheckin({date:'2026-12-07'});await s.eraseCheckins();assert.equal((await s.load()).history.length,1);
 await s.erase();s.close();const reopened=await createLocalStore(f);assert.equal((await reopened.load()).history.length,0);reopened.close();
});
test('stale tabs cannot overwrite or resurrect records',async()=>{
 const f=fixture(),a=await createLocalStore(f),b=await createLocalStore(f);
 await a.saveSession({record_id:'a'});await assert.rejects(b.saveSession({record_id:'b'}),/another tab/);
 await b.load();await b.saveSession({record_id:'b'});await assert.rejects(a.erase(),/another tab/);
 await a.load();await a.erase();await assert.rejects(b.saveSession({record_id:'c'}),/another tab/);assert.equal((await b.load()).history.length,0);a.close();b.close();
});
test('cleanup failure does not overwrite committed snapshot',async()=>{
 const f=fixture({'ms-history':'[{"correct":1}]'}),original=f.storage.removeItem;
 f.storage.removeItem=()=>{throw Error('blocked')};await assert.rejects(createLocalStore(f),/blocked/);
 f.storage.removeItem=original;const s=await createLocalStore(f);assert.equal((await s.load()).history.length,1);assert.equal(f.data.size,0);s.close();
});

test('backup snapshot and replacement are revision guarded and atomic',async()=>{const f=fixture(),a=await createLocalStore(f),b=await createLocalStore(f);await a.saveSession({record_id:'s'});const snapshot=await a.backupSnapshot();await assert.rejects(b.backupSnapshot(),/another tab/);await assert.rejects(b.replaceJournal({history:[],custom:[],checkins:[]}),/another tab/);await a.erase();const restored=await a.replaceJournal(snapshot);assert.equal(restored.history[0].record_id,'s');assert.equal(restored.revision,3);assert.deepEqual((await a.load()).history,snapshot.history);a.close();b.close()});

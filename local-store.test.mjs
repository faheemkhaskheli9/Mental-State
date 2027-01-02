import test from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory,IDBObjectStore} from 'fake-indexeddb';
import {createLocalStore} from './local-store.mjs';
function fixture(seed={}){
 const data=new Map(Object.entries(seed));let n=0;
 return {factory:new IDBFactory(),storage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},id:()=>String(++n),data};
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

const PASS='correct horse battery';
function raw(f,mode,work){
 return new Promise((resolve,reject)=>{const open=f.factory.open('mental-state-local');open.onerror=()=>reject(open.error);open.onsuccess=()=>{const db=open.result,names=[...db.objectStoreNames],tx=db.transaction(names,mode),out={};work(Object.fromEntries(names.map(n=>[n,tx.objectStore(n)])),out);tx.oncomplete=()=>{db.close();resolve(out)};tx.onerror=()=>{db.close();reject(tx.error)}}});
}
const dump=f=>raw(f,'readonly',({journal,records,keys},out)=>{
 journal.get('state').onsuccess=e=>out.meta=e.target.result;records.getAll().onsuccess=e=>out.records=e.target.result;
 records.getAllKeys().onsuccess=e=>out.names=e.target.result;keys.getAll().onsuccess=e=>out.keys=e.target.result});
const contains=(value,needle)=>{
 if(value instanceof ArrayBuffer||ArrayBuffer.isView(value))return Buffer.from(value.buffer??value).includes(needle);
 if(typeof value==='string')return value.includes(needle);
 return !!value&&typeof value==='object'&&Object.values(value).some(v=>contains(v,needle));
};
function seedV1(f,state){
 return new Promise((resolve,reject)=>{const open=f.factory.open('mental-state-local',1);open.onupgradeneeded=()=>open.result.createObjectStore('journal');open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{const db=open.result,tx=db.transaction('journal','readwrite');tx.objectStore('journal').put(state,'state');tx.oncomplete=()=>{db.close();resolve()}}});
}
const v1={revision:7,custom:[{record_id:'q',prompt:'secret prompt'}],history:[{record_id:'b'},{record_id:'a'}],checkins:[{date:'2026-12-08',mood:2},{date:'2026-12-07',mood:4}]};

test('records are stored encrypted with a key that cannot be exported',async()=>{
 const f=fixture(),s=await createLocalStore(f);await s.saveQuestion({record_id:'q',prompt:'secret prompt'});s.close();
 const stored=await dump(f);assert.equal(stored.records.length,1);assert.equal(contains(stored.records,'secret'),false);assert.equal(contains(stored.meta,'secret'),false);
 assert.equal(stored.keys.length,1);assert.equal(stored.keys[0].extractable,false);await assert.rejects(crypto.subtle.exportKey('raw',stored.keys[0]));
});
test('a save writes only the affected record',async()=>{
 const f=fixture(),s=await createLocalStore(f);
 for(const id of ['a','b','c'])await s.saveSession({record_id:id});
 const before=await dump(f);await s.saveSession({record_id:'b',correct:1});const after=await dump(f);
 assert.equal(after.names.filter(name=>before.names.includes(name)).length,2);assert.equal(after.records.length,3);
 assert.deepEqual((await s.load()).history.map(r=>r.record_id),['b','c','a']);s.close();
 const reopened=await createLocalStore(f);assert.deepEqual((await reopened.load()).history.map(r=>r.record_id),['b','c','a']);reopened.close();
});
test('opening, reloading and backing up read all records only once',async t=>{
 const f=fixture(),first=await createLocalStore(f);await first.saveSession({record_id:'a'});first.close();
 const reads=t.mock.method(IDBObjectStore.prototype,'getAll').mock;
 const s=await createLocalStore(f);assert.equal((await s.load()).history.length,1);await s.load();await s.backupSnapshot();
 assert.equal(reads.callCount(),1);
 await s.setPassphrase('correct horse battery');s.close();
 const locked=await createLocalStore(f);assert.equal(locked.lockState(),'locked');assert.equal(reads.callCount(),1);
 assert.equal((await locked.unlock('correct horse battery')).history.length,1);assert.equal(reads.callCount(),2);locked.close();
});
test('unencrypted journals are migrated in order and keep their revision',async()=>{
 const f=fixture();await seedV1(f,v1);
 const [a,b]=await Promise.all([createLocalStore(f),createLocalStore(f)]);
 assert.deepEqual(await a.load(),v1);assert.deepEqual(await b.load(),v1);a.close();b.close();
 const stored=await dump(f);assert.equal(stored.meta.format,2);assert.equal(contains(stored,'secret'),false);
});
test('a failed migration keeps the unencrypted journal',async()=>{
 const f=fixture();await seedV1(f,v1);const original=crypto.subtle.encrypt;
 crypto.subtle.encrypt=async()=>{throw Error('no encryption')};
 try{await assert.rejects(createLocalStore(f),/no encryption/)}finally{delete crypto.subtle.encrypt;assert.equal(crypto.subtle.encrypt,original)}
 assert.deepEqual((await dump(f)).meta,v1);const s=await createLocalStore(f);assert.deepEqual(await s.load(),v1);s.close();
});
test('altered, swapped and missing records are reported and left alone',async()=>{
 const damage={
  altered:({records},{names,records:rows})=>{const data=new Uint8Array(rows[0].data.slice(0));data[0]^=1;records.put({...rows[0],data:data.buffer},names[0])},
  swapped:({records},{names,records:rows})=>{records.put(rows[0],names[1]);records.put(rows[1],names[0])},
  missing:({records},{names})=>records.delete(names[0]),
 };
 for(const change of Object.values(damage)){
  const f=fixture(),s=await createLocalStore(f);await s.saveSession({record_id:'a'});await s.saveSession({record_id:'b'});s.close();
  const before=await dump(f);await raw(f,'readwrite',stores=>change(stores,before));const altered=await dump(f);
  await assert.rejects(createLocalStore(f),/could not be decrypted/);assert.deepEqual(await dump(f),altered);
 }
});
test('a passphrase locks the journal until it is entered',async()=>{
 const f=fixture(),s=await createLocalStore(f);await s.saveSession({record_id:'a'});
 assert.equal(s.lockState(),'none');await assert.rejects(s.lock(),/Set a passphrase/);
 await assert.rejects(s.setPassphrase('too short'),/12 to 256/);assert.equal(s.lockState(),'none');
 assert.deepEqual((await s.setPassphrase(PASS)).history,[{record_id:'a'}]);assert.equal(s.lockState(),'unlocked');
 await s.saveSession({record_id:'b'});assert.equal((await dump(f)).keys.length,0);
 await s.lock();assert.equal(s.lockState(),'locked');await assert.rejects(s.load(),{name:'JournalLocked'});await assert.rejects(s.saveSession({record_id:'c'}),{name:'JournalLocked'});s.close();
 const again=await createLocalStore(f);assert.equal(again.lockState(),'locked');await assert.rejects(again.load(),{name:'JournalLocked'});
 await assert.rejects(again.unlock('wrong passphrase'),/Wrong passphrase/);assert.equal(again.lockState(),'locked');
 assert.deepEqual((await again.unlock(PASS)).history.map(r=>r.record_id),['b','a']);await again.saveSession({record_id:'c'});
 await again.setPassphrase(null);assert.equal(again.lockState(),'none');again.close();
 const open=await createLocalStore(f);assert.equal((await open.load()).history.length,3);open.close();
});
test('other tabs lose access when a passphrase is set',async()=>{
 const f=fixture(),a=await createLocalStore(f),b=await createLocalStore(f);await a.saveSession({record_id:'a'});await b.load();
 await a.setPassphrase(PASS);await assert.rejects(b.saveSession({record_id:'b'}),/another tab/);await assert.rejects(b.load(),{name:'JournalLocked'});
 await b.unlock(PASS);await b.saveSession({record_id:'b'});assert.equal((await a.load()).history.length,2);a.close();b.close();
});
test('a locked journal can only be erased, not read, without its passphrase',async()=>{
 const f=fixture(),s=await createLocalStore(f);await s.saveSession({record_id:'a'});await assert.rejects(s.eraseLocked(),/not locked/);
 await s.setPassphrase(PASS);await assert.rejects(s.eraseLocked(),/not locked/);await s.lock();
 const state=await s.eraseLocked();assert.deepEqual(state,{revision:3,custom:[],history:[],checkins:[]});assert.equal(s.lockState(),'none');
 assert.equal((await dump(f)).records.length,0);await s.saveSession({record_id:'b'});s.close();
});
test('quick saves in one tab are queued',async()=>{
 const f=fixture(),s=await createLocalStore(f);await Promise.all(['a','b','c'].map(id=>s.saveSession({record_id:id})));assert.equal((await s.load()).history.length,3);s.close();
});
test('the last backup date is kept until the journal is erased',async()=>{
 const f=fixture(),s=await createLocalStore(f);assert.equal(s.lastBackup(),null);
 s.markBackup('2026-12-07');assert.equal(s.lastBackup(),'2026-12-07');await s.saveSession({record_id:'a'});s.close();
 const again=await createLocalStore(f);assert.equal(again.lastBackup(),'2026-12-07');await again.erase();assert.equal(again.lastBackup(),null);
 again.markBackup('2026-12-08');await again.setPassphrase(PASS);await again.lock();await again.eraseLocked();assert.equal(again.lastBackup(),null);again.close();
});
test('blocked storage for the backup date does not break the journal',async()=>{
 const f=fixture(),s=await createLocalStore(f);await s.saveSession({record_id:'a'});
 f.storage.getItem=f.storage.setItem=f.storage.removeItem=()=>{throw Error('blocked')};
 s.markBackup('2026-12-07');assert.equal(s.lastBackup(),null);assert.equal((await s.erase()).history.length,0);s.close();
});
test('the first save asks the browser once to keep the journal, and a refusal does not affect it',async()=>{
 for(const answer of [async()=>true,()=>undefined,()=>{throw Error('blocked')},()=>Promise.reject(Error('refused'))]){
  let asked=0;const s=await createLocalStore({...fixture(),persist:()=>{asked++;return answer()}});
  await s.load();await s.eraseCheckins();assert.equal(asked,0);
  await s.saveCheckin({date:'2026-12-07',sleep:7});await s.saveSession({record_id:'s',correct:1});
  assert.equal(asked,1);assert.equal((await s.load()).history.length,1);s.close();
 }
});

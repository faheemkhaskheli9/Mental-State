import test from 'node:test';
import assert from 'node:assert/strict';
import {createLocalStore} from './android/native-store.mjs';
// Mirrors JournalDatabase: rows keep their id, and higher ids are listed first.
const KINDS=['history','custom','checkins'];
const make=()=>{
 let revision=0,rows=[],day='',chosen='';const calls=[],files=[];
 const ok=state=>JSON.stringify({ok:true,state}),pick=(k,f)=>rows.filter(r=>r.kind===k).sort((a,b)=>b.id-a.id).map(f);
 const add=(kind,row)=>rows.push({id:Math.max(0,...rows.map(r=>r.id))+1,kind,row});
 const read=()=>ok({revision,...Object.fromEntries(KINDS.map(k=>[k,pick(k,r=>r.row)])),ids:Object.fromEntries(KINDS.map(k=>[k,pick(k,r=>r.id)]))});
 return {calls,files,choose:text=>{chosen=text},load:read,
  lastBackup:()=>day,markBackup(value){day=value},openBackup:()=>'{"ok":true}',
  saveBackup(...file){files.push(file);return '{"ok":true}'},takeBackup(){const text=chosen;chosen='';return text},
  replace(raw,expected){if(Number(expected)!==revision)return '{"ok":false}';const data=JSON.parse(raw);rows=[];for(const k of KINDS)for(const row of [...data[k]].reverse())add(k,row);revision++;return read()},
  change(raw,expected){if(Number(expected)!==revision)return '{"ok":false}';const data=JSON.parse(raw);calls.push(data);rows=rows.filter(r=>!data.remove.includes(r.id));for(const {kind,row} of data.add)add(kind,row);revision++;return ok({revision})}};
};
test('native storage round trip and erase',async()=>{const bridge=make(),s=await createLocalStore({bridge});await s.load();await s.saveSession({record_id:'s'});await s.saveQuestion({record_id:'q',answer:'BFS',aliases:['Breadth-first search']});await s.saveCheckin({date:'2026-12-07',sleep:7});const t=await createLocalStore({bridge});const restored=await t.load();assert.equal(restored.history.length,1);assert.deepEqual(restored.custom[0].aliases,['Breadth-first search']);await t.eraseCheckins();assert.equal((await t.load()).checkins.length,0);await t.erase();assert.equal((await t.load()).custom.length,0)});
test('native store rejects stale revisions and missing bridge',async()=>{const bridge=make(),a=await createLocalStore({bridge}),b=await createLocalStore({bridge});await a.load();await b.load();await a.saveSession({record_id:'a'});await assert.rejects(b.erase(),/changed/);await assert.rejects(createLocalStore({bridge:null}),/unavailable/)});

test('native backup and restore preserve records and reject stale revisions',async()=>{const bridge=make(),a=await createLocalStore({bridge}),b=await createLocalStore({bridge});await a.load();await b.load();await a.saveSession({record_id:'s'});const snapshot=await a.backupSnapshot();await assert.rejects(b.backupSnapshot(),/changed/);await assert.rejects(b.replaceJournal(snapshot),/changed/);await a.erase();assert.deepEqual((await a.replaceJournal(snapshot)).history,snapshot.history);assert.equal((await a.load()).revision,3)});

test('native saves send only the affected record and match a fresh load',async()=>{
 const bridge=make(),s=await createLocalStore({bridge});await s.load();
 await s.saveSession({record_id:'a',n:1});await s.saveSession({record_id:'b',n:1});await s.saveCheckin({date:'2026-12-07',sleep:7});
 const saved=await s.saveSession({record_id:'a',n:2});
 assert.deepEqual(bridge.calls.at(-1),{remove:[1],add:[{kind:'history',row:{record_id:'a',n:2}}]});
 assert.deepEqual(saved.history.map(r=>r.record_id),['a','b']);assert.equal(saved.ids,undefined);
 assert.deepEqual(saved,await s.load());
 const removed=await s.removeCheckin('2026-12-07');assert.deepEqual(removed,await s.load());assert.equal(removed.checkins.length,0);
 const count=bridge.calls.length;await s.removeQuestion('missing');assert.equal(bridge.calls.length,count);
});

test('native backup files and dates go through the bridge',async()=>{
 const bridge=make(),s=await createLocalStore({bridge});await s.load();
 assert.equal(s.lastBackup(),null);s.markBackup('2026-12-07');assert.equal(s.lastBackup(),'2026-12-07');
 s.saveBackupFile('{}','2026-12-07');s.saveBackupFile('{}',null);assert.deepEqual(bridge.files,[['{}','2026-12-07'],['{}','']]);
 s.openBackupFile();assert.equal(s.takeBackupFile(),null);bridge.choose('backup');assert.equal(s.takeBackupFile(),'backup');assert.equal(s.takeBackupFile(),null);
 await s.erase();assert.equal(s.lastBackup(),null);
 bridge.saveBackup=bridge.openBackup=()=>'{"ok":false}';
 assert.throws(()=>s.saveBackupFile('{}',null),/could not be opened/);assert.throws(()=>s.openBackupFile(),/could not be opened/);
 delete bridge.openBackup;await assert.rejects(createLocalStore({bridge}),/unavailable/);
});

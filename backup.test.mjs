import test from 'node:test';
import assert from 'node:assert/strict';
import {encryptBackup,decryptBackup,validateSnapshot,backupFile,backupReminder,MAX_BACKUP_TEXT,MAX_PLAINTEXT} from './backup.mjs';
const pass='a long unique backup passphrase';
const fixture=()=>({revision:7,history:[{record_id:'s',category:'AI',difficulty:'easy',date:'2026-12-07',total:1,scored:1,correct:1,seconds:2,version:2,skipped:0,answer_format:'written',question_ids:['12345678']}],custom:[{record_id:'q',category:'Personal',difficulty:'easy',kind:'choice',prompt:'Private question سنڌي',answer:'yes',options:['yes','no'],aliases:['affirmative']}],checkins:[{date:'2026-12-07',sleep:7,mood:3,stress:null,fatigue:null}]});
// Each question holds about 500 KB of options.
const large=count=>{const s=fixture(),options=['yes',...Array.from({length:499},(_,i)=>String(i).padEnd(1000,'x'))];s.custom=Array.from({length:count},(_,i)=>({...s.custom[0],record_id:String(i),answer:'yes',options,aliases:[]}));return s};
test('encrypted backups round trip all supported data, with random salt and IV',async()=>{
 const s=fixture(),a=await encryptBackup(s,pass),b=await encryptBackup(s,pass);
 assert.notEqual(a,b);assert.notEqual(JSON.parse(a).salt,JSON.parse(b).salt);assert.notEqual(JSON.parse(a).iv,JSON.parse(b).iv);
 assert.ok(!a.includes('Private question')&&!a.includes('2026-12-07')&&!a.includes(pass));assert.deepEqual(await decryptBackup(a,pass),validateSnapshot(s));
});
test('wrong passphrase and tampering are rejected',async()=>{
 const a=await encryptBackup(fixture(),pass);await assert.rejects(decryptBackup(a,'incorrect passphrase'),/could not be opened/);
 const e=JSON.parse(a);e.ciphertext=(e.ciphertext[0]==='A'?'B':'A')+e.ciphertext.slice(1);await assert.rejects(decryptBackup(JSON.stringify(e),pass),/could not be opened/);
 e.format='unknown';await assert.rejects(decryptBackup(JSON.stringify(e),pass),/could not be opened/);
});
test('reject invalid records, duplicates, unknown fields and malformed envelopes',async()=>{
 for(const mutate of [s=>s.history.push(s.history[0]),s=>s.history[0].correct=2,s=>s.custom[0].aliases=['no'],s=>s.custom[0].prompt='',s=>s.checkins[0].sleep=25,s=>s.checkins.push(s.checkins[0]),s=>s.history[0].response='private',s=>s.history[0].question_ids=['bad']]){const s=fixture();mutate(s);assert.throws(()=>validateSnapshot(s),/Invalid/)}
 await assert.rejects(encryptBackup(fixture(),'short'),/12–256/);await assert.rejects(decryptBackup('x'.repeat(MAX_BACKUP_TEXT+1),pass),/too large/);
 await assert.rejects(decryptBackup('{"format":"mental-state-backup-v1","salt":"bad"}',pass),/could not be opened/);
 await assert.rejects(encryptBackup(large(Math.ceil(MAX_PLAINTEXT/500000)),pass),/32 MiB/);
});
test('legacy valid sessions without optional fields remain portable',()=>{const s=fixture();for(const k of ['version','skipped','answer_format','question_ids'])delete s.history[0][k];delete s.custom[0].aliases;assert.deepEqual(validateSnapshot(s).history,s.history)});
test('the task version is kept and checked',()=>{
 const s=fixture();Object.assign(s.history[0],{category:'Deduction',task_version:1});delete s.history[0].question_ids;assert.equal(validateSnapshot(s).history[0].task_version,1);
 for(const bad of [0,1.5,'2',null,101]){s.history[0].task_version=bad;assert.throws(()=>validateSnapshot(s),/Invalid/)}
});
test('journals over 1 MiB can be backed up and restored',async()=>{
 const s=large(6),raw=await encryptBackup(s,pass);assert.ok(raw.length>3*1024*1024);
 assert.deepEqual(await decryptBackup(raw,pass),validateSnapshot(s));
});
test('only an encrypted backup can be written to a file',async()=>{
 const raw=await encryptBackup(fixture(),pass);assert.equal(backupFile(` ${raw}\n`),raw);
 assert.ok(!backupFile(JSON.stringify({...JSON.parse(raw),note:'plain text'})).includes('plain text'));
 for(const bad of ['','private notes','null','{"history":[]}','{"format":"mental-state-backup-v1"}'])assert.throws(()=>backupFile(bad),/Create or load/);
});
test('the reminder is due without a recent backup',()=>{
 const none='No backup saved on this device yet.',today='2026-12-31';
 assert.deepEqual(backupReminder(null,today,0),{text:none,due:false});assert.deepEqual(backupReminder(null,today,4),{text:none,due:false});
 assert.deepEqual(backupReminder(null,today,5),{text:none,due:true});assert.deepEqual(backupReminder('damaged',today,5),{text:none,due:true});
 assert.deepEqual(backupReminder(today,today,9),{text:'Last backup: today.',due:false});
 assert.deepEqual(backupReminder('2026-12-30',today,9),{text:'Last backup: yesterday.',due:false});
 assert.deepEqual(backupReminder('2026-12-02',today,9),{text:'Last backup: 29 days ago.',due:false});
 assert.deepEqual(backupReminder('2026-12-01',today,9),{text:'Last backup: 30 days ago.',due:true});
 assert.equal(backupReminder('2026-12-01',today,0).due,false);
 assert.deepEqual(backupReminder('2027-01-05',today,9),{text:'Last backup: today.',due:false});
});
test('an accented passphrase opens a backup however the keyboard encodes it',async()=>{
 const composed='passphras\u00e9-long',split=composed.normalize('NFD'),raw=await encryptBackup(fixture(),split);
 for(const typed of [composed,split])assert.deepEqual(await decryptBackup(raw,typed),validateSnapshot(fixture()));
 // Eleven characters once composed, so another keyboard could not enter it.
 await assert.rejects(encryptBackup(fixture(),'passphras\u00e91'.normalize('NFD')),/12–256/);
});
test('a backup made before passphrases were normalized still opens',async()=>{
 const pass='passphrase\u0301-long',encode=v=>new TextEncoder().encode(v),to64=v=>Buffer.from(v).toString('base64');
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),format='mental-state-backup-v1';
 const material=await crypto.subtle.importKey('raw',encode(pass),'PBKDF2',false,['deriveKey']);
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},material,{name:'AES-GCM',length:256},false,['encrypt']);
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encode(format),tagLength:128},key,encode(JSON.stringify(fixture())));
 const raw=JSON.stringify({format,salt:to64(salt),iv:to64(iv),ciphertext:to64(cipher)});
 for(const typed of [pass,pass.normalize('NFC')])assert.deepEqual(await decryptBackup(raw,typed),validateSnapshot(fixture()));
});

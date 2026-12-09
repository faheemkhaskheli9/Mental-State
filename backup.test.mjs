import test from 'node:test';
import assert from 'node:assert/strict';
import {encryptBackup,decryptBackup,validateSnapshot,MAX_BACKUP_TEXT,MAX_PLAINTEXT} from './backup.mjs';
const pass='a long unique backup passphrase';
const fixture=()=>({revision:7,history:[{record_id:'s',category:'AI',difficulty:'easy',date:'2026-12-07',total:1,scored:1,correct:1,seconds:2,version:2,skipped:0,answer_format:'written',question_ids:['12345678']}],custom:[{record_id:'q',category:'Personal',difficulty:'easy',kind:'choice',prompt:'Private question سنڌي',answer:'yes',options:['yes','no'],aliases:['affirmative']}],checkins:[{date:'2026-12-07',sleep:7,mood:3,stress:null,fatigue:null}]});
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
 const s=fixture();s.custom=Array.from({length:Math.ceil(MAX_PLAINTEXT/400)},(_,i)=>({...s.custom[0],record_id:String(i),prompt:'x'.repeat(500)}));await assert.rejects(encryptBackup(s,pass),/1 MiB/);
});
test('legacy valid sessions without optional fields remain portable',()=>{const s=fixture();for(const k of ['version','skipped','answer_format','question_ids'])delete s.history[0][k];delete s.custom[0].aliases;assert.deepEqual(validateSnapshot(s).history,s.history)});

// Versioned, authenticated, password-protected offline journal backup.
import {categories,levels,convertibleCategories,fixedBankSize,validateAliases} from './engine.mjs';
import {validDate,validateCheckin} from './wellness.mjs';
const FORMAT='mental-state-backup-v1',ITERATIONS=600000;
// A safety bound against exhausting memory, far above what a journal needs. Keep in step with BackupFiles.java.
export const MAX_PLAINTEXT=32*1024*1024;
export const MAX_BACKUP_TEXT= Math.ceil((MAX_PLAINTEXT+16)/3)*4+512;
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
const fail=()=>{throw Error('Invalid or unsupported journal records. Nothing was restored.')};
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const text=(v,max=500)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const finite=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
const only=(r,keys)=>obj(r)&&Object.keys(r).every(k=>keys.includes(k));
const unique=(rows,key)=>new Set(rows.map(r=>r[key])).size===rows.length;
const id=r=>text(r.record_id,128);
function session(r){
 if(!only(r,['record_id','date','category','difficulty','total','scored','correct','seconds','version','task_version','skipped','answer_format','reaction','question_ids'])||
 !id(r)||!validDate(r.date)||!categories.includes(r.category)||!levels.includes(r.difficulty)||!int(r.total,1,20)||!int(r.scored,0,r.total)||!int(r.correct,0,r.scored)||!finite(r.seconds))fail();
 if(r.version!==undefined&&!int(r.version,1,2))fail();
 if(r.task_version!==undefined&&!int(r.task_version,1,100))fail();
 if(r.skipped!==undefined&&(!int(r.skipped,0,r.total)||r.correct>r.total-r.skipped))fail();
 if(r.answer_format!==undefined&&!(r.answer_format==='standard'||(r.answer_format==='written'&&convertibleCategories.includes(r.category))))fail();
 if(r.reaction!=null){const t=r.reaction;if(r.category!=='Reaction'||!only(t,['valid','early','medianMs'])||!int(t.valid,0,r.correct)||!int(t.early,0,r.total-r.correct)||!(t.valid===0?t.medianMs===null:finite(t.medianMs)))fail()}
 if(r.question_ids!==undefined&& (fixedBankSize(r.category,r.difficulty)===null||!Array.isArray(r.question_ids)||r.question_ids.length!==r.total||r.question_ids.some(x=>typeof x!=='string'||!/^[0-9a-f]{8}$/.test(x))||new Set(r.question_ids).size!==r.question_ids.length))fail();
 return r;
}
function question(r){
 if(!only(r,['record_id','category','difficulty','prompt','kind','answer','options','aliases'])||!id(r)||!text(r.prompt)||!levels.includes(r.difficulty)||!['choice','text','reflection'].includes(r.kind)||!(r.category===undefined||r.category==='Personal'))fail();
 if(r.kind==='reflection'){if(r.answer!=null||r.options?.length||r.aliases?.length)fail()}
 else if(!text(r.answer))fail();
 if(r.kind==='choice'){
  if(!Array.isArray(r.options)||r.options.length<2||r.options.length>500||r.options.some(v=>!text(v,1000))||new Set(r.options).size!==r.options.length||!r.options.includes(r.answer))fail();
 }else if(r.options!==undefined&&(!Array.isArray(r.options)||r.options.length))fail();
 if(r.aliases!==undefined){try{validateAliases(r.aliases,r.answer,r.kind==='choice'?r.options:[],r.kind)}catch{fail()}}
 return {...r,category:'Personal'};
}
function checkin(r){
 if(!only(r,['date','sleep','mood','stress','fatigue'])||!validDate(r.date))fail();
 for(const k of ['sleep','mood','stress','fatigue'])if(r[k]!=null&&typeof r[k]!=='number')fail();
 // Historical records remain portable across device clocks and time zones.
 try{return validateCheckin(r,r.date)}catch{fail()}
}
export function validateSnapshot(raw){
 if(!only(raw,['history','custom','checkins','revision'])||!['history','custom','checkins'].every(k=>Array.isArray(raw[k])))fail();
 const out={history:raw.history.map(session),custom:raw.custom.map(question),checkins:raw.checkins.map(checkin)};
 if(!unique(out.history,'record_id')||!unique(out.custom,'record_id')||!unique(out.checkins,'date'))fail();
 return out;
}
function password(value){if(typeof value!=='string'||value.length<12||value.length>256)throw Error('Use a backup passphrase of 12–256 characters.')}
function to64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)}
function from64(s,max){
 if(typeof s!=='string'||s.length>Math.ceil(max/3)*4||s.length%4!==0)throw Error('Invalid backup encoding.');
 const binary=atob(s),bytes=new Uint8Array(binary.length);for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
 // Encoding again rejects whitespace and other non-canonical input.
 if(bytes.length>max||to64(bytes)!==s)throw Error('Invalid backup encoding.');return bytes;
}
function cryptoApi(){const c=globalThis.crypto;if(!c?.subtle||!c.getRandomValues)throw Error('Secure local cryptography is unavailable on this device.');return c}
async function key(c,pass,salt,usage){const material=await c.subtle.importKey('raw',encoder.encode(pass),'PBKDF2',false,['deriveKey']);return c.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITERATIONS},material,{name:'AES-GCM',length:256},false,[usage])}
export async function encryptBackup(snapshot,pass){
 password(pass);pass=pass.normalize('NFC');password(pass);const c=cryptoApi(),plain=encoder.encode(JSON.stringify(validateSnapshot(snapshot)));
 if(plain.length>MAX_PLAINTEXT)throw Error('Journal exceeds the 32 MiB backup limit. No data was changed.');
 const salt=c.getRandomValues(new Uint8Array(16)),iv=c.getRandomValues(new Uint8Array(12));
 const ciphertext=await c.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode(FORMAT),tagLength:128},await key(c,pass,salt,'encrypt'),plain);
 return JSON.stringify({format:FORMAT,salt:to64(salt),iv:to64(iv),ciphertext:to64(new Uint8Array(ciphertext))});
}
export async function decryptBackup(raw,pass){
 password(pass);
 if(typeof raw!=='string'||raw.length>MAX_BACKUP_TEXT)throw Error('Backup is too large or invalid.');
 const c=cryptoApi();
 try{
  const envelope=JSON.parse(raw);
  if(!only(envelope,['format','salt','iv','ciphertext'])||envelope.format!==FORMAT)throw Error('format');
  const salt=from64(envelope.salt,16),iv=from64(envelope.iv,12),cipher=from64(envelope.ciphertext,MAX_PLAINTEXT+16);
  if(salt.length!==16||iv.length!==12||cipher.length<16)throw Error('length');
  // Keyboards encode accents differently, and older backups used the passphrase exactly as typed.
  let plain;
  for(const form of new Set([pass.normalize('NFC'),pass,pass.normalize('NFD')])){
   try{plain=await c.subtle.decrypt({name:'AES-GCM',iv,additionalData:encoder.encode(FORMAT),tagLength:128},await key(c,form,salt,'decrypt'),cipher);break}catch{}
  }
  if(!plain)throw Error('passphrase');
  if(plain.byteLength>MAX_PLAINTEXT)throw Error('length');
  return validateSnapshot(JSON.parse(decoder.decode(plain)));
 }catch{throw Error('Backup could not be opened: wrong passphrase, damaged file or unsupported records. Nothing was restored.')}
}
// The envelope alone, in a fixed field order, or an error if the text is not a backup.
export function backupFile(raw){
 try{
  const {format,salt,iv,ciphertext}=JSON.parse(raw);
  if(format!==FORMAT||![salt,iv,ciphertext].every(v=>typeof v==='string'))throw Error('format');
  return JSON.stringify({format,salt,iv,ciphertext});
 }catch{throw Error('Create or load an encrypted backup first.')}
}
const STALE_DAYS=30,FIRST_RECORDS=5;
export function backupReminder(last,today,records){
 if(!validDate(last))return {text:'No backup saved on this device yet.',due:records>=FIRST_RECORDS};
 // A clock set back can put the last backup in the future.
 const days=Math.max(0,Math.round((Date.parse(today)-Date.parse(last))/864e5));
 return {text:'Last backup: '+(days===0?'today':days===1?'yesterday':days+' days ago')+'.',due:records>0&&days>=STALE_DAYS};
}

// Encrypted per-record journal with atomic writes and revision-based stale-tab protection.
export const DATABASE='mental-state-local';
const META='journal', RECORDS='records', KEYS='keys', KEY='state', STORES=[META,RECORDS,KEYS];
const KINDS=['custom','history','checkins'], ITERATIONS=600000, MAX_ITERATIONS=5000000;
export const legacyKeys={custom:'ms-custom',history:'ms-history',checkins:'ms-wellness'};
const empty=()=>({revision:0,custom:[],history:[],checkins:[]});
const BACKUP_DAY='mental-state-last-backup';
function legacySnapshot(storage,id){
 const state=empty();
 for(const [field,key] of Object.entries(legacyKeys)){
  const raw=storage.getItem(key);
  if(raw===null)continue;
  let rows;
  try{rows=JSON.parse(raw)}catch{throw Error('Legacy journal data could not be read. Original records were retained.')}
  if(!Array.isArray(rows)||rows.some(row=>!row||typeof row!=='object'||Array.isArray(row)))throw Error('Legacy journal data is invalid. Original records were retained.');
  state[field]=field==='checkins'?rows:rows.map(row=>({...row,record_id:id()}));
 }
 return state;
}
function openDatabase(factory,name){
 return new Promise((resolve,reject)=>{
  const req=factory.open(name,2);let blocked=false;
  req.onupgradeneeded=()=>{for(const store of STORES)if(!req.result.objectStoreNames.contains(store))req.result.createObjectStore(store)};
  req.onerror=()=>reject(req.error);
  req.onblocked=()=>{blocked=true;reject(Error('Database upgrade blocked. Close other journal tabs.'))};
  req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>db.close();if(blocked)db.close();else resolve(db)};
 });
}
const stale=()=>Error('Journal changed in another tab. Refresh before retrying.');
const damaged=()=>Error('The journal could not be decrypted. Nothing was changed. To start again, clear this site\'s data and restore a backup.');
const lockedError=()=>Object.assign(Error('This journal is locked. Enter its passphrase.'),{name:'JournalLocked'});
const copy=row=>JSON.parse(JSON.stringify(row));
const text=value=>new TextEncoder().encode(value);
const random=size=>crypto.getRandomValues(new Uint8Array(size));

// Encryption never runs inside an IndexedDB transaction: awaiting it would let the transaction commit early.
const recordContext=(keyId,key,seq)=>text(`mental-state-record-v1:${keyId}:${key}:${seq}`);
async function seal(key,keyId,{kind,row,seq}){
 const entry={kind,row,seq,key:crypto.randomUUID()},iv=random(12);
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:recordContext(keyId,entry.key,seq)},key,text(JSON.stringify({kind,row})));
 return {entry,stored:{seq,iv,data}};
}
async function unseal(key,keyId,recordKey,{seq,iv,data}){
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:recordContext(keyId,recordKey,seq)},key,data);
 const {kind,row}=JSON.parse(new TextDecoder().decode(plain));
 if(!KINDS.includes(kind))throw damaged();
 return {key:recordKey,seq,kind,row};
}
function normalizePassphrase(value){
 const passphrase=String(value).normalize('NFC');
 if(passphrase.length<12||passphrase.length>256)throw Error('Use a passphrase of 12 to 256 characters.');
 return passphrase;
}
async function wrappingKey(passphrase,salt,iterations){
 const base=await crypto.subtle.importKey('raw',text(passphrase),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
const lockContext=keyId=>text(`mental-state-lock-v1:${keyId}`);
async function createKey(passphrase=null){
 const raw=random(32),keyId=crypto.randomUUID();
 try{
  const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
  if(passphrase===null)return {key,keyId,lock:null};
  const salt=random(16),iv=random(12),wrapper=await wrappingKey(passphrase,salt,ITERATIONS);
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:lockContext(keyId)},wrapper,raw);
  return {key,keyId,lock:{salt,iterations:ITERATIONS,iv,data}};
 }finally{raw.fill(0)}
}
async function unwrapKey({keyId,lock},passphrase){
 const {salt,iterations,iv,data}=lock;
 if(!Number.isInteger(iterations)||iterations<ITERATIONS||iterations>MAX_ITERATIONS)throw damaged();
 let raw;
 try{raw=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:lockContext(keyId)},await wrappingKey(passphrase,salt,iterations),data))}
 catch{throw Error('Wrong passphrase.')}
 try{return await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])}finally{raw.fill(0)}
}

function transaction(db,mode,work){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(STORES,mode),result={};let error;
  const guarded=fn=>event=>{try{fn(event)}catch(e){error=e;tx.abort()}};
  tx.oncomplete=()=>resolve(result);
  tx.onabort=()=>reject(error||tx.error||Error('Local database transaction aborted.'));
  work({meta:tx.objectStore(META),records:tx.objectStore(RECORDS),keys:tx.objectStore(KEYS)},guarded,result);
 });
}
// Reading every record takes seconds in a large journal, so look at this one row first.
const readMeta=db=>transaction(db,'readonly',({meta},guarded,result)=>{meta.get(KEY).onsuccess=event=>{result.meta=event.target.result}});
const readAll=db=>transaction(db,'readonly',({meta,records,keys},guarded,result)=>{
 meta.get(KEY).onsuccess=guarded(event=>{
  const current=result.meta=event.target.result;
  if(current?.format!==2)return;
  records.getAllKeys().onsuccess=e=>result.recordKeys=e.target.result;
  records.getAll().onsuccess=e=>result.records=e.target.result;
  keys.get(current.keyId).onsuccess=e=>result.key=e.target.result;
 });
});
// Checks that nothing changed since the caller's read, then applies every write in the same transaction.
const write=(db,unchanged,apply)=>transaction(db,'readwrite',(stores,guarded)=>{
 stores.meta.get(KEY).onsuccess=guarded(event=>{if(!unchanged(event.target.result))throw stale();apply(stores)});
});
function writeWhole(stores,meta,key,sealed){
 stores.records.clear();stores.keys.clear();
 for(const {entry,stored} of sealed)stores.records.put(stored,entry.key);
 if(!meta.lock)stores.keys.put(key,meta.keyId);
 stores.meta.put(meta,KEY);
}
// The first row of each kind gets the highest sequence number, so newest-first order survives a reload.
function sequence(snapshot,start=1){
 const total=KINDS.reduce((sum,kind)=>sum+snapshot[kind].length,0);let seq=start+total;
 return KINDS.flatMap(kind=>snapshot[kind].map(row=>({kind,row:copy(row),seq:--seq})));
}
function stateOf({meta,entries}){
 const state={revision:meta.revision,custom:[],history:[],checkins:[]};
 for(const {kind,row} of [...entries].sort((a,b)=>b.seq-a.seq))state[kind].push(structuredClone(row));
 return state;
}

export async function createLocalStore({factory=globalThis.indexedDB,storage=globalThis.localStorage,name=DATABASE,id=()=>crypto.randomUUID(),persist=()=>globalThis.navigator?.storage?.persist?.()}={}){
 if(!factory||!storage)throw Error('Local database is unavailable.');
 if(!globalThis.crypto?.subtle)throw Error('Encrypted storage is unavailable. Open this page over HTTPS.');
 const db=await openDatabase(factory,name);
 // {meta,key,entries} while the journal is readable; null while it is locked.
 let current=null;
 async function decryptAll(found,key){
  const {meta,records,recordKeys}=found;
  if(records.length!==meta.count)throw damaged();
  let entries;
  try{entries=await Promise.all(records.map((record,i)=>unseal(key,meta.keyId,recordKeys[i],record)))}catch{throw damaged()}
  return {meta,key,entries};
 }
 async function initialize(){
  for(;;){
   const {meta}=await readMeta(db);
   if(meta?.format===2)return;
   if(meta?.format!==undefined)throw Error('This journal was saved by a newer version. Update the app.');
   const source=meta??legacySnapshot(storage,id);
   if(KINDS.some(kind=>!Array.isArray(source[kind])))throw Error('Local journal is invalid. Original records were retained.');
   const {key,keyId,lock}=await createKey(),rows=sequence(source);
   const sealed=await Promise.all(rows.map(row=>seal(key,keyId,row)));
   const next={format:2,revision:source.revision,count:sealed.length,keyId,lock};
   const unchanged=now=>meta?now&&now.format===undefined&&now.revision===meta.revision:!now;
   let raced=false;
   try{await write(db,now=>{raced=!unchanged(now);return !raced},stores=>writeWhole(stores,next,key,sealed));return}
   catch(e){if(!raced)throw e}
  }
 }
 async function refresh(){
  const {meta:now}=await readMeta(db);
  if(now?.format===2){
   const same=current?.meta.keyId===now.keyId;
   if(same&&current.meta.revision===now.revision)return;
   if(!same&&now.lock){current=null;throw lockedError()}
  }
  const found=await readAll(db),{meta}=found;
  if(!meta)throw Error('Local journal missing.');
  if(meta.format!==2)throw Error('This journal was saved by a newer version. Update the app.');
  const same=current?.meta.keyId===meta.keyId;
  if(same&&current.meta.revision===meta.revision)return;
  const key=same?current.key:found.key;
  if(!key){current=null;throw meta.lock?lockedError():damaged()}
  current=await decryptAll(found,key);
 }
 const matches=({meta})=>now=>now?.format===2&&now.revision===meta.revision&&now.keyId===meta.keyId;
 function readable(){if(!current)throw lockedError();return current}
 // Ask the browser not to evict the journal once there is something to lose. Some browsers show a prompt,
 // so this is at most once per page load, and a refusal never affects the save.
 let asked=false;
 async function keep(){if(asked)return;asked=true;try{await persist()}catch{}}
 async function change(plan){
  const before=readable(),{meta,key,entries}=before,{remove=()=>false,add=[]}=plan;
  const gone=entries.filter(remove),kept=entries.filter(entry=>!remove(entry));
  const top=entries.reduce((max,entry)=>Math.max(max,entry.seq),0);
  const snapshot={custom:[],history:[],checkins:[]};
  for(const {kind,row} of add)snapshot[kind].push(row);
  const sealed=await Promise.all(sequence(snapshot,top+1).map(row=>seal(key,meta.keyId,row)));
  const next={...meta,revision:meta.revision+1,count:kept.length+sealed.length};
  await write(db,matches(before),stores=>{
   for(const entry of gone)stores.records.delete(entry.key);
   for(const {entry,stored} of sealed)stores.records.put(stored,entry.key);
   stores.meta.put(next,KEY);
  });
  current={meta:next,key,entries:[...kept,...sealed.map(item=>item.entry)]};
  if(add.length)keep();
  return stateOf(current);
 }
 async function setPassphrase(value){
  const passphrase=value===null?null:normalizePassphrase(value),before=readable();
  const {key,keyId,lock}=await createKey(passphrase);
  const sealed=await Promise.all(before.entries.map(entry=>seal(key,keyId,entry)));
  const next={format:2,revision:before.meta.revision+1,count:sealed.length,keyId,lock};
  await write(db,matches(before),stores=>writeWhole(stores,next,key,sealed));
  current={meta:next,key,entries:sealed.map(item=>item.entry)};
  return stateOf(current);
 }
 async function unlock(value){
  const found=await readAll(db),{meta}=found;
  if(meta?.format!==2)throw Error('Local journal missing.');
  if(!meta.lock){await refresh();return stateOf(current)}
  current=await decryptAll(found,await unwrapKey(meta,String(value).normalize('NFC')));
  return stateOf(current);
 }
 async function eraseLocked(){
  const {meta}=await readMeta(db);
  if(current||!meta?.lock)throw Error('The journal is not locked.');
  const {key,keyId,lock}=await createKey(),next={format:2,revision:meta.revision+1,count:0,keyId,lock};
  await write(db,matches({meta}),stores=>writeWhole(stores,next,key,[]));
  current={meta:next,key,entries:[]};
  markBackup(null);
  return stateOf(current);
 }
 // Only a date for the reminder, so failing to keep it must not fail a backup.
 function markBackup(day){try{day?storage.setItem(BACKUP_DAY,day):storage.removeItem(BACKUP_DAY)}catch{}}
 function lastBackup(){try{return storage.getItem(BACKUP_DAY)}catch{return null}}
 try{
  await initialize();
  try{await refresh()}catch(e){if(e.name!=='JournalLocked')throw e}
  for(const key of Object.values(legacyKeys))storage.removeItem(key);
 }catch(e){db.close();throw e}
 // One operation at a time, so two quick saves in this tab never look like a conflict.
 let tail=Promise.resolve();
 const queued=fn=>(...args)=>{const run=tail.then(()=>fn(...args));tail=run.catch(()=>{});return run};
 const put=(kind,field)=>queued(row=>change({remove:e=>e.kind===kind&&e.row[field]===row[field],add:[{kind,row}]}));
 return {
  load:queued(async()=>{await refresh();return stateOf(current)}),
  backupSnapshot:queued(async()=>{const {meta}=await readMeta(db);if(!matches(readable())(meta))throw stale();return stateOf(current)}),
  replaceJournal:queued(snapshot=>change({remove:()=>true,add:KINDS.flatMap(kind=>snapshot[kind].map(row=>({kind,row})))})),
  saveSession:put('history','record_id'),
  saveQuestion:put('custom','record_id'),
  saveCheckin:put('checkins','date'),
  removeQuestion:queued(recordId=>change({remove:e=>e.kind==='custom'&&e.row.record_id===recordId})),
  removeCheckin:queued(date=>change({remove:e=>e.kind==='checkins'&&e.row.date===date})),
  eraseCheckins:queued(()=>change({remove:e=>e.kind==='checkins'})),
  erase:queued(async()=>{const state=await change({remove:()=>true});markBackup(null);return state}),
  lastBackup,markBackup,
  setPassphrase:queued(setPassphrase),
  unlock:queued(unlock),
  lock:queued(async()=>{if(!readable().meta.lock)throw Error('Set a passphrase first.');current=null}),
  eraseLocked:queued(eraseLocked),
  lockState:()=>!current?'locked':current.meta.lock?'unlocked':'none',
  close:()=>db.close()
 };
}

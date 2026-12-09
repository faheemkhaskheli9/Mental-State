// Atomic journal snapshot and revision-based stale-tab protection.
export const DATABASE='mental-state-local';
const STORE='journal', KEY='state';
export const legacyKeys={custom:'ms-custom',history:'ms-history',checkins:'ms-wellness'};
const empty=()=>({revision:0,custom:[],history:[],checkins:[]});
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
  const req=factory.open(name,1);let blocked=false;
  req.onupgradeneeded=()=>req.result.createObjectStore(STORE);
  req.onerror=()=>reject(req.error);
  req.onblocked=()=>{blocked=true;reject(Error('Database upgrade blocked. Close other journal tabs.'))};
  req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>db.close();if(blocked)db.close();else resolve(db)};
 });
}
function transaction(db,mode,transform){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,mode),store=tx.objectStore(STORE);
  let result,error;
  tx.oncomplete=()=>resolve(result);
  tx.onabort=()=>reject(error||tx.error||Error('Local database transaction aborted.'));
  const read=store.get(KEY);
  read.onsuccess=()=>{try{const next=transform(read.result);result=next.state;if(next.write)store.put(result,KEY)}catch(e){error=e;tx.abort()}};
 });
}
export async function createLocalStore({factory=globalThis.indexedDB,storage=globalThis.localStorage,name=DATABASE,id=()=>crypto.randomUUID()}={}){
 if(!factory||!storage)throw Error('Local database is unavailable.');
 const db=await openDatabase(factory,name);
 let revision;
 try{
  const state=await transaction(db,'readwrite',existing=>existing?{state:existing}:{state:legacySnapshot(storage,id),write:true});
  revision=state.revision;
  for(const key of Object.values(legacyKeys))storage.removeItem(key);
 }catch(e){db.close();throw e}
 async function change(mutator){
  const state=await transaction(db,'readwrite',current=>{
   if(!current||current.revision!==revision)throw Error('Journal changed in another tab. Refresh before retrying.');
   return {state:{...mutator(current),revision:current.revision+1},write:true};
  });
  revision=state.revision;return state;
 }
 const put=(rows,row,key)=>[row,...rows.filter(r=>r[key]!==row[key])];
 return {
  async load(){const state=await transaction(db,'readonly',current=>{if(!current)throw Error('Local journal missing.');return {state:current}});revision=state.revision;return state},
  async backupSnapshot(){return transaction(db,'readonly',current=>{if(!current||current.revision!==revision)throw Error('Journal changed in another tab. Refresh before retrying.');return {state:current}})},
  replaceJournal:snapshot=>change(()=>({history:snapshot.history,custom:snapshot.custom,checkins:snapshot.checkins})),
  saveSession:row=>change(s=>({...s,history:put(s.history,row,'record_id')})),
  saveQuestion:row=>change(s=>({...s,custom:put(s.custom,row,'record_id')})),
  saveCheckin:row=>change(s=>({...s,checkins:put(s.checkins,row,'date')})),
  removeQuestion:id=>change(s=>({...s,custom:s.custom.filter(r=>r.record_id!==id)})),
  removeCheckin:date=>change(s=>({...s,checkins:s.checkins.filter(r=>r.date!==date)})),
  eraseCheckins:()=>change(s=>({...s,checkins:[]})),
  erase:()=>change(()=>empty()),
  close:()=>db.close()
 };
}

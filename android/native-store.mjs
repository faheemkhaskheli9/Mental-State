// Used exclusively by the Android build. No browser storage or network fallback.
export async function createLocalStore({bridge=globalThis.JournalNative}={}){
 if(!bridge||typeof bridge.load!=='function'||typeof bridge.replace!=='function')throw Error('Native journal storage is unavailable.');
 let revision=null;
 function decode(raw){
  const data=JSON.parse(raw);
  if(!data.ok)throw Error(data.error||'Native database operation failed.');
  const state=data.state;
  if(!state||!Number.isSafeInteger(state.revision)||!['history','custom','checkins'].every(k=>Array.isArray(state[k])))throw Error('Invalid native journal state.');
  return state;
 }
 async function load(){const state=decode(bridge.load());revision=state.revision;return state}
 async function change(mutator){
  const state=decode(bridge.load());
  if(state.revision!==revision)throw Error('Journal changed. Refresh before retrying.');
  const next=decode(bridge.replace(JSON.stringify(mutator(state)),String(revision)));
  revision=next.revision;return next;
 }
 const put=(rows,row,key)=>[row,...rows.filter(r=>r[key]!==row[key])];
 return {load,
  async backupSnapshot(){const state=decode(bridge.load());if(state.revision!==revision)throw Error('Journal changed. Refresh before retrying.');return state},
  replaceJournal:snapshot=>change(()=>({history:snapshot.history,custom:snapshot.custom,checkins:snapshot.checkins})),
  saveSession:row=>change(s=>({...s,history:put(s.history,row,'record_id')})),
  saveQuestion:row=>change(s=>({...s,custom:put(s.custom,row,'record_id')})),
  saveCheckin:row=>change(s=>({...s,checkins:put(s.checkins,row,'date')})),
  removeQuestion:id=>change(s=>({...s,custom:s.custom.filter(r=>r.record_id!==id)})),
  removeCheckin:date=>change(s=>({...s,checkins:s.checkins.filter(r=>r.date!==date)})),
  eraseCheckins:()=>change(s=>({...s,checkins:[]})),
  erase:()=>change(()=>({history:[],custom:[],checkins:[]})),
  close:()=>{}
 };
}

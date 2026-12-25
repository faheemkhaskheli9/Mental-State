// Used exclusively by the Android build. No browser storage or network fallback.
const KINDS=['history','custom','checkins'];
export async function createLocalStore({bridge=globalThis.JournalNative}={}){
 if(!bridge||!['load','replace','change'].every(name=>typeof bridge[name]==='function'))throw Error('Native journal storage is unavailable.');
 let revision=null;
 const changed=()=>Error('Journal changed. Refresh before retrying.');
 function result(raw){
  const data=JSON.parse(raw);
  if(!data.ok)throw Error(data.error||'Native database operation failed.');
  if(!Number.isSafeInteger(data.state?.revision))throw Error('Invalid native journal state.');
  return data.state;
 }
 // Returns the journal and, separately, the storage id of every row.
 function decode(raw){
  const {ids,...state}=result(raw);
  if(!KINDS.every(k=>Array.isArray(state[k])&&Array.isArray(ids?.[k])&&ids[k].length===state[k].length))throw Error('Invalid native journal state.');
  return {state,ids};
 }
 function current(){const now=decode(bridge.load());if(now.state.revision!==revision)throw changed();return now}
 async function load(){const {state}=decode(bridge.load());revision=state.revision;return state}
 async function replace(snapshot){
  current();
  const {state}=decode(bridge.replace(JSON.stringify(Object.fromEntries(KINDS.map(k=>[k,snapshot[k]]))),String(revision)));
  revision=state.revision;return state;
 }
 // Sends only the removed ids and the new row, so other records are not rewritten.
 async function change(kind,drop,row){
  const {state,ids}=current(),keep=[],remove=[];
  state[kind].forEach((r,i)=>drop(r)?remove.push(ids[kind][i]):keep.push(r));
  if(!remove.length&&!row)return state;
  const next=result(bridge.change(JSON.stringify({remove,add:row?[{kind,row}]:[]}),String(revision)));
  revision=next.revision;
  return {...state,[kind]:row?[row,...keep]:keep,revision};
 }
 return {load,
  async backupSnapshot(){return current().state},
  replaceJournal:replace,
  saveSession:row=>change('history',r=>r.record_id===row.record_id,row),
  saveQuestion:row=>change('custom',r=>r.record_id===row.record_id,row),
  saveCheckin:row=>change('checkins',r=>r.date===row.date,row),
  removeQuestion:id=>change('custom',r=>r.record_id===id),
  removeCheckin:date=>change('checkins',r=>r.date===date),
  eraseCheckins:()=>change('checkins',()=>true),
  erase:()=>replace({history:[],custom:[],checkins:[]}),
  close:()=>{}
 };
}

export const accountMode=search=>new URLSearchParams(search).get('mode')==='account';
export const csrfToken=cookie=>cookie.split(';').map(s=>s.trim()).find(s=>s.startsWith('csrftoken='))?.slice(10)||'';
export function createAccountStore(fetcher=globalThis.fetch,cookie=()=>document.cookie){
 let owner=null;
 async function request(path,method='GET',data){
  const headers={Accept:'application/json'};
  if(owner!==null)headers['X-Journal-Owner']=String(owner);
  if(method!=='GET'){headers['X-CSRFToken']=csrfToken(cookie());headers['Content-Type']='application/json'}
  const res=await fetcher('/api/v1/'+path,{method,headers,credentials:'same-origin',cache:'no-store',...(data===undefined?{}:{body:JSON.stringify(data)})});
  if([401,403,409].includes(res.status))throw Error('Account or session changed. Reopen account mode.');
  if(!res.ok)throw Error('Server request failed ('+res.status+'). Refresh before retrying.');
  return res.json();
 }
 async function list(name){let offset=0,rows=[];do{const page=await request(name+'/?limit=200&offset='+offset);if(!Array.isArray(page.items))throw Error('Invalid server response.');rows.push(...page.items);if(page.next_offset!==null&&(!Number.isInteger(page.next_offset)||page.next_offset<=offset))throw Error('Invalid pagination.');offset=page.next_offset}while(offset!==null);return rows}
 return {
  async connect(){const me=await request('me/');if(!Number.isInteger(me.owner_id))throw Error('Invalid account.');owner=me.owner_id;return me},
  async load(){if(owner===null)throw Error('Connect first.');const [sessions,questions,checkins]=await Promise.all(['sessions','questions','checkins'].map(list));return {history:sessions.map(r=>({...r,version:2})),custom:questions.map(r=>({...r,category:'Personal',options:r.kind==='choice'?r.options:undefined})),checkins}},
  saveSession:r=>request('sessions/','POST',r),saveQuestion:r=>request('questions/','POST',r),saveCheckin:r=>request('checkins/','POST',r),
  removeQuestion:id=>request('questions/'+encodeURIComponent(id)+'/','DELETE'),removeCheckin:date=>request('checkins/'+encodeURIComponent(date)+'/','DELETE'),erase:()=>request('data/','DELETE')
 };
}

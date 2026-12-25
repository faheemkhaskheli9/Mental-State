// Optional passphrase for the browser journal. Android has its own lock, and account mode has a login.
const $=id=>document.getElementById(id);
const clear=()=>{for(const id of ['unlockPass','lockPass','lockConfirm'])$(id).value=''};
export function setupLock({getStore,serverAction,refresh,hasSession}){
 const supported=()=>typeof getStore()?.setPassphrase==='function';
 function show(){
  const state=supported()?getStore().lockState():'none';
  $('unlockPanel').hidden=state!=='locked';$('lockPanel').hidden=!supported();
  $('lockSet').textContent=state==='unlocked'?'Change passphrase':'Set passphrase';
  $('lockNow').hidden=$('lockRemove').hidden=state!=='unlocked';
  clear();$('unlockStatus').textContent='';$('lockStatus').textContent='';
 }
 // Reports in the panel, because the page notice is far away from these buttons.
 async function act(work,message){
  if(hasSession()){$('lockStatus').textContent='Finish or cancel the current session first.';return}
  $('lockStatus').textContent='Working…';
  const ok=await serverAction(work),failure=$('notice').textContent;
  if(ok)show();$('lockStatus').textContent=ok?message:failure||'Try again in a moment.';
 }
 $('lockForm').onsubmit=async event=>{
  event.preventDefault();const passphrase=$('lockPass').value,confirmation=$('lockConfirm').value;clear();
  if(passphrase!==confirmation){$('lockStatus').textContent='Passphrases do not match.';return}
  await act(()=>getStore().setPassphrase(passphrase),'Passphrase set. You need it each time you open this page.');
 };
 $('lockRemove').onclick=()=>{if(confirm('Remove the passphrase? Anyone using this browser profile will be able to open the journal.'))return act(()=>getStore().setPassphrase(null),'Passphrase removed.')};
 $('lockNow').onclick=async()=>{if(hasSession()){$('lockStatus').textContent='Finish or cancel the current session first.';return}if(await serverAction(()=>getStore().lock()))await refresh()};
 let working=false;
 async function unlocking(work){
  if(working)return;working=true;$('unlockStatus').textContent='Working…';
  try{await work();await refresh()}catch(e){$('unlockStatus').textContent=e.message;$('unlockPass').focus()}finally{working=false}
 }
 $('unlockForm').onsubmit=event=>{event.preventDefault();const passphrase=$('unlockPass').value;$('unlockPass').value='';return unlocking(()=>getStore().unlock(passphrase))};
 $('unlockErase').onclick=()=>{if(confirm('Delete the locked journal? Every session, custom question and check-in in this browser is lost. Only a backup can bring them back.'))return unlocking(()=>getStore().eraseLocked())};
 return show;
}

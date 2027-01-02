const status=document.getElementById('pwaStatus');
const install=document.getElementById('installApp');
let prompt=null;
// iPhone and iPad browsers can delete site data after 7 days of use without a visit; Home Screen apps are exempt.
// Only those browsers define navigator.standalone. The tip is removed, not hidden, because tabs control its visibility.
const HINT_KEY='ms-install-tip',hint=document.getElementById('installTip');
let dismissed=false;try{dismissed=localStorage.getItem(HINT_KEY)==='off'}catch{}
document.getElementById('installTipClose').onclick=()=>{try{localStorage.setItem(HINT_KEY,'off')}catch{}hint.remove()};
if(navigator.standalone!==false||!navigator.maxTouchPoints||dismissed)hint.remove();
async function showStorage(){
 let kept;try{kept=await navigator.storage.persisted()}catch{return}
 document.getElementById('storageStatus').textContent=kept?'Protected: this browser will not delete your journal by itself when space runs low. Clearing site data still deletes it.':'Not protected yet: this browser may delete your journal when space runs low. The app asks it not to when you save something. Installing the app can help. Keep an encrypted backup.';
}
document.getElementById('tabs').addEventListener('click',showStorage);showStorage();
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();prompt=event;install.hidden=false});
window.addEventListener('appinstalled',()=>{prompt=null;install.hidden=true;status.textContent='App installed. Local data remains on this device.'});
install.onclick=async()=>{if(!prompt)return;const event=prompt;prompt=null;install.hidden=true;try{await event.prompt();await event.userChoice}catch{status.textContent='Use your browser menu to install the app.'}};
if('serviceWorker' in navigator&&window.isSecureContext){
 try{
  await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
  await navigator.serviceWorker.ready;
  status.textContent='Offline files are ready. Use the browser menu to install or add to your home screen. You can reopen this address without internet.';
 }catch{status.textContent='Offline setup failed. Check your connection and reload to retry.'}
}else status.textContent='Offline installation requires a supported browser on HTTPS or localhost.';

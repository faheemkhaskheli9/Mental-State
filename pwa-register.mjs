const status=document.getElementById('pwaStatus');
const install=document.getElementById('installApp');
let prompt=null;
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();prompt=event;install.hidden=false});
window.addEventListener('appinstalled',()=>{prompt=null;install.hidden=true;status.textContent='App installed. Local data remains on this device.'});
install.onclick=async()=>{if(!prompt)return;const event=prompt;prompt=null;install.hidden=true;try{await event.prompt();await event.userChoice}catch{status.textContent='Use your browser menu to install the app.'}};
if('serviceWorker' in navigator&&window.isSecureContext){
 try{
  await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
  await navigator.serviceWorker.ready;
  status.textContent='Offline files are ready. Use the browser menu to install or add to your home screen. You can reopen this address without the server.';
 }catch{status.textContent='Offline setup failed. Keep the local server running and reload to retry.'}
}else status.textContent='Offline installation requires a supported browser on HTTPS or localhost.';

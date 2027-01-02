import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const axe=await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'),'utf8');
const server=spawn('python',['scripts/serve_offline.py','8765','--directory','dist'],{stdio:'ignore'});
let browser;
// Served from a subfolder, as on GitHub Pages.
const url='http://127.0.0.1:8765/offline/';
try{
 for(let i=0;i<50;i++){try{if((await fetch(url)).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext();
 context.setDefaultTimeout(15000);
 const page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);
 await page.waitForFunction(()=>document.querySelector('#pwaStatus').textContent.includes('Offline files are ready'));
 await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
 await page.waitForSelector('#setup',{state:'visible'});
 // One tab at a time, and none of them wider than a small phone.
 const tab=name=>page.locator('#tabs button',{hasText:name}).click();
 const parts={Practice:'#setup','Check-in':'#wellness',Progress:'#dashboard',Questions:'#custom',Settings:'#backupPanel'};
 const fits=async name=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.table-wrap,#tabs')].every(e=>e.scrollWidth<=e.clientWidth)),name+' is too wide');
 // Automatic checks find only some accessibility problems, and cannot judge contrast on gradients.
 const accessible=async name=>{
  if(!await page.evaluate(()=>'axe' in window))await page.evaluate(axe);
  const found=await page.evaluate(async()=>(await globalThis.axe.run()).violations.map(v=>v.id+': '+v.nodes.map(n=>n.target.join(' ')).join(', ')));
  assert.deepEqual(found,[],name+' has accessibility problems');
 };
 const desktop=page.viewportSize();
 await page.setViewportSize({width:360,height:740});
 for(const name in parts){
  await tab(name);
  assert.equal(await page.locator('#tabs [aria-current=page]').textContent(),name);
  for(const [other,id] of Object.entries(parts))assert.equal(await page.locator(id).isVisible(),other===name,name+' '+id);
  assert.equal(await page.locator('#pwaStatus').isVisible(),name==='Settings');
  await fits(name);
  await accessible(name);
 }
 await page.setViewportSize(desktop);
 await tab('Practice');
 await page.locator('#category').selectOption('Arithmetic');
 await page.locator('#count').fill('1');
 await page.locator('#start').click();
 assert.equal(await page.locator('#tabs').isVisible(),false);
 const prompt=await page.locator('#prompt').textContent();
 const [,a,sign,b]=prompt.match(/^(\d+) ([+−]) (\d+)$/);
 // Keyboard only: the answer has focus, Enter submits and focus moves to the summary.
 const focused=()=>page.evaluate(()=>document.activeElement.id||document.activeElement.name);
 assert.equal(await focused(),'answer');
 await accessible('Question');
 await page.keyboard.type(String(sign==='+'?Number(a)+Number(b):a-b));
 await page.keyboard.press('Enter');
 await page.waitForSelector('#result',{state:'visible'});
 assert.equal(await focused(),'summary');
 assert.equal(await page.locator('#tabs').isVisible(),true);
 assert.match(await page.locator('#summary').textContent(),/1 \/ 1 correct/);
 assert.match(await page.locator('#details').textContent(),/Expected answer:/);
 assert.match(await page.locator('#details').textContent(),/Your answer:/);
 await accessible('Results');
 await page.locator('#dismissReview').click();
 assert.equal(await focused(),'start');
 assert.equal(await page.locator('#details li').count(),0);
 const cachesBefore=await page.evaluate(async()=>{const keys=await caches.keys();return (await Promise.all(keys.map(async k=>(await (await caches.open(k)).keys()).map(r=>r.url)))).flat()});
 assert.ok(cachesBefore.some(u=>u.endsWith('/index.html')));
 assert.ok(cachesBefore.every(u=>!u.includes('/api/')&&!u.includes('/accounts/')&&!u.endsWith('/sync.mjs')));
 await context.setOffline(true);
 await page.reload();
 await page.waitForSelector('#setup',{state:'visible'});
 assert.match(await page.locator('#history').textContent(),/1\/1 scored correctly/);
 // In-page fragments must not bypass the offline cache.
 await tab('Settings');
 await page.locator('a[href="./privacy.html"]').click();
 await page.waitForURL(url+'privacy.html');
 assert.equal(await page.locator('h1').textContent(),'Privacy policy');
 await page.setViewportSize({width:360,height:740});
 await fits('Privacy');
 await accessible('Privacy');
 await page.setViewportSize(desktop);
 await page.locator('a[href="./"]').click();
 await page.waitForSelector('#setup',{state:'visible'});
 await page.goto(url+'#journal');
 await page.reload();
 await page.waitForSelector('#setup',{state:'visible'});
 await tab('Questions');
 await page.locator('#customPrompt').fill('Capital of Pakistan?');
 await page.locator('#kind').selectOption('choice');
 await page.locator('#options').fill('Islamabad\nKarachi');
 await page.locator('#expected').fill('Islamabad');
 await page.locator('#aliases').fill('Islamabad city');
 await page.locator('#custom button').click();
 await page.waitForFunction(()=>document.querySelector('#customList').textContent.includes('Capital of Pakistan?'));
 await page.reload();
 await page.waitForSelector('#setup',{state:'visible'});
 await page.locator('#category').selectOption('Personal');
 await page.locator('#answerFormat').selectOption('written');
 await page.locator('#count').fill('1');
 await page.locator('#start').click();
 assert.equal(await page.locator('input[name=answer]').count(),0);
 await page.locator('#answer').fill('ISLAMABAD CITY');
 await page.locator('#submit').click();
 await page.waitForSelector('#result',{state:'visible'});
 assert.match(await page.locator('#summary').textContent(),/1 \/ 1 correct/);
 await page.reload();
 await page.waitForSelector('#setup',{state:'visible'});
 assert.equal(await page.locator('#details li').count(),0);
 await tab('Progress');
 await page.locator('#dashFormat').selectOption('written');
 assert.match(await page.locator('#history').textContent(),/Written recall/);
 assert.equal(await page.locator('#history li').count(),1);
 await tab('Check-in');
 await page.locator('#wellnessDate').fill(new Date().toISOString().slice(0,10));
 await page.locator('#sleep').fill('7');
 await page.keyboard.press('Enter');
 await page.waitForFunction(()=>document.querySelector('#wellnessStatus').textContent.includes('saved'));
 assert.equal(await focused(),'sleep');
 // On a phone every value and both buttons of a daily entry are on screen.
 await page.setViewportSize({width:360,height:740});
 await fits('Daily entries');
 for(const label of ['Edit','Delete']){const box=await page.locator('#wellnessRows button',{hasText:label}).boundingBox();assert.ok(box.x>=0&&box.x+box.width<=360,label+' is cut off')}
 assert.equal(await page.locator('#wellnessRows').getByRole('cell').count(),6);
 await page.setViewportSize(desktop);
 await page.reload();
 await page.waitForSelector('#setup',{state:'visible'});
 assert.match(await page.locator('#wellnessRows').textContent(),/7/);
 // Choice questions: focus moves to each new question, and a held Enter key answers only one.
 await page.locator('#category').selectOption('Logic');
 await page.locator('#answerFormat').selectOption('standard');
 await page.locator('#count').fill('2');
 await page.locator('#start').click();
 assert.equal(await focused(),'answer');
 await page.keyboard.press('Space');
 await page.keyboard.down('Enter');await page.keyboard.down('Enter');await page.keyboard.down('Enter');await page.keyboard.up('Enter');
 assert.match(await page.locator('#progress').textContent(),/Question 2 of 2/);
 assert.equal(await focused(),'answer');
 await page.locator('#cancel').click();
 assert.equal(await focused(),'start');
 // Confirm fixed-bank rotation survives an offline reload and ignores answer format.
 async function collectLogic(format){
  await page.locator('#category').selectOption('Logic');
  await page.locator('#difficulty').selectOption('easy');
  await page.locator('#answerFormat').selectOption(format);
  await page.locator('#count').fill('5');
  await page.locator('#start').click();
  const prompts=[];
  for(let i=0;i<5;i++){prompts.push(await page.locator('#prompt').textContent());await page.locator('#skip').click()}
  await page.waitForSelector('#result',{state:'visible'});
  return prompts;
 }
 const firstLogic=await collectLogic('standard');
 await page.reload();
 await page.waitForSelector('#setup',{state:'visible'});
 const secondLogic=await collectLogic('written');
 assert.equal(new Set([...firstLogic,...secondLogic]).size,10);
 // Skipping everything earns nothing, and sound stays off until chosen, then is remembered.
 assert.match(await page.locator('#resultHero').textContent(),/\+0 XP/);
 assert.equal(await page.locator('#hudWeek').textContent(),'1 / 3 days');
 assert.equal(await page.locator('#soundToggle').textContent(),'Sound: Off');
 await page.locator('#soundToggle').click();
 await page.reload();
 await page.waitForSelector('#setup',{state:'visible'});
 assert.equal(await page.locator('#soundToggle').getAttribute('aria-pressed'),'true');
 // Backup, erase and restore entirely offline.
 const lastBackup=()=>page.locator('#backupLast').textContent();
 assert.match(await lastBackup(),/No backup saved/);
 await tab('Settings');
 const pass='offline integration backup passphrase';
 await page.locator('#backupPass').fill(pass);
 await page.locator('#backupConfirm').fill(pass);
 await page.locator('#backupExport').click();
 await page.waitForFunction(()=>document.querySelector('#backupStatus').textContent.includes('Encrypted backup created'));
 const backup=await page.locator('#backupText').inputValue();
 assert.equal(JSON.parse(backup).format,'mental-state-backup-v1');
 assert.ok(!backup.includes('Capital of Pakistan'));
 // Creating a backup is not saving it.
 assert.match(await lastBackup(),/No backup saved/);
 const [file]=await Promise.all([page.waitForEvent('download'),page.locator('#backupDownload').click()]);
 assert.equal(await readFile(await file.path(),'utf8'),backup);
 assert.match(await lastBackup(),/Last backup: today/);
 await tab('Progress');
 page.once('dialog',d=>d.accept());
 await page.locator('#erase').click();
 await page.waitForFunction(()=>document.querySelector('#history li')===null&&document.querySelector('#customList li')===null);
 assert.match(await lastBackup(),/No backup saved/);
 await tab('Settings');
 await page.locator('#backupText').fill(backup);
 await page.locator('#backupPass').fill('wrong offline passphrase');
 await page.locator('#backupRestore').click();
 await page.waitForFunction(()=>document.querySelector('#backupStatus').textContent.includes('could not be opened'));
 assert.equal(await page.locator('#history li').count(),0);
 await page.locator('#backupPass').fill(pass);
 let restoreQuestion='';
 page.once('dialog',d=>{restoreQuestion=d.message();return d.accept()});
 await page.locator('#backupRestore').click();
 await page.waitForFunction(()=>document.querySelector('#backupStatus').textContent.includes('backup restored'));
 assert.match(restoreQuestion,/with this backup\? \d+ sessions?, \d+ questions?, \d+ check-ins?\. Existing/);
 assert.doesNotMatch(restoreQuestion,/\b1 (sessions|questions|check-ins)/);
 await page.reload();
 await page.waitForSelector('#setup',{state:'visible'});
 assert.match(await lastBackup(),/Last backup: today/);
 assert.equal(await page.locator('#backupNudge').isVisible(),false);
 await tab('Progress');
 await page.locator('#dashFormat').selectOption('');
 assert.equal(await page.locator('#history li').count(),4);
 assert.match(await page.locator('#customList').textContent(),/Capital of Pakistan/);
 assert.match(await page.locator('#wellnessRows').textContent(),/7/);
 // Stored records are ciphertext, and a passphrase keeps them closed after a reload.
 const stored=()=>page.evaluate(()=>new Promise((resolve,reject)=>{const open=indexedDB.open('mental-state-local');open.onerror=()=>reject(open.error);open.onsuccess=()=>{const db=open.result,tx=db.transaction(['records','keys']),records=tx.objectStore('records').getAll(),keys=tx.objectStore('keys').count();tx.oncomplete=()=>{db.close();resolve({keys:keys.result,records:records.result.map(r=>new TextDecoder('latin1').decode(r.data))})}}}));
 const plain=await stored();
 assert.equal(plain.keys,1);assert.equal(plain.records.length,6);
 assert.ok(plain.records.every(r=>!r.includes('record_id')&&!r.includes('Pakistan')));
 const lock='offline journal passphrase';
 await tab('Settings');
 await page.locator('#lockPass').fill(lock);
 await page.locator('#lockConfirm').fill(lock);
 await page.locator('#lockSet').click();
 await page.waitForFunction(()=>document.querySelector('#lockStatus').textContent.includes('Passphrase set'));
 assert.equal((await stored()).keys,0);
 await page.reload();
 await page.waitForSelector('#unlockPanel',{state:'visible'});
 assert.equal(await page.locator('#journalContent').isVisible(),false);
 assert.equal(await page.locator('#tabs').isVisible(),false);
 assert.equal(await page.locator('#history li').count(),0);
 await page.locator('#unlockPass').fill('wrong journal passphrase');
 await page.keyboard.press('Enter');
 await page.waitForFunction(()=>document.querySelector('#unlockStatus').textContent.includes('Wrong passphrase'));
 await page.locator('#unlockPass').fill(lock);
 await page.keyboard.press('Enter');
 await page.waitForSelector('#setup',{state:'visible'});
 assert.equal(await page.locator('#history li').count(),4);
 await tab('Settings');
 await page.locator('#lockNow').click();
 await page.waitForSelector('#unlockPanel',{state:'visible'});
 assert.equal(await page.locator('#history li').count(),0);
 page.once('dialog',d=>d.accept());
 await page.locator('#unlockErase').click();
 await page.waitForSelector('#setup',{state:'visible'});
 assert.equal((await stored()).records.length,0);
 // The install tip is for iPhone and iPad browsers only, stays out of sessions and stays closed once dismissed.
 assert.equal(await page.locator('#installTip').count(),0);
 const phone=await browser.newContext({hasTouch:true,viewport:{width:390,height:740}});
 phone.setDefaultTimeout(15000);
 await phone.addInitScript(()=>{let kept=false;Object.defineProperty(navigator,'standalone',{value:false});navigator.storage.persist=async()=>kept=true;navigator.storage.persisted=async()=>kept});
 const ios=await phone.newPage();ios.on('pageerror',e=>errors.push(e.message));
 await ios.goto(url);
 await ios.waitForSelector('#installTip',{state:'visible'});
 const iosTab=name=>ios.locator('#tabs button',{hasText:name}).click();
 await iosTab('Settings');
 assert.equal(await ios.locator('#installTip').isVisible(),false);
 await ios.waitForFunction(()=>document.querySelector('#storageStatus').textContent.startsWith('Not protected yet'));
 await iosTab('Practice');
 await ios.locator('#count').fill('1');
 await ios.locator('#start').click();
 assert.equal(await ios.locator('#installTip').isVisible(),false);
 await ios.locator('#skip').click();
 await ios.waitForSelector('#result',{state:'visible'});
 // Saving the session asked the browser to keep the journal.
 await iosTab('Settings');
 await ios.waitForFunction(()=>document.querySelector('#storageStatus').textContent.startsWith('Protected'));
 await iosTab('Practice');
 await ios.locator('#installTipClose').click();
 await ios.reload();
 await ios.waitForSelector('#setup',{state:'visible'});
 assert.equal(await ios.locator('#installTip').count(),0);
 // Generated puzzles can be answered and explain themselves, and a long one fits a small phone.
 await ios.setViewportSize({width:360,height:740});
 await ios.locator('#category').selectOption('Deduction');
 await ios.locator('#difficulty').selectOption('expert');
 await ios.locator('#count').fill('3');
 await ios.locator('#start').click();
 for(let i=0;i<3;i++){assert.ok(await ios.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await ios.locator('input[name=answer]').first().check();await ios.locator('#submit').click()}
 await ios.waitForSelector('#result',{state:'visible'});
 assert.equal(await ios.locator('#details li').count(),3);
 assert.match(await ios.locator('#details li').first().textContent(),/From tallest to shortest|contradict each other/);
 // The Android page, with a stand-in for its database: Medical cannot be started, but old results stay visible.
 const android=await browser.newContext({viewport:{width:360,height:740}});
 android.setDefaultTimeout(15000);
 await android.addInitScript(()=>{
  const row={record_id:'old',version:2,date:'2026-12-09',category:'Medical',difficulty:'easy',total:5,scored:5,correct:4,skipped:0,seconds:30};
  const repeated=[5,5,4,3,2,2].map((correct,i)=>({...row,record_id:'repeated'+i,category:'Programming',difficulty:'expert',answer_format:'written',correct,seconds:200+i*100}));
  const history=[...repeated,row],state=JSON.stringify({ok:true,state:{revision:1,history,custom:[],checkins:[],ids:{history:history.map((_,i)=>i+1),custom:[],checkins:[]}}});
  const none=()=>'';
  globalThis.JournalNative={load:()=>state,replace:none,change:none,lastBackup:none,markBackup:none,saveBackup:none,openBackup:none,takeBackup:none,practice:open=>{globalThis.practising=open}};
 });
 const app=await android.newPage();app.on('pageerror',e=>errors.push(e.message));
 await app.goto(url.replace('/offline/','/android/'));
 await app.waitForSelector('#setup',{state:'visible'});
 const choices=id=>app.locator(id+' option').allTextContents();
 assert.ok(!(await choices('#category')).includes('Medical'));
 assert.ok((await choices('#category')).includes('Programming'));
 assert.ok((await choices('#dashCategory')).includes('Medical'));
 assert.match(await app.locator('#history').textContent(),/Medical \/ easy .* 4\/5 scored correctly/);
 assert.ok((await page.locator('#category option').allTextContents()).includes('Medical'));
 // Six comparable sessions fill the first-and-latest table, which fits a small phone and ignores the period.
 await app.locator('#tabs button',{hasText:'Progress'}).click();
 await app.locator('#range').selectOption('week');
 assert.deepEqual(await app.locator('#changeRows td').allTextContents(),['Programming, expert, 5 tasks, written recall','6','40% · 120.0\u00a0s','100% · 60.0\u00a0s']);
 assert.equal(await app.locator('#changeEmpty').isVisible(),false);
 assert.ok(await app.locator('#changeTable').evaluate(e=>e.scrollWidth<=e.clientWidth),'First and latest sessions is too wide');
 await app.evaluate(axe);
 assert.deepEqual(await app.evaluate(async()=>(await globalThis.axe.run('#dashboard')).violations.map(v=>v.id)),[]);
 await app.locator('#dashDifficulty').selectOption('easy');
 assert.equal(await app.locator('#changeTable').isVisible(),false);
 assert.equal(await app.locator('#changeEmpty').isVisible(),true);
 await app.locator('#tabs button',{hasText:'Practice'}).click();
 // Folding and unfolding a phone keeps the session, the typed answer and the focus, and nothing is wider than the screen.
 await app.locator('#category').selectOption('Arithmetic');
 await app.locator('#start').click();
 assert.equal(await app.evaluate(()=>globalThis.practising),true,'Android is told that a question is open');
 await app.locator('#answer').fill('12');
 for(const [width,height] of [[420,672],[702,702],[896,672],[448,300],[420,672]]){
  await app.setViewportSize({width,height});
  assert.ok(await app.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+'x'+height+' is too wide');
  assert.equal(await app.locator('#answer').inputValue(),'12');
  assert.equal(await app.evaluate(()=>document.activeElement.id),'answer');
  assert.match(await app.locator('#progress').textContent(),/Question 1 of/);
 }
 await app.locator('#cancel').click();
 assert.equal(await app.evaluate(()=>globalThis.practising),false,'Android is told that the session ended');
 assert.deepEqual(errors,[]);
 console.log('Tabs, phone layout, offline reload, scoring, persistent history, wellness, keyboard use and journal lock passed');
}finally{await browser?.close();server.kill()}

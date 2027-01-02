import {encryptBackup,decryptBackup,backupFile,backupReminder,MAX_BACKUP_TEXT} from './backup.mjs';
import {resolveMode} from './mode.mjs';
import {createLocalStore} from './local-store.mjs';
import {setupWellness,clearWellness,checkinCount} from './wellness-ui.mjs';
import {setupLock} from './lock-ui.mjs';
import {localDay} from './dashboard.mjs';
import {setupDashboard,renderDashboard} from './dashboard-ui.mjs';
import {reactionOutcome,reactionStats} from './visual.mjs';
import {baseline,recommend,XP_MULTIPLIER,sessionXp,practiceDays} from './progress.mjs';
import {categories,questions,grade,summarize,shuffle,convertChoices,convertibleCategories,fixedBankSize,validateAliases,validChoices,reviewItem,recentBankUsage,taskVersion,plural} from './engine.mjs';
const $=id=>document.getElementById(id);
const accountEnabled=document.documentElement.dataset.accountEnabled==='true';
const cloud=resolveMode(location.search,accountEnabled)==='account';
const native=typeof globalThis.JournalNative!=='undefined';
// Android keeps the screen on while a question is open, so that folding the phone does not end the session.
const practising=open=>{if(native)globalThis.JournalNative.practice(open)};
$('accountLinks').hidden=!accountEnabled;
$('backupPanel').hidden=cloud;
let store=cloud?(await import('./sync.mjs')).createAccountStore():null;
let custom=[],history=[],session=null,timer,clockTimer,busy=false,ready=false;

// Synthesized Web Audio sound effects (zero external assets, fully offline).
const SOUND_KEY='ms-sound';
// Storage can be blocked, and the Android app has none: sound then starts off each time.
let soundOn=false,audioCtx=null;try{soundOn=localStorage.getItem(SOUND_KEY)==='on'}catch{}
function tone(freq,dur,type='sine',vol=0.06,delay=0){
 if(!soundOn)return;
 try{
  const Ctx=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!Ctx)return;
  if(!audioCtx)audioCtx=new Ctx();
  if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
  const t=audioCtx.currentTime+delay,osc=audioCtx.createOscillator(),gain=audioCtx.createGain();
  osc.type=type;osc.frequency.setValueAtTime(freq,t);
  gain.gain.setValueAtTime(0.0001,t);
  gain.gain.exponentialRampToValueAtTime(vol,t+0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  osc.connect(gain);gain.connect(audioCtx.destination);
  osc.start(t);osc.stop(t+dur+0.02);
 }catch{}
}
const sfx={
 start(){tone(440,0.08,'triangle',0.06,0);tone(660,0.12,'triangle',0.06,0.07)},
 correct(combo=1){const base=520+Math.min(combo,8)*45;tone(base,0.09,'triangle',0.065,0);tone(base*1.25,0.13,'sine',0.065,0.06)},
 wrong(){tone(240,0.14,'sawtooth',0.04,0);tone(185,0.16,'sawtooth',0.035,0.09)},
 finish(pct){if(pct>=70){tone(523,0.1,'triangle',0.07,0);tone(659,0.1,'triangle',0.07,0.08);tone(784,0.18,'triangle',0.075,0.16)}else{tone(392,0.12,'sine',0.05,0);tone(440,0.16,'sine',0.05,0.1)}}
};
function showSound(){$('soundToggle').textContent=soundOn?'Sound: On':'Sound: Off';$('soundToggle').setAttribute('aria-pressed',String(soundOn))}
$('soundToggle').onclick=()=>{soundOn=!soundOn;try{localStorage.setItem(SOUND_KEY,soundOn?'on':'off')}catch{}showSound();if(soundOn)sfx.start()};showSound();

const CATEGORY_META={
 Arithmetic:{icon:'⚡',desc:'Rapid-fire mental calculation drills.'},
 Logic:{icon:'🧩',desc:'Deductive reasoning & truth puzzles.'},
 Pattern:{icon:'🔷',desc:'Spot the hidden sequence rule.'},
 Deduction:{icon:'🔎',desc:'Work out who, from clues and claims.'},
 Memory:{icon:'🧠',desc:'Flash-recall digit memory bursts.'},
 Attention:{icon:'🎯',desc:'High-focus symbol scanning under pressure.'},
 AI:{icon:'🤖',desc:'Machine learning & AI concept recall.'},
 Programming:{icon:'💻',desc:'Code logic & computer science drills.'},
 Medical:{icon:'🩺',desc:'Educational biomedical knowledge recall.'},
 Visual:{icon:'👁️',desc:'Find the odd shape in an expanding grid.'},
 Spatial:{icon:'🧭',desc:'Mental compass & arrow rotation challenges.'},
 Reaction:{icon:'⏱️',desc:'Wait for the signal and strike fast.'},
 Personal:{icon:'✨',desc:'Your custom questions & reflections.'}
};
const RANKS=[[13,'Grand Strategist'],[9,'Synapse Master'],[6,'Mind Architect'],[4,'Logic Ranger'],[2,'Pattern Seeker'],[1,'Novice Spark']];
function updateHud(){
 if(!$('playerHud'))return;
 const totalXp=history.reduce((sum,h)=>sum+sessionXp(h),0);
 const level=Math.floor(totalXp/100)+1,inLevel=totalXp%100;
 const rank=RANKS.find(([min])=>level>=min)[1];
 $('hudLevel').textContent='LVL '+level;
 $('hudRank').textContent=rank;
 $('hudXpText').textContent=inLevel+' / 100 XP';
 $('hudXpFill').style.width=inLevel+'%';
 $('hudWeek').textContent=practiceDays(history)+' / 3 days';
 $('hudSessions').textContent=String(history.length);
}
function updateMissionPreview(){
 if(!$('missionPreview'))return;
 const cat=$('category').value,diff=$('difficulty').value,cnt=Math.max(1,Math.min(fixedBankSize(cat,diff)??20,Number($('count').value)||1));
 const meta=CATEGORY_META[cat]||{icon:'🎮',desc:'Cognitive practice challenge.'};
 $('missionIcon').textContent=meta.icon;
 $('missionName').textContent=cat;
 $('missionDesc').textContent=meta.desc;
 const maxXp=Math.round((cnt*10+25)*XP_MULTIPLIER[diff]);
 $('missionXp').textContent='+'+maxXp+' XP max';
 for(const b of $('diffPills').children){const on=b.dataset.diff===diff;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
}
if($('diffPills'))for(const b of $('diffPills').children)b.onclick=()=>{$('difficulty').value=b.dataset.diff;updateSuggestion()};

// Making the content inert drops keyboard focus, so it is put back afterwards.
async function serverAction(fn){if(!ready||busy)return false;const focused=document.activeElement;busy=true;$('journalContent').inert=true;try{await fn();return true}catch(e){$('notice').textContent=e.message;return false}finally{busy=false;$('journalContent').inert=!ready;if(document.activeElement===document.body)focused?.focus({preventScroll:true})}}
function setReady(value){ready=value;$('journalContent').inert=!value;$('journalContent').hidden=!value}
// Each section belongs to one tab. When the journal cannot open, everything outside it stays visible.
let view='practice';
function showView(next=view){view=next;for(const e of document.querySelectorAll('[data-view]'))e.hidden=ready&&e.dataset.view!==view;$('tabs').hidden=!ready;for(const b of $('tabs').children){if(b.dataset.tab===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}}
for(const b of $('tabs').children)b.onclick=()=>{$('notice').textContent='';showView(b.dataset.tab);scrollTo(0,0)};
function openBackup(){showView('settings');$('backupPanel').scrollIntoView();$('backupPass').focus()}
function node(tag,text){let e=document.createElement(tag);e.textContent=text;return e}
function updateSuggestion(){const category=$('category').value,difficulty=$('difficulty').value;$('answerFormat').disabled=!convertibleCategories.includes(category);if($('answerFormat').disabled)$('answerFormat').value='standard';let count=Number($('count').value);const size=fixedBankSize(category,difficulty);if(size!==null)count=Math.min(count,size);const r=recommend(history,category,difficulty,count,$('answerFormat').value);if(category==='Reaction')r.reason='Choose difficulty manually. Timing depends on your device and input method.';$('suggestion').textContent=r.reason;$('applyDifficulty').hidden=r.difficulty===difficulty;$('applyDifficulty').onclick=()=>{$('difficulty').value=r.difficulty;updateSuggestion()};updateMissionPreview()}
for(const id of ['category','difficulty','count','answerFormat'])$(id).addEventListener('input',updateSuggestion);
function render(){updateHud();updateSuggestion();showReminder();const filtered=renderDashboard(history); $('customList').replaceChildren(...custom.map((q,i)=>{let li=node('li',q.prompt+' ('+q.difficulty+')');let b=node('button','Remove');b.className='secondary';b.setAttribute('aria-label','Remove '+q.prompt);b.onclick=async()=>{if(!await serverAction(()=>store.removeQuestion(q.record_id)))return;custom=custom.filter(x=>x.record_id!==q.record_id);render()};li.append(b);return li}));$('history').replaceChildren(...filtered.slice(0,100).map(h=>node('li',h.date+' · '+h.category+((h.task_version??1)<taskVersion(h.category)?' (older task type)':'')+' / '+h.difficulty+' · '+((h.answer_format??'standard')==='written'?'Written recall':'Standard format')+' · '+h.correct+'/'+h.scored+' scored correctly · '+Math.round(h.seconds)+' s'+(h.reaction?' · median '+(h.reaction.medianMs===null?'N/A':Math.round(h.reaction.medianMs)+' ms'):''))))}
// The Medical questions wait for a qualified review before Google Play (#4). Only the picker leaves them out, so old results and backups still open.
for(const c of categories){if(native&&c==='Medical')continue;let o=node('option',c);$('category').append(o)}
$('custom').onsubmit=async e=>{e.preventDefault();let prompt=$('customPrompt').value.trim(),kind=$('kind').value,answer=$('expected').value.trim(),options=$('options').value.split('\n').map(x=>x.trim()).filter(Boolean);if(!prompt||(kind!=='reflection'&&!answer)||(kind==='choice'&&!validChoices(options,answer))){$('notice').textContent='Provide a question and valid expected answer. Choices need 2–20 options that differ by more than letter case.';return}let aliases;try{aliases=validateAliases($('aliases').value.split('\n').map(x=>x.trim()).filter(Boolean),answer,kind==='choice'?options:[],kind)}catch(e){$('notice').textContent=e.message;return}const question={category:'Personal',difficulty:$('customDifficulty').value,prompt,kind,answer:kind==='reflection'?null:answer,options:kind==='choice'?options:undefined,aliases};question.record_id=crypto.randomUUID();if(!await serverAction(()=>store.saveQuestion(question)))return;custom.unshift(question);render();e.target.reset();$('notice').textContent='Question added.'};
$('start').onclick=()=>{try{let category=$('category').value,difficulty=$('difficulty').value,items=questions(category,difficulty,Number($('count').value),custom,Math.random,cloud?new Map():recentBankUsage(history,category,difficulty));if(!items.length)throw Error('Add matching custom questions in the Questions tab first.');$('notice').textContent=items.length<Number($('count').value)?'Only '+plural(items.length,'matching question')+(items.length===1?' is':' are')+' available.':'';const answer_format=convertibleCategories.includes(category)?$('answerFormat').value:'standard';if(answer_format==='written')items=convertChoices(items);session={category,difficulty,answer_format,items,rows:[],i:0,combo:0,bestCombo:0};$('setup').hidden=true;if($('playerHud'))$('playerHud').hidden=true;clearReview();$('play').hidden=false;$('tabs').hidden=true;$('playFeedback').textContent='';$('playFeedback').className='';sfx.start();show()}catch(e){$('notice').textContent=e.message}};

function startClock(mode='active'){
 clearInterval(clockTimer);
 if(!$('playTimer'))return;
 if(mode==='wait'){$('playTimer').textContent='WAIT…';return}
 if(mode==='mem'){$('playTimer').textContent='MEM 3s';return}
 $('playTimer').textContent='0.0s';
 clockTimer=setInterval(()=>{if(!session||session.started===null)return;$('playTimer').textContent=((performance.now()-session.started)/1000).toFixed(1)+'s'},100);
}
function showFeedback(row){
 if(!$('playFeedback'))return;
 const el=$('playFeedback');
 el.className='';
 if(row.skipped){el.textContent='↷ Skipped';el.className='fb-skip';sfx.wrong()}
 else if(row.early){el.textContent='⚠ Too early — wait for GO!';el.className='fb-bad';sfx.wrong()}
 else if(row.correct===null){el.textContent='✓ Done (not saved)';el.className='fb-ok'}
 else if(row.correct){el.textContent=(session.combo>=2?'🔥 '+session.combo+'x Combo!':'✓ Correct!')+' +'+10*XP_MULTIPLIER[session.difficulty]+' XP';el.className='fb-ok';sfx.correct(session.combo)}
 else{el.textContent='✕ Not quite — next up!';el.className='fb-bad';sfx.wrong()}
}
function renderResultHero(s,record,bestCombo,saved){
 const box=$('resultHero');
 if(!box)return;
 box.replaceChildren();
 const pct=s.scored>0?Math.round((s.correct/s.scored)*100):null;
 const gradeLetter=pct===null?'★':pct===100?'S':pct>=85?'A':pct>=70?'B':pct>=50?'C':'D';
 const ringColor=pct===null?'#a78bfa':pct>=85?'#34d399':pct>=60?'#22d3ee':'#fbbf24';
 const circ=2*Math.PI*36,offset=pct===null?0:circ*(1-pct/100);
 const svgNS='http://www.w3.org/2000/svg';
 const wrap=document.createElement('div');wrap.className='score-ring-wrap';
 const svg=document.createElementNS(svgNS,'svg');svg.setAttribute('viewBox','0 0 88 88');svg.setAttribute('aria-hidden','true');
 const bg=document.createElementNS(svgNS,'circle');bg.setAttribute('cx','44');bg.setAttribute('cy','44');bg.setAttribute('r','36');bg.setAttribute('fill','none');bg.setAttribute('stroke','rgba(148,163,184,0.2)');bg.setAttribute('stroke-width','8');
 const fg=document.createElementNS(svgNS,'circle');fg.setAttribute('cx','44');fg.setAttribute('cy','44');fg.setAttribute('r','36');fg.setAttribute('fill','none');fg.setAttribute('stroke',ringColor);fg.setAttribute('stroke-width','8');fg.setAttribute('stroke-linecap','round');fg.setAttribute('stroke-dasharray',circ.toFixed(1));fg.setAttribute('stroke-dashoffset',offset.toFixed(1));
 svg.append(bg,fg);
 const lbl=node('div',pct===null?'★':pct+'%');lbl.className='score-ring-label';
 wrap.append(svg,lbl);
 const badges=document.createElement('div');badges.className='result-badges';
 const gPill=node('span','Rank '+gradeLetter);gPill.className='reward-pill grade-s';badges.append(gPill);
 if(saved){const xPill=node('span','+'+sessionXp(record)+' XP');xPill.className='reward-pill xp';badges.append(xPill)}
 if(bestCombo>=2){const cPill=node('span','🔥 Best Combo '+bestCombo+'x');cPill.className='reward-pill combo';badges.append(cPill)}
 const tPill=node('span','⏱ '+Math.round(s.seconds)+'s');tPill.className='reward-pill';badges.append(tPill);
 box.append(wrap,badges);
 box.hidden=false;
 sfx.finish(pct??100);
}

function show(){
 clearTimeout(timer);clearInterval(clockTimer);practising(true);
 let q=session.items[session.i];
 $('progress').textContent='Question '+(session.i+1)+' of '+session.items.length;
 if($('playProgressBar'))$('playProgressBar').style.width=Math.round((session.i/session.items.length)*100)+'%';
 if($('playCombo')){$('playCombo').hidden=session.combo<2;$('playCombo').textContent='🔥 '+session.combo+'x'}
 if($('memBarWrap')){$('memBarWrap').hidden=true;$('memBarFill').classList.remove('draining')}
 $('answers').replaceChildren();$('answers').className='';$('answers').setAttribute('role','group');$('stimulus').replaceChildren();$('prompt').textContent=q.prompt;$('submit').disabled=false;session.started=performance.now();
 if(q.kind==='reaction'){reaction(q);return}
 if(q.kind==='grid'){startClock('active');grid(q);return}
 if(q.arrow){const arrow=node('div',q.arrow);arrow.className='arrow';arrow.setAttribute('role','img');arrow.setAttribute('aria-label',q.arrowLabel+' arrow');$('stimulus').append(arrow)}
 if(q.stimulus){
  $('prompt').textContent='Memorize: '+q.stimulus;$('submit').disabled=true;$('prompt').focus();startClock('mem');
  if($('memBarWrap')){$('memBarWrap').hidden=false;void $('memBarFill').offsetWidth;$('memBarFill').classList.add('draining')}
  timer=setTimeout(()=>{if(session){if($('memBarWrap'))$('memBarWrap').hidden=true;$('prompt').textContent=q.prompt;$('submit').disabled=false;input(q);session.started=performance.now();startClock('active')}},3000);
 }else{startClock('active');input(q)}
}
function grid(q){
 $('submit').disabled=true;$('answers').className='challenge-grid';$('answers').style.gridTemplateColumns='repeat('+q.size+', minmax(0,1fr))';
 q.cells.forEach((shape,i)=>{const b=node('button',shape);b.setAttribute('aria-label','Row '+(Math.floor(i/q.size)+1)+', column '+(i%q.size+1)+', '+shape);b.onclick=()=>advance(false,{correct:grade(q,String(i)),seconds:(performance.now()-session.started)/1000},String(i));$('answers').append(b)});
 $('answers').querySelector('button').focus();
}
function reaction(q){
 $('submit').disabled=true;session.started=null;startClock('wait');
 const cue=node('div','WAIT');cue.className='reaction-cue waiting';cue.setAttribute('aria-live','polite');$('stimulus').append(cue);
 const expected=q.options[Math.floor(Math.random()*q.options.length)];
 for(const option of q.options){const b=node('button',option);b.onclick=()=>advance(false,reactionOutcome(expected,option,session.started,performance.now()));$('answers').append(b)}
 $('answers').querySelector('button').focus();
 const current=session;
 timer=setTimeout(()=>{if(session!==current||document.hidden)return;cue.textContent='GO — '+expected;cue.className='reaction-cue go';session.started=performance.now();startClock('active')},q.delay);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!busy&&session?.category==='Reaction'){end();$('notice').textContent='Reaction session cancelled because the page became hidden.'}});
function input(q){if(q.options){$('answers').setAttribute('role','radiogroup');for(let v of shuffle(q.options)){let l=node('label',v),r=document.createElement('input');r.type='radio';r.name='answer';r.value=v;r.style.width='auto';l.prepend(r);$('answers').append(l)}$('answers').querySelector('input').focus()}else{let t=document.createElement(q.kind==='reflection'?'textarea':'input');t.id='answer';t.maxLength=1000;t.setAttribute('aria-label','Your answer');$('answers').append(t);t.focus()}}
async function advance(skip,override=null,selected=''){if(!session||busy)return;let q=session.items[session.i],a=$('answer')?.value??document.querySelector('input[name=answer]:checked')?.value??'';if(!skip&&!override&&!a.trim()){$('notice').textContent='Enter or select an answer.';return}clearTimeout(timer);clearInterval(clockTimer);$('notice').textContent='';const row={correct:skip?(q.kind==='reflection'?null:false):grade(q,a),skipped:skip,seconds:session.started===null?0:(performance.now()-session.started)/1000,...(override||{})};if(row.correct===true){session.combo++;if(session.combo>session.bestCombo)session.bestCombo=session.combo}else if(row.correct===false){session.combo=0}showFeedback(row);session.rows.push({...row,review:reviewItem(q,row,override?selected:a)});if(++session.i<session.items.length){show();return}if($('playProgressBar'))$('playProgressBar').style.width='100%';let s=summarize(session.rows);const skipped=session.rows.filter(r=>r.skipped).length;const prior=baseline(history,session.category,session.difficulty,s.total,session.answer_format);const rt=session.category==='Reaction'?reactionStats(session.rows):null;$('baseline').textContent=prior&&skipped===0&&s.scored===s.total?'Previous '+prior.sessions+' comparable sessions: median '+Math.round(prior.accuracy*100)+'% correct and '+prior.secondsPerTask.toFixed(1)+' seconds per task. Descriptive practice results only.':'No comparable baseline yet (requires three completed sessions of at least five scored tasks).';if(rt)$('baseline').textContent='Correct reaction trials: '+rt.valid+'; early responses: '+rt.early+'; median: '+(rt.medianMs===null?'unavailable':Math.round(rt.medianMs)+' ms')+'. Device and input latency affect results.';const record={...s,...(rt?{reaction:rt}:{}),version:2,task_version:taskVersion(session.category),skipped,date:localDay(),category:session.category,difficulty:session.difficulty,answer_format:session.answer_format};if(!cloud&&fixedBankSize(session.category,session.difficulty)!==null)record.question_ids=session.items.map(q=>q.bankId);record.record_id=crypto.randomUUID();const saved=await serverAction(()=>store.saveSession(record));if(saved)history.unshift(record);renderResultHero(s,record,session.bestCombo,saved);$('summary').textContent=s.correct+' / '+s.scored+' correct; '+plural(s.total,'task')+'; '+plural(Math.round(s.seconds),'second')+'. Written reflections are unscored and not saved.'+(saved?'':' Session not confirmed saved; refresh journal data.');$('details').replaceChildren(...session.rows.map(r=>{const v=r.review,li=node('li',v.prompt+' — '+v.status);li.className=v.status==='Correct'?'review-correct':v.status==='Skipped'?'review-skip':v.status==='Unscored'?'review-unscored':'review-wrong';if(v.submitted!==undefined)li.append(node('p','Your answer: '+v.submitted));if(v.expected!==undefined)li.append(node('p','Expected answer: '+v.expected));if(v.alternatives?.length)li.append(node('p','Also accepted: '+v.alternatives.join('; ')));if(v.explanation)li.append(node('p',v.explanation));return li}));$('result').hidden=false;end();render();$('summary').focus()}
// A very long text freezes the text box, so large backups are held here instead.
const SHOWN_TEXT=1024*1024;
let heldBackup=null,created=null;
function setBackup(raw){heldBackup=raw.length>SHOWN_TEXT?raw:null;$('backupText').value=heldBackup===null?raw:''}
const getBackup=()=>heldBackup??$('backupText').value;
function clearBackup(){heldBackup=created=null;$('backupPass').value='';$('backupConfirm').value='';$('backupText').value='';$('backupFile').value='';$('backupStatus').textContent=''}
function showReminder(){
 if(cloud||!store)return;
 const {text,due}=backupReminder(store.lastBackup(),localDay(),history.length+custom.length+checkinCount());
 $('backupLast').textContent=text;$('backupNudge').hidden=!due;$('backupNudgeText').textContent=text+' Save an encrypted backup so you can recover this journal.';
}
// Only a backup made from this journal counts, not an older file loaded here.
const createdDay=raw=>created?.raw===raw?created.day:null;
function backedUp(day){if(!day)return;store.markBackup(day);showReminder()}
function fileLoaded(raw){created=null;setBackup(raw);$('backupStatus').textContent='Encrypted file loaded. Enter its passphrase to restore.'}
$('backupText').maxLength=MAX_BACKUP_TEXT;$('backupText').oninput=()=>{heldBackup=null};
$('backupText').addEventListener('copy',()=>{const t=$('backupText');if(!cloud&&t.selectionStart===0&&t.selectionEnd===t.value.length)backedUp(createdDay(t.value))});
$('backupFileLabel').hidden=native;$('backupOpen').hidden=!native;if(native)$('backupDownload').textContent='Save encrypted file';
$('backupNudgeGo').onclick=openBackup;
$('backupClear').onclick=clearBackup;
$('backupFile').onchange=async()=>{const file=$('backupFile').files[0];if(cloud||native||!file||busy)return;if(file.size>MAX_BACKUP_TEXT){$('backupStatus').textContent='Backup file is too large.';return}try{fileLoaded(await file.text())}catch{$('backupStatus').textContent='Unable to read backup file.'}};
$('backupExport').onclick=async()=>{if(cloud||!ready||busy)return;if(session){$('backupStatus').textContent='Finish or cancel the current session first.';return}const pass=$('backupPass').value,confirmation=$('backupConfirm').value;$('backupPass').value='';$('backupConfirm').value='';if(pass!==confirmation){$('backupStatus').textContent='Passphrases do not match.';return}let encrypted;const ok=await serverAction(async()=>{encrypted=await encryptBackup(await store.backupSnapshot(),pass)});if(ok){created={raw:encrypted,day:localDay()};setBackup(encrypted);$('backupStatus').textContent='Encrypted backup created. '+(heldBackup===null?'Save the file or copy the encrypted text to a safe location.':'It is too large to show as text, so save the file.')}else $('backupStatus').textContent=$('notice').textContent};
$('backupDownload').onclick=()=>{if(cloud||!ready||busy)return;if(session){$('backupStatus').textContent='Finish or cancel the current session first.';return}try{const raw=getBackup(),file=backupFile(raw),day=createdDay(raw);if(native){store.saveBackupFile(file,day);return}const url=URL.createObjectURL(new Blob([file],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='mental-state-encrypted-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);backedUp(day)}catch(e){$('backupStatus').textContent=e.message}};
$('backupOpen').onclick=()=>{if(!native||!ready||busy)return;if(session){$('backupStatus').textContent='Finish or cancel the current session first.';return}try{store.openBackupFile()}catch(e){$('backupStatus').textContent=e.message}};
$('backupRestore').onclick=async()=>{if(cloud||!ready||busy)return;if(session){$('backupStatus').textContent='Finish or cancel the current session first.';return}const pass=$('backupPass').value,raw=getBackup();$('backupPass').value='';$('backupConfirm').value='';let restored=false;
 const ok=await serverAction(async()=>{const snapshot=await decryptBackup(raw,pass);if(!confirm('Replace ALL local journal data with this backup? '+plural(snapshot.history.length,'session')+', '+plural(snapshot.custom.length,'question')+', '+plural(snapshot.checkins.length,'check-in')+'. Existing data will be lost.'))return;const data=await store.replaceJournal(snapshot);custom=data.custom;history=data.history;clearReview();setupWellness({initial:data.checkins,store,serverAction,cloud:false});store.markBackup(localDay());render();restored=true});
 if(ok&&restored){clearBackup();$('backupStatus').textContent='Encrypted backup restored. Local journal replaced.'}else if(ok)$('backupStatus').textContent='Restore cancelled. No data changed.';else $('backupStatus').textContent=$('notice').textContent};
function clearReview(){$('result').hidden=true;if($('resultHero')){$('resultHero').hidden=true;$('resultHero').replaceChildren()}$('details').replaceChildren();$('summary').textContent='';$('baseline').textContent=''}
$('dismissReview').onclick=()=>{clearReview();$('start').focus()};
function end(){clearTimeout(timer);clearInterval(clockTimer);practising(false);session=null;$('answers').replaceChildren();$('stimulus').replaceChildren();$('play').hidden=true;$('setup').hidden=false;if($('playerHud'))$('playerHud').hidden=false;$('tabs').hidden=!ready}
$('submit').onclick=()=>advance(false);$('skip').onclick=()=>advance(true);$('cancel').onclick=()=>{end();$('notice').textContent='';$('start').focus()};
// Android does not see typing on its own keyboard as a touch in the app.
$('play').addEventListener('input',()=>practising(true));
// Enter submits, except where it already means something else. A held key must not answer the next question.
$('play').addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing||e.target.matches('textarea'))return;if(e.repeat){e.preventDefault();return}if(e.target.matches('button')||$('submit').disabled)return;e.preventDefault();advance(false)});
$('erase').onclick=async()=>{if(confirm('Delete all custom questions, session history and wellness check-ins in this mode?')){end();if(!await serverAction(()=>store.erase()))return;clearBackup();custom=[];history=[];clearWellness();render();clearReview()}};setupDashboard(categories,render);
if(!cloud){
 setReady(false);$('refreshAccount').hidden=false;$('refreshAccount').textContent='Refresh local data';
 const showLock=setupLock({getStore:()=>store,serverAction,refresh:()=>refreshLocal(),hasSession:()=>session!==null});
 async function refreshLocal(){if(busy)return;end();clearBackup();setReady(false);busy=true;clearReview();$('notice').textContent='';
 try{if(!store)store=await createLocalStore();const data=await store.load();custom=data.custom;history=data.history;setupWellness({initial:data.checkins,store,serverAction,cloud:false});setReady(true);showView();render();$('accountStatus').textContent='Local mode: IndexedDB storage. No account or internet required.';showLock();const opened=native&&store.takeBackupFile();if(opened){fileLoaded(opened);openBackup()}}catch(e){setReady(false);custom=[];history=[];clearWellness('');render();const locked=e.name==='JournalLocked';showView(locked?'practice':view);$('accountStatus').textContent=locked?'Local mode: this journal is locked.':'Local storage unavailable: '+e.message+' Refresh to retry.';showLock();if(locked)$('unlockPass').focus()}finally{busy=false}}
 $('refreshAccount').onclick=refreshLocal;await refreshLocal();
}else{
 setReady(false);$('refreshAccount').hidden=false;$('accountStatus').textContent='Connecting to account. Guest records are not uploaded.';
 let connected=false;
 async function refresh(){if(busy)return;end();setReady(false);busy=true;clearReview();$('notice').textContent='';
 try{const me=connected?null:await store.connect();if(me){connected=true;$('accountStatus').textContent='Signed in as '+me.username+'. Account changes are saved on the server.'}const data=await store.load();custom=data.custom;history=data.history;setupWellness({initial:data.checkins,store,serverAction,cloud:true});setReady(true);showView();render()}catch(e){setReady(false);showView();custom=[];history=[];clearWellness('');render();$('accountStatus').textContent=e.message+' Guest records remain separate.'}finally{busy=false}}
 $('refreshAccount').onclick=refresh;refresh();
}

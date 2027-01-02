import {levels,taskVersion} from './engine.mjs';
import {filterHistory} from './dashboard.mjs';
export const XP_MULTIPLIER={easy:1,medium:1.25,hard:1.5,expert:2};
// 10 XP per correct answer plus 25 for the session, only if something was answered.
export function sessionXp(h){return h.total>(h.skipped??0)?Math.round((h.correct*10+25)*(XP_MULTIPLIER[h.difficulty]??1)):0}
// Days practised in the last seven. A missed day lowers the count by one instead of resetting it.
export function practiceDays(history,today){return new Set(filterHistory(history,{range:'week',today}).filter(h=>sessionXp(h)>0).map(h=>h.date)).size}
// Descriptive practice statistics, not health assessments.
export function comparable(history,category,difficulty,count,format='standard'){
 return history.filter(r=>r&&r.version===2&&(r.task_version??1)===taskVersion(category)&&(r.answer_format??'standard')===format&&r.category===category&&r.difficulty===difficulty&&r.total===count&&r.scored===count&&Number.isInteger(r.correct)&&r.correct>=0&&r.correct<=count&&Number.isFinite(r.seconds)&&r.seconds>=0&&r.skipped===0);
}
export function baseline(history,category,difficulty,count,format='standard'){
 if((category==='Personal'||category==='Reaction')||count<5)return null;
 const rows=comparable(history,category,difficulty,count,format).slice(0,10);
 if(rows.length<3)return null;
 const median=values=>{const s=[...values].sort((a,b)=>a-b),m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2};
 return {sessions:rows.length,accuracy:median(rows.map(r=>r.correct/r.scored)),secondsPerTask:median(rows.map(r=>r.seconds/r.scored))};
}
export function recommend(history,category,difficulty,count,format='standard'){
 const index=levels.indexOf(difficulty);
 if(index<0||(category==='Personal'||category==='Reaction')||count<5)return {difficulty,reason:'Manual difficulty; insufficient comparable tasks.'};
 const rows=comparable(history,category,difficulty,count,format).slice(0,3);
 if(rows.length<3)return {difficulty,reason:'Complete three comparable sessions to receive a suggestion.'};
 const rates=rows.map(r=>r.correct/r.scored);
 if(rates.every(r=>r>=0.8)&&index<levels.length-1)return {difficulty:levels[index+1],reason:'At least 80% correct in each of the last three comparable sessions.'};
 if(rates.every(r=>r<=0.4)&&index>0)return {difficulty:levels[index-1],reason:'At most 40% correct in each of the last three comparable sessions.'};
 return {difficulty,reason:'Keep practicing at this difficulty.'};
}

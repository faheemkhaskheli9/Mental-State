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
// Personal questions differ from each other, and reaction times depend on the device.
const suited=(category,count)=>category!=='Personal'&&category!=='Reaction'&&count>=5;
const median=values=>{const s=[...values].sort((a,b)=>a-b),m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2};
const medians=rows=>({accuracy:median(rows.map(r=>r.correct/r.scored)),secondsPerTask:median(rows.map(r=>r.seconds/r.scored))});
export function baseline(history,category,difficulty,count,format='standard'){
 if(!suited(category,count))return null;
 const rows=comparable(history,category,difficulty,count,format).slice(0,10);
 if(rows.length<3)return null;
 return {sessions:rows.length,...medians(rows)};
}
// The first three against the latest three comparable sessions, newest first like the history. Six are needed so that no session is in both.
export function practiceChange(history){
 const groups=new Map();
 for(const r of history){
  if(!r||!suited(r.category,r.total))continue;
  const format=r.answer_format??'standard',key=JSON.stringify([r.category,r.difficulty,r.total,format]);
  if(!groups.has(key))groups.set(key,{category:r.category,difficulty:r.difficulty,count:r.total,format,rows:[]});
  groups.get(key).rows.push(r);
 }
 return [...groups.values()].flatMap(({rows,...group})=>{
  const same=comparable(rows,group.category,group.difficulty,group.count,group.format);
  return same.length<6?[]:[{...group,sessions:same.length,first:medians(same.slice(-3)),latest:medians(same.slice(0,3))}];
 });
}
export function recommend(history,category,difficulty,count,format='standard'){
 const index=levels.indexOf(difficulty);
 if(index<0||!suited(category,count))return {difficulty,reason:'Manual difficulty; insufficient comparable tasks.'};
 const rows=comparable(history,category,difficulty,count,format).slice(0,3);
 if(rows.length<3)return {difficulty,reason:'Complete three comparable sessions to receive a suggestion.'};
 const rates=rows.map(r=>r.correct/r.scored);
 if(rates.every(r=>r>=0.8)&&index<levels.length-1)return {difficulty:levels[index+1],reason:'At least 80% correct in each of the last three comparable sessions.'};
 if(rates.every(r=>r<=0.4)&&index>0)return {difficulty:levels[index-1],reason:'At most 40% correct in each of the last three comparable sessions.'};
 return {difficulty,reason:'Keep practicing at this difficulty.'};
}

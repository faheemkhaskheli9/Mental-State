const DAY=86400000;
export function localDay(date=new Date()){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')}
function dayNumber(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return NaN;const t=Date.parse(s+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s?t/DAY:NaN}
export function filterHistory(history,{range='all',category='',difficulty='',count='',format='',from='',to='',today=localDay()}={}){
 const end=dayNumber(today),duration={week:7,month:30,quarter:90,year:365}[range];
 const lo=range==='custom'?(from?dayNumber(from):-Infinity):duration?end-duration+1:-Infinity;
 const hi=range==='custom'&&to?Math.min(end,dayNumber(to)):end;
 if(!Number.isFinite(end)||Number.isNaN(lo)||Number.isNaN(hi)||lo>hi)return [];
 return history.filter(r=>{if(!r||!Number.isInteger(r.total)||r.total<1||!Number.isInteger(r.scored)||r.scored<0||r.scored>r.total||!Number.isInteger(r.correct)||r.correct<0||r.correct>r.scored)return false;const day=dayNumber(r.date);return day>=lo&&day<=hi&&(!category||r.category===category)&&(!difficulty||r.difficulty===difficulty)&&(!count||r.total===Number(count))&&(!format||(r.answer_format??'standard')===format)});
}
export function stats(values){const v=values.filter(Number.isFinite);return v.length?{n:v.length,min:v.reduce((a,b)=>Math.min(a,b),Infinity),max:v.reduce((a,b)=>Math.max(a,b),-Infinity),avg:v.reduce((a,b)=>a+b,0)/v.length}:null}
export function metrics(rows){
 const accuracy=stats(rows.filter(r=>r.scored>0).map(r=>100*r.correct/r.scored));
 const timing=stats(rows.filter(r=>r.category!=='Reaction'&&r.category!=='Personal'&&r.version===2&&r.skipped===0&&r.scored===r.total&&Number.isFinite(r.seconds)&&r.seconds>=0).map(r=>r.seconds/r.total));
 const reaction=stats(rows.filter(r=>r.category==='Reaction'&&r.reaction?.valid>0&&Number.isFinite(r.reaction.medianMs)&&r.reaction.medianMs>=0).map(r=>r.reaction.medianMs));
 return {sessions:rows.length,accuracy,timing,reaction};
}
export function dailyTrend(rows,metric='accuracy'){
 const groups=new Map();
 for(const r of rows){if(!groups.has(r.date))groups.set(r.date,[]);groups.get(r.date).push(r)}
 return [...groups.entries()].sort(([a],[b])=>a.localeCompare(b)).flatMap(([date,items])=>{const m=metrics(items)[metric];return m?[{date,value:m.avg,n:m.n}]:[]});
}
export function categorySummary(rows){return [...new Set(rows.map(r=>r.category))].sort().map(category=>({category,...metrics(rows.filter(r=>r.category===category))}))}

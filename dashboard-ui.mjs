import {filterHistory,metrics,dailyTrend,categorySummary} from './dashboard.mjs';
import {practiceChange} from './progress.mjs';
const $=id=>document.getElementById(id);
const number=v=>Number.isFinite(v)?v.toFixed(1):'—';
function tr(values){const row=document.createElement('tr');for(const value of values){const cell=document.createElement('td');cell.textContent=value;row.append(cell)}return row}
const svgNS='http://www.w3.org/2000/svg';
function svgNode(tag,attributes,text){const e=document.createElementNS(svgNS,tag);for(const [key,value] of Object.entries(attributes))e.setAttribute(key,String(value));if(text!==undefined)e.textContent=text;return e}
function chart(points,metric){
 const box=$('trendChart');box.replaceChildren();
 if(!points.length){box.textContent='No matching data for this metric.';return}
 const w=640,h=250,l=62,r=16,t=22,b=48;
 const max=metric==='accuracy'?100:Math.max(1,...points.map(p=>p.value))*1.1;
 const times=points.map(p=>Date.parse(p.date+'T00:00:00Z')),first=times[0],last=times.at(-1);
 const x=i=>first===last?(l+w-r)/2:l+(times[i]-first)/(last-first)*(w-l-r);
 const y=v=>h-b-v/max*(h-b-t);
 const svg=svgNode('svg',{viewBox:'0 0 '+w+' '+h,role:'img','aria-label':'Daily mean trend. Exact values are in the daily trend data table.'});
 const defs=svgNode('defs',{});
 const grad=svgNode('linearGradient',{id:'trendAreaGrad',x1:'0',y1:'0',x2:'0',y2:'1'});
 grad.append(svgNode('stop',{offset:'0%','stop-color':'#22d3ee','stop-opacity':'0.34'}),svgNode('stop',{offset:'100%','stop-color':'#22d3ee','stop-opacity':'0'}));
 defs.append(grad);svg.append(defs);
 for(let i=0;i<=4;i++){const v=max*i/4;svg.append(svgNode('line',{x1:l,x2:w-r,y1:y(v),y2:y(v),stroke:'rgba(148,163,184,0.22)'}),svgNode('text',{x:l-7,y:y(v)+4,'text-anchor':'end','font-size':12,fill:'#cbd5e1'},number(v)))}
 if(points.length>1){
  const pts=points.map((p,i)=>x(i)+','+y(p.value)).join(' ');
  const area=x(0)+','+(h-b)+' '+pts+' '+x(points.length-1)+','+(h-b);
  svg.append(svgNode('polygon',{points:area,fill:'url(#trendAreaGrad)'}));
  svg.append(svgNode('polyline',{points:pts,fill:'none',stroke:'#22d3ee','stroke-width':2.5,'stroke-linejoin':'round','stroke-linecap':'round'}));
 }
 points.forEach((p,i)=>{const dot=svgNode('circle',{cx:x(i),cy:y(p.value),r:points.length>90?2.5:4.5,fill:'#67e8f9',stroke:'#083344','stroke-width':1.5});dot.append(svgNode('title',{},p.date+': '+number(p.value)+' ('+p.n+' sessions)'));svg.append(dot)});
 svg.append(svgNode('text',{x:l,y:h-13,'font-size':12,fill:'#cbd5e1'},points[0].date));
 if(points.length>1)svg.append(svgNode('text',{x:w-r,y:h-13,'text-anchor':'end','font-size':12,fill:'#cbd5e1'},points.at(-1).date));
 box.append(svg);
}
export function setupDashboard(categories,onChange){for(const c of categories){const o=document.createElement('option');o.value=o.textContent=c;$('dashCategory').append(o)}for(let i=1;i<=20;i++){const o=document.createElement('option');o.value=o.textContent=i;$('dashCount').append(o)}for(const id of ['range','dashCategory','dashDifficulty','dashCount','dashFormat','from','to','trendMetric'])$(id).addEventListener('change',onChange)}
export function renderDashboard(history){
 const range=$('range').value,from=$('from').value,to=$('to').value,category=$('dashCategory').value,difficulty=$('dashDifficulty').value,count=$('dashCount').value,format=$('dashFormat').value;
 $('customDates').hidden=range!=='custom';
 const rows=filterHistory(history,{range,category,difficulty,count,format,from,to});
 const m=metrics(rows);
 $('dashStatus').textContent=range==='custom'&&from&&to&&from>to?'Start date must precede end date.':m.sessions+' matching sessions.'+(!category||!difficulty||!count||!format?' Select a category, difficulty, answer format and task count for closer comparisons.':'');
 $('metricRows').replaceChildren(...[['Accuracy (%)',m.accuracy],['Seconds per task',m.timing],['Reaction median (ms)',m.reaction]].map(([label,s])=>tr([label,number(s?.min),number(s?.max),number(s?.avg),s?.n??0])));
 const metric=$('trendMetric').value,points=dailyTrend(rows,metric);
 chart(points,metric);$('trendRows').replaceChildren(...points.map(p=>tr([p.date,number(p.value),p.n])));
 $('categoryRows').replaceChildren(...categorySummary(rows).map(c=>tr([c.category,c.sessions,number(c.accuracy?.avg)])));
 // The period is left out on purpose: it would change which sessions count as the first.
 const change=practiceChange(filterHistory(history,{category,difficulty,count,format})),shown=m=>Math.round(m.accuracy*100)+'% · '+number(m.secondsPerTask)+'\u00a0s';
 $('changeTable').hidden=!change.length;$('changeEmpty').hidden=change.length>0;
 $('changeRows').replaceChildren(...change.map(c=>tr([c.category+', '+c.difficulty+', '+c.count+' tasks'+(c.format==='written'?', written recall':''),c.sessions,shown(c.first),shown(c.latest)])));
 return rows;
}

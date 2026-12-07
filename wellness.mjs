import {localDay,stats} from './dashboard.mjs';
export const fields=['sleep','mood','stress','fatigue'];
export function validDate(date){if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;const t=Date.parse(date+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===date}
export function validateCheckin(raw,today=localDay()){
 if(!validDate(raw.date)||raw.date>today)throw Error('Choose a valid date that is not in the future.');
 const out={date:raw.date};
 for(const key of fields){const value=raw[key];if(value===''||value===undefined||value===null){out[key]=null;continue}
 if(typeof value!=='string'&&typeof value!=='number'||typeof value==='string'&&!value.trim())throw Error('Invalid '+key+' value.');
 const n=Number(value);
 if(!Number.isFinite(n)||(key==='sleep'?(n<0||n>24||!Number.isInteger(n*4)):(!Number.isInteger(n)||n<1||n>5)))throw Error('Invalid '+key+' value.');
 out[key]=n;
 }
 if(fields.every(key=>out[key]===null))throw Error('Enter at least one optional measurement.');
 return out;
}
export function upsertCheckin(rows,raw,today=localDay()){const entry=validateCheckin(raw,today);return [...rows.filter(r=>r.date!==entry.date),entry].sort((a,b)=>b.date.localeCompare(a.date))}
export function cleanCheckins(rows,today=localDay()){const map=new Map();for(const raw of rows){try{const r=validateCheckin(raw,today);if(!map.has(r.date))map.set(r.date,r)}catch{}}return [...map.values()].sort((a,b)=>b.date.localeCompare(a.date))}
export function wellnessRange(rows,range='month',today=localDay()){
 const n={week:7,month:30,quarter:90,year:365}[range];
 const end=Date.parse(today+'T00:00:00Z'),start=n?new Date(end-(n-1)*86400000).toISOString().slice(0,10):'';
 return cleanCheckins(rows,today).filter(r=>!start||r.date>=start);
}
export function wellnessSummary(rows){return Object.fromEntries(fields.map(key=>[key,stats(rows.map(r=>r[key]))]))}

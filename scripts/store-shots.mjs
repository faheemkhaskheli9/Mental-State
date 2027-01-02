// Draws the Google Play store pictures from the Android page, with made-up entries, in the sizes the Play Console asks for.
// Usage: python scripts/build_android.py --output dist/android && node scripts/store-shots.mjs
// Set BROWSER to a Chrome or Chromium program if Playwright's own browser is not installed.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import path from 'node:path';
const [source='dist/android',out='dist/store']=process.argv.slice(2),home='http://localhost/';
await mkdir(out,{recursive:true});

function journal(){
 const day=ago=>{const d=new Date();d.setDate(d.getDate()-ago);return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')};
 const session=(ago,category,difficulty,correct,seconds)=>({record_id:category+ago,version:2,task_version:2,date:day(ago),category,difficulty,total:5,scored:5,correct,skipped:0,seconds,answer_format:'standard'});
 const history=[session(0,'Pattern','medium',4,62),session(1,'Deduction','easy',5,88),session(3,'Memory','easy',4,51),session(4,'Pattern','medium',4,70),session(6,'Arithmetic','medium',5,44),session(8,'Logic','easy',3,75),session(10,'Pattern','medium',3,81),session(13,'Attention','easy',4,39),session(16,'Arithmetic','easy',4,47),session(20,'Logic','easy',3,90)];
 const checkins=[[0,7.5,4,2,2],[1,7,4,2,3],[2,6.5,3,3,3],[4,8,5,1,2],[5,7.25,4,2,2]].map(([ago,sleep,mood,stress,fatigue])=>({date:day(ago),sleep,mood,stress,fatigue}));
 return {history,checkins,custom:[],today:day(0)};
}
const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER||undefined});
async function shot(name,width,height,scale,prepare){
 const context=await browser.newContext({viewport:{width:width/scale,height:height/scale},deviceScaleFactor:scale});
 context.setDefaultTimeout(15000);
 // Files come straight from the build, as they do in the app; nothing is requested from a server.
 await context.route('**/*',async route=>{
  const file=new URL(route.request().url()).pathname.slice(1);
  try{await route.fulfill({body:await readFile(path.join(source,file)),contentType:file.endsWith('.mjs')?'text/javascript':'text/html'})}catch{await route.fulfill({status:404})}
 });
 await context.addInitScript(({today,...rows})=>{
  const ids=Object.fromEntries(Object.entries(rows).map(([kind,list])=>[kind,list.map((_,i)=>i+1)]));
  const state=JSON.stringify({ok:true,state:{revision:1,...rows,ids}}),none=()=>'';
  globalThis.JournalNative={load:()=>state,replace:none,change:none,lastBackup:()=>today,markBackup:none,saveBackup:none,openBackup:none,takeBackup:none,practice:none};
 },journal());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(home+'index.html');
 await page.waitForSelector('#setup',{state:'visible'});
 await prepare(page,tab=>page.locator('#tabs button',{hasText:tab}).click());
 await page.evaluate(()=>document.activeElement.blur());
 await page.waitForTimeout(300);
 assert.deepEqual(errors,[]);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' is too wide');
 const png=await page.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
 assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[width,height],name);
 console.log(name,width+'x'+height,Math.round(png.length/1024)+' KB');
 await context.close();
}
// The tab bar stays at the top of the screen, so leave room for it.
const show=(page,selector)=>page.locator(selector).evaluate(e=>{const bar=document.querySelector('#tabs');scrollTo(0,e.getBoundingClientRect().top+scrollY-(e===bar?4:bar.offsetHeight+12))});
async function question(page,category,difficulty){
 await page.locator('#category').selectOption(category);
 await page.locator('#difficulty').selectOption(difficulty);
 await page.locator('#start').click();
 await page.waitForSelector('#play',{state:'visible'});
}
try{
 await shot('phone_1_practice',1080,2400,2.5,async page=>show(page,'#tabs'));
 await shot('phone_2_question',1080,2400,2.5,async page=>{await question(page,'Deduction','medium');await page.evaluate(()=>scrollTo(0,0))});
 await shot('foldable_1_1_progress',2106,2106,3,async(page,tab)=>{await tab('Progress');await show(page,'#trendChart')});
 await shot('foldable_4_3_practice',2688,2016,3,async page=>show(page,'#tabs'));
 await shot('foldable_10_16_checkin',1260,2016,3,async(page,tab)=>{await tab('Check-in');await page.locator('#sleep').fill('7.5');await page.locator('#mood').selectOption('4');await show(page,'#wellness')});
}finally{await browser.close()}

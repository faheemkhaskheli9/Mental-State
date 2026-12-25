// Browser check of the Django site: login, account journal, security headers and login limit.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
const url='http://127.0.0.1:8766',user=`smoke-${randomUUID()}`,password=randomUUID();
execFileSync('python',['manage.py','createsuperuser','--noinput','--username',user,'--email',`${user}@example.invalid`],
 {env:{...process.env,DJANGO_SUPERUSER_PASSWORD:password},stdio:'inherit'});
const server=spawn('python',['manage.py','runserver','--noreload','127.0.0.1:8766'],{stdio:'ignore'});
let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch(`${url}/accounts/login/`)).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext();
 context.setDefaultTimeout(15000);
 const page=await context.newPage();
 const problems=[];
 page.on('pageerror',e=>problems.push(e.message));
 page.on('console',m=>{if(/Content.Security.Policy/i.test(m.text()))problems.push(m.text())});
 const login=async(name,secret)=>{
  await page.goto(`${url}/accounts/login/`);
  await page.locator('[name=username]').fill(name);
  await page.locator('[name=password]').fill(secret);
  const [response]=await Promise.all([page.waitForNavigation(),page.locator('form button').click()]);
  return response;
 };
 await page.setViewportSize({width:360,height:740});
 await page.goto(`${url}/accounts/login/`);
 // The shared stylesheet is loaded under the strict content policy.
 assert.equal(await page.locator('form button').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(22, 78, 99)');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'login page is too wide');
 await login(user,password);
 assert.ok(!page.url().includes('/accounts/login/'),'login failed');
 const journal=await page.goto(`${url}/?mode=account`);
 assert.match(journal.headers()['content-security-policy']||'',/default-src/);
 await page.waitForSelector('#setup',{state:'visible'});
 // The passphrase lock belongs to the browser journal only.
 for(const id of ['#lockPanel','#unlockPanel'])assert.equal(await page.locator(id).isVisible(),false,id);
 await page.locator('#tabs button',{hasText:'Check-in'}).click();
 await page.locator('#sleep').fill('7');
 await page.locator('#wellnessForm button').first().click();
 await page.waitForFunction(()=>document.querySelector('#wellnessStatus').textContent.includes('saved'));
 await page.reload();
 await page.waitForSelector('#setup',{state:'visible'});
 assert.equal(await page.locator('#wellnessRows tr').count(),1);
 await page.goto(`${url}/account/`);
 await Promise.all([page.waitForNavigation(),page.locator('form[action*=logout] button').first().click()]);
 assert.equal((await context.request.get(`${url}/api/v1/me/`,{maxRedirects:0})).ok(),false,'still signed in after logout');
 const statuses=[];
 for(let i=0;i<11;i++)statuses.push((await login(user,'wrong-password')).status());
 assert.deepEqual(statuses,[...Array(10).fill(200),429]);
 assert.equal((await login(user,password)).status(),429);
 assert.deepEqual(problems,[]);
 console.log('Login, account journal, reload, logout, content policy and login limit passed');
}finally{await browser?.close();server.kill()}

'use strict';
// Real-browser release tests. Test-only driver; no runtime dependency.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'..'),art=path.join(root,'browser-qa');
fs.mkdirSync(art,{recursive:true});
const types={'.html':'text/html; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.js':'text/javascript','.png':'image/png'};
const server=http.createServer((req,res)=>{try{let url=new URL(req.url,'http://localhost'),file=path.resolve(root,'.'+decodeURIComponent(url.pathname));if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403).end();return}if(file===root)file=path.join(root,'index.html');const data=fs.readFileSync(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(data)}catch{res.writeHead(404).end('Not found')}});
const bank=require('../puzzles.json'),papers=require('../paper-puzzles.json'),date=papers.editions[0].date,now=new Date(date+'T12:00:00Z');
const fixtures=[...bank.filter(p=>p.date===date),papers.editions[0]];
const errors=[];
async function boot(browser,opts={}){const ctx=await browser.newContext(opts);const page=await ctx.newPage();page.on('pageerror',err=>errors.push(err.message));page.on('dialog',d=>d.accept());await page.clock.install({time:now});return {ctx,page}}
async function ready(page,url){await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('#board .cell').first().waitFor();await page.waitForFunction(()=>!document.querySelector('.game').inert)}
async function screen(page,name){await page.screenshot({path:path.join(art,name+'.png'),fullPage:true,animations:'disabled'})}
async function layout(page,label){
 const m=await page.evaluate(()=>{const wrap=document.querySelector('.board-wrap'),cell=document.querySelector('.cell'),r=cell.getBoundingClientRect(),doc=document.documentElement;return {width:doc.clientWidth,scroll:doc.scrollWidth,cell:r.width,boardScroll:wrap.scrollWidth,boardClient:wrap.clientWidth,note:!document.getElementById('gridScrollNote').hidden}});
 assert.ok(m.scroll<=m.width+1,label+' has page-level overflow '+JSON.stringify(m));assert.ok(m.cell>=23.5,label+' has tiny cells '+JSON.stringify(m));assert.equal(m.note,m.boardScroll>m.boardClient+1,label+' scroll hint');console.log('LAYOUT '+label+' '+JSON.stringify(m));
}
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
 const exe=process.env.CHROME_PATH||execFileSync('which',['google-chrome'],{encoding:'utf8'}).trim();
 browser=await chromium.launch({executablePath:exe,headless:true,args:['--no-sandbox']});
 // Exercise every mode at common mobile/tablet/desktop widths and both themes.
 for(const width of [320,375,768,1280]){
  const {ctx,page}=await boot(browser,{viewport:{width,height:width<780?800:900},serviceWorkers:'block'});
  for(const p of fixtures){await ready(page,url+'?date='+p.date+'&level='+p.difficulty);assert.equal(await page.locator('.track[aria-pressed="true"]').getAttribute('data-level'),p.difficulty);assert.equal(await page.locator('#board .cell').count(),p.grid.flat().filter(Boolean).length);await layout(page,width+'-'+p.difficulty);if(width===375||width===1280){await screen(page,width+'-'+p.difficulty+'-dark');await page.locator('#theme').click();await layout(page,width+'-'+p.difficulty+'-light');await screen(page,width+'-'+p.difficulty+'-light');await page.locator('#theme').click()}}
  await ctx.close();
 }
 // Core gameplay on Mini: real keypresses, state, pause and reset, unassisted completion.
 const {ctx,page}=await boot(browser,{viewport:{width:1280,height:900},serviceWorkers:'block'});
 const p=fixtures.find(x=>x.difficulty==='easy'),key='qross:v2:'+p.id;
 await ready(page,url+'?date='+p.date+'&level=easy');
 await page.locator('#check').click();assert.match(await page.locator('#status').innerText(),/Enter some letters/);
 await page.locator('#board .cell').first().click();await page.keyboard.press('X');assert.equal(Object.keys(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).values,key)).length,1);
 await page.reload();await page.locator('#board .cell').first().waitFor();await page.waitForFunction(()=>!document.querySelector('.game').inert);assert.equal(await page.locator('#board .cell span').filter({hasText:'X'}).count(),1);
 await page.locator('#pause').click();assert.equal(await page.locator('#pause').innerText(),'Resume');assert.ok(await page.locator('#hint').isDisabled());assert.ok(await page.locator('#keyboard button').first().isDisabled());
 await page.locator('#reset').click();assert.equal(await page.locator('#pause').innerText(),'Pause');assert.ok(await page.locator('#hint').isEnabled());assert.equal(await page.evaluate(k=>Object.keys(JSON.parse(localStorage.getItem(k)).values).length,key),0);
 await page.locator('#board .cell').first().click();const before=await page.locator('#activeTag').innerText();await page.keyboard.press('Enter');assert.notEqual(await page.locator('#activeTag').innerText(),before);
 // Fill every actual cell with the correct letter using the user-facing keyboard.
 for(let r=0;r<p.rows;r++)for(let c=0;c<p.cols;c++){if(!p.grid[r][c])continue;await page.locator('[data-cell="'+r+','+c+'"]').click();await page.keyboard.press(p.grid[r][c])}
 await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).solved,key);await page.locator('#modal[open]').waitFor();assert.match(await page.locator('#modalTitle').innerText(),/Puzzle solved/);assert.match(await page.locator('#modalBody').innerText(),/without assistance/);
 await screen(page,'desktop-completed');await page.locator('#close').click();assert.match(await page.locator('#playerSummary').innerText(),/1 completed/);assert.ok(await page.locator('#pause').isDisabled());
 await page.locator('#share').click();assert.match(await page.locator('#modalBody').innerText(),/No answers are shared/);await page.locator('#close').click();
 await page.reload();await page.locator('#board .cell').first().waitFor();await page.waitForFunction(()=>!document.querySelector('.game').inert);assert.match(await page.locator('#learning').innerText(),/What you learned/i);assert.equal(await page.locator('#modal[open]').count(),0);
 // Corrupt storage cannot crash gameplay.
 await page.addInitScript(k=>{if(!sessionStorage.getItem('qa-corrupt-once')){sessionStorage.setItem('qa-corrupt-once','1');localStorage.setItem(k,JSON.stringify({values:null,marks:null,revealed:null,seconds:-1,solved:true}));localStorage.setItem('qross:v2:stats',JSON.stringify({bad:null}))}},key);
 await page.reload();await page.locator('#board .cell').first().waitFor();await page.waitForFunction(()=>!document.querySelector('.game').inert);assert.ok(await page.locator('#hint').isEnabled());assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).solved,key),false);
 // Research deep links, calendar and explicit fallback for a future/nonexistent edition.
 await ready(page,url+'?date='+date+'&level=paper');assert.match(await page.locator('#paperBanner').innerText(),/BEYOND THE ABSTRACT/);await page.getByRole('button',{name:'Research calendar'}).click();assert.match(await page.locator('#modalTitle').innerText(),/Research calendar/);await page.locator('#close').click();
 await ready(page,url+'?date=2099-01-01&level=paper');assert.match(await page.locator('#editionNote').innerText(),/Requested edition is not available/);
 await ctx.close();
 // Broken network data falls back gracefully; controls remain inert during loading.
 const {ctx:bad,page:bp}=await boot(browser,{viewport:{width:375,height:800},serviceWorkers:'block'});
 await bp.route('**/puzzles.json',async route=>{await new Promise(r=>setTimeout(r,300));await route.fulfill({status:200,contentType:'application/json',body:'[{"id":"broken"}]'})});
 await bp.route('**/paper-puzzles.json',route=>route.fulfill({status:503,body:'unavailable'}));
 await bp.goto(url,{waitUntil:'domcontentloaded'});assert.ok(await bp.locator('#today').isDisabled());await bp.locator('#board .cell').first().waitFor();await bp.waitForFunction(()=>!document.querySelector('.game').inert);assert.match(await bp.locator('#editionNote').innerText(),/built-in launch puzzles/);await layout(bp,'fallback');await bad.close();
 // Offline: install service worker, reload both daily and paper modes after network disconnect.
 const {ctx:off,page:op}=await boot(browser,{viewport:{width:375,height:800},serviceWorkers:'allow'});
 await ready(op,url+'?date='+date+'&level=paper');await op.evaluate(async()=>{await navigator.serviceWorker.ready});await op.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),{timeout:20000});
 await off.setOffline(true);await op.reload();await op.locator('#board .cell').first().waitFor();await op.waitForFunction(()=>!document.querySelector('.game').inert);assert.match(await op.locator('#offlineNote').innerText(),/Offline/);assert.match(await op.locator('#paperBanner').innerText(),/BEYOND THE ABSTRACT/);await screen(op,'mobile-paper-offline');await op.locator('.track[data-level="easy"]').click();assert.match(await op.locator('#puzzleTitle').innerText(),/Mini/);await off.close();
 assert.deepEqual(errors,[],'Uncaught browser errors');console.log('BROWSER_QA_PASS all four modes; 4 viewports; light/dark; persistence, pause/reset, completion, share, malformed data, deep links and offline');
 }catch(err){console.error(err);process.exitCode=1}finally{if(browser)await browser.close();server.close()}})();

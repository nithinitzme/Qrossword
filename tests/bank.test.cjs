'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {validate,bankCheck,maintain}=require('../scripts/generate.cjs');
const bank=require('../puzzles.json'),terms=require('../data/terms.json');
test('all grids and unique IDs',()=>assert.equal(bankCheck(bank),true));
test('newest 30 dates have all three levels',()=>{const dates=[...new Set(bank.map(p=>p.date))].sort().slice(-30);assert.equal(dates.length,30);for(const date of dates)assert.deepEqual([...new Set(bank.filter(p=>p.date===date).map(p=>p.difficulty))].sort(),['easy','hard','medium']);});
test('generation preserves existing puzzles and is idempotent',()=>{const start=bank.at(-1).date;assert.deepEqual(maintain(bank,terms,start,1),bank);const next=new Date(Date.parse(start+'T00:00:00Z')+86400000).toISOString().slice(0,10);const nextBank=maintain(bank,terms,next,1);assert.equal(nextBank.length,bank.length+3);assert.deepEqual(nextBank.slice(0,bank.length),bank);assert.deepEqual(maintain(nextBank,terms,next,1),nextBank);});
test('malformed answer rejected',()=>{const p=JSON.parse(JSON.stringify(bank[0]));p.across[0].answer='Z'.repeat(p.across[0].length);assert.throws(()=>validate(p));});
test('all vocabulary entries have unique valid answers within levels',()=>{for(const pool of Object.values(terms)){assert.equal(new Set(pool.map(e=>e.answer)).size,pool.length);for(const e of pool){assert.match(e.answer,/^[A-Z]{3,15}$/);assert.ok(e.clue.trim());}}});


test('scientific metadata complete and synchronized with archive and fallback',()=>{
 const all=Object.values(terms).flat();assert.equal(new Set(all.map(e=>e.answer)).size,all.length);
 const map=new Map(all.map(e=>[e.answer,e]));
 for(const t of all){for(const k of ['clue','hint','explanation','ref','refUrl','topic'])assert.ok(typeof t[k]==='string'&&t[k].trim(),t.answer+' missing '+k);assert.match(t.refUrl,/^https:\/\//);assert.notEqual(t.clue.trim(),t.explanation.trim());}
 const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
 const embedded=JSON.parse(html.match(/<script[^>]*id="embedded-bank"[^>]*>([\s\S]*?)<\/script>/)[1]);
 for(const p of [...bank,...embedded])for(const e of [...p.across,...p.down]){const t=map.get(e.answer);assert.ok(t,e.answer+' missing from reviewed terms');for(const k of ['clue','explanation','hint','ref','refUrl','topic'])assert.equal(e[k],t[k],p.id+' '+e.answer+' '+k);}
});


test('editorial review is complete and approved content is hash-bound',()=>{const editorial=require('../scripts/editorial.cjs');assert.match(editorial.validateReview(),/^[a-f0-9]{64}$/);const a=require('../data/editorial-approval.json');if(a.status==='approved'){assert.equal(editorial.checkApproval(),a.digest);}else{assert.throws(()=>editorial.checkApproval(),/Publication blocked/);}});


test('publication approval records its reviewer type accurately',()=>{const a=require('../data/editorial-approval.json');if(a.status==='approved')assert.ok(['delegated_ai','human'].includes(a.reviewerType));});

test('browser application parses and progress helpers are deterministic and backward compatible',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
 assert.ok(scripts.length);for(const s of scripts)new vm.Script(s[1]);
 const helpers=html.split('// BEGIN QROSSWORD PROGRESS HELPERS')[1].split('// END QROSSWORD PROGRESS HELPERS')[0].replace(/^ \(also exercised by node tests\)/,'');
 const ctx=vm.createContext({});vm.runInContext(helpers,ctx);
 const q=(id,date,difficulty,answer)=>({id,date,difficulty,across:[{answer,explanation:'Learning note',refUrl:'https://example.com'}],down:[]});
 const puzzles=[q('a','2026-12-01','easy','QUBIT'),q('b','2026-12-01','medium','QUBIT'),q('c','2026-12-01','hard','CODE'),q('d','2026-12-02','easy','SPIN'),q('e','2026-12-03','medium','PHASE')];
 const h={a:{played:'2026-12-01',seconds:40,assisted:false},b:{played:'2026-12-01',seconds:20,assisted:true},c:{played:'',seconds:2,assisted:true},d:{played:'2026-12-02',seconds:50,assisted:false},e:{played:'2026-12-03',seconds:30,assisted:false}};
 const m=ctx.progressMetrics(h,puzzles,'2026-12-04');
 assert.equal(m.completed,5);assert.equal(m.uniqueTerms,4);assert.equal(m.unassisted,3);assert.equal(m.longest,3);assert.equal(m.current,3);assert.equal(m.best.easy,40);assert.equal(m.triple,true);
 assert.ok(ctx.milestones(m).find(x=>x.id==='triple').earned);assert.equal(ctx.milestones(m).find(x=>x.id==='fifty').earned,false);
 assert.equal(ctx.featuredConcept(puzzles[0]).answer,'QUBIT');assert.equal(ctx.featuredConcept({...puzzles[0],across:[]}),null);
 const zero=ctx.progressMetrics({},puzzles,'2026-12-04');assert.equal(zero.completed,0);assert.equal(zero.longest,0);
});
test('next-day generation avoids immediate repeats when the current vocabulary permits',()=>{
 const date=bank.at(-1).date,next=new Date(Date.parse(date+'T00:00:00Z')+86400000).toISOString().slice(0,10);
 const out=maintain(bank,terms,next,1),prior=new Set(bank.filter(p=>p.date===date).flatMap(p=>[...p.across,...p.down].map(e=>e.answer)));
 for(const p of out.filter(p=>p.date===next))for(const e of [...p.across,...p.down])assert.ok(!prior.has(e.answer),'Immediate repeat: '+e.answer);
});

test('PWA manifest, service worker and icon assets are structurally valid',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),root=path.join(__dirname,'..');
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'),'utf8'));assert.equal(manifest.scope,'./');assert.equal(manifest.start_url,'./');assert.equal(manifest.display,'standalone');
 const {png}=require('../scripts/app-icons.cjs');for(const n of [192,512]){const b=png(n);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(b.readUInt32BE(16),n);assert.equal(b.readUInt32BE(20),n);assert.ok(manifest.icons.some(x=>x.sizes===n+'x'+n&&x.src==='icons/icon-'+n+'.png'));}
 const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');new vm.Script(sw);assert.ok(sw.includes('puzzles.json'));assert.ok(sw.includes("req.method!=='GET'"));const html=fs.readFileSync(path.join(root,'index.html'),'utf8');assert.ok(html.includes('manifest.webmanifest'));assert.ok(html.includes("register('./sw.js')"));assert.ok(html.includes('scienceFigure(c.answer)'));
});

test('expanded pools and gameplay controls exist',()=>{assert.ok(terms.easy.length>=89);assert.ok(terms.medium.length>=117);assert.ok(terms.hard.length>=82);const h=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');assert.ok(h.includes('function nextUnfinished()'));assert.ok(h.includes('clues filled (not checked)'));assert.ok(h.includes("e.key==='Enter'"));assert.ok(h.includes("qross:auto-advance"));});
test('one-time refresh is idempotent once revision is marked',()=>{const {refresh}=require('../scripts/refresh-future.cjs');if(bank.some(p=>p.vocabularyRevision==='diversity-v3')){assert.deepEqual(refresh(bank,terms,'2026-12-11').bank,bank);}});

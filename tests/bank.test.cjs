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

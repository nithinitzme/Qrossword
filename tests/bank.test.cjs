'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {validate,bankCheck,maintain}=require('../scripts/generate.cjs');
const bank=require('../puzzles.json'),terms=require('../data/terms.json');
test('all grids and unique IDs',()=>assert.equal(bankCheck(bank),true));
test('newest 30 dates have all three levels',()=>{const dates=[...new Set(bank.map(p=>p.date))].sort().slice(-30);assert.equal(dates.length,30);for(const date of dates)assert.deepEqual([...new Set(bank.filter(p=>p.date===date).map(p=>p.difficulty))].sort(),['easy','hard','medium']);});
test('generation preserves existing puzzles and is idempotent',()=>{const start=bank.at(-1).date;assert.deepEqual(maintain(bank,terms,start,1),bank);const next=new Date(Date.parse(start+'T00:00:00Z')+86400000).toISOString().slice(0,10);const nextBank=maintain(bank,terms,next,1);assert.equal(nextBank.length,bank.length+3);assert.deepEqual(nextBank.slice(0,bank.length),bank);assert.deepEqual(maintain(nextBank,terms,next,1),nextBank);});
test('malformed answer rejected',()=>{const p=JSON.parse(JSON.stringify(bank[0]));p.across[0].answer='Z'.repeat(p.across[0].length);assert.throws(()=>validate(p));});
test('all vocabulary entries have unique valid answers within levels',()=>{for(const pool of Object.values(terms)){assert.equal(new Set(pool.map(e=>e.answer)).size,pool.length);for(const e of pool){assert.match(e.answer,/^[A-Z]{3,15}$/);assert.ok(e.clue.trim());}}});

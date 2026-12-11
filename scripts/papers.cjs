'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {layout,validate}=require('./generate.cjs');
const root=path.resolve(__dirname,'..');
function source(){const bytes=fs.readFileSync(path.join(root,'data/papers.json'));const a=JSON.parse(fs.readFileSync(path.join(root,'data/paper-approval.json'),'utf8'));const hash=crypto.createHash('sha256').update(bytes).digest('hex');if(a.status!=='approved'||!['delegated_ai','human'].includes(a.reviewerType)||!a.reviewer||a.digest!==hash)throw Error('Paper publication blocked: missing or stale editorial approval');return JSON.parse(bytes)}
function build(data){
 if(data.themes.length!==7)throw Error('Seven themes required');
 const dates=new Set(),urls=new Set(),ids=new Set();
 function common(p){if(!/^\d{4}-\d{2}-\d{2}$/.test(p.date)||new Date(p.date+'T00:00:00Z').toISOString().slice(0,10)!==p.date||((new Date(p.date+'T00:00:00Z').getUTCDay()+6)%7)!==p.theme||dates.has(p.date)||urls.has(p.url)||!/^https:\/\//.test(p.url)||!p.title)throw Error('Invalid paper calendar: '+p.date);dates.add(p.date);urls.add(p.url)}
 const editions=data.editions.map(p=>{common(p);if(p.id!=='paper-'+p.date||ids.has(p.id)||p.review?.status!=='approved'||!['delegated_ai','human'].includes(p.review?.reviewerType)||!p.review?.reviewer||!p.review?.scope)throw Error('Missing edition approval');ids.add(p.id);
 for(const k of ['authors','venue','textUrl','evidence','summary','limitation','question'])if(typeof p[k]!=='string'||!p[k].trim())throw Error('Missing '+k);
 if(!/^https:\/\//.test(p.textUrl)||p.entries.length<12||p.entries.length>15||new Set(p.entries.map(x=>x.answer)).size!==p.entries.length)throw Error('Invalid paper vocabulary');
 for(const e of p.entries){if(!/^[A-Z]{3,21}$/.test(e.answer)||e.topic!==data.themes[p.theme]||e.refUrl!==p.textUrl||e.ref!==e.section)throw Error('Invalid entry '+e.answer);for(const k of ['clue','hint','explanation','section'])if(typeof e[k]!=='string'||!e[k].trim())throw Error('Missing clue metadata '+e.answer)}
 const {entries,...meta}=p;let grid;for(let i=0;i<5&&!grid;i++){try{grid=layout(entries,entries.length,Number(p.date.replace(/-/g,''))+i*7919,21)}catch{}}if(!grid)throw Error('No paper grid '+p.date);
 const out={...grid,id:p.id,date:p.date,dayNumber:1+Math.round((Date.parse(p.date)-Date.parse(data.startDate))/86400000),title:'Beyond the Abstract',difficulty:'paper',paper:meta};validate(out);if(out.across.length+out.down.length!==entries.length)throw Error('Missing paper entry');return out});
 for(const p of data.queue){common(p);if(p.status!=='candidate_pending_full_text_review')throw Error('Unreviewed candidate status invalid')}
 return {themes:data.themes,discovery:data.discovery,editions:editions.sort((a,b)=>a.date.localeCompare(b.date)),queue:data.queue};
}
if(require.main===module){const dest=process.argv[2]||path.join(root,'paper-puzzles.json');const out=build(source());fs.writeFileSync(dest,JSON.stringify(out,null,2)+'\n');console.log('Validated '+out.editions.length+' paper editions; '+out.queue.length+' candidates excluded from play.')}
module.exports={source,build};

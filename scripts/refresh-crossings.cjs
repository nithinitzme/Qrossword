'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {layout,validate,bankCheck}=require('./generate.cjs'),{metrics,optimizeGrid}=require('./crossing-optimizer.cjs');
const root=path.resolve(__dirname,'..'),file=path.join(root,'puzzles.json'),revision='crossings-v4',levels=['easy','medium','hard'];
const words=p=>[...p.across,...p.down],hist=ps=>{const counts={};for(const p of ps)for(const e of words(p))counts[e.answer]=(counts[e.answer]||0)+1;return Object.fromEntries(Object.entries(counts).sort(([a],[b])=>a.localeCompare(b)))};
const day=p=>Date.parse(p.date)/86400000;
function summary(bank,from){return Object.fromEntries(levels.map(level=>{const rows=bank.filter(p=>p.date>=from&&p.difficulty===level),m=rows.map(metrics),avg=k=>m.length?m.reduce((s,x)=>s+x[k],0)/m.length:0;return [level,{puzzles:rows.length,distinct:Object.keys(hist(rows)).length,maxRepeat:Math.max(0,...Object.values(hist(rows))),meanCrossingPercent:Math.round(avg('density')*1000)/10,meanCrossings:Math.round(avg('cross')*100)/100,meanArea:Math.round(avg('area')*10)/10,meanWeakWords:Math.round(avg('weak')*100)/100,atLeast35Percent:m.filter(x=>x.density>=.35).length}]}))}
function sameWords(a,b){assert.deepEqual(hist([a]),hist([b]))}
function score(p){const m=metrics(p);return m.density-.00015*m.area-.004*m.weak}
function refresh(bank,today,{swaps=20,width=48}={}){
 if(bank.some(p=>p.gridRevision===revision))return {bank,skipped:true};
 const safe=new Date(Date.parse(today+'T00:00:00Z')+2*86400000).toISOString().slice(0,10),from=[safe,'2026-12-14'].sort().at(-1);
 const frozen=bank.filter(p=>p.date<from),future=bank.filter(p=>p.date>=from);
 if(!future.length)return {bank,skipped:true};
 const result=bank.slice(),indices=bank.map((p,i)=>p.date>=from&&levels.includes(p.difficulty)?i:-1).filter(i=>i>=0);
 const original=Object.fromEntries(levels.map(l=>[l,hist(future.filter(p=>p.difficulty===l))]));
 let rng=0x98f21a4b;const rand=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
 let changed=0,acceptedSwaps=0;
 const sizeLimit=(p,i)=>metrics(p).area<=Math.ceil(metrics(bank[i]).area*1.10);
 for(const i of indices){const p=result[i],q=optimizeGrid(p,{width});validate(q);sameWords(p,q);if(sizeLimit(q,i)&&score(q)>=score(p)&&metrics(q).density>=metrics(p).density)result[i]=q}
 function allows(answer,target,i,j){const minGap=3;return !result.some((p,k)=>k!==i&&k!==j&&p.difficulty===target.difficulty&&Math.abs(day(p)-day(target))<minGap&&words(p).some(e=>e.answer===answer))}
 function rebuild(p,entries,seed){const pool=entries.map(({row,col,number,length,...e})=>e);try{let q={...p,...layout(pool,pool.length,seed,15,true)};sameWords({across:entries,down:[]},q);validate(q);return q}catch{return null}}
 for(const i of indices){
  const partners=indices.filter(j=>j!==i&&result[j].difficulty===result[i].difficulty&&Math.abs(day(result[i])-day(result[j]))>=3);
  for(let z=0;z<swaps&&partners.length;z++){
   const j=partners[Math.floor(rand()*partners.length)],p=result[i],q=result[j],a=words(p),b=words(q);
   const x=Math.floor(rand()*a.length),y=Math.floor(rand()*b.length),u=a[x],v=b[y];
   if(u.answer===v.answer||a.some(e=>e.answer===v.answer)||b.some(e=>e.answer===u.answer)||!allows(u.answer,q,i,j)||!allows(v.answer,p,i,j))continue;
   const aa=a.slice(),bb=b.slice();aa[x]=v;bb[y]=u;
   let pp=rebuild(p,aa,(rng^i)>>>0),qq=rebuild(q,bb,(rng^j^0x12345)>>>0);if(!pp||!qq)continue;
   if(metrics(pp).density>=metrics(p).density-.035&&metrics(qq).density>=metrics(q).density-.035){pp=optimizeGrid(pp,{width:20});qq=optimizeGrid(qq,{width:20});}
   if(!sizeLimit(pp,i)||!sizeLimit(qq,j))continue;
   // Accept only improvements in both players' grids: no density regression and better pair objective.
   const oldp=metrics(p),oldq=metrics(q);
   if(metrics(pp).density+0.000001<oldp.density||metrics(qq).density+0.000001<oldq.density)continue;
   if(score(pp)+score(qq)<=score(p)+score(q)+.0001)continue;
   result[i]=pp;result[j]=qq;acceptedSwaps++;
  }
 }
 for(const i of indices){const p=result[i],q=optimizeGrid(p,{width});validate(q);sameWords(p,q);if(sizeLimit(q,i)&&score(q)>=score(p)&&metrics(q).density>=metrics(p).density)result[i]=q;if(JSON.stringify(result[i].grid)!==JSON.stringify(bank[i].grid))changed++;result[i]={...result[i],gridRevision:revision}}
 assert.deepEqual(result.filter(p=>p.date<from),frozen);assert.deepEqual(result.map(p=>p.id),bank.map(p=>p.id));
 for(const l of levels)assert.deepEqual(hist(result.filter(p=>p.date>=from&&p.difficulty===l)),original[l]);
 for(const i of indices){assert.ok(metrics(result[i]).density+1e-10>=metrics(bank[i]).density,'Density regressed '+bank[i].id);assert.ok(sizeLimit(result[i],i),'Grid exceeds size guard '+bank[i].id)}
 bankCheck(result);
 return {bank:result,from,changed,acceptedSwaps,before:summary(bank,from),after:summary(result,from)};
}
if(require.main===module){const bank=JSON.parse(fs.readFileSync(file,'utf8')),out=refresh(bank,new Date().toISOString().slice(0,10));if(!out.skipped){fs.writeFileSync(file+'.tmp',JSON.stringify(out.bank,null,2)+'\n');fs.renameSync(file+'.tmp',file);console.log('CROSSING_REPORT '+JSON.stringify({from:out.from,changed:out.changed,acceptedSwaps:out.acceptedSwaps,before:out.before,after:out.after}));}else console.log('Crossing refresh already applied or no eligible dates')}
module.exports={refresh,summary,hist};

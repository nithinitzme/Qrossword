'use strict';
// Qrossword by QEC Labs: deterministic rolling generation and structural validation.
function validate(p){
 const fail=m=>{throw Error(`${p.id||"layout"}: ${m}`)}, check=(ok,m)=>{if(!ok)fail(m)};
 const {rows:R,cols:C,grid:g}=p;
 check(Number.isInteger(R)&&Number.isInteger(C)&&R>0&&C>0&&g.length===R&&g.every(r=>r.length===C),"grid shape");
 const filled=new Map(), key=(r,c)=>`${r},${c}`;
 for(let r=0;r<R;r++)for(let c=0;c<C;c++){let x=g[r][c];check(x===""||/^[A-Z]$/.test(x),"invalid cell");if(x)filled.set(key(r,c),x)}
 const runs=new Set(),covered=new Map(),starts=new Set(),answers=new Set();
 for(const [d,dr,dc,list] of [["A",0,1,p.across],["D",1,0,p.down]]){
  check(Array.isArray(list)&&list.length,"missing direction");
  for(const e of list){const {row:r,col:c,answer:a,length:n}=e;
   check(Number.isInteger(r)&&Number.isInteger(c)&&typeof a==="string"&&n===a.length&&n>=3&&/^[A-Z]+$/.test(a)&&!answers.has(a)&&typeof e.clue==="string"&&e.clue.trim(),"invalid or duplicate clue");
   answers.add(a);check(!filled.has(key(r-dr,c-dc))&&!filled.has(key(r+n*dr,c+n*dc)),"entry boundary");
   starts.add(key(r,c));runs.add(`${d}:${r},${c}:${n}`);
   for(let i=0;i<n;i++){const k=key(r+i*dr,c+i*dc);check(filled.get(k)===a[i],"answer mismatch");let ds=covered.get(k)||"";check(!ds.includes(d),"parallel overlap");covered.set(k,ds+d)}
  }
 }
 const actual=new Set();
 for(const k of filled.keys()){const [r,c]=k.split(",").map(Number);for(const [d,dr,dc] of [["A",0,1],["D",1,0]])if(!filled.has(key(r-dr,c-dc))&&filled.has(key(r+dr,c+dc))){let n=2;while(filled.has(key(r+n*dr,c+n*dc)))n++;actual.add(`${d}:${r},${c}:${n}`)}}
 check(covered.size===filled.size&&actual.size===runs.size&&[...actual].every(x=>runs.has(x)),"unclued run");
 const ordered=[...starts].sort((a,b)=>{const [r,c]=a.split(",").map(Number),[s,t]=b.split(",").map(Number);return r-s||c-t});
 check(Object.keys(p.cellNumbers).length===ordered.length&&ordered.every((k,i)=>p.cellNumbers[k]===i+1),"bad numbering");
 check([...p.across,...p.down].every(e=>e.number===p.cellNumbers[key(e.row,e.col)]),"clue number");
 const todo=[filled.keys().next().value],seen=new Set(todo);
 while(todo.length){const [r,c]=todo.pop().split(",").map(Number);for(const k of [key(r+1,c),key(r-1,c),key(r,c+1),key(r,c-1)])if(filled.has(k)&&!seen.has(k)){seen.add(k);todo.push(k)}}
 check(seen.size===filled.size,"disconnected");return true
}

function rng(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}

function layout(pool,count,seed,maxSide=15,daily=false){
 const rand=rng(seed),key=(r,c)=>`${r},${c}`;
 let best=null,bestScore=-Infinity;
 for(let attempt=0;attempt<40;attempt++){
  const cells=new Map(),placed=[];
  function put(e,r,c,d){const dr=d==="D"?1:0,dc=1-dr;for(let i=0;i<e.answer.length;i++){const k=key(r+i*dr,c+i*dc),old=cells.get(k);cells.set(k,{ch:e.answer[i],dirs:(old?.dirs||"")+d})}placed.push({e,r,c,d})}
  const first=pool[Math.floor(rand()*Math.min(pool.length,12))];put(first,0,0,"A");
  let bounds=[0,0,0,first.answer.length-1];
  function candidate(e,r,c,d){const dr=d==="D"?1:0,dc=1-dr,n=e.answer.length;
   if(cells.has(key(r-dr,c-dc))||cells.has(key(r+n*dr,c+n*dc)))return null;
   let cross=0;
   for(let i=0;i<n;i++){const rr=r+i*dr,cc=c+i*dc,old=cells.get(key(rr,cc));if(old){if(old.ch!==e.answer[i]||old.dirs.includes(d))return null;cross++}else if(cells.has(key(rr+dc,cc+dr))||cells.has(key(rr-dc,cc-dr)))return null}
   if(!cross)return null;
   const b=[Math.min(bounds[0],r),Math.max(bounds[1],r+(n-1)*dr),Math.min(bounds[2],c),Math.max(bounds[3],c+(n-1)*dc)];
   if(b[1]-b[0]>=maxSide||b[3]-b[2]>=maxSide)return null;
   return {e,r,c,d,b,cross,score:cross*45-(b[1]-b[0]+1)*(b[3]-b[2]+1)*.28-Math.abs((b[1]-b[0])-(b[3]-b[2]))*1.1+rand()*12}
  }
  while(placed.length<count){
   let chosen=null;const used=new Set(placed.map(x=>x.e.answer));
   for(const e of pool){if(used.has(e.answer))continue;for(const [k,cell] of cells){if(cell.dirs.length!==1)continue;const [r,c]=k.split(",").map(Number),d=cell.dirs==="A"?"D":"A";for(let j=0;j<e.answer.length;j++)if(e.answer[j]===cell.ch){const p=candidate(e,r-(d==="D"?j:0),c-(d==="A"?j:0),d);if(p&&(!chosen||p.score>chosen.score))chosen=p}}}
   if(!chosen)break;put(chosen.e,chosen.r,chosen.c,chosen.d);bounds=chosen.b
  }
  if(placed.length!==count)continue;
  const [r0,r1,c0,c1]=bounds,R=r1-r0+1,C=c1-c0+1,g=Array.from({length:R},()=>Array(C).fill(""));
  for(const [k,v] of cells){const [r,c]=k.split(",").map(Number);g[r-r0][c-c0]=v.ch}
  const starts=[...new Set(placed.map(p=>key(p.r-r0,p.c-c0)))].sort((a,b)=>{const [r,c]=a.split(",").map(Number),[s,t]=b.split(",").map(Number);return r-s||c-t});
  const cellNumbers=Object.fromEntries(starts.map((k,i)=>[k,i+1])), across=[],down=[];
  for(const {e,r,c,d} of placed){const row=r-r0,col=c-c0;const item={...e,row,col,length:e.answer.length,number:cellNumbers[key(row,col)]};(d==="A"?across:down).push(item)}
  across.sort((a,b)=>a.number-b.number);down.sort((a,b)=>a.number-b.number);
  const score=[...cells.values()].filter(c=>c.dirs.length===2).length*60+Math.min(across.length,down.length)*18-R*C*.5-Math.abs(R-C)*2;
  if(score>bestScore){best={rows:R,cols:C,grid:g,cellNumbers,across,down};bestScore=score}
  if(attempt>=(daily?15:7)&&best)break
 }
 if(!best)throw Error(`Unable to build ${count}-word grid`);validate(best);return best
}

function bankCheck(bank){const ids=new Set(),days=new Set();for(const p of bank){validate(p);if(ids.has(p.id))throw Error("Duplicate ID "+p.id);ids.add(p.id);if(p.id.startsWith("qross-")){const k=p.date+":"+p.difficulty;if(days.has(k))throw Error("Duplicate daily track "+k);days.add(k)}}return true}

function maintain(bank,terms,date,days=30){
 const levels=[["easy",6,"Quantum Mini"],["medium",7,"Quantum Explorer"],["hard",8,"QEC Research Challenge"]];
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isInteger(days)||days<1||days>90)throw Error("Invalid date/buffer");
 const start=new Date(date+"T00:00:00Z");if(start.toISOString().slice(0,10)!==date)throw Error("Invalid calendar date");
 const byAnswer=new Map(Object.values(terms).flat().map(t=>[t.answer,t]));
 const out=bank.map(p=>({...p,...Object.fromEntries(['across','down'].map(dir=>[dir,p[dir].map(e=>{const t=byAnswer.get(e.answer);if(!t)throw Error('Missing vocabulary for '+e.answer);return {...e,...t}})]))}));bankCheck(out);
 const earliest=[date,...out.map(p=>p.date)].sort()[0],base=new Date(earliest+"T00:00:00Z");
 for(let i=0;i<days;i++){const d=new Date(start.getTime()+i*86400000),day=d.toISOString().slice(0,10);
  for(const [level,count,title] of levels){if(out.some(p=>p.date===day&&p.difficulty===level))continue;
   const last=new Map(),uses=new Map();for(const p of out.filter(p=>p.date<=day).sort((a,b)=>a.date.localeCompare(b.date)))for(const e of [...p.across,...p.down]){last.set(e.answer,p.date);uses.set(e.answer,(uses.get(e.answer)||0)+1)}
   const sorted=terms[level].slice().sort((a,b)=>(last.get(a.answer)||"").localeCompare(last.get(b.answer)||"")||(uses.get(a.answer)||0)-(uses.get(b.answer)||0)||a.answer.localeCompare(b.answer));
   const seed=Number(day.replace(/-/g,""))+count*991;let grid;
   // Enforce a recent-use cooldown when feasible, then relax it only if no valid grid fits.
   const target=Math.min(14,Math.max(1,Math.floor(sorted.length/count)-1));
   for(let cooldown=target;cooldown>=0&&!grid;cooldown--){
    const eligible=sorted.filter(t=>!last.has(t.answer)||(Date.parse(day)-Date.parse(last.get(t.answer)))/86400000>cooldown);
    if(eligible.length<count)continue;
    for(const n of [...new Set([Math.min(count+4,eligible.length),Math.min(count+8,eligible.length),Math.min(24,eligible.length),eligible.length])]){
     try{grid=layout(eligible.slice(0,n),count,seed+n+cooldown*101,15,true);break}catch{}
    }
   }
   if(!grid)throw Error(`No valid ${level} grid for ${day}`);
   // Repack the exact selected answers to optimize intersections without losing vocabulary diversity.
   const chosen=[...grid.across,...grid.down].map(e=>byAnswer.get(e.answer));
   const quality=p=>{const filled=p.grid.flat().filter(Boolean).length;const cross=[...p.across,...p.down].reduce((n,e)=>n+e.length,0)-filled;return cross/filled+(filled/(p.rows*p.cols))*.04};
   for(let i=1;i<=3;i++){try{const alternative=layout(chosen,count,seed+i*7919,15,true);if(quality(alternative)>quality(grid))grid=alternative}catch{}}
   grid=require('./crossing-optimizer.cjs').optimizeGrid(grid,{width:48});validate(grid);
   out.push({id:`qross-${day}-${level}`,date:day,dayNumber:Math.round((d-base)/86400000)+1,title,difficulty:level,...grid})
  }
 }
 out.sort((a,b)=>a.date.localeCompare(b.date)||["easy","medium","hard"].indexOf(a.difficulty)-["easy","medium","hard"].indexOf(b.difficulty));bankCheck(out);return out
}
module.exports={validate,bankCheck,maintain,layout};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
 const args=process.argv.slice(2),get=(k,d)=>args.includes(k)?args[args.indexOf(k)+1]:d;
 const date=get('--date',new Date().toISOString().slice(0,10)),days=Number(get('--days','30'));
 const read=n=>JSON.parse(fs.readFileSync(path.join(root,n),'utf8'));
 const bank=maintain(read('puzzles.json'),read('data/terms.json'),date,days);
 const dest=path.join(root,'puzzles.json');fs.writeFileSync(dest+'.tmp',JSON.stringify(bank,null,2)+'\n');fs.renameSync(dest+'.tmp',dest);
 const daily=bank.filter(p=>p.date===date);fs.writeFileSync(path.join(root,'social_post.json'),JSON.stringify({date,text:'A little quantum. Every day. Three fresh Qrossword challenges from QEC Labs: Mini, Explorer and Research. https://qrossword.qeclabs.com/',editions:daily.map(p=>({id:p.id,title:p.title,words:p.across.length+p.down.length}))},null,2)+'\n');
 console.log('Validated '+bank.length+' puzzles; rolling buffer through '+bank.at(-1).date);
}

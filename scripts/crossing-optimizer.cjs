'use strict';
// Deterministic bounded beam search over a fixed reviewed answer set.
function metrics(p){
 const entries=[...p.across,...p.down],filled=p.grid.flat().filter(Boolean).length,total=entries.reduce((n,e)=>n+e.answer.length,0),cross=total-filled;
 const cover=new Map();for(const [dir,list] of [[0,p.across],[1,p.down]])for(const e of list)for(let j=0;j<e.answer.length;j++){const k=(e.row+dir*j)+','+(e.col+(1-dir)*j);cover.set(k,(cover.get(k)||0)+1)}
 const per=entries.map(e=>0);let i=0;for(const [dir,list] of [[0,p.across],[1,p.down]])for(const e of list){let n=0;for(let j=0;j<e.answer.length;j++)if(cover.get((e.row+dir*j)+','+(e.col+(1-dir)*j))===2)n++;per[i++]=n}
 return {cross,filled,density:cross/filled,area:p.rows*p.cols,side:Math.max(p.rows,p.cols),weak:per.filter(x=>x<2).length,balance:Math.min(p.across.length,p.down.length),unchecked:filled-cross};
}
function optimizeGrid(base,{width=32,maxSide=15}={}){
 const terms=[...base.across,...base.down].sort((a,b)=>a.answer.localeCompare(b.answer)).map(({row,col,number,length,...e})=>e);
 if(terms.length>10||terms.length<3)return base;
 const n=terms.length,full=(1<<n)-1,total=terms.reduce((s,e)=>s+e.answer.length,0);
 const key=(r,c)=>(r+32)*64+c+32, coords=k=>[(k>>6)-32,(k&63)-32];
 const letters=terms.map(e=>{const m={};for(let i=0;i<e.answer.length;i++)(m[e.answer[i]]??=[]).push(i);return m});
 const val=(ch,d)=>({ch,mask:1<<d});
 function first(i){const a=terms[i].answer,cells=new Map();for(let j=0;j<a.length;j++)cells.set(key(0,j),val(a[j],0));return {cells,placed:[{i,r:0,c:0,d:0}],mask:1<<i,loR:0,hiR:0,loC:0,hiC:a.length-1,cross:0,na:1,nd:0}}
 function score(s,final=false){const rows=s.hiR-s.loR+1,cols=s.hiC-s.loC+1,area=rows*cols,filled=s.cells.size,bal=Math.min(s.na,s.nd);
  // Crossing count dominates. Compactness and direction balance break ties.
  return final?s.cross*100-area*.19-Math.abs(rows-cols)*.8+bal*2:s.cross*100-area*.36-Math.abs(rows-cols)*1.0+bal*4;
 }
 function signature(s){return s.placed.map(p=>[p.i,p.r-s.loR,p.c-s.loC,p.d].join(':')).sort().join('|')}
 function legal(s,i,r,c,d){
  const a=terms[i].answer,L=a.length,dr=d,dc=1-d,mask=1<<d,step=d?64:1,k0=key(r,c);
  if(s.cells.has(k0-step)||s.cells.has(k0+L*step))return null;
  const loR=Math.min(s.loR,r),hiR=Math.max(s.hiR,r+dr*(L-1)),loC=Math.min(s.loC,c),hiC=Math.max(s.hiC,c+dc*(L-1));
  if(hiR-loR>=maxSide||hiC-loC>=maxSide)return null;
  let cross=0;const orth=d?1:64;
  for(let j=0;j<L;j++){const k=k0+j*step,x=s.cells.get(k);if(x){if(x.ch!==a[j]||(x.mask&mask))return null;cross++}else if(s.cells.has(k-orth)||s.cells.has(k+orth))return null}
  if(!cross)return null;
  return {i,r,c,d,loR,hiR,loC,hiC,cross};
 }
 function extend(s,p){const a=terms[p.i].answer,step=p.d?64:1,k0=key(p.r,p.c),mask=1<<p.d,cells=new Map(s.cells);for(let j=0;j<a.length;j++){const k=k0+j*step,old=cells.get(k);cells.set(k,{ch:a[j],mask:(old?.mask||0)|mask})}return {cells,placed:[...s.placed,p],mask:s.mask|(1<<p.i),loR:p.loR,hiR:p.hiR,loC:p.loC,hiC:p.hiC,cross:s.cross+p.cross,na:s.na+(p.d===0?1:0),nd:s.nd+(p.d===1?1:0)}}
 function make(s){const rows=s.hiR-s.loR+1,cols=s.hiC-s.loC+1,grid=Array.from({length:rows},()=>Array(cols).fill(''));for(const [k,v] of s.cells){const [r,c]=coords(k);grid[r-s.loR][c-s.loC]=v.ch}const starts=[...new Set(s.placed.map(p=>key(p.r-s.loR,p.c-s.loC)))].sort((a,b)=>a-b),cellNumbers=Object.fromEntries(starts.map((k,i)=>[coords(k).join(','),i+1])),across=[],down=[];for(const p of s.placed){const row=p.r-s.loR,col=p.c-s.loC,e=terms[p.i],item={...e,row,col,length:e.answer.length,number:cellNumbers[row+','+col]};(p.d?down:across).push(item)}across.sort((a,b)=>a.number-b.number);down.sort((a,b)=>a.number-b.number);return {rows,cols,grid,cellNumbers,across,down}}
 let beam=terms.map((_,i)=>first(i));
 for(let depth=1;depth<n;depth++){
  const next=[],seen=new Set();
  for(const s of beam){
   const candidates=[],placementKeys=new Set();
   for(const [k,x] of s.cells){if(x.mask===3)continue;const [r,c]=coords(k),d=x.mask===1?1:0;for(let i=0;i<n;i++){if(s.mask&(1<<i))continue;for(const j of letters[i][x.ch]||[]){const rr=r-d*j,cc=c-(1-d)*j,pk=i+','+rr+','+cc+','+d;if(placementKeys.has(pk))continue;placementKeys.add(pk);const p=legal(s,i,rr,cc,d);if(!p)continue;const R=p.hiR-p.loR+1,C=p.hiC-p.loC+1;p.rank=p.cross*100-R*C*.36-Math.abs(R-C)+Math.min(s.na+(d===0),s.nd+(d===1))*4;candidates.push(p)}}}
   candidates.sort((a,b)=>b.rank-a.rank||a.i-b.i||a.r-b.r||a.c-b.c||a.d-b.d);
   // Keep several alternatives per partial grid rather than just its greedy winner.
   for(const p of candidates.slice(0,width)){const child=extend(s,p),sig=signature(child);if(seen.has(sig))continue;seen.add(sig);child.rank=score(child,depth===n-1);next.push(child)}
  }
  if(!next.length)return base;
  next.sort((a,b)=>b.rank-a.rank);
  // Protect variety of word subsets during early search so the same easy prefix does not monopolize the beam.
  const groups=new Map(),kept=[],deferred=[];for(const s of next){const count=groups.get(s.mask)||0;if(count<Math.max(3,Math.ceil(width/4))){kept.push(s);groups.set(s.mask,count+1)}else deferred.push(s);if(kept.length===width)break}
  beam=kept.concat(deferred.slice(0,Math.max(0,width-kept.length)));
 }
 function better(a,b){const x=metrics(a),y=metrics(b);if(x.cross!==y.cross)return x.cross>y.cross;if(x.weak!==y.weak)return x.weak<y.weak;if(x.area!==y.area)return x.area<y.area;return x.balance>y.balance}
 let best=base;for(const s of beam){if(s.mask!==full)continue;const q=make(s);if(better(q,best))best=q}
 return best===base?base:{...base,...best};
}
module.exports={metrics,optimizeGrid};

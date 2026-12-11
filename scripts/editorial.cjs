'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n)),json=n=>JSON.parse(read(n));
const termsPath='data/terms.json',ledgerPath='data/editorial-review.json',approvalPath='data/editorial-approval.json';
function digest(){return crypto.createHash('sha256').update(read(termsPath)).update('\0').update(read(ledgerPath)).digest('hex');}
function validateReview(){
 const terms=Object.entries(json(termsPath)).flatMap(([level,arr])=>arr.map(t=>({...t,level}))), rows=json(ledgerPath).entries;
 if(terms.length!==rows.length||new Set(terms.map(t=>t.answer)).size!==terms.length||new Set(rows.map(r=>r.answer)).size!==rows.length)throw Error('Missing or duplicate editorial entries');
 const map=new Map(rows.map(r=>[r.answer,r]));
 for(const t of terms){
  const r=map.get(t.answer);
  if(!r||r.track!==t.level||r.source!==t.refUrl)throw Error('Stale review for '+t.answer);
  for(const k of ['clue','hint','explanation','ref','refUrl','topic'])if(typeof t[k]!=='string'||!t[k].trim())throw Error('Missing '+k+' for '+t.answer);
  if(!/^https:\/\//.test(t.refUrl)||t.clue.trim()===t.explanation.trim())throw Error('Invalid educational metadata: '+t.answer);
  for(const k of ['definition','ambiguity','history','reference','explanation','hint','difficulty','claimType','editorialApproval'])if(typeof r[k]!=='string'||!r[k].trim())throw Error('Missing review field '+k+' for '+t.answer);
 }
 return digest();
}
function checkApproval(){
 const expected=validateReview(),a=json(approvalPath);
 if(a.status!=='approved'||!['delegated_ai','human'].includes(a.reviewerType)||a.digest!==expected||typeof a.reviewer!=='string'||!a.reviewer.trim()||typeof a.approvedAt!=='string'||!Number.isFinite(Date.parse(a.approvedAt)))throw Error('Publication blocked: no valid editorial approval for this exact vocabulary and review. Expected digest: '+expected);
 return expected;
}
if(require.main===module){
 const args=process.argv.slice(2),hash=validateReview();
 if(args[0]==='--digest')console.log(hash);
 else if(args[0]==='--approve'){
  const reviewer=args[1],confirmed=args[2];
  if(!reviewer||confirmed!==hash)throw Error('Explicit named approval and exact digest required: '+hash);
  fs.writeFileSync(path.join(root,approvalPath),JSON.stringify({status:'approved',reviewer,reviewerType:'human',digest:hash,approvedAt:new Date().toISOString(),statement:'I reviewed the vocabulary and editorial ledger, including open limitations, and approve publication of this exact content.'},null,2)+'\n');
  console.log('Recorded editorial approval by '+reviewer);
 }else if(args[0]==='--check')console.log('Approved vocabulary: '+checkApproval());
 else console.log('Editorial metadata valid: '+hash);
}
module.exports={validateReview,checkApproval,digest};

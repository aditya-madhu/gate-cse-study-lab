/* Timing statistics for submitted practice attempts. */
function createGateTimeMath() {
'use strict';
const D=window.GateAccuracyMath;
const blank=day=>({day,total:0,timed:0,seconds:0,correct:0,correctSeconds:0,wrong:0,wrongSeconds:0,fast:0,medium:0,slow:0});
const avg=r=>r.timed?r.seconds/r.timed:null;
function aggregate(questions,records,subject='',mode='all',now=Date.now()){
 const days=new Map(),bySubject=new Map(),today=D.dayOf(now);
 for(const q of questions){
  if(subject&&q.subject!==subject)continue;
  const seen=new Set(),daily=new Set();
  const attempts=(records[q.id]?.attempts||[]).map(a=>({...a,ms:Date.parse(a.date)})).filter(a=>typeof a.id==='string'&&typeof a.correct==='boolean'&&Number.isFinite(a.ms)&&a.ms<=now).sort((a,b)=>a.ms-b.ms||a.id.localeCompare(b.id));
  for(const a of attempts){
   if(seen.has(a.id))continue;seen.add(a.id);
   const day=D.dayOf(a.ms);
   if(mode==='daily'&&daily.has(day))continue;daily.add(day);
   if(!days.has(day))days.set(day,blank(day));
   if(!bySubject.has(q.subject))bySubject.set(q.subject,new Map());
   const sm=bySubject.get(q.subject);if(!sm.has(day))sm.set(day,blank(day));
   for(const row of [days.get(day),sm.get(day)]){
    row.total++;
    if(typeof a.seconds!=='number'||!Number.isFinite(a.seconds)||a.seconds<0)continue;
    row.timed++;row.seconds+=a.seconds;
    if(a.correct){row.correct++;row.correctSeconds+=a.seconds;}
    else{row.wrong++;row.wrongSeconds+=a.seconds;}
    row[a.seconds<120?'fast':a.seconds<180?'medium':'slow']++;
   }
   if(mode==='first')break;
  }
 }
 return {days,bySubject,today};
}
function sum(days,start=-Infinity,end=Infinity){
 const r=blank(null);
 for(const [d,v] of days)if(d>=start&&d<=end)for(const k of Object.keys(r))if(k!=='day')r[k]+=v[k];
 return r;
}
function rowsFor(result,start,end){
 const rows=[];const rolling=sum(result.days,start-6,start-1);
 for(let d=start;d<=end;d++){
  const r=result.days.get(d)||blank(d),old=result.days.get(d-7);
  if(d>start&&old){rolling.timed-=old.timed;rolling.seconds-=old.seconds;}
  rolling.timed+=r.timed;rolling.seconds+=r.seconds;
  rows.push({...r,average:avg(r),rolling:avg(rolling),rollingCount:rolling.timed});
 }
 return rows;
}
function summarize(result,start,end,rows){
 const period=sum(result.days,start,end),overall=sum(result.days),today=result.days.get(result.today)||blank(result.today);
 const last=sum(result.days,end-6,end),prior=sum(result.days,end-13,end-7);
 const a=avg(last),b=avg(prior);let fastest=null,slowest=null;
 for(const r of rows)if(r.timed){if(!fastest||r.average<=fastest.average)fastest=r;if(!slowest||r.average>=slowest.average)slowest=r;}
 return {period,overall,today,last,prior,fastest,slowest,change:a===null||b===null?null:a-b};
}
return {aggregate,sum,rowsFor,summarize,avg};
}
window.GateTimeMath=createGateTimeMath();

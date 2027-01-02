/* Historical accuracy calculations. Pure functions; no network or writes. */
function createGateAccuracyMath() {
'use strict';
const DAY=86400000, IST=19800000;
const dayOf=ms=>Math.floor((ms+IST)/DAY);
const key=d=>new Date(d*DAY).toISOString().slice(0,10);
function fromKey(s){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return NaN;
 const d=Date.parse(s+'T00:00:00Z')/DAY;
 return Number.isInteger(d)&&key(d)===s?d:NaN;
}
const emptyDay=day=>({day,total:0,correct:0,incorrect:0,unique:0});
const rate=r=>r.total?100*r.correct/r.total:null;
function aggregate(questions,records,subject='',mode='all',now=Date.now()){
 const today=dayOf(now),days=new Map(),bySubject=new Map();
 for(const q of questions){
  if(subject&&q.subject!==subject)continue;
  const seen=new Set(),daily=new Set();
  const attempts=(records[q.id]?.attempts||[]).map(a=>({...a,ms:Date.parse(a.date)}))
   .filter(a=>typeof a.correct==='boolean'&&typeof a.id==='string'&&Number.isFinite(a.ms)&&a.ms<=now)
   .sort((a,b)=>a.ms-b.ms||a.id.localeCompare(b.id));
  for(const a of attempts){
   if(seen.has(a.id))continue;
   seen.add(a.id);
   const d=dayOf(a.ms),firstToday=!daily.has(d);
   if(mode==='daily'&&!firstToday)continue;
   if(!days.has(d))days.set(d,emptyDay(d));
   if(!bySubject.has(q.subject))bySubject.set(q.subject,new Map());
   const sm=bySubject.get(q.subject);
   if(!sm.has(d))sm.set(d,emptyDay(d));
   for(const r of [days.get(d),sm.get(d)]){
    r.total++;r.correct+=Number(a.correct);r.incorrect+=Number(!a.correct);r.unique+=Number(firstToday);
   }
   daily.add(d);
   if(mode==='first')break;
  }
 }
 return {today,days,bySubject};
}
function sum(days,start=-Infinity,end=Infinity){
 const r={total:0,correct:0,incorrect:0,unique:0};
 for(const [d,v] of days)if(d>=start&&d<=end)for(const k of Object.keys(r))r[k]+=v[k];
 return r;
}
function bounds(result,range,start='',end=''){
 const today=result.today;
 if(range==='all')return [[...result.days.keys()].sort((a,b)=>a-b)[0]??today,today];
 if(range==='custom'){
  const a=fromKey(start),b=fromKey(end);
  return Number.isInteger(a)&&Number.isInteger(b)&&a<=b&&b<=today?[a,b]:null;
 }
 return ['7','30','90'].includes(range)?[today-Number(range)+1,today]:null;
}
function rowsFor(result,start,end){
 const rows=[];let rolling=sum(result.days,start-6,start-1);
 for(let d=start;d<=end;d++){
  const row=result.days.get(d)||emptyDay(d);
  if(d>start){const old=result.days.get(d-7);if(old){rolling.total-=old.total;rolling.correct-=old.correct;}}
  rolling.total+=row.total;rolling.correct+=row.correct;
  rows.push({...row,accuracy:rate(row),rolling:rate(rolling),rollingTotal:rolling.total});
 }
 return rows;
}
function summarize(result,start,end,rows){
 const period=sum(result.days,start,end),overall=sum(result.days);
 const today=result.days.get(result.today)||emptyDay(result.today);
 let best=null,worst=null,active=0;
 for(const r of rows)if(r.total){
  active++;
  if(!best||r.accuracy>=best.accuracy)best=r;
  if(!worst||r.accuracy<=worst.accuracy)worst=r;
 }
 const last=sum(result.days,end-6,end),prior=sum(result.days,end-13,end-7);
 const a=rate(last),b=rate(prior);
 return {period,overall,today,best,worst,active,last,prior,change:a===null||b===null?null:a-b};
}
return {dayOf,key,fromKey,emptyDay,rate,aggregate,sum,bounds,rowsFor,summarize};
}
window.GateAccuracyMath=createGateAccuracyMath();

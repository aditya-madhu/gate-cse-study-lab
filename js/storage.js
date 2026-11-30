/* Stable data model, backup schema, progress calculations. */
'use strict';
const Q=window.QUESTIONS, byId=new Map(Q.map(q=>[q.id,q])), subjects=[...new Set(Q.map(q=>q.subject))];
const KEY='gateStudyLab.v1.690', FORMAT='gate-study-lab-backup-v1';
const $=id=>document.getElementById(id), app=$('app');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=(a,b)=>b?100*a/b:0, percent=(a,b)=>pct(a,b).toFixed(2)+'%', uniq=a=>[...new Set(a)];
const empty=()=>({version:1,records:{},theme:'light',session:null});
let storageKey=KEY;
let state=empty(), storageError='', view='dashboard', subjectDetail='', filters={subject:'',topic:'',subtopic:'',status:'all',query:''}, selected=[], showingResult=false, timerStart=Date.now(), activeId='', toastTimer, historyFilter='';
try{const raw=localStorage.getItem(KEY);if(raw)state=validateState(JSON.parse(raw));else localStorage.setItem(KEY,JSON.stringify(state));}catch(e){storageError='Local storage is unavailable or could not be read. Your session may not persist; export a backup before closing.';}
function validateState(o){if(!o||typeof o!=='object'||!o.records||typeof o.records!=='object'||Array.isArray(o.records))throw Error('Invalid progress data');let out=empty();out.theme=o.theme==='dark'?'dark':'light';for(const [id,r] of Object.entries(o.records)){if(!byId.has(id)||!r||typeof r!=='object')continue;let attempts=Array.isArray(r.attempts)?r.attempts:[];let seen=new Set();attempts=attempts.filter(a=>a&&typeof a==='object'&&typeof a.correct==='boolean'&&typeof a.answer==='string'&&Number.isFinite(Date.parse(a.date))&&typeof a.id==='string'&&a.id.length>0&&a.id.length<=180&&!seen.has(a.id)&&(seen.add(a.id),true)).map(a=>({id:a.id,date:a.date,answer:a.answer.slice(0,200),correct:a.correct,seconds:typeof a.seconds==='number'&&Number.isFinite(a.seconds)&&a.seconds>=0?a.seconds:null,marks:typeof a.marks==='number'&&Number.isFinite(a.marks)?a.marks:null,maxMarks:typeof a.maxMarks==='number'&&Number.isFinite(a.maxMarks)?a.maxMarks:null,practiceMarks:!!a.practiceMarks}));out.records[id]={attempts,bookmarked:!!r.bookmarked,review:!!r.review,note:typeof r.note==='string'?r.note.slice(0,50000):''};}if(o.session&&Array.isArray(o.session.ids)){let ids=uniq(o.session.ids.filter(id=>byId.has(id)));if(ids.length)out.session={ids,index:Math.min(Math.max(0,Number.isInteger(o.session.index)?o.session.index:0),ids.length-1),until:!!o.session.until,label:String(o.session.label||'Saved practice').slice(0,100),done:!!o.session.done};}return out;}
function saveLocal(){try{localStorage.setItem(storageKey,JSON.stringify(state));storageError='';}catch(e){storageError='Progress could not be saved to this browser. Export a JSON backup now to preserve your work.';} $('storageWarning').textContent=storageError;updateSide();}
function save(){saveLocal();window.GateCloud?.changed();}
function rec(q){return state.records[typeof q==='string'?q:q.id]||{attempts:[],bookmarked:false,review:false,note:''};}
function ensure(q){const id=typeof q==='string'?q:q.id;return state.records[id]||(state.records[id]={attempts:[],bookmarked:false,review:false,note:''});}
function latest(q){return rec(q).attempts.at(-1);}
function status(q){let a=latest(q);return a?(a.correct?'correct':'incorrect'):'unattempted';}
function wrongCount(q){return rec(q).attempts.filter(a=>!a.correct).length;}
function stats(qs){let s={total:qs.length,unattempted:0,correct:0,incorrect:0,bookmarked:0,review:0,attempts:0,historyCorrect:0,previousWrong:0,repeatWrong:0,marks:0,maxMarks:0};for(const q of qs){let r=rec(q);s[status(q)]++;s.bookmarked+=+r.bookmarked;s.review+=+r.review;let w=0;for(const a of r.attempts){s.attempts++;s.historyCorrect+=+a.correct;w+=+!a.correct;s.marks+=a.marks||0;s.maxMarks+=a.maxMarks||0;}s.previousWrong+=+(w>0);s.repeatWrong+=+(w>=2);}s.attempted=s.correct+s.incorrect;return s;}

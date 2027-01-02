/* Stable data model, backup schema, progress calculations. */
'use strict';
const Q=window.QUESTIONS, byId=new Map(Q.map(q=>[q.id,q])), subjects=[...new Set(Q.map(q=>q.subject))];

// Keep the PDF bank out of the PYQ pool. Register stable IDs before restoring
// sessions and notes, without fetching the subject sets on every dashboard load.
/** @type {Record<string, [string, number, Array<[number, string]>]>} */
const bankCatalog = {"COA": ["Computer Organization & Architecture", 175, [[1, "CPU registers and instruction formats"], [23, "Instruction encoding and addressing"], [48, "CPU performance and control units"], [67, "Floating-point numbers and serial I/O"], [83, "DMA, interrupts and memory chips"], [113, "Memory hierarchy and direct mapping"], [135, "Cache organization and disk DMA"], [153, "Cache, disk access and pipelines"]]], "OS": ["Operating Systems", 117, [[1, "Processes, threads and CPU scheduling"], [21, "Preemption, priorities and CPU utilization"], [32, "Concurrency, locks and semaphores"], [51, "Deadlocks, paging and address translation"], [67, "Virtual memory and page replacement"], [83, "Paging, file systems and disk scheduling"], [104, "DMA and interrupts"], [108, "Instructions and control memory"], [112, "Floating point, memory and caches"]]], "DE": ["Digital Logic", 137, [[1, "Boolean algebra and logic gates"], [21, "Gate synthesis, adders and Karnaugh maps"], [37, "Combinational logic and multiplexers"], [54, "Decoders, subtractors and minimization"], [75, "Number systems and counters"], [90, "Flip-flops, registers and ripple counters"], [106, "Sequential logic and number codes"], [121, "Converters, CMOS and timing"]]], "DBMS": ["Database Management Systems", 87, [[1, "Functional dependencies and keys"], [11, "Normalization, decomposition and joins"], [21, "Relational algebra"], [28, "SQL queries and aggregation"], [40, "SQL with repeated movie titles"], [41, "Tuple relational calculus"], [46, "File organization and indexing"], [61, "Transactions and locking"], [69, "Candidate keys and superkeys"], [71, "Keys and ER modelling"], [77, "Referential integrity and recovery"], [81, "Dependencies, relational algebra and SQL"], [86, "Secondary indexes"]]], "ALG": ["Algorithms", 19, [[1, "Asymptotic analysis"], [3, "Recurrences and control flow"], [7, "Loops, comparisons and sorting"], [11, "Arrays, heaps and selection"], [16, "Merging and graph algorithms"]]], "GO1": ["GO Test 1", 65, [[1, "General Aptitude"], [11, "GATE CS · 1 mark"], [36, "GATE CS · 2 marks"]]], "GO2": ["GO Test 2", 65, [[1, "General Aptitude"], [11, "GATE CS · 1 mark"], [36, "GATE CS · 2 marks"]]]};
const bankQuestions = [];
for (const [code,[subject,count,lectures]] of Object.entries(bankCatalog)) {
  for(let n=1;n<=count;n++){
    const ix=lectures.filter(([start])=>start<=n).length-1;
    const sourceId='Q'+String(n).padStart(3,'0');
    const aimt=code.startsWith('GO');
    const id=(aimt?'AIMT_':'S1500_')+code+'_'+sourceId;
    const q={id,bank:code,subject,n,sourceId,topic:lectures[ix][1],aimt,subtopic:aimt?lectures[ix][1]:code==='DBMS'&&n>=69&&n<=70?'Extra questions':'Lecture '+String(ix+1).padStart(2,'0'),
      year:aimt?'AIMT':'Super 1500',exam:aimt?'AIMT':'Super 1500',title:code+' '+sourceId,images:[],detailed:true,theory:''};
    bankQuestions.push(q);
    byId.set(id,q);
  }
}
const KEY='gateStudyLab.v1.690', FORMAT='gate-study-lab-backup-v1';
/** @template {string} K
 * @param {K} id
 * @returns {StudyElement<K>}
 */
function $(id){return /** @type {StudyElement<K>} */(document.getElementById(id));}
const app=$('app');
/** @param {Event} event */
function changedField(event){
 return /** @type {HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement} */(event.target);
}
/** @param {Event} event */
function changedInput(event){return /** @type {HTMLInputElement} */(event.target);}
/** @param {Event} event */
function eventElement(event){return /** @type {HTMLElement|SVGElement} */(event.target);}

const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=(a,b)=>b?100*a/b:0, percent=(a,b)=>pct(a,b).toFixed(2)+'%', uniq=a=>[...new Set(a)];
const PLAN_FIELDS=[['notes','Notes revise'],['pyq','PYQ'],['test','Test'],['revise2','Revise 2']];
const EXAM_DATES=['auto','2027-02-06','2027-02-07','2027-02-13','2027-02-14','2027-02-20','2027-02-21'];
const empty=()=>({version:1,records:{},theme:'light',session:null,bankSession:null,milestones:{},examDate:null,dailyGoal:null,revisionDays:null,library:{},mistakes:{},mocks:{},tasks:{}});
let storageKey=KEY;
let state=empty(), storageError='', view='dashboard', subjectDetail='', filters={subject:'',topic:'',subtopic:'',status:'all',query:''}, selected=[], showingResult=false, activeId='', toastTimer, historyFilter='';
const MISTAKE_TYPES=['Concept gap','Calculation error','Forgot formula','Misread question','Time pressure','Guess','Other'];
const NOTE_TYPES=['Formula','Concept','Shortcut','Mistake','Important fact','Code snippet'];
const validKey=k=>typeof k==='string'&&/^[A-Za-z0-9_-]{1,180}$/.test(k)&&!['__proto__','constructor','prototype'].includes(k);
const cleanText=(s,n)=>typeof s==='string'?s.slice(0,n):'';
function cleanExtras(o,out){
 for(const [id,v] of Object.entries(o.tasks&&typeof o.tasks==='object'&&!Array.isArray(o.tasks)?o.tasks:{})){
  if(!validKey(id)||!v||!Number.isFinite(v.updated)||v.updated<0)continue;
  if(v.deleted===true){out.tasks[id]={updated:v.updated,deleted:true};continue;}
  if(!subjects.includes(v.subject)||typeof v.title!=='string'||!v.title.trim())continue;
  out.tasks[id]={subject:v.subject,title:cleanText(v.title.trim(),500),note:cleanText(v.note,12000),done:v.done===true,created:Number.isFinite(v.created)&&v.created>=0?v.created:v.updated,updated:v.updated,deleted:false};
 }
 for(const [id,v] of Object.entries(o.library||{})){
  if(!validKey(id)||!v||!Number.isFinite(v.updated))continue;
  const bank=v.bank===true||!!byId.get(v.qid)?.bank;
  const allowed=bank?Object.values(bankCatalog).map(([name])=>name):subjects;
  out.library[id]={updated:v.updated,deleted:!!v.deleted,title:cleanText(v.title,200),subject:allowed.includes(v.subject)?v.subject:'',topic:cleanText(v.topic,200),type:NOTE_TYPES.includes(v.type)?v.type:'Concept',formula:cleanText(v.formula,2000),body:cleanText(v.body,12000),tags:cleanText(v.tags,300),favorite:!!v.favorite,bank,qid:byId.has(v.qid)?v.qid:''};
 }
 for(const [id,v] of Object.entries(o.mistakes||{})){
  if(!validKey(id)||!v||!byId.has(v.qid)||!Number.isFinite(v.updated))continue;
  out.mistakes[id]={qid:v.qid,reason:MISTAKE_TYPES.includes(v.reason)?v.reason:'',updated:v.updated};
 }
 for(const [id,v] of Object.entries(o.mocks||{})){
  if(!validKey(id)||!v||!Number.isFinite(v.updated)||!StudyContracts.timestamp(v.started)||!StudyContracts.timestamp(v.deadline)||v.deadline<=v.started||!Array.isArray(v.ids))continue;
  const ids=uniq(v.ids.filter(k=>byId.has(k)&&!byId.get(k).bank)).slice(0,65);if(!ids.length)continue;
  const answers={},review={};for(const k of ids){if(typeof v.answers?.[k]==='string')answers[k]=v.answers[k].slice(0,200);if(v.review?.[k])review[k]=true;}
  out.mocks[id]={ids,answers,review,index:Math.max(0,Math.min(ids.length-1,Number.isInteger(v.index)?v.index:0)),started:v.started,deadline:v.deadline,updated:v.updated,submitted:!!v.submitted,label:cleanText(v.label,100)};
 }
}
function validateState(o){if(!o||typeof o!=='object'||!o.records||typeof o.records!=='object'||Array.isArray(o.records))throw Error('Invalid progress data');let out=empty();out.theme=o.theme==='dark'?'dark':'light';out.examDate=EXAM_DATES.includes(o.examDate)?o.examDate:null;out.dailyGoal=Number.isInteger(o.dailyGoal)&&o.dailyGoal>=1&&o.dailyGoal<=690?o.dailyGoal:null;out.revisionDays=Number.isInteger(o.revisionDays)&&o.revisionDays>=0&&o.revisionDays<=365?o.revisionDays:null;for(const s of subjects){const r=o.milestones?.[s];if(r&&typeof r==='object'){const item={};for(const [f] of PLAN_FIELDS)if(typeof r[f]==='boolean')item[f]=r[f];if(Object.keys(item).length)out.milestones[s]=item;}}for(const [id,r] of Object.entries(o.records)){if(!byId.has(id)||!r||typeof r!=='object')continue;let attempts=Array.isArray(r.attempts)?r.attempts:[];let seen=new Set();attempts=attempts.filter(a=>a&&typeof a==='object'&&typeof a.correct==='boolean'&&typeof a.answer==='string'&&typeof a.date==='string'&&Number.isFinite(Date.parse(a.date))&&typeof a.id==='string'&&a.id.length>0&&a.id.length<=180&&!seen.has(a.id)&&(seen.add(a.id),true)).map(a=>({id:a.id,date:a.date,answer:a.answer.slice(0,byId.get(id).bank?5000:200),correct:a.correct,seconds:typeof a.seconds==='number'&&Number.isFinite(a.seconds)&&a.seconds>=0?a.seconds:null,marks:typeof a.marks==='number'&&Number.isFinite(a.marks)?a.marks:null,maxMarks:typeof a.maxMarks==='number'&&Number.isFinite(a.maxMarks)?a.maxMarks:null,practiceMarks:!!a.practiceMarks}));attempts.sort(StudyContracts.compareAttempts);out.records[id]={attempts,bookmarked:!!r.bookmarked,review:!!r.review,note:typeof r.note==='string'?r.note.slice(0,50000):''};}
// Old backups could contain a mixed bookmarks session. Split it without
// losing the position of the current question in its own collection.
function restoreSession(session, bank){
 if(!Array.isArray(session?.ids))return null;
 const ids=uniq(session.ids.filter(id=>byId.has(id)&&Boolean(byId.get(id).bank)===bank));
 if(!ids.length)return null;
 const current=session.ids[session.index];
 return {ids,index:Math.max(0,ids.indexOf(current)),until:!!session.until,
   label:String(session.label||'Saved practice').slice(0,100),done:!!session.done};
}
out.session=restoreSession(o.session,false);
out.bankSession=restoreSession(o.bankSession,true)||restoreSession(o.session,true);
cleanExtras(o,out);return out;}
try{const raw=localStorage.getItem(KEY);if(raw)state=validateState(JSON.parse(raw));else localStorage.setItem(KEY,JSON.stringify(state));}catch{storageError='Local storage is unavailable or could not be read. Your session may not persist; export a backup before closing.';}
function persistSnapshot(snapshot){
 try{
  localStorage.setItem(storageKey,JSON.stringify(snapshot));
  storageError='';
 }catch{
  storageError='Progress could not be saved to this browser. Export a JSON backup now to preserve your work.';
 }
 $('storageWarning').textContent=storageError;
 return !storageError;
}
function saveLocal(){persistSnapshot(state);updateSide();refreshRail();}
function save(){saveLocal();window.GateCloud?.changed();}
function rec(q){return state.records[typeof q==='string'?q:q.id]||{attempts:[],bookmarked:false,review:false,note:''};}
function ensure(q){const id=typeof q==='string'?q:q.id;return state.records[id]||(state.records[id]={attempts:[],bookmarked:false,review:false,note:''});}
function latest(q){return rec(q).attempts.at(-1);}
function questionStatus(q){let a=latest(q);return a?(a.correct?'correct':'incorrect'):'unattempted';}
function wrongCount(q){return rec(q).attempts.filter(a=>!a.correct).length;}
function stats(qs){let s={total:qs.length,unattempted:0,correct:0,incorrect:0,bookmarked:0,review:0,attempts:0,historyCorrect:0,previousWrong:0,repeatWrong:0,marks:0,maxMarks:0};for(const q of qs){let r=rec(q);s[questionStatus(q)]++;s.bookmarked+=+r.bookmarked;s.review+=+r.review;let w=0;for(const a of r.attempts){s.attempts++;s.historyCorrect+=+a.correct;w+=+!a.correct;s.marks+=a.marks||0;s.maxMarks+=a.maxMarks||0;}s.previousWrong+=+(w>0);s.repeatWrong+=+(w>=2);}s.attempted=s.correct+s.incorrect;return s;}


/* Daily activity derived from existing attempts, using Indian calendar days. */
function createGateActivity() {
'use strict';
const DAY=86400000, IST=19800000;
const dateKey=ms=>new Date(ms+IST).toISOString().slice(0,10);
const dayStart=key=>Date.parse(key+'T00:00:00+05:30');
const defaults=()=>({range:'7',mode:'unique',subject:'',selectedDay:''});
let preferences={},owner=null,lastDay=dateKey(Date.now());
function aggregate(questions,records,subjectFilter='',countMode='unique',now=Date.now()){
 const today=dateKey(now),days=new Map();
 for(const q of questions){
  if(subjectFilter&&q.subject!==subjectFilter)continue;
  for(const a of records[q.id]?.attempts||[]){
   const ms=Date.parse(a.date);if(!Number.isFinite(ms)||ms>now)continue;
   const day=dateKey(ms);let d=days.get(day);
   if(!d){d={day,attempts:0,attemptCorrect:0,unique:new Map()};days.set(day,d);}
   d.attempts++;if(a.correct)d.attemptCorrect++;
   const prev=d.unique.get(q.id);
   if(!prev||ms>=prev.ms)d.unique.set(q.id,{ms,correct:!!a.correct});
  }
 }
 const out=new Map();
 for(const [day,d] of days){
  const total=countMode==='attempts'?d.attempts:d.unique.size;
  const correct=countMode==='attempts'?d.attemptCorrect:[...d.unique.values()].filter(a=>a.correct).length;
  out.set(day,{day,total,correct,incorrect:total-correct});
 }
 return {today,days:out};
}
const emptyDay=day=>({day,total:0,correct:0,incorrect:0});
function periodRows(result,period){
 const today=dayStart(result.today),earliest=[...result.days.keys()].sort()[0]||result.today;
 const start=period==='all'?dayStart(earliest):today-(Number(period)-1)*DAY;
 const length=Math.max(1,Math.round((today-start)/DAY)+1);
 // Show daily bars for ordinary ranges; all-time keeps one bar per recorded calendar day.
 return Array.from({length},(_,i)=>{const key=dateKey(start+i*DAY);return result.days.get(key)||emptyDay(key);});
}
function fmtDay(key,weekday=false){return new Intl.DateTimeFormat('en-IN',weekday?{weekday:'short',day:'numeric',month:'short',timeZone:'Asia/Kolkata'}:{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'}).format(dayStart(key));}
function streak(result){let t=dayStart(result.today),n=0;if(!result.days.get(result.today)?.total)t-=DAY;while(result.days.get(dateKey(t))?.total){n++;t-=DAY;}return n;}
/* The goal covers the entire bank, not the chart's subject or attempt filters. */
function planGoal(questions,records,examDate,now=Date.now(),revisionDays=20){
 const reserve=Number.isInteger(revisionDays)&&revisionDays>=0&&revisionDays<=365?revisionDays:20;
 const target=examDate&&examDate!=='auto'?examDate:'2027-02-06';
 const deadline=dayStart(target);
 const daysLeft=Math.max(0,Math.ceil((deadline-now)/DAY));
 const studyDays=daysLeft-reserve;
 let remaining=0,newToday=0;
 const today=dateKey(now);
 for(const q of questions){
  let first=Infinity;
  for(const a of records[q.id]?.attempts||[]){
   const t=Date.parse(a.date);if(Number.isFinite(t)&&t<=now)first=Math.min(first,t);
  }
  if(!Number.isFinite(first))remaining++;
  else if(dateKey(first)===today)newToday++;
 }
 const reached=now>=deadline;
 // Base the target on the start of the IST day. The ring already credits newToday.
 const goal=reached?0:Math.ceil((remaining+newToday)/Math.max(1,studyDays));
 return {remaining,newToday,daysLeft,studyDays,goal,reached,revision:studyDays<=0,reserve};
}
function option(value,label,active){return '<option value="'+esc(value)+'" '+(value===active?'selected':'')+'>'+esc(label)+'</option>';}
function refresh(){
 refreshGoalSettings();
 if(view!=='dashboard'&&view!=='bank')return;
 const bank=view==='bank';
 const root=$(bank?'bankDailyActivity':'dailyActivity');if(!root)return;
 if(owner!==storageKey){owner=storageKey;preferences={};}
 const prefs=preferences[view]??=defaults();
 const {range,subject,mode}=prefs;
 const pool=bank?bankQuestions:Q;
 const options=bank?bankSubjects.map(([code,label])=>[bankCatalog[code][0],label]):subjects.map(name=>[name,name]);
 const result=aggregate(pool,state.records,subject,mode),rows=periodRows(result,range);
 const today=result.days.get(result.today)||emptyDay(result.today),plan=planGoal(pool,state.records,state.examDate,Date.now(),state.revisionDays??20),g=plan.goal,left=Math.max(0,g-plan.newToday),pctGoal=g?Math.min(100,plan.newToday/g*100):(plan.remaining===0?100:0);
 const headline=plan.remaining===0?'All questions attempted!':plan.reached?'Exam target date reached':plan.revision?'Revision buffer reached — catch up':left?left+' more new questions to reach your goal':'Daily goal achieved!';
 const sum=rows.reduce((n,d)=>n+d.total,0),best=Math.max(0,...rows.map(d=>d.total)),avg=sum/rows.length;
 const current=rows.find(d=>d.day===prefs.selectedDay)||rows[rows.length-1];
 prefs.selectedDay=current.day;
 const max=Math.max(1,best),width=Math.max(340,rows.length*44);
 const step=width/rows.length,barW=Math.min(32,step*.67);
 const bars=rows.map((d,i)=>{
  const h=d.total/max*90,x=i*step+(step-barW)/2,active=d.day===prefs.selectedDay;
  const label=d.total+' '+d.day.slice(8)+'/'+d.day.slice(5,7)+' · '+fmtDay(d.day)+': '+d.total+' '+(mode==='unique'?'questions':'attempts')+', '+d.correct+' correct, '+d.incorrect+' incorrect';
  return '<g class="activity-bar '+(active?'is-selected':'')+'" tabindex="0" role="button" aria-pressed="'+active+'" data-day="'+d.day+'" aria-label="'+esc(label)+'"><title>'+esc(label)+'</title><rect class="activity-hit" x="'+i*step+'" y="0" width="'+step+'" height="132" rx="4"/><rect class="activity-column '+(d.day===result.today?'is-today':'')+'" x="'+x+'" y="'+(105-Math.max(h,2))+'" width="'+barW+'" height="'+Math.max(h,2)+'" rx="4"/><text class="activity-count" x="'+(i*step+step/2)+'" y="'+(100-Math.max(h,2))+'" text-anchor="middle">'+d.total+'</text> <text class="activity-date" x="'+(i*step+step/2)+'" y="122" text-anchor="middle">'+esc(d.day.slice(8))+'/'+esc(d.day.slice(5,7))+'</text></g>';
 }).join('');
 root.innerHTML='<div class="between activity-heading"><div><h2>Daily study activity</h2><p class="small muted">'+(bank?'Question Bank only':'Practice only')+' · IST</p></div><div class="row activity-filters"><label class="sr-only" for="activityRange">Date range</label><select id="activityRange">'+[['1','Today'],['7','Last 7 days'],['30','Last 30 days'],['90','Last 90 days'],['all','All time']].map(([v,l])=>option(v,l,range)).join('')+'</select><label class="sr-only" for="activitySubject">Subject</label><select id="activitySubject">'+option('','All subjects',subject)+options.map(([name,label])=>option(name,label,subject)).join('')+'</select></div></div>'+
 '<div class="activity-today"><div class="activity-ring" role="img" aria-label="'+plan.newToday+' new questions today, daily goal '+g+'"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="activity-track" cx="60" cy="60" r="48"/><circle class="activity-ring-fill" cx="60" cy="60" r="48" pathLength="100" stroke-dasharray="'+pctGoal+' 100" transform="rotate(-90 60 60)"/></svg><div class="activity-ring-label"><strong>'+plan.newToday+(g?'/'+g:'')+'</strong><span>NEW TODAY</span></div></div><div class="activity-goal-copy"><h3>'+esc(headline)+'</h3><p class="small muted">Today’s accuracy: '+(today.total?(100*today.correct/today.total).toFixed(1)+'%':'—')+'</p><p class="small"><span class="activity-good">'+today.correct+' correct</span> · <span class="activity-bad">'+today.incorrect+' incorrect</span></p></div></div>'+
 '<div class="between activity-chart-head"><span class="small muted">'+(range==='all'?'All recorded days':range==='1'?'Today':'Last '+range+' days')+'</span><div><label class="sr-only" for="activityMode">Counting method</label><select id="activityMode">'+option('unique','Unique questions',mode)+option('attempts','Total attempts',mode)+'</select></div></div>'+
 '<div class="activity-scroll"><svg class="activity-chart" viewBox="0 0 '+width+' 132" style="min-width:'+width+'px" aria-label="Daily activity bar chart"><line class="activity-axis" x1="0" y1="105" x2="'+width+'" y2="105"/>'+bars+'</svg></div>'+
 '<div class="activity-detail" aria-live="polite"><strong>'+esc(fmtDay(current.day,true))+'</strong><span>'+current.total+' '+(mode==='unique'?'questions':'attempts')+' · '+current.correct+' correct · '+current.incorrect+' incorrect · '+(current.total?(100*current.correct/current.total).toFixed(1)+'% accuracy':'no activity')+'</span></div>'+
 '<div class="activity-metrics"><div><strong>'+sum+'</strong><span>Period total</span></div><div><strong>'+best+'</strong><span>Best day</span></div><div><strong>'+avg.toFixed(1)+'</strong><span>Daily average</span></div><div><strong>'+streak(result)+'</strong><span>Study streak (days)</span></div></div><p class="tiny muted activity-foot">'+(mode==='unique'?'Each question counts once per day; correctness uses its last attempt that day.':'Every submitted answer counts, including retries.')+' Zero-activity days are included in averages. The goal ring counts first attempts today across all '+(bank?'Question Bank':'Practice')+' subjects, regardless of chart filters. Retries do not count toward the goal. Change revision days in Backup & settings.</p>';
 $('activityRange').onchange=e=>{prefs.range=changedField(e).value;prefs.selectedDay='';refresh();};
 $('activitySubject').onchange=e=>{prefs.subject=changedField(e).value;prefs.selectedDay='';refresh();};
 $('activityMode').onchange=e=>{prefs.mode=changedField(e).value;refresh();};
 const pick=el=>{prefs.selectedDay=el.dataset.day;const sc=root.querySelector('.activity-scroll'),pos=sc.scrollLeft;refresh();root.querySelector('.activity-scroll').scrollLeft=pos;/** @type {SVGElement} */(root.querySelector('[data-day="'+prefs.selectedDay+'"]'))?.focus({preventScroll:true});};
 /** @type {NodeListOf<SVGElement>} */(root.querySelectorAll('[data-day]')).forEach(el=>{el.onclick=()=>pick(el);el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(el);}};});
 const sc=root.querySelector('.activity-scroll');if(rows.length>7)sc.scrollLeft=sc.scrollWidth;
}
function previewGoalSettings(){
 const input=$('revisionDaysInput'),preview=$('revisionGoalPreview');
 if(!input||!preview)return;
 const raw=input.value.trim(),n=Number(raw);
 if(raw===''||!Number.isInteger(n)||n<0||n>365){preview.textContent='Enter a whole number from 0 to 365.';return;}
 const p=planGoal(Q,state.records,state.examDate,Date.now(),n);
 preview.textContent=p.reached?'Exam target date reached.':p.remaining===0?'All questions attempted.':p.revision?'Revision window reached. Catch-up target: '+p.goal+' questions (one-day minimum denominator).':(p.remaining+p.newToday)+' questions at the start of today ÷ ('+p.daysLeft+' − '+n+') = '+p.goal+' questions/day, rounded up.';
}
function refreshGoalSettings(){
 const input=$('revisionDaysInput');
 if(!input)return;
 if(document.activeElement!==input)input.value=state.revisionDays??20;
 previewGoalSettings();
}
function bindGoalSettings(){
 const input=$('revisionDaysInput'),button=$('revisionDaysSave');if(!input||!button)return;
 input.oninput=previewGoalSettings;
 button.onclick=()=>{const raw=input.value.trim(),n=Number(raw);if(raw===''||!Number.isInteger(n)||n<0||n>365){toast('Enter revision days from 0 to 365.');input.focus();return;}state.revisionDays=n;save();refresh();toast('Daily target settings saved.');};
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();button.click();}};
 refreshGoalSettings();
}
function rollover(){
 const day=dateKey(Date.now());
 if(day===lastDay)return;
 lastDay=day;
 for(const prefs of Object.values(preferences))prefs.selectedDay='';
 refresh();
}
setInterval(rollover,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)rollover();});
return {refresh,aggregate,periodRows,streak,planGoal,bindGoalSettings};
}
window.GateActivity=createGateActivity();

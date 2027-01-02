/* Per-subject manual study checklist and IST exam-day countdown. */
function createGatePlan() {
'use strict';
const firstDay='2027-02-06';
function countdownAt(target,now=Date.now()){
 const deadline=Date.parse(target+'T00:00:00+05:30');
 const total=Math.max(0,Math.floor((deadline-now)/1000));
 return {days:Math.floor(total/86400),hours:Math.floor(total%86400/3600),reached:now>=deadline};
}
function tick(){
 const choice=state.examDate||'auto',target=choice==='auto'?firstDay:choice;
 const t=countdownAt(target),pad=n=>String(n).padStart(2,'0');
 const days=pad(t.days),hours=pad(t.hours);
 if($('examDays').textContent!==days)$('examDays').textContent=days;
 if($('examHours').textContent!==hours)$('examHours').textContent=hours;
 const label=t.reached?'Target day reached':t.days+' days and '+t.hours+' hours remaining';
 if($('examCountdown').getAttribute('aria-label')!==label)$('examCountdown').setAttribute('aria-label',label);
 $('examMotto').textContent=t.reached?'Target day reached.':'Prepare. Practise. Perform.';
}
function refresh(){
 const choice=state.examDate||'auto',target=choice==='auto'?firstDay:choice;
 $('examDate').value=choice;
 $('examTarget').textContent=choice==='auto'?'Earliest GATE date • CS date pending • IST':'Your selected target: '+Number(target.slice(-2))+' Feb 2027 • IST';
 tick();
 /** @type {NodeListOf<HTMLInputElement>} */(app.querySelectorAll('[data-plan-subject][data-plan-field]')).forEach(el=>{el.checked=state.milestones[el.dataset.planSubject]?.[el.dataset.planField]===true;});
 const summary=$('planSummary');
 if(summary){const done=subjects.reduce((n,s)=>n+PLAN_FIELDS.filter(([f])=>state.milestones[s]?.[f]===true).length,0);summary.textContent=done+' / '+subjects.length*PLAN_FIELDS.length+' study milestones complete · Tick each manually. Saved automatically.';}
}
$('examDate').onchange=e=>{if(!EXAM_DATES.includes(changedField(e).value))return;state.examDate=changedField(e).value;save();refresh();window.GateActivity?.refresh();window.GateAdvanced?.refreshForecast();};
app.addEventListener('change',e=>{
 const el=changedInput(e);if(!el.matches('input[data-plan-subject][data-plan-field]'))return;
 const s=el.dataset.planSubject,f=el.dataset.planField;if(!subjects.includes(s)||!PLAN_FIELDS.some(([k])=>k===f))return;
 (state.milestones[s]??={})[f]=el.checked;save();refresh();
});
refresh();setInterval(tick,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});
return {refresh,countdownAt};
}
window.GatePlan=createGatePlan();

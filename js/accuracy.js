/* Accuracy Insights page: derives views from the current account's attempt history. */
function createGateAccuracy() {
'use strict';
const M=window.GateAccuracyMath,C=window.GateAccuracyCharts;
const {fmt,percent}=C;
let account=null,subject='',mode='all',range='30',start='',end='',selected=null,page=0,chartPage=0,cache=null,lastState=null,lastDay=null;
const HISTORY_SIZE=30,CHART_SIZE=180;
const opt=(v,l,s)=>'<option value="'+esc(v)+'" '+(v===s?'selected':'')+'>'+esc(l)+'</option>';
const metric=(label,v,detail,cls='')=>'<div class="stat '+cls+'"><span class="small muted">'+esc(label)+'</span><strong>'+percent(v)+'</strong><span class="tiny muted ai-stat-detail">'+esc(detail)+'</span></div>';
const count=r=>r.correct+'/'+r.total+' correct';
function resetSelection(){selected=null;page=0;chartPage=0;}
function render(){
 const today=M.dayOf(Date.now());
 if(account!==storageKey){account=storageKey;subject='';mode='all';range='30';start='';end='';resetSelection();}
 const draftStart=$('aiStart')?.value,draftEnd=$('aiEnd')?.value;
 if(!start)start=M.key(today-29);if(!end)end=M.key(today);
 app.innerHTML='<div class="stack ai-page"><section class="panel stack"><p class="small muted">Track your daily performance using your saved answer history. Dates are in IST.</p><div class="ai-filters"><div class="field"><label for="aiSubject">Subject</label><select id="aiSubject">'+opt('','All subjects',subject)+subjects.map(s=>opt(s,s,subject)).join('')+'</select></div><div class="field"><label for="aiMode">Counting method</label><select id="aiMode">'+opt('all','All attempts',mode)+opt('first','First per question',mode)+opt('daily','First per question each day',mode)+'</select></div><div class="field"><label for="aiRange">Date range</label><select id="aiRange">'+[['7','Last 7 days'],['30','Last 30 days'],['90','Last 90 days'],['all','All time'],['custom','Custom range']].map(([v,l])=>opt(v,l,range)).join('')+'</select></div></div><div id="aiCustom" class="ai-custom" '+(range==='custom'?'':'hidden')+'><div class="field"><label for="aiStart">From</label><input id="aiStart" type="date" max="'+M.key(today)+'" value="'+esc(draftStart||start)+'"></div><div class="field"><label for="aiEnd">To</label><input id="aiEnd" type="date" max="'+M.key(today)+'" value="'+esc(draftEnd||end)+'"></div><button id="aiApply" type="button">Apply dates</button></div><p id="aiHelp" class="tiny muted"></p></section><div class="stack" id="aiContent"></div></div>';
 $('aiSubject').onchange=e=>{subject=changedField(e).value;resetSelection();refresh();};
 $('aiMode').onchange=e=>{mode=changedField(e).value;resetSelection();refresh();};
 $('aiRange').onchange=e=>{range=changedField(e).value;$('aiCustom').hidden=range!=='custom';resetSelection();refresh();};
 $('aiApply').onclick=()=>{const a=$('aiStart').value,b=$('aiEnd').value;if(!M.bounds({today:M.dayOf(Date.now()),days:new Map()},'custom',a,b)){toast('Choose valid dates in order, ending no later than today (IST).');return;}start=a;end=b;resetSelection();refresh();};
 refresh();
}
function comparison(result,a,b){
 const values=subjects.filter(s=>!subject||s===subject).map(s=>({s,...M.sum(result.bySubject.get(s)||new Map(),a,b)})).sort((x,y)=>(M.rate(y)??-1)-(M.rate(x)??-1)||x.s.localeCompare(y.s));
 return '<section class="panel stack"><h2>Subject accuracy</h2><p class="small muted">Accuracy within the selected period and counting method.</p>'+values.map(r=>{const v=M.rate(r);return '<div class="ai-subject"><div class="between"><strong>'+esc(r.s)+'</strong><span>'+percent(v)+' <span class="tiny muted">('+count(r)+')</span></span></div><div class="ai-track"><i class="'+(v===null?'':v>=75?'good':v>=60?'mid':'bad')+'" style="width:'+(v??0)+'%"></i></div></div>';}).join('')+'</section>';
}
function history(){
 const n=Math.max(1,Math.ceil(cache.rows.length/HISTORY_SIZE));page=Math.max(0,Math.min(n-1,page));
 const rows=cache.rows.slice().reverse().slice(page*HISTORY_SIZE,(page+1)*HISTORY_SIZE);
 $('aiHistory').innerHTML='<div class="between"><span class="small muted">Page '+(page+1)+' of '+n+' · '+cache.rows.length+' calendar days</span><div class="row"><button id="aiPrev" type="button" '+(!page?'disabled':'')+'>Previous</button><button id="aiNext" type="button" '+(page===n-1?'disabled':'')+'>Next</button></div></div><div class="tablewrap"><table><thead><tr><th>Date (IST)</th><th class="num">Submitted</th><th class="num">Unique questions</th><th class="num">Correct</th><th class="num">Incorrect</th><th class="num">Accuracy</th><th class="num">7-day rolling</th></tr></thead><tbody>'+rows.map(r=>'<tr class="'+(r.day===selected?'ai-history-selected':'')+'"><td><button class="linkbutton" type="button" data-ai-day="'+r.day+'">'+esc(fmt(r.day,true))+'</button></td><td class="num">'+r.total+'</td><td class="num">'+r.unique+'</td><td class="num ai-good">'+r.correct+'</td><td class="num ai-bad">'+r.incorrect+'</td><td class="num">'+percent(r.accuracy)+'</td><td class="num">'+percent(r.rolling)+'</td></tr>').join('')+'</tbody></table></div>';
 $('aiPrev').onclick=()=>{page--;history();};$('aiNext').onclick=()=>{page++;history();};
}
function detail(){
 const r=cache.rows[selected-cache.a]||cache.rows.at(-1);selected=r.day;
 $('aiDetail').innerHTML='<strong>'+esc(fmt(r.day,true))+'</strong><span>'+r.total+' submitted · '+r.unique+' unique questions · <span class="ai-good">'+r.correct+' correct</span> · <span class="ai-bad">'+r.incorrect+' incorrect</span></span><span>Daily accuracy: <strong>'+percent(r.accuracy)+'</strong> · 7-day rolling: <strong>'+percent(r.rolling)+'</strong> ('+r.rollingTotal+' submissions in window)</span>';
}
function drawCharts(){
 const n=Math.max(1,Math.ceil(cache.rows.length/CHART_SIZE));chartPage=Math.max(0,Math.min(n-1,chartPage));
 const last=cache.rows.length-chartPage*CHART_SIZE,rows=cache.rows.slice(Math.max(0,last-CHART_SIZE),last);
 $('aiCharts').innerHTML='<section class="panel stack"><div class="between"><div><h2>Daily accuracy trend</h2><p class="small muted">'+esc(fmt(rows[0].day,true))+' – '+esc(fmt(rows.at(-1).day,true))+'</p></div>'+(n>1?'<div class="row"><button id="aiOlder" type="button" '+(chartPage===n-1?'disabled':'')+'>Older</button><button id="aiNewer" type="button" '+(!chartPage?'disabled':'')+'>Newer</button></div>':'')+'</div>'+C.legend([['ai-daily-key','Daily accuracy'],['ai-rolling-key','7-day rolling accuracy']])+C.chart(rows,selected,true)+'<div id="aiDetail" class="ai-detail" aria-live="polite"></div><p class="tiny muted">Rolling accuracy uses all correct submissions divided by all submissions in the trailing seven calendar days, including dates before the selected range. Gaps indicate no daily attempts.</p></section><section class="panel stack"><h2>Correct vs incorrect answers</h2><p class="small muted">Daily submitted answer volume. Select a day in any chart to inspect its results.</p>'+C.legend([['ai-correct','Correct'],['ai-wrong','Incorrect']])+C.chart(rows,selected,false)+'</section><section class="panel stack"><h2>Accuracy calendar</h2><p class="small muted">Each square represents one IST day. Select any square for exact counts.</p>'+C.heatmap(rows,selected)+'</section>';
 const move=delta=>{chartPage+=delta;const index=cache.rows.length-1-chartPage*CHART_SIZE;selected=cache.rows[index].day;page=Math.floor((cache.b-selected)/HISTORY_SIZE);drawCharts();history();};
 if($('aiOlder'))$('aiOlder').onclick=()=>move(1);
 if($('aiNewer'))$('aiNewer').onclick=()=>move(-1);
 detail();
 for(const el of $('aiCharts').querySelectorAll('[data-ai-scroll]'))el.scrollLeft=el.scrollWidth;
}
function selectDay(d){
 if(!cache||d<cache.a||d>cache.b)return;
 const cp=Math.floor((cache.b-d)/CHART_SIZE);
 selected=d;page=Math.floor((cache.b-d)/HISTORY_SIZE);
 if(cp!==chartPage){chartPage=cp;drawCharts();}
 else{
  for(const el of /** @type {NodeListOf<SVGElement>} */(app.querySelectorAll('svg [data-ai-day]'))){const active=Number(el.dataset.aiDay)===d;el.classList.toggle('selected',active);el.setAttribute('aria-pressed',String(active));}
  detail();
 }
 history();
}
function refresh(){
 if(view!=='accuracy'||!$('aiContent'))return;
 lastState=state;lastDay=M.dayOf(Date.now());
 $('aiStart').max=$('aiEnd').max=M.key(lastDay);
 $('aiHelp').textContent=(mode==='first'?'Only the first recorded submission for each question counts, even if it falls outside your selected dates.':mode==='daily'?'Only the first submission for each question on each IST day counts.':'Every submitted answer counts, including retries.')+' No-activity days have no accuracy, not 0%.';
 const result=M.aggregate(Q,state.records,subject,mode),b=M.bounds(result,range,start,end),root=$('aiContent');
 if(!b||b[1]-b[0]>36600){root.innerHTML='<section class="panel notice">Choose a valid date range of no more than 100 years.</section>';cache=null;return;}
 const [a,z]=b,rows=M.rowsFor(result,a,z),s=M.summarize(result,a,z,rows);
 if(selected===null||selected<a||selected>z)selected=z;
 chartPage=Math.floor((z-selected)/CHART_SIZE);cache={rows,a,b:z};
 const delta=s.change===null?'—':(s.change>0?'+':'')+s.change.toFixed(1)+' pp';
 const noData=!s.period.total?'<div class="notice">No submitted answers match these filters. Start practising or select a different range.</div>':'';
 root.innerHTML=noData+'<div class="ai-stats">'+metric("Today's accuracy",M.rate(s.today),count(s.today)+' today')+metric('Selected period',M.rate(s.period),count(s.period)+' · '+s.active+' active days')+metric('7-day rolling accuracy',M.rate(s.last),'Window ends '+fmt(z))+metric('Overall accuracy',M.rate(s.overall),s.overall.total+' all-time submissions')+metric('Highest daily accuracy',s.best?.accuracy??null,s.best?fmt(s.best.day,true)+' · '+count(s.best):'No submissions','good')+metric('Lowest daily accuracy',s.worst?.accuracy??null,s.worst?fmt(s.worst.day,true)+' · '+count(s.worst):'No submissions','bad')+'</div><section class="panel stack"><div class="between"><div><h2>Week-over-week comparison</h2><p class="small muted">Seven days ending '+esc(fmt(z,true))+' versus the preceding seven days</p></div><strong class="ai-change '+(s.change===null?'muted':s.change>=0?'ai-good':'ai-bad')+'">'+delta+'</strong></div><div class="ai-week"><div><span class="small muted">Current window · '+s.last.total+' submitted</span><strong>'+percent(M.rate(s.last))+'</strong></div><div><span class="small muted">Previous window · '+s.prior.total+' submitted</span><strong>'+percent(M.rate(s.prior))+'</strong></div></div><p class="tiny muted">'+(s.change===null?'Both windows need submissions for comparison.':s.change>0?'Accuracy improved.':s.change<0?'Accuracy declined.':'Accuracy is unchanged.')+' Consider question difficulty and sample size.</p></section><div id="aiCharts" class="stack"></div>'+comparison(result,a,z)+'<section class="panel stack"><h2>Daily performance history</h2><p class="small muted">Newest first · all selected calendar days.</p><div id="aiHistory" class="stack"></div></section>';
 drawCharts();history();
}
app.addEventListener('click',e=>{if(view==='accuracy'){const el=/** @type {SVGElement} */(eventElement(e).closest('[data-ai-day]'));if(el)selectDay(Number(el.dataset.aiDay));}});
app.addEventListener('keydown',e=>{if(view==='accuracy'&&eventElement(e).matches('svg [data-ai-day]')&&['Enter',' '].includes(e.key)){e.preventDefault();selectDay(Number(eventElement(e).dataset.aiDay));}});
function tick(){if(view==='accuracy'&&(lastState!==state||lastDay!==M.dayOf(Date.now())))refresh();}
setInterval(tick,2000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});
return {render,refresh};
}
window.GateAccuracy=createGateAccuracy();

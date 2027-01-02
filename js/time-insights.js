/* Time Insights page — daily stopwatch averages and pace trends. */
function createGateTimeInsights() {
'use strict';
const M=window.GateTimeMath,D=window.GateAccuracyMath,C=window.GateAccuracyCharts,T=window.GateTimeCharts;
const fmt=T.fmtTime;
let account=null,subject='',mode='all',range='30',start='',end='',selected=null,page=0,chartPage=0,cache=null,lastState=null,lastDay=null;
const H=30,N=180;
const opt=(v,l,s)=>'<option value="'+esc(v)+'" '+(v===s?'selected':'')+'>'+esc(l)+'</option>';
const count=r=>r.timed+' / '+r.total+' timed submissions';
const div=(s,n)=>n?s/n:null;
const metric=(label,value,detail)=>'<div class="stat"><span class="small muted">'+esc(label)+'</span><strong>'+fmt(value)+'</strong><span class="tiny muted ai-stat-detail">'+esc(detail)+'</span></div>';
function reset(){selected=null;page=chartPage=0;}
function render(){
 const today=D.dayOf(Date.now());
 if(account!==storageKey){account=storageKey;subject='';mode='all';range='30';start='';end='';reset();}
 if(!start)start=D.key(today-29);if(!end)end=D.key(today);
 app.innerHTML='<div class="stack ai-page ti-page"><section class="panel stack"><p class="small muted">Measure average solving time from submitted question stopwatch records. Dates are in IST.</p><div class="ai-filters"><div class="field"><label for="tiSubject">Subject</label><select id="tiSubject">'+opt('','All subjects',subject)+subjects.map(s=>opt(s,s,subject)).join('')+'</select></div><div class="field"><label for="tiMode">Counting method</label><select id="tiMode">'+opt('all','All attempts',mode)+opt('first','First per question',mode)+opt('daily','First per question each day',mode)+'</select></div><div class="field"><label for="tiRange">Date range</label><select id="tiRange">'+[['7','Last 7 days'],['30','Last 30 days'],['90','Last 90 days'],['all','All time'],['custom','Custom range']].map(([v,l])=>opt(v,l,range)).join('')+'</select></div></div><div class="ai-custom" id="tiCustom" '+(range==='custom'?'':'hidden')+'><div class="field"><label for="tiStart">From</label><input id="tiStart" type="date" max="'+D.key(today)+'" value="'+esc(start)+'"></div><div class="field"><label for="tiEnd">To</label><input id="tiEnd" type="date" max="'+D.key(today)+'" value="'+esc(end)+'"></div><button type="button" id="tiApply">Apply dates</button></div><p class="tiny muted">Missing durations are excluded from averages; actual recorded zero-second answers are included. Mock sessions are separate.</p></section><div id="tiContent" class="stack"></div></div>';
 $('tiSubject').onchange=e=>{subject=changedField(e).value;reset();refresh();};
 $('tiMode').onchange=e=>{mode=changedField(e).value;reset();refresh();};
 $('tiRange').onchange=e=>{range=changedField(e).value;$('tiCustom').hidden=range!=='custom';reset();refresh();};
 $('tiApply').onclick=()=>{const a=$('tiStart').value,b=$('tiEnd').value;if(!D.bounds({today:D.dayOf(Date.now()),days:new Map()},'custom',a,b)){toast('Choose valid dates in order, ending no later than today (IST).');return;}start=a;end=b;reset();refresh();};
 refresh();
}
function subjectPanel(result,a,b){
 const rows=subjects.filter(s=>!subject||subject===s).map(s=>({s,...M.sum(result.bySubject.get(s)||new Map(),a,b)}));
 rows.sort((a,b)=>(M.avg(a)??Infinity)-(M.avg(b)??Infinity)||a.s.localeCompare(b.s));
 const max=rows.reduce((m,r)=>Math.max(m,M.avg(r)??0),1);
 return '<section class="panel stack"><h2>Subject-wise average time</h2><p class="small muted">Lower times are faster, but difficulty and accuracy matter.</p>'+rows.map(r=>'<div class="ai-subject"><div class="between"><strong>'+esc(r.s)+'</strong><span>'+fmt(M.avg(r))+' <span class="tiny muted">('+count(r)+')</span></span></div><div class="ai-track"><i class="ti-subject-bar" style="width:'+((M.avg(r)??0)/max*100)+'%"></i></div></div>').join('')+'</section>';
}
function detail(){
 const r=cache.rows[selected-cache.a]||cache.rows.at(-1);selected=r.day;
 $('tiDetail').innerHTML='<strong>'+esc(C.fmt(r.day,true))+'</strong><span>Average: <strong>'+fmt(r.average)+'</strong> · 7-day rolling: <strong>'+fmt(r.rolling)+'</strong> ('+r.rollingCount+' timed attempts)</span><span>'+count(r)+' · Total recorded time: '+fmt(r.seconds)+' · Missing: '+(r.total-r.timed)+'</span><span>Correct answers: '+fmt(div(r.correctSeconds,r.correct))+' · Incorrect answers: '+fmt(div(r.wrongSeconds,r.wrong))+'</span>';
}
function history(){
 const n=Math.max(1,Math.ceil(cache.rows.length/H));page=Math.max(0,Math.min(n-1,page));
 const rows=cache.rows.slice().reverse().slice(page*H,(page+1)*H);
 $('tiHistory').innerHTML='<div class="between"><span class="small muted">Page '+(page+1)+' of '+n+' · '+cache.rows.length+' calendar days</span><div class="row"><button id="tiPrev" type="button" '+(!page?'disabled':'')+'>Previous</button><button id="tiNext" type="button" '+(page===n-1?'disabled':'')+'>Next</button></div></div><div class="tablewrap"><table><thead><tr><th>Date (IST)</th><th class="num">Submitted</th><th class="num">Timed</th><th class="num">Total time</th><th class="num">Avg time</th><th class="num">7-day rolling</th><th class="num">Correct avg</th><th class="num">Incorrect avg</th></tr></thead><tbody>'+rows.map(r=>'<tr class="'+(r.day===selected?'ai-history-selected':'')+'"><td><button type="button" class="linkbutton" data-ti-day="'+r.day+'">'+esc(C.fmt(r.day,true))+'</button></td><td class="num">'+r.total+'</td><td class="num">'+r.timed+'</td><td class="num">'+(r.timed?fmt(r.seconds):'—')+'</td><td class="num">'+fmt(r.average)+'</td><td class="num">'+fmt(r.rolling)+'</td><td class="num">'+fmt(div(r.correctSeconds,r.correct))+'</td><td class="num">'+fmt(div(r.wrongSeconds,r.wrong))+'</td></tr>').join('')+'</tbody></table></div>';
 $('tiPrev').onclick=()=>{page--;history();};$('tiNext').onclick=()=>{page++;history();};
}
function charts(){
 const n=Math.max(1,Math.ceil(cache.rows.length/N));chartPage=Math.max(0,Math.min(n-1,chartPage));
 const last=cache.rows.length-chartPage*N,rows=cache.rows.slice(Math.max(0,last-N),last);
 const legend=C.legend([['ti-fast','Under 2 min'],['ti-medium','2 to under 3 min'],['ti-slow','3 min or more']]);
 $('tiCharts').innerHTML='<section class="panel stack"><div class="between"><div><h2>Daily average time trend</h2><p class="small muted">'+esc(C.fmt(rows[0].day,true))+' – '+esc(C.fmt(rows.at(-1).day,true))+' · minutes:seconds</p></div>'+(n>1?'<div class="row"><button id="tiOlder" type="button" '+(chartPage===n-1?'disabled':'')+'>Older</button><button id="tiNewer" type="button" '+(!chartPage?'disabled':'')+'>Newer</button></div>':'')+'</div>'+C.legend([['ai-daily-key','Daily average'],['ai-rolling-key','7-day rolling average']])+T.chart(rows,selected,true)+'<div class="ai-detail" id="tiDetail" aria-live="polite"></div><p class="tiny muted">Rolling average = total recorded seconds divided by timed attempts across the trailing seven calendar days. Earlier days outside the displayed range are included.</p></section><section class="panel stack"><h2>Question pacing distribution</h2><p class="small muted">Number of timed answers in each duration band per day.</p>'+legend+T.chart(rows,selected,false)+'</section><section class="panel stack"><h2>Average time calendar</h2><p class="small muted">Select a day to inspect its stopwatch history.</p>'+T.heatmap(rows,selected)+legend+C.legend([['ai-heat-idle','No timing data']])+'</section>';
 const move=delta=>{chartPage+=delta;selected=cache.rows[cache.rows.length-1-chartPage*N].day;page=Math.floor((cache.b-selected)/H);charts();history();};
 if($('tiOlder'))$('tiOlder').onclick=()=>move(1);
 if($('tiNewer'))$('tiNewer').onclick=()=>move(-1);
 detail();for(const el of $('tiCharts').querySelectorAll('[data-ti-scroll]'))el.scrollLeft=el.scrollWidth;
}
function selectDay(d){
 if(!cache||d<cache.a||d>cache.b)return;selected=d;page=Math.floor((cache.b-d)/H);
 const cp=Math.floor((cache.b-d)/N);
 if(cp!==chartPage){chartPage=cp;charts();}
 else{for(const el of /** @type {NodeListOf<SVGElement>} */(app.querySelectorAll('svg [data-ti-day]'))){const active=Number(el.dataset.tiDay)===d;el.classList.toggle('selected',active);el.setAttribute('aria-pressed',String(active));}detail();}
 history();
}
function refresh(){
 if(view!=='time'||!$('tiContent'))return;
 lastState=state;lastDay=D.dayOf(Date.now());$('tiStart').max=$('tiEnd').max=D.key(lastDay);
 const r=M.aggregate(Q,state.records,subject,mode),b=D.bounds(r,range,start,end),root=$('tiContent');
 if(!b||b[1]-b[0]>36600){root.innerHTML='<section class="panel notice">Choose a valid date range of no more than 100 years.</section>';cache=null;return;}
 const [a,z]=b,rows=M.rowsFor(r,a,z),s=M.summarize(r,a,z,rows);
 if(selected===null||selected<a||selected>z)selected=z;
 chartPage=Math.floor((z-selected)/N);cache={rows,a,b:z};
 const delta=s.change===null?'—':fmt(Math.abs(s.change))+(s.change<0?' faster':s.change>0?' slower':' change');
 const p=s.period;
 root.innerHTML=(!p.timed?'<div class="notice">No recorded stopwatch times match these filters. Submit practice answers with the question timer to populate this page.</div>':'')+'<div class="ai-stats">'+metric("Today's average",M.avg(s.today),count(s.today))+metric('Selected period average',M.avg(p),count(p))+metric('7-day rolling average',M.avg(s.last),'Window ends '+C.fmt(z))+metric('All-time average',M.avg(s.overall),count(s.overall))+metric('Fastest average day',s.fastest?.average??null,s.fastest?C.fmt(s.fastest.day,true)+' · '+count(s.fastest):'No timed submissions')+metric('Slowest average day',s.slowest?.average??null,s.slowest?C.fmt(s.slowest.day,true)+' · '+count(s.slowest):'No timed submissions')+'</div><section class="panel stack"><div class="between"><div><h2>Week-over-week pace</h2><p class="small muted">Seven days ending '+esc(C.fmt(z,true))+' versus the previous seven</p></div><strong class="ai-change '+(s.change===null?'muted':s.change<=0?'ai-good':'ai-bad')+'">'+delta+'</strong></div><div class="ai-week"><div><span class="small muted">Current window · '+s.last.timed+' timed</span><strong>'+fmt(M.avg(s.last))+'</strong></div><div><span class="small muted">Previous window · '+s.prior.timed+' timed</span><strong>'+fmt(M.avg(s.prior))+'</strong></div></div><p class="tiny muted">Faster is not always better. Compare with Accuracy insights and consider question difficulty.</p></section><section class="panel stack"><h2>Selected-period timing breakdown</h2><div class="ai-stats">'+metric('Correct answers',div(p.correctSeconds,p.correct),p.correct+' timed correct')+metric('Incorrect answers',div(p.wrongSeconds,p.wrong),p.wrong+' timed incorrect')+metric('Total recorded time',p.timed?p.seconds:null,(p.total-p.timed)+' submissions without valid timings')+'</div></section><div id="tiCharts" class="stack"></div>'+subjectPanel(r,a,z)+'<section class="panel stack"><h2>Daily timing history</h2><p class="small muted">Newest first · every calendar day in the selected period.</p><div id="tiHistory" class="stack"></div></section>';
 charts();history();
}
app.addEventListener('click',e=>{if(view==='time'){const el=/** @type {SVGElement} */(eventElement(e).closest('[data-ti-day]'));if(el)selectDay(Number(el.dataset.tiDay));}});
app.addEventListener('keydown',e=>{if(view==='time'&&eventElement(e).matches('svg [data-ti-day]')&&['Enter',' '].includes(e.key)){e.preventDefault();selectDay(Number(eventElement(e).dataset.tiDay));}});
function tick(){if(view==='time'&&(lastState!==state||lastDay!==D.dayOf(Date.now())))refresh();}
setInterval(tick,2000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});
return {render,refresh};
}
window.GateTimeInsights=createGateTimeInsights();

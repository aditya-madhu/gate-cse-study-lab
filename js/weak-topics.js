/* Explainable topic-level recommendations derived from private saved attempts. */
function createGateWeakTopics() {
'use strict';
const SLOW=180,MAX_TOPICS=5;
let size=15,subjectFilter='';
const key=q=>JSON.stringify([q.subject,q.topic||'General']);
function questionEvidence(q,records){
 const attempts=(records[q.id]?.attempts||[]).filter(a=>typeof a.correct==='boolean');
 const latest=attempts.at(-1),wrong=attempts.filter(a=>!a.correct).length;
 const seconds=typeof latest?.seconds==='number'&&Number.isFinite(latest.seconds)&&latest.seconds>=0?latest.seconds:null;
 return {q,attempted:!!latest,correct:latest?.correct===true,wrong,seconds,slow:seconds!==null&&seconds>=SLOW,review:records[q.id]?.review===true};
}
function analyze(questions,records,subject=''){
 const groups=new Map();
 for(const q of questions){
  if(subject&&q.subject!==subject)continue;
  const k=key(q);
  if(!groups.has(k))groups.set(k,{key:k,subject:q.subject,topic:q.topic||'General',items:[]});
  groups.get(k).items.push(questionEvidence(q,records));
 }
 const results=[...groups.values()].map(g=>{
  const a=g.items.filter(x=>x.attempted),n=a.length,correct=a.filter(x=>x.correct).length;
  const repeat=a.filter(x=>x.wrong>=2).length,timed=a.filter(x=>x.seconds!==null);
  const slow=timed.filter(x=>x.slow).length,avg=timed.length?timed.reduce((s,x)=>s+x.seconds,0)/timed.length:null;
  const accuracy=n?correct/n:null;
  // Latest-answer error rate dominates; repeated mistakes and slow answers add smaller signals.
  // Shrink scores for small samples; missing times never count as slow.
  const raw=n?.65*(1-accuracy)+.20*repeat/n+.15*(timed.length?slow/timed.length:0):0;
  const score=raw*n/(n+2);
  return {...g,attempted:n,correct,accuracy,repeat,slow,timed:timed.length,avg,score,weak:n>0&&(correct<n||repeat>0||slow>0),provisional:n<3};
 });
 const ranked=results.filter(g=>g.weak).sort((a,b)=>b.score-a.score||b.attempted-a.attempted||a.accuracy-b.accuracy||a.key.localeCompare(b.key));
 return {ranked,unassessed:results.filter(g=>!g.attempted).length,assessed:results.filter(g=>g.attempted).length,total:results.length};
}
function chooseSession(ranked,limit=15){
 const topics=ranked.slice(0,MAX_TOPICS), candidates=[];
 for(let rank=0;rank<topics.length;rank++){
  for(const x of topics[rank].items){
   const tier=x.attempted&&!x.correct?0:!x.attempted?1:(x.slow||x.wrong>=2||x.review)?2:3;
   if(tier===3)continue;
   candidates.push({...x,rank,tier});
  }
 }
 candidates.sort((a,b)=>a.tier-b.tier||a.rank-b.rank||b.wrong-a.wrong||Number(b.review)-Number(a.review)||(b.seconds??0)-(a.seconds??0)||String(a.q.id).localeCompare(String(b.q.id)));
 const seen=new Set(),out=[];
 for(const x of candidates){if(seen.has(x.q.id))continue;seen.add(x.q.id);out.push(x.q);if(out.length>=limit)break;}
 return out;
}
function formatSeconds(seconds){if(seconds===null)return '—';const n=Math.round(seconds);return Math.floor(n/60)+'m '+String(n%60).padStart(2,'0')+'s';}
function refresh(){
 const root=$('weakTopics');if(!root||!['dashboard','weak'].includes(view))return;
 if(subjectFilter&&!subjects.includes(subjectFilter))subjectFilter='';
 // Keep controls stable on cloud refresh, while recalculating the results.
 if(!$('weakTopicSubject')){
  root.innerHTML='<div class="between weak-head"><div><h2>Topics requiring attention</h2><p class="small muted">Personalized from your attempt history</p></div><div class="field"><label for="weakTopicSubject">Subject</label><select id="weakTopicSubject"><option value="">All subjects</option>'+subjects.map(s=>'<option value="'+esc(s)+'">'+esc(s)+'</option>').join('')+'</select></div></div><div id="weakTopicResults"></div><div class="weak-actions"><div class="field"><label for="weakSessionSize">Session size</label><select id="weakSessionSize">'+[5,10,15,20,30].map(n=>'<option value="'+n+'">'+n+' questions</option>').join('')+'</select></div><button type="button" class="primary" id="practiceWeakest">▷ Practice weakest topics</button></div><p id="weakSessionHint" class="small muted" role="status"></p><details class="weak-method"><summary>How topics are ranked</summary><p class="small muted">Latest-answer error rate (65%), questions with at least two incorrect attempts (20%), and latest recorded solving times of 3 minutes or more (15%). Scores are discounted for small samples; missing times do not count as slow. Fewer than 3 distinct attempted questions is an early signal, not a reliable assessment. Unattempted topics are not classified as weak. Recommendations use up to the five highest-ranked topics.</p></details>';
  $('weakTopicSubject').value=subjectFilter;$('weakSessionSize').value=String(size);
  $('weakTopicSubject').onchange=e=>{subjectFilter=subjects.includes(changedField(e).value)?changedField(e).value:'';refresh();};
  $('weakSessionSize').onchange=e=>{const n=Number(changedField(e).value);size=[5,10,15,20,30].includes(n)?n:15;refresh();};
  $('practiceWeakest').onclick=()=>{const {ranked}=analyze(Q,state.records,subjectFilter),list=chooseSession(ranked,size);if(!list.length){toast('No weak-topic questions available yet. Try more questions first.');refresh();return;}startSession(list,false,'Weak topics practice');};
 }
 const result=analyze(Q,state.records,subjectFilter),top=result.ranked.slice(0,MAX_TOPICS),session=chooseSession(result.ranked,size);
 const summary='<p class="tiny muted weak-coverage">'+result.assessed+' / '+result.total+' topics assessed · '+result.unassessed+' not yet assessed</p>';
 $('weakTopicResults').innerHTML=summary+(top.length?'<div class="weak-topic-list">'+top.map(g=>{
  const pct=Math.round(g.accuracy*100),level=pct<50?'low':pct<75?'medium':'high';
  const reason=(g.attempted-g.correct)+' currently incorrect · '+g.repeat+' repeatedly wrong · '+g.slow+' slow';
  return '<div class="weak-topic-row"><div class="between"><div class="weak-topic-name"><strong>'+esc(g.topic)+'</strong><span class="tiny muted">'+esc(g.subject)+'</span></div><div class="weak-topic-score"><strong data-level="'+level+'">'+pct+'%</strong><span class="tiny muted">accuracy</span></div></div><div class="weak-meter" role="img" aria-label="'+pct+' percent latest-answer accuracy"><span data-level="'+level+'" style="width:'+pct+'%"></span></div><div class="weak-evidence"><span>'+g.attempted+' / '+g.items.length+' attempted · '+reason+'</span><span>Avg. latest time: '+formatSeconds(g.avg)+(g.provisional?' · Early signal':'')+'</span></div></div>';
 }).join('')+'</div>':'<div class="weak-empty"><strong>'+(result.assessed?'No weak signals in your saved attempts yet':'Start practicing to discover weak topics')+'</strong><p class="small muted">'+(result.assessed?'Keep attempting new questions to improve coverage. Topics with no attempts are still unassessed.':'Your answers and solving times will automatically populate this panel. No history is fabricated.')+'</p><button data-action="quick" data-value="unattempted">Practice unattempted questions</button></div>');
 $('practiceWeakest').disabled=!session.length;
 $('weakSessionHint').textContent=session.length?session.length+' recommended questions · incorrect first, then unseen questions, then slow or repeatedly missed answers.': 'Personalized practice becomes available when a weak signal is detected.';
}
return {refresh,analyze,chooseSession};
}
window.GateWeakTopics=createGateWeakTopics();

/* Forecast, personal notebook, and per-attempt mistake classifications. */
function createGateAdvanced() {
'use strict';
const DAY=86400000,IST=19800000;
const id=()=>crypto.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);
const dateKey=t=>new Date(t+IST).toISOString().slice(0,10);
const dayStart=k=>Date.parse(k+'T00:00:00+05:30');
const nextUpdated=old=>Math.max(Date.now(),(old?.updated||0)+1);
let horizon=14,noteSubject='',noteType='',noteSearch='',favoriteOnly=false,editing=null,mistakeFilter='',mistakeSubject='';
function forecast(questions,records,examDate,reserve=20,period=14,now=Date.now()){
 const today=dateKey(now),start=dayStart(today)-(period-1)*DAY,deadline=dayStart(examDate&&examDate!=='auto'?examDate:'2027-02-06')-reserve*DAY;
 let done=0,recent=0,first=Infinity;
 for(const q of questions){const ts=(records[q.id]?.attempts||[]).map(a=>Date.parse(a.date)).filter(t=>Number.isFinite(t)&&t<=now);if(!ts.length)continue;const t=Math.min(...ts);done++;first=Math.min(first,t);if(t>=start)recent++;}
 const observed=Number.isFinite(first)?Math.min(period,Math.max(1,Math.floor((dayStart(today)-dayStart(dateKey(first)))/DAY)+1)):period;
 const pace=recent/observed,remaining=questions.length-done,available=Math.max(0,Math.ceil((deadline-now)/DAY)),required=remaining?Math.ceil(remaining/Math.max(1,available)):0,days=remaining?(pace?Math.ceil(remaining/pace):null):0;
 return {done,remaining,recent,observed,pace,available,required,days,deadline,finish:days===null?null:dayStart(today)+days*DAY,onTrack:days!==null&&days<=available};
}
const forecastData=()=>forecast(Q,state.records,state.examDate,state.revisionDays??20,horizon);
const formatDate=t=>new Date(t).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'});
function forecastStatus(p){return !p.remaining?'Question bank complete':p.days===null?'Not enough recent activity to estimate':p.onTrack?'On track before revision':'Behind target pace';}
function refreshForecast(){
 const root=$('forecastMini');if(!root)return;const p=forecastData();
 root.innerHTML='<div class="between"><div><h3>Preparation forecast</h3><p class="small '+(p.onTrack?'advanced-good':'muted')+'">'+esc(forecastStatus(p))+'</p></div><button data-view="forecast">Details →</button></div><p class="small muted">'+p.pace.toFixed(1)+' new/day · '+p.required+' required/day · '+p.available+' practice days left</p>';
}
function renderForecast(){
 const p=forecastData(),max=Math.max(1,Q.length),span=Math.max(1,p.available),end=Math.min(max,p.done+p.pace*span),y=n=>140-n/max*115;
 app.innerHTML='<div class="stack"><section class="panel stack"><div class="between"><div><h2>Completion forecast</h2><p class="small muted">'+esc(forecastStatus(p))+'</p></div>'+selectHtml('forecastRange','Pace window',[['7','7 days'],['14','14 days'],['30','30 days']],String(horizon))+'</div><div class="advanced-metrics">'+[['Actual new/day',p.pace.toFixed(1)],['Required new/day',p.required],['Practice days left',p.available],['Questions left',p.remaining]].map(([l,v])=>'<div><strong>'+v+'</strong><span>'+l+'</span></div>').join('')+'</div><svg class="forecast-graph" viewBox="0 0 340 168" role="img" aria-label="Required versus projected completion"><path d="M30 20V140H325" fill="none" stroke="var(--line)"/><path d="M30 '+y(p.done)+'L325 '+y(max)+'" stroke="var(--good)" stroke-width="2" stroke-dasharray="5 4" fill="none"/><path d="M30 '+y(p.done)+'L325 '+y(end)+'" stroke="var(--brand)" stroke-width="3" fill="none"/><text x="25" y="19" text-anchor="end" fill="var(--muted)" font-size="10">'+max+'</text><text x="30" y="157" fill="var(--muted)" font-size="10">Today</text><text x="325" y="157" text-anchor="end" fill="var(--muted)" font-size="10">Revision begins</text></svg><p class="small"><span class="advanced-good">— Required</span> · <span style="color:var(--brand)">— Projected</span></p><p><b>Estimated completion:</b> '+(p.finish===null?'Unavailable':formatDate(p.finish))+' · <b>Revision starts:</b> '+formatDate(p.deadline)+'</p><p class="small muted">Uses first-ever attempts only, across all subjects, with inactive days included since your first attempt (up to the selected window). The forecast assumes a constant pace; it is not a guarantee. Your revision buffer is '+(state.revisionDays??20)+' days.</p><button data-view="settings">Change revision buffer</button></section></div>';
 $('forecastRange').onchange=e=>{horizon=Number(changedField(e).value);renderForecast();};
}
function newFromQuestion(q){editing={qid:q.id,title:q.title||q.subtopic,subject:q.subject,topic:q.topic,type:'Formula',formula:'',body:'',tags:'',favorite:false};setView(q.bank?'bankLibrary':'library');}
function noteEditor(n){
 return '<section class="panel stack"><div class="between"><h2>'+(n.id?'Edit note':'Create revision note')+'</h2><button id="noteCancel">Cancel</button></div><div class="field"><label for="noteTitle">Title</label><input id="noteTitle" maxlength="200" value="'+esc(n.title||'')+'"></div><div class="filtergrid">'+selectHtml('noteSubjectEdit','Subject',[['','General'],...toolSubjects().map(s=>[s,s])],n.subject||'')+selectHtml('noteTypeEdit','Type',NOTE_TYPES.map(t=>[t,t]),n.type||'Concept')+'<div class="field"><label for="noteTopic">Topic</label><input id="noteTopic" maxlength="200" value="'+esc(n.topic||'')+'"></div></div><div class="field"><label for="noteFormula">Formula (plain text / LaTeX source)</label><textarea id="noteFormula" rows="2" maxlength="2000">'+esc(n.formula||'')+'</textarea></div><div class="note-math" id="notePreview"></div><div class="field"><label for="noteBody">Explanation / short notes</label><textarea id="noteBody" rows="5" maxlength="12000">'+esc(n.body||'')+'</textarea></div><div class="field"><label for="noteTags">Tags (comma separated)</label><input id="noteTags" maxlength="300" value="'+esc(n.tags||'')+'"></div><p class="small muted">'+(n.qid?'Linked question: '+esc(n.qid):'Standalone note')+'</p><button class="primary" id="noteSave">Save revision note</button></section>';
}
function formulaHtml(s){return '<pre class="note-math">'+esc(s)+'</pre>';}
function noteInScope(n){return !n.deleted&&!!(n.bank||byId.get(n.qid)?.bank)===(view==='bankLibrary');}
function toolSubjects(){return view.startsWith('bank')?bankSubjectNames:subjects;}
function renderLibrary(){
 const all=Object.entries(state.library).filter(([,n])=>noteInScope(n));
 if(editing){
  const draft=editing;
  app.innerHTML=noteEditor(draft);
  $('noteCancel').onclick=()=>{editing=null;renderLibrary();};
  const fields={title:'noteTitle',subject:'noteSubjectEdit',topic:'noteTopic',type:'noteTypeEdit',
    formula:'noteFormula',body:'noteBody',tags:'noteTags'};
  const read=()=>{
   for(const [key,input] of Object.entries(fields))draft[key]=/** @type {HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement} */($(input)).value;
   $('notePreview').textContent=draft.formula;
  };
  for(const input of Object.values(fields))$(input).oninput=read;
  $('notePreview').textContent=draft.formula||'';
  $('noteSave').onclick=()=>{
   read();
   if(!draft.title.trim()){toast('Enter a title.');$('noteTitle').focus();return;}
   const k=draft.id||id(),old=state.library[k];
   if(draft.id&&(!old||old.deleted)){
    toast('This note was deleted elsewhere. Select Save again to create a new copy.');
    delete draft.id;
    $('noteSave').textContent='Save as new note';
    return;
   }
   if(old&&old.updated!==draft.updated&&!confirm('This note changed on another device. Replace it with your draft?'))return;
   state.library[k]={bank:view==='bankLibrary',updated:nextUpdated(old),deleted:false,
    title:draft.title.trim(),subject:draft.subject,topic:draft.topic.trim(),type:draft.type,
    formula:draft.formula,body:draft.body,tags:draft.tags,favorite:!!(old?.favorite??draft.favorite),qid:draft.qid||''};
   editing=null;save();renderLibrary();toast('Revision note saved.');
  };
  return;
 }
 app.innerHTML='<div class="stack"><section class="panel stack"><div class="between"><div><h2>Revision notebook</h2><p class="small muted">'+all.length+' saved notes · '+all.filter(([,n])=>n.type==='Formula').length+' formulas</p></div><button class="primary" id="noteNew">＋ Add note</button></div><div class="filtergrid"><div class="field"><label for="noteSearch">Search</label><input id="noteSearch" placeholder="Search notes and tags" value="'+esc(noteSearch)+'"></div>'+selectHtml('noteSubjectFilter','Subject',[['','All subjects'],...toolSubjects().map(s=>[s,s])],noteSubject)+selectHtml('noteTypeFilter','Type',[['','All types'],...NOTE_TYPES.map(s=>[s,s])],noteType)+'</div><label class="row"><input type="checkbox" id="noteFavorites" '+(favoriteOnly?'checked':'')+'> Favourites only</label></section><div id="noteList" class="stack"></div></div>';
 $('noteNew').onclick=()=>{editing={type:'Formula',subject:noteSubject};renderLibrary();};$('noteSearch').oninput=e=>{noteSearch=changedField(e).value;showNotes();};$('noteSubjectFilter').onchange=e=>{noteSubject=changedField(e).value;showNotes();};$('noteTypeFilter').onchange=e=>{noteType=changedField(e).value;showNotes();};$('noteFavorites').onchange=e=>{favoriteOnly=changedInput(e).checked;showNotes();};showNotes();
}
function showNotes(){
 const entries=Object.entries(state.library).filter(([,n])=>noteInScope(n)&&(!noteSubject||n.subject===noteSubject)&&(!noteType||n.type===noteType)&&(!favoriteOnly||n.favorite)&&[n.title,n.subject,n.topic,n.tags,n.formula,n.body].join(' ').toLowerCase().includes(noteSearch.toLowerCase())).sort((a,b)=>Number(b[1].favorite)-Number(a[1].favorite)||b[1].updated-a[1].updated);
 $('noteList').innerHTML=entries.length?entries.map(([k,n])=>'<section class="panel stack"><div class="between"><span class="tag">'+esc(n.type)+' · '+esc(n.subject||'General')+'</span><div class="row"><button data-note-star="'+k+'" aria-label="Toggle favourite">'+(n.favorite?'★':'☆')+'</button><button data-note-edit="'+k+'">Edit</button><button class="danger" data-note-delete="'+k+'">Delete</button></div></div><h2>'+esc(n.title)+'</h2><p class="small muted">'+esc(n.topic)+' · '+esc(n.tags)+'</p>'+(n.formula?formulaHtml(n.formula):'')+'<div class="note-body">'+esc(n.body)+'</div>'+(n.qid?'<div><button data-action="single" data-value="'+esc(n.qid)+'">Practice linked question</button></div>':'')+'</section>').join(''):'<section class="panel"><p class="muted">No matching notes. Add a formula or save one from a practice question.</p></section>';
 /** @type {NodeListOf<HTMLButtonElement>} */($('noteList').querySelectorAll('[data-note-star]')).forEach(b=>b.onclick=()=>{const n=state.library[b.dataset.noteStar];n.favorite=!n.favorite;n.updated=nextUpdated(n);save();showNotes();});
 /** @type {NodeListOf<HTMLButtonElement>} */($('noteList').querySelectorAll('[data-note-edit]')).forEach(b=>b.onclick=()=>{editing={...state.library[b.dataset.noteEdit],id:b.dataset.noteEdit};renderLibrary();});
 /** @type {NodeListOf<HTMLButtonElement>} */($('noteList').querySelectorAll('[data-note-delete]')).forEach(b=>b.onclick=()=>{if(!confirm('Delete this revision note?'))return;const k=b.dataset.noteDelete,n=state.library[k];state.library[k]={...n,deleted:true,updated:nextUpdated(n)};save();showNotes();});
}
function mistakeControl(q,a){return '<div class="panel stack"><div class="field"><label for="mistakeReason">Why was this answer incorrect?</label><select id="mistakeReason"><option value="">Not classified</option>'+MISTAKE_TYPES.map(t=>'<option value="'+esc(t)+'" '+(state.mistakes[a.id]?.reason===t?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></div><p class="tiny muted">Optional. This classification belongs to this individual attempt.</p></div>';}
function bindMistake(q){const el=$('mistakeReason'),a=latest(q);if(!el||!a||a.correct)return;el.onchange=()=>{state.mistakes[a.id]={qid:q.id,reason:el.value,updated:nextUpdated(state.mistakes[a.id])};save();toast('Mistake classification saved.');};}
function mistakeRows(){return (view==='bankMistakes'?bankQuestions:Q).filter(q=>!mistakeSubject||q.subject===mistakeSubject).flatMap(q=>rec(q).attempts.filter(a=>!a.correct).map(a=>({q,a,reason:state.mistakes[a.id]?.reason||''}))).sort((a,b)=>Date.parse(b.a.date)-Date.parse(a.a.date));}
function renderMistakes(){
 const rows=mistakeRows(),counts=MISTAKE_TYPES.map(t=>({label:t,count:rows.filter(r=>r.reason===t).length})),unclassified=rows.filter(r=>!r.reason).length;
 const visible=rows.filter(r=>!mistakeFilter||(mistakeFilter==='unclassified'?!r.reason:r.reason===mistakeFilter));
 app.innerHTML='<div class="stack"><section class="panel stack"><h2>Mistake analysis</h2><div class="advanced-metrics"><div><strong>'+rows.length+'</strong><span>Incorrect attempts</span></div><div><strong>'+(rows.length-unclassified)+'</strong><span>Classified</span></div><div><strong>'+unclassified+'</strong><span>Unclassified</span></div></div>'+counts.map(({label:t,count:n})=>'<div class="stack compact-stack"><div class="between small"><span>'+esc(t)+'</span><b>'+n+'</b></div><div class="progress"><i style="width:'+(rows.length?100*n/rows.length:0)+'%"></i></div></div>').join('')+'</section><section class="panel stack"><div class="filtergrid">'+selectHtml('mistakeSubject','Subject',[['','All subjects'],...toolSubjects().map(s=>[s,s])],mistakeSubject)+selectHtml('mistakeFilter','Reason',[['','All reasons'],['unclassified','Unclassified'],...MISTAKE_TYPES.map(t=>[t,t])],mistakeFilter)+'</div><button class="primary" id="practiceMistakes" '+(!visible.length?'disabled':'')+'>Practice filtered mistakes</button><p class="small muted">'+visible.length+' incorrect attempts · showing latest 100</p><div class="tablewrap"><table><thead><tr><th>Question</th><th>Attempt</th><th>Reason</th></tr></thead><tbody>'+visible.slice(0,100).map(({q,a,reason})=>'<tr><td><button class="linkbutton" data-action="single" data-value="'+esc(q.id)+'">'+esc(q.id)+'</button><div class="tiny muted">'+esc(q.subject)+'</div></td><td>'+esc(dateFmt(a.date))+'</td><td><select aria-label="Mistake reason" data-mistake-id="'+esc(a.id)+'" data-qid="'+esc(q.id)+'"><option value="">Unclassified</option>'+MISTAKE_TYPES.map(t=>'<option value="'+esc(t)+'" '+(t===reason?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></td></tr>').join('')+'</tbody></table></div></section></div>';
 $('mistakeSubject').onchange=e=>{mistakeSubject=changedField(e).value;renderMistakes();};$('mistakeFilter').onchange=e=>{mistakeFilter=changedField(e).value;renderMistakes();};
 $('practiceMistakes').onclick=()=>startSession([...new Map(visible.map(r=>[r.q.id,r.q])).values()],false,'Mistake revision');
 /** @type {NodeListOf<HTMLSelectElement>} */(app.querySelectorAll('[data-mistake-id]')).forEach(el=>el.onchange=()=>{state.mistakes[el.dataset.mistakeId]={qid:el.dataset.qid,reason:el.value,updated:nextUpdated(state.mistakes[el.dataset.mistakeId])};save();renderMistakes();});
}
let lastScope=false;
function render(){
 const bank=view.startsWith('bank');
 if(lastScope!==bank){
   lastScope=bank;noteSubject=noteType=noteSearch=mistakeFilter=mistakeSubject='';favoriteOnly=false;
   if(editing&&!!byId.get(editing.qid)?.bank!==bank)editing=null;
 }
 if(view==='bankLibrary')renderLibrary();
 if(view==='bankMistakes')renderMistakes();
 if(view==='forecast')renderForecast();if(view==='library')renderLibrary();if(view==='mistakes')renderMistakes();}
setInterval(()=>{if(view==='dashboard')refreshForecast();},60000);
return {render,refreshForecast,forecast,newFromQuestion,mistakeControl,bindMistake,clearEditor:()=>{editing=null;}};
}
window.GateAdvanced=createGateAdvanced();

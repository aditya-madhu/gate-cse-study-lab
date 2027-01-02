/* Practice and revision. Load the selected subject once, on demand. */
/* Monotonic stopwatch: only visible, unanswered question time counts. */
let writtenTime=null;
let questionClock={elapsed:0,started:null};
function resetQuestionClock(){writtenTime=null;questionClock={elapsed:0,started:null};}
function syncQuestionClock(now=performance.now()){
 const running=writtenTime===null&&inQuiz()&&!document.hidden&&!showingResult&&!!activeId&&sessionQuestion()?.id===activeId&&!!$('timer');
 if(running&&questionClock.started===null)questionClock.started=now;
 else if(!running&&questionClock.started!==null){questionClock.elapsed+=Math.max(0,now-questionClock.started);questionClock.started=null;}
}
function questionSeconds(now=performance.now()){
 return Math.max(0,Math.floor((questionClock.elapsed+(questionClock.started===null?0:Math.max(0,now-questionClock.started)))/1000));
}
function stopwatchLevel(seconds,finished=false){return finished?'finished':seconds>=180?'overtime':seconds>=120?'caution':'normal';}
function stopwatchText(seconds){return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');}

function renderQuiz(){
 window.GateMobile?.dismiss();
  const q=sessionQuestion();
  if(!q || (q.bank ? !!q.text : window.GateData.isLoaded(q.subject))){renderQuizReady();return;}
  app.innerHTML='<section class="panel stack loading-panel" role="status"><h2>Loading questions…</h2><div class="skeleton" aria-hidden="true"></div><div><button data-action="endSession">Return to session setup</button></div></section>';
  (q.bank?loadBank(q.bank):window.GateData.loadSubject(q.subject)).then(()=>{
    if(inQuiz() && sessionQuestion()?.id===q.id)renderQuiz();
  }).catch(err=>{
    if(!inQuiz() || sessionQuestion()?.id!==q.id)return;
    app.innerHTML='<section class="panel stack"><h2>Unable to load this subject</h2><p class="notice warn" role="alert">'+esc(err.message)+'</p><div class="row"><button class="primary" id="retryLoad">Retry loading</button><button data-action="endSession">Return to setup</button></div></section>';
    $('retryLoad').onclick=renderQuiz;
  });
}
function filtered(){return Q.filter(q=>(!filters.subject||q.subject===filters.subject)&&(!filters.topic||q.topic===filters.topic)&&(!filters.subtopic||q.subtopic===filters.subtopic)&&matches(q,filters.status)&&(!filters.query||[q.id,q.title,q.subtopic,q.year,q.sourceId].join(' ').toLowerCase().includes(filters.query.toLowerCase())));}
function selectHtml(id,label,options,value){return `<div class="field"><label for="${id}">${label}</label><select id="${id}">${options.map(([v,t])=>`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(t)}</option>`).join('')}</select></div>`;}
function sessionSize(value,total){
 const raw=value.trim();
 if(!raw)return total;
 const n=Number(raw);
 return /^\d+$/.test(raw)&&n>=1&&n<=total?n:0;
}
function sessionList(pool,size,shuffle,random=Math.random){
 // Shuffle the full combined pool before taking a subset. Never reorder the source.
 const rows=pool.slice();
 if(shuffle)for(let i=rows.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1));
  [rows[i],rows[j]]=[rows[j],rows[i]];
 }
 return rows.slice(0,size);
}
function sizeField(id){
 return `<div class="session-size"><label for="${id}">Questions to practise</label>
 <input id="${id}" type="text" inputmode="numeric" autocomplete="off" aria-describedby="${id}Hint" placeholder="All">
 <small id="${id}Hint" class="muted" aria-live="polite"></small></div>`;
}
function updateSize(input,hint,start,total){
 const size=sessionSize(input.value,total);
 const invalid=total>0&&!size;
 input.setAttribute('aria-invalid',String(invalid));
 hint.textContent=invalid?'Enter a whole number from 1 to '+total+'.':total?total+' available':'No questions selected';
 start.disabled=!size;
 start.textContent=size?'Start practice · '+size:'Start practice';
 return size;
}
function setupSize(total){
 return updateSize($('practiceSize'),$('practiceSizeHint'),$('startBtn'),total);
}
function renderPractice(){window.GateFocus?.syncFullscreen();let sess=state.session;if(sess&&!sess.done){renderQuiz();return;}let pool=Q.filter(q=>!filters.subject||q.subject===filters.subject),topics=uniq(pool.map(q=>q.topic)),subs=uniq(pool.filter(q=>!filters.topic||q.topic===filters.topic).map(q=>q.subtopic)),list=filtered();app.innerHTML=`<div class="stack">${sess?.done?`<section class="panel"><h2>Session complete</h2><p class="muted">Your progress and attempts have been saved. Create another practice session below.</p></section>`:''}<section class="panel stack"><h2>Build your practice session</h2><div class="filtergrid">${selectHtml('fSubject','Subject',[['','All subjects'],...subjects.map(s=>[s,s])],filters.subject)}${selectHtml('fTopic','Topic',[['','All topics'],...topics.map(s=>[s,s])],filters.topic)}${selectHtml('fSubtopic','Subtopic',[['','All subtopics'],...subs.map(s=>[s,s])],filters.subtopic)}${selectHtml('fStatus','Question status',Object.entries(STATUS),filters.status)}</div><div class="row"><div class="field" style="flex:1"><label for="fQuery">Search question ID, concept or year</label><input id="fQuery" value="${esc(filters.query)}" placeholder="e.g. cache, 2025, DBMS_014"></div><div class="field"><label for="fOrder">Order</label><select id="fOrder"><option value="source">Guide order</option><option value="recent">Newest first</option><option value="shuffle">Shuffle</option></select></div>${sizeField("practiceSize")}</div><div class="between"><strong id="matchCount">${list.length} matching questions</strong><div class="row"><button id="resetFilters">Reset filters</button><button class="primary" id="startBtn" ${!list.length?'disabled':''}>Start practice</button></div></div></section><section class="panel"><h2 class="sectiontitle">Matching questions</h2><div id="matchList">${matchList(list)}</div></section></div>`;for(const [id,key] of [['fSubject','subject'],['fTopic','topic'],['fSubtopic','subtopic'],['fStatus','status']])$(id).onchange=e=>{filters[key]=changedField(e).value;if(key==='subject'){filters.topic='';filters.subtopic='';}if(key==='topic')filters.subtopic='';renderPractice();};$('practiceSize').value=filters.size||'';
setupSize(list.length);
$('practiceSize').oninput=e=>{filters.size=changedField(e).value;setupSize(filtered().length);};
$('fOrder').value=filters.order||'source';$('fOrder').onchange=e=>{filters.order=changedField(e).value;};$('fQuery').oninput=e=>{filters.query=changedField(e).value;let a=filtered();$('matchCount').textContent=a.length+' matching questions';$('matchList').innerHTML=matchList(a);setupSize(a.length);};$('resetFilters').onclick=()=>{filters={subject:'',topic:'',subtopic:'',status:'all',query:''};renderPractice();};$('startBtn').onclick=()=>{let a=filtered(),o=$('fOrder').value;if(o==='recent')a.sort((a,b)=>Number(b.year)-Number(a.year));const size=setupSize(a.length);if(size)startSession(sessionList(a,size,o==='shuffle'),false,STATUS[filters.status]);};}
function matchList(list){return list.length?`<div class="tablewrap match-results" style="max-height:480px"><table><thead><tr><th>Question</th><th>Subject / topic</th><th>${list.some(q=>q.bank)?'Year / set':'Year'}</th><th>Status</th><th class="num">Attempts</th></tr></thead><tbody>${list.map(q=>`<tr><td><button class="linkbutton" data-action="single" data-value="${q.id}">${esc(q.id)}</button></td><td>${esc(q.subject)}<br><span class="small muted">${esc(q.subtopic)}</span></td><td>${q.year}</td><td><div class="row">${tag(q)}</div></td><td class="num">${rec(q).attempts.length}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No questions match these filters.</div>';}
const revisionItems=[['previouswrong','Previously incorrect','Every question you have ever answered incorrectly, even after correcting it.'],['unattempted','Never attempted','Questions with no submitted answers yet.'],['bookmarked','Bookmarks','Questions saved for your revision.'],['review','Marked for review','Questions you explicitly flagged for a revisit.'],['correct','Correctly solved','Questions whose latest answer was correct.'],['repeatwrong','Repeatedly wrong','Questions with two or more incorrect historical attempts.'],['incorrect','Practice Until Correct','Cycle through currently incorrect questions; remove each only after a correct answer.'],['combinedrevision','Combined revision','Questions currently incorrect, bookmarked or marked for review. Includes any matching question only once.']];
let bankScope='',revisionSubjectFilter='';
function revisionPool(bank,kind){
 const source=bank?bankQuestions:Q;
 return source.filter(q=>(bank?(!bankScope||q.bank===bankScope):(!revisionSubjectFilter||q.subject===revisionSubjectFilter))&&matches(q,kind));
}
function revisionChoices(bank,kind,subject='',topic=''){
 const pool=(bank?bankQuestions:Q).filter(q=>matches(q,kind));
 const names=bank?bankSubjects.map(([key,label])=>[bankCatalog[key][0],label]):subjects.map(s=>[s,s]);
 const choices=[{label:'All subjects',list:pool,selected:!subject&&!topic}];
 for(const [name,label] of names){
  choices.push({subject:name,label,list:pool.filter(q=>q.subject===name),selected:!topic&&name===subject});
 }
 if(topic)choices.unshift({label:'Current topic · '+topic,list:pool.filter(q=>q.topic===topic&&(!subject||q.subject===subject)),selected:true});
 return choices;
}
// All subjects and a filtered topic are shortcuts. Individual subjects combine.
function changeRevisionSelection(selected,choices,index,checked){
 const next=new Set(selected);
 if(!checked)next.delete(index);
 else if(choices[index].list.length){
  if(!choices[index].subject)next.clear();
  else for(const i of next)if(!choices[i].subject)next.delete(i);
  next.add(index);
 }
 return next;
}
function revisionSelection(choices,selected){
 const picked=choices.filter((c,i)=>selected.has(i)&&c.list.length);
 const list=picked.flatMap(c=>c.list);
 const label=picked.length>2?picked.length+' subjects':picked.map(c=>c.label).join(' + ');
 return {list,label};
}
function chooseRevision(bank,kind,subject=bank?bankCatalog[bankScope]?.[0]:revisionSubjectFilter,topic=''){
 const title=revisionItems.find(([id])=>id===kind)?.[1];
 if(!title)return;
 const choices=revisionChoices(bank,kind,subject,topic);
 const initial=choices.findIndex(c=>c.selected&&c.list.length);
 let selected=new Set(initial<0?[]:[initial]);
 const dialog=document.createElement('dialog');
 dialog.className='revision-picker';
 dialog.setAttribute('aria-labelledby','pickTitle');
 dialog.innerHTML=`<div><div class="eyebrow">${bank?'Question Bank':'Practice'} · ${esc(title)}</div>
  <h2 id="pickTitle">Choose subjects</h2>
  <p class="small muted" id="pickHint">Select one or more subjects, or choose All subjects.</p></div>
  <div class="pick-list" role="group" aria-labelledby="pickTitle" aria-describedby="pickHint">
   ${choices.map(({label,list},i)=>`<label>
    <input type="checkbox" name="revisionChoice" value="${i}" ${i===initial?'autofocus':''} ${!list.length?'disabled':''}>
    <span>${esc(label)}</span><strong>${list.length}</strong></label>`).join('')}
  </div><div class="pick-settings">
   ${sizeField('revisionSize')}
   <label class="pick-shuffle"><input type="checkbox" id="revisionShuffle"> Shuffle all selected questions together</label>
  </div><div class="pick-actions"><button type="button">Cancel</button>
  <button type="button" class="primary" aria-live="polite" disabled>Start practice</button></div>`;
 const [cancel,start]=dialog.querySelectorAll('button');
 const boxes=/** @type {NodeListOf<HTMLInputElement>} */(dialog.querySelectorAll('[name=revisionChoice]'));
 const limit=/** @type {HTMLInputElement} */(dialog.querySelector('#revisionSize')),shuffle=/** @type {HTMLInputElement} */(dialog.querySelector('#revisionShuffle'));
 const hint=dialog.querySelector('#revisionSizeHint');
 function update(){
  boxes.forEach((box,i)=>{box.checked=selected.has(i);});
  const count=revisionSelection(choices,selected).list.length;
  updateSize(limit,hint,start,count);
 }
 limit.oninput=update;
 dialog.onchange=event=>{
  const target=changedInput(event);
  if(target.name!=='revisionChoice')return;
  selected=changeRevisionSelection(selected,choices,Number(target.value),target.checked);
  update();
 };
 cancel.onclick=()=>dialog.close();
 dialog.onclose=()=>dialog.remove();
 start.onclick=()=>{
  const choice=revisionSelection(revisionChoices(bank,kind,subject,topic),selected);
  const size=updateSize(limit,hint,start,choice.list.length);
  if(!size)return;
  const rows=sessionList(choice.list,size,shuffle.checked);
  dialog.close();
  startSession(rows,kind==='incorrect',title+' · '+choice.label);
 };
 document.body.append(dialog);
 update();dialog.showModal();
}
function renderRevision(bank=false){
 const target=bank?$('bankRevision'):app;
 const options=bank?bankSubjects:subjects.map(s=>[s,s]);
 target.innerHTML=`<section class="stack">
  <div class="panel between"><div><h2>${bank?'Question Bank revision':'Revision scope'}</h2>
    <p class="small muted">${bank?'Only Question Bank questions and attempts count here.':'All subjects by default, or focus on a specific subject.'}</p></div>
    <select id="revisionSubject" aria-label="Revision scope"><option value="">All subjects</option>
      ${options.map(([id,name])=>`<option value="${esc(id)}">${esc(name)}</option>`).join('')}
    </select></div>
  <div class="revisiongrid">${revisionItems.map(([f,t,desc])=>{
   const count=revisionPool(bank,f).length;
   const elsewhere=!count&&(bank?bankScope:revisionSubjectFilter)&&(bank?bankQuestions:Q).some(q=>matches(q,f));
   return `<section class="panel revisioncard"><div class="between"><h2>${esc(t)}</h2><span class="count">${count}</span></div>
    <p class="muted">${esc(desc)}</p>
    <button ${f==='incorrect'?'class="primary"':''} ${!count&&!elsewhere?'disabled':''} data-action="${bank?'bankRevision':'revision'}" data-value="${f}">${elsewhere?'Choose another subject':f==='incorrect'?'Practice Until Correct':'Start revision'}</button></section>`;
  }).join('')}</div>
  ${bank?`<div class="panel row">
    <button data-view="bankBookmarks">★ Bookmarks</button>
    <button data-view="bankHistory">Attempt history</button>
    <button data-view="bankMistakes">Mistake notebook</button>
    <button data-view="bankLibrary">Formula &amp; notes</button>
  </div>`:'<div class="notice">Historical revision lists include earlier mistakes. Practice Until Correct uses your latest result.</div>'}
 </section>`;
 $('revisionSubject').value=bank?bankScope:revisionSubjectFilter;
 $('revisionSubject').onchange=e=>{
   if(bank)bankScope=changedField(e).value;else revisionSubjectFilter=changedField(e).value;
   renderRevision(bank);
 };
}
function inQuiz(){return view==='practice'||view==='bankQuiz';}
function sessionSlot(){return view==='bankQuiz'?'bankSession':'session';}
function currentSession(){return state[sessionSlot()];}
function returnToSetup(){if(view==='bankQuiz')setView('bank');else renderPractice();}
function startSession(list,until=false,label='Practice'){
 if(!list.length){toast('No matching questions.');return;}
 const bank=!!list[0].bank;
 if(list.some(q=>!!q.bank!==bank)){toast('Choose questions from one collection.');return;}
 const slot=bank?'bankSession':'session',previous=state[slot];
 if(previous&&!previous.done&&!confirm('Replace the current '+(bank?'Question Bank':'Practice')+' session? All submitted attempts and notes will remain saved.'))return;
 state[slot]={ids:list.map(q=>q.id),index:0,until,label,done:false};
 resetAttempt();save();setView(bank?'bankQuiz':'practice');
}
function resetAttempt(){selected=[];showingResult=false;activeId='';resetQuestionClock();}
function sessionQuestion(){let s=currentSession();return s&&!s.done?byId.get(s.ids[s.index]):null;}
function eligibleRemaining(){let s=currentSession();return s?s.ids.filter(id=>!s.until||questionStatus(id)!=='correct'):[];}
function renderQuizReady(){let s=currentSession(),q=sessionQuestion();if(!q){if(s){s.done=true;save();}returnToSetup();return;}if(s.until&&questionStatus(q)==='correct'&&!showingResult){let remain=eligibleRemaining();if(!remain.length){s.done=true;save();returnToSetup();return;}s.index=s.ids.indexOf(remain[0]);q=sessionQuestion();if(q.bank?!q.text:!window.GateData.isLoaded(q.subject)){renderQuiz();return;}}if(activeId!==q.id){activeId=q.id;selected=[];showingResult=false;resetQuestionClock();}let r=rec(q),a=latest(q),mark=q.marks??1,remaining=eligibleRemaining().length;let ss=stats(s.ids.map(id=>byId.get(id)));app.innerHTML=`<div class="stack"><div class="between quiz-toolbar"><div class="row"><button data-action="endSession">${q.bank?'← Question Bank':'← Session setup'}</button><span class="tag">${esc(s.label)}</span>${s.until?'<span class="tag review">Until correct</span>':''}</div><div class="row"><span class="muted small">${s.until?`${remaining} remaining to correct`:`Question ${s.index+1} of ${s.ids.length}`}</span><div class="question-stopwatch" id="questionStopwatch" data-level="normal"><span class="stopwatch-icon" aria-hidden="true">◷</span><div><span class="stopwatch-caption" id="stopwatchCaption">TIME ON QUESTION</span><span id="timer" class="timer" role="timer" aria-live="off">00:00</span></div><span class="stopwatch-hint" id="stopwatchHint">Stay on pace</span></div><button id="navigatorToggle" class="compact-control" aria-controls="quizNavigator" aria-expanded="true" title="Hide or show the question navigator">▤ Hide navigator</button></div></div><div class="quizgrid"><section class="panel question stack"><div class="between question-status"><div class="row">${tag(q)}</div><div class="row"><button id="reviewBtn" class="${r.review?'review-on':''}" aria-pressed="${r.review}">⚑ ${r.review?'Review marked':'Mark review'}</button><button id="bookmarkBtn" class="${r.bookmarked?'flag-on':''}" aria-pressed="${r.bookmarked}">★ ${r.bookmarked?'Bookmarked':'Bookmark'}</button></div></div><div class="question-info"><div class="small muted">${esc(q.subject)} / ${esc(q.topic)} / ${esc(q.subtopic)}</div><h2 style="margin-top:4px">Question ${String(q.n).padStart(2,'0')}</h2><div class="row" style="margin-top:6px"><span class="tag">${q.bank?q.exam:'GATE '+q.year}</span><span class="tag">${q.kind}</span><span class="tag">${mark} ${q.marks==null?'practice point'+(mark===1?'':'s'):'mark'+(mark===1?'':'s')}</span><span class="small muted">${esc(q.id)}</span></div></div>${q.bank?bankPrompt(q):`<div class="question-image">${q.images.map((src,i)=>`<img class="qimg" src="${src}" alt="Original question ${q.n}${q.images.length>1?', part '+(i+1):''} from your guide">`).join('')}</div>` }<div id="answerArea">${answerControls(q)}</div><div class="discussion-row">${discussionLink(q)}<button id="saveRevisionNote" type="button">＋ Notebook</button><button id="practiceCalc" type="button">± Calculator</button><button id="askQuestion" class="ask-mini" aria-label="Ask ChatGPT about this question" title="Ask ChatGPT about this question">✦ ChatGPT</button></div>${showingResult&&a?resultHtml(q,a):''}<div class="between quiz-actions"><div class="row"><button id="prevBtn" ${s.index===0&&!s.until?'disabled':''}>← Previous</button><button id="skipBtn">${showingResult?'Next →':'Skip / Next →'}</button></div>${showingResult?'<button class="primary" id="retryBtn">Retry question</button>':a?'<button id="lastBtn">Show last result</button>':''}</div><details class="subtree" ${r.attempts.length?'open':''}><summary>Attempt history (${r.attempts.length})</summary>${questionHistory(q)}</details><div class="field"><label for="notes">Personal notes — saved automatically</label><textarea id="notes" maxlength="50000" rows="3" placeholder="Write a shortcut, mistake, or revision reminder…">${esc(r.note)}</textarea></div><p class="tiny muted">Source: ${q.aimt?'AIMT · '+q.subject+' report':q.bank?'Super 1500 · '+q.bank+' practice PDF':'volume '+q.sourceVolume}, page ${q.page||q.sourcePage||'—'}, ID ${esc(q.sourceId)}. ${q.marks==null?'Original mark value not tagged; one practice point used.':''}</p></section><aside id="quizNavigator" class="panel sticky stack"><div class="between"><h2>Navigator</h2><span class="small muted">${s.ids.length} questions</span></div>${progress(ss)}<div class="small muted">${ss.correct} correct · ${ss.incorrect} incorrect · ${ss.unattempted} unattempted</div><div class="qnums">${s.ids.map((id,i)=>{let z=byId.get(id),r=rec(z);return `<button class="qnum ${questionStatus(z)} ${i===s.index?'active':''}" data-action="jump" data-value="${i}" title="${esc(z.id)} – ${questionStatus(z)}${r.review?', marked for review':''}${r.bookmarked?', bookmarked':''}">${i+1}<span class="flags">${r.review?'⚑':''}${r.bookmarked?'★':''}</span></button>`}).join('')}</div><div class="row"><span class="tag unattempted">○ Unattempted</span><span class="tag correct">✓ Correct</span><span class="tag incorrect">✕ Incorrect</span><span class="tag review">⚑ Review</span><span class="tag bookmark">★ Bookmark</span></div><p class="tiny muted">Skipping does not create an attempt. Click a number to jump.</p></aside></div></div>`;
for(const [button,field] of [['reviewBtn','review'],['bookmarkBtn','bookmarked']]){
 $(button).onclick=()=>{
  ensure(q)[field]=!rec(q)[field];
  save();
  renderQuiz();
  $(button)?.focus({preventScroll:true});
 };
}
$('notes').oninput=e=>{ensure(q).note=changedField(e).value;save();};$('prevBtn').onclick=()=>move(-1);$('skipBtn').onclick=()=>move(1);if($('retryBtn'))$('retryBtn').onclick=()=>{showingResult=false;selected=[];resetQuestionClock();renderQuiz();};if($('lastBtn'))$('lastBtn').onclick=()=>{showingResult=true;renderQuiz();};bindAnswer(q);updateTimer();window.GateStudyTools?.bindQuiz(q);$('saveRevisionNote').onclick=()=>window.GateAdvanced.newFromQuestion(q);$('practiceCalc').onclick=()=>window.GateCalculator.open();window.GateAdvanced.bindMistake(q);window.GateMobile?.quiz(q);}
function answerLetters(q){return (q.answer.match(/\b[A-E]\b/g)||[]).sort();}
function answerControls(q){if(q.kind==='Self-check')return bankWritten(q);let a=latest(q),opts=q.bank&&q.options?q.options.map((_,i)=>'ABCDE'[i]):['A','B','C','D'];if(q.kind==='NAT')return `<div class="field"><label for="nat">Enter a numerical answer${q.unit?' ('+esc(q.unit)+')':''}</label><div class="row"><input id="nat" inputmode="decimal" autocomplete="off" style="flex:1" placeholder="e.g. 12 or 0.25" ${showingResult?'disabled':''} value="${esc(showingResult?a?.answer||'':selected[0]||'')}"><button class="primary" id="submitAnswer" ${showingResult?'disabled':''}>Submit answer</button></div><p class="small muted">Decimal or integer. Accepted numerical ranges are checked automatically.</p></div>`;let correct=answerLetters(q),chosen=showingResult?(a?.answer||'').match(/\b[A-E]\b/g)||[]:selected;return `<div class="field"><label>${q.kind==='MSQ'?'Select all applicable options, then submit.':'Choose one option to reveal the solution.'}</label><div class="choicegrid${q.bank?' bank-choices':''}">${opts.map(o=>`<button class="choice ${showingResult?(correct.includes(o)?'correct':chosen.includes(o)?'incorrect':''):chosen.includes(o)?'selected':''}" data-choice="${o}" aria-pressed="${chosen.includes(o)}" ${showingResult?'disabled':''}>${esc(bankChoice(q,o))}${showingResult&&correct.includes(o)?' ✓':showingResult&&chosen.includes(o)?' ✕':''}</button>`).join('')}</div>${q.kind==='MSQ'?`<button class="primary" id="submitAnswer" ${showingResult||!selected.length?'disabled':''}>Submit selected options</button>`:''}</div>`;}
function bindAnswer(q){
 window.GateMobile?.choices(q);
 if(q.kind==='Self-check'){bindWritten(q);return;}
/** @type {NodeListOf<HTMLButtonElement>} */(document.querySelectorAll('[data-choice]')).forEach(b=>b.onclick=()=>{let o=b.dataset.choice;if(q.kind==='MCQ')submit(q,o);else{selected=selected.includes(o)?selected.filter(x=>x!==o):[...selected,o];b.classList.toggle('selected',selected.includes(o));
 b.setAttribute('aria-pressed',String(selected.includes(o)));
 $('submitAnswer').disabled=!selected.length;}});if($('nat')&&!showingResult){$('nat').oninput=e=>{selected=[changedField(e).value];};$('nat').onkeydown=e=>{if(e.key==='Enter')$('submitAnswer').click();};}if($('submitAnswer'))$('submitAnswer').onclick=()=>{if(q.kind==='NAT'){let str=$('nat').value.trim();if(!str||!Number.isFinite(Number(str))||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(str)){toast('Enter a valid finite number.');return;}submit(q,str);}else if(selected.length)submit(q,[...selected].sort().join(', '));};}
function isCorrect(q,answer){if(q.kind!=='NAT')return (answer.match(/\b[A-E]\b/g)||[]).sort().join(',')===answerLetters(q).join(',');let x=Number(answer);if(!Number.isFinite(x))return false;return q.answer.split(';').some(r=>{let v=r.trim().split(':').map(Number);if(v.some(n=>!Number.isFinite(n)))return false;let l=v[0],h=v[1]??l;return x>=Math.min(l,h)-1e-9&&x<=Math.max(l,h)+1e-9;});}
function submit(q,answer,assessment){if(showingResult)return;syncQuestionClock();let ok=q.kind==='Self-check'?assessment:isCorrect(q,answer),max=q.marks??1,marks=ok?max:q.kind==='MCQ'?-(q.penalty??max/3):0;let entry={id:globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`,date:new Date().toISOString(),answer,correct:ok,seconds:writtenTime??questionSeconds(),marks,maxMarks:max,practiceMarks:q.marks==null};ensure(q).attempts.push(entry);showingResult=true;syncQuestionClock();save();renderQuiz();}
function resultHtml(q,a){
 if(q.aimt)return `<section class="answerbox ${a.correct?'correct':'incorrect'} stack">
 <div class="between"><h2>${a.correct?'✓ Correct answer!':'✕ Incorrect answer'}</h2><strong>${formatMarks(a.marks)} / ${a.maxMarks} marks</strong></div>
 <p>Your answer · ${esc(a.answer)}</p><p>GO Classes answer key · <strong>${esc(q.key)}</strong></p>
 </section>${!a.correct?window.GateAdvanced?.mistakeControl(q,a)||'':''}`;
 return `<div class="answerbox ${a.correct?'correct':'incorrect'} stack"><div class="between"><h2>${a.correct?'✓ Correct answer!':'✕ Incorrect answer'}</h2><strong>${formatMarks(a.marks)} / ${a.maxMarks} ${a.practiceMarks?'practice points':'marks'}</strong></div><div class="${q.bank?'bank-written':''}"><b>Your answer:</b> ${esc(bankChoice(q,a.answer))} &nbsp; · &nbsp; <b>Correct answer:</b> ${esc(q.key||q.answer)}</div></div><section class="panel subtle stack"><div class="between"><h2>${q.detailed?'Detailed worked solution':'Concept-based solving guidance'}</h2><span class="tag">${q.detailed?'Worked explanation':'Source limitation'}</span></div>${!q.detailed?'<p class="notice warn" role="alert">The existing PDF supplies solving guidance, not a full independent derivation for this PYQ. The original discussion link is available below when provided.</p>':''}${workedExplanation(q)}${q.theory&&!q.theory.startsWith('Original worked solution\n')?`<details class="subtree" ${q.solution.startsWith('Core idea\n')?'':'open'}><summary>Related theory and standard method</summary><div class="solution" style="margin-top:8px">${esc(q.theory)}</div></details>`:''}${discussionLink(q)}</section>${!a.correct?window.GateAdvanced?.mistakeControl(q,a)||'':''}`;}
function formatMarks(x){return x==null?'—':(x>0?'+':'')+Number(x.toFixed(3));}
function formatTime(s){if(s==null)return '—';return `${Math.floor(s/60)}m ${s%60}s`;}
function dateFmt(d){return new Date(d).toLocaleString();}
function questionHistory(q){let a=rec(q).attempts,correct=a.filter(x=>x.correct).length;if(!a.length)return '<p class="small muted" style="margin-top:8px">No attempts yet.</p>';return `<div class="row" style="margin:9px 0"><span class="tag">${a.length} total attempts</span><span class="tag incorrect">${a.length-correct} previous incorrect</span><span class="tag">Historical accuracy ${percent(correct,a.length)}</span></div><div class="tablewrap"><table class="histtable"><thead><tr><th>#</th><th>Submitted</th><th>Answer</th><th>Result</th><th>Time</th><th>Marks</th></tr></thead><tbody>${a.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(dateFmt(x.date))}</td><td>${esc(bankChoice(q,x.answer))}</td><td><span class="tag ${x.correct?'correct':'incorrect'}">${x.correct?'✓ Correct':'✕ Incorrect'}</span></td><td>${formatTime(x.seconds)}</td><td>${formatMarks(x.marks)} / ${x.maxMarks??'—'}${x.practiceMarks?' P':''}</td></tr>`).join('')}</tbody></table></div>`;}
function move(delta){let s=currentSession();if(!s||s.done)return;if(s.until){let remaining=eligibleRemaining();if(!remaining.length){s.done=true;resetAttempt();save();returnToSetup();toast('All questions in this session are now correct.');return;}let count=s.ids.length;for(let i=1;i<=count;i++){let ix=(s.index+delta*i+count*2)%count;if(remaining.includes(s.ids[ix])){s.index=ix;break;}}}else{let target=s.index+delta;if(target<0)return;if(target>=s.ids.length){s.done=true;resetAttempt();save();returnToSetup();toast('Session complete. Your attempts were saved.');return;}s.index=target;}resetAttempt();save();renderQuiz();window.scrollTo({top:0,behavior:'instant'});}
function updateTimer(){
 syncQuestionClock();
 const el=$('timer'),box=$('questionStopwatch');if(!el||!box)return;
 const q=sessionQuestion(),a=q&&latest(q),finished=!!(showingResult&&a);
 const seconds=finished?a.seconds:(writtenTime??questionSeconds());
 const known=Number.isFinite(seconds)&&seconds>=0;
 const level=stopwatchLevel(known?Math.floor(seconds):0,finished),display=known?stopwatchText(Math.floor(seconds)):'—';
 const hint=writtenTime!==null&&!finished?'Compare your work':finished?'Answer time saved':level==='overtime'?'Consider skipping':level==='caution'?'Watch your pace':document.hidden?'Paused':'Stay on pace';
 if(el.textContent!==display)el.textContent=display;
 if(box.dataset.level!==level)box.dataset.level=level;
 $('stopwatchCaption').textContent=finished?'TIME TAKEN':'TIME ON QUESTION';
 $('stopwatchHint').textContent=hint;
}
setInterval(updateTimer,250);
document.addEventListener('visibilitychange',updateTimer);

/* Direct source discussion; opening it does not submit an answer or change progress. */
function discussionLink(q){if(q.bank)return "";if(!/^https:\/\/gateoverflow\.in\/\d+\//.test(q.link||''))return '<span class="small muted">Original discussion link unavailable.</span>';return `<a class="discussion-link" href="${esc(q.link)}" target="_blank" rel="noopener noreferrer">Open solution on GATE Overflow ↗</a><span class="tiny muted">Opens the original question discussion in a new tab. Internet required.</span>`;}


// Worked solutions use plain text so exports and the existing study tools remain readable.
// Only the five local sketches below supply markup. All lesson text passes through esc().
function workedExplanation(q) {
  if(!q.solution.startsWith('Core idea\n'))return '<div class="solution">'+esc(q.solution)+'</div>';
  function format(block) {
    const [heading,...rows]=block.split('\n');
    if(heading==='Trace table'){
      const grid=rows.map(row=>row.split(' | '));
      const head=grid.shift();
      return '<div class="work-table" tabindex="0" role="region" aria-label="Worked example table"><table><thead><tr>'+
        head.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+
        grid.map(row=>'<tr>'+row.map((x,i)=>i?'<td>'+esc(x)+'</td>':'<th scope="row">'+esc(x)+'</th>').join('')+'</tr>').join('')+'</tbody></table></div>';
    }
    if(heading==='Trace'){
      return '<div class="work-flow">'+rows[0].split('→').map(x=>'<span>'+esc(x.trim())+'</span>').join(' → ')+'</div>';
    }
    const match=block.match(/^(\d+)\. (.+)$/);
    if(match)return '<div class="work-step"><b>'+match[1]+'</b><div>'+esc(match[2])+'</div></div>';
    const tone=heading==='Watch out'||heading==='Scoring note'?'work-warn':heading==='Remember'?'work-recap':heading==='Core idea'?'work-intro':'';
    const text=rows.length?'<h3>'+esc(heading)+'</h3><div>'+esc(rows.join('\n'))+'</div>':esc(heading);
    return '<div class="'+tone+'">'+text+'</div>'+(heading==='How to start'?solutionDiagram(q.id):'');
  }
  const extra=q.theory.startsWith('Original worked solution\n')?q.theory.slice('Original worked solution\n'.length):'';
  return '<div class="worked-pyq">'+q.solution.split('\n\n').map(format).join('')+'</div>'+
    (extra?'<details class="subtree"><summary>Original worked solution</summary><div class="solution">'+esc(extra)+'</div></details>':'');
}


function solutionDiagram(id){
  function drawing(height,label,content){
    return '<svg class="sketch" viewBox="0 0 320 '+height+'" role="img" aria-label="'+esc(label)+'">'+content+'</svg>';
  }
  function caption(x,y,text,color='fg'){
    return '<text x="'+x+'" y="'+y+'" class="'+color+'">'+esc(text)+'</text>';
  }
  function dot(x,y,label,color='blue',r=15){
    return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" class="'+color+'"/>'+caption(x,y+5,label,color);
  }
  function line(d,color='muted',dashed=false){
    return '<path class="'+color+'" d="'+d+'"'+(dashed?' stroke-dasharray="5 5"':'')+'/>';
  }
  function fig(content,note){
    return '<figure class="illustration">'+content+'<figcaption>'+esc(note)+'</figcaption></figure>';
  }
  if(id==='Data_Structures_007'){
    const links=line('M59 33H140m-7 -5 7 5 -7 5M180 33H261m-7 -5 7 5 -7 5')+
      dot(42,33,'A')+dot(160,33,'B','orange')+dot(278,33,'C')+
      line('M42 51V64Q42 74 52 74H268Q278 74 278 64V53m-5 7 5 -7 5 7','green',true)+
      caption(160,95,'Point A.next to C','green');
    return fig(drawing(106,'A points to B and B points to C. A new link skips B.',links),'After removing B, A points directly to C. In a doubly linked list, set C.prev to A as well.');
  }
  if(id==='Operating_Systems_002'){
    let tree=caption(73,17,'Runs fork','blue')+caption(240,17,'Leaves loop','green');
    for(let i=0;i<4;i++){
      const y=46+i*55;
      tree+=dot(39+i*24,y,'P'+i,i===3?'green':'blue',17);
      if(i<3)tree+=line('M'+(39+i*24)+' '+(y+18)+'v9h24v9m-4 -5 4 5 4 -5','blue')+
        caption(119+i*24,y+32,'child','blue');
      tree+=line('M'+(58+i*24)+' '+y+'H181m-6 -5 6 5 -6 5','green')+caption(247,y+5,(i<3?'break':'i = 3')+' → print','green');
    }
    return fig(drawing(237,'Three children form a chain. Each of the four processes eventually prints.',tree),'Follow the blue child branch to the next iteration. Each green arrow accounts for one print.');
  }
  if(id==='Computer_Networks_022'){
    const diagram=caption(67,16,'Sender')+caption(255,16,'Receiver')+
      line('M67 30V205 M255 30V205','muted',true)+
      line('M67 32V52L255 125m-10 1 10 -1 -6 -8','blue')+
      line('M255 125L67 198m7 -8 -7 8 10 1','green')+
      caption(32,36,'0 ms')+caption(32,57,'10 ms')+caption(287,130,'110 ms')+caption(32,202,'210 ms')+
      caption(166,69,'Last bit','blue')+caption(170,182,'ACK','green')+caption(160,122,'100 ms each way');
    return fig(drawing(215,'Transmission ends at 10 milliseconds, delivery at 110 and acknowledgement at 210.',diagram),'Time runs downwards. While the first frame travels, the sender uses the remaining window slots.');
  }
  if(id==='General_Aptitude_040'){
    let grid=line('M40 11H240L280 51V251H80L40 211ZM40 171H120M200 11V91')+
        line('M120 251V171L200 91H280','green');
    for(let i=0;i<7;i++)for(let j=0;j<7;j++){
      if(Math.abs(i-j)===6)continue;
      grid+='<circle cx="'+(40+40*i)+'" cy="'+(11+40*j)+'" r="2" class="fg"/>';
    }
    return fig(drawing(262,'Three green ropes divide the grid into two large and two small squares with a corner cut away.',grid),'The three green segments are new. Each plot is a square with half of one side cut off diagonally at a corner.');
  }
  if(id==='General_Aptitude_034')return fig(drawing(185,'Triangle TPR with Q and S on the two slopes and U halfway along PR.',
    line('M160 20L23 161H297Z')+line('M91.5 90.5H228.5M23 161H297','green')+
    [[160,20,'T'],[23,161,'P'],[297,161,'R'],[91.5,90.5,'Q'],[228.5,90.5,'S'],[160,161,'U']].map(p=>dot(...p)).join('')),
    'One valid placement. QS is parallel to PR, and S and U lie on different sides.');
  return '';
}


const bankLoads = new Map();
function loadBank(code){
  if(!bankLoads.has(code)){
    const read=async url=>{
      const response=await fetch(url);
      if(!response.ok)throw Error('Could not fetch the practice file. Check your connection.');
      return response.json();
    };
    const request=(code.startsWith('GO')
      ? Promise.all([1,2,3,4,5].map(i=>read(`question-bank/aimt/${code}-${i}.json`))).then(parts=>parts.flat())
      : read('question-bank/super-1500/'+code+'.json?v=super-dbms1')).then(rows=>{
      const list=bankQuestions.filter(q=>q.bank===code);
      if(!Array.isArray(rows)||rows.length!==list.length||rows.some((r,i)=>!StudyContracts.bankRow(r,list[i].n,list[i].aimt)))
        throw Error('The question set is incomplete. Please reload.');
      rows.forEach((row,i)=>Object.assign(list[i],row));
      return list;
    }).catch(err=>{bankLoads.delete(code);throw err;});
    bankLoads.set(code,request);
  }
  return bankLoads.get(code);
}

function bankSetup(code){
  if(!Object.hasOwn(bankCatalog,code))return;
  setView('bank');
  const panel=document.createElement('div');
  panel.className='stack';
  panel.id='bankSetupPanel';
  panel.innerHTML='<section class="panel loading-panel" role="status">Loading practice questions…<div class="skeleton" aria-hidden="true"></div></section>';
  app.replaceChildren(panel);
  loadBank(code).then(list=>{
    if(!panel.isConnected)return;
    const label=list[0].aimt?'AIMT · '+list[0].subject:'Super 1500 · '+code;
    panel.innerHTML=`<div class="between"><button data-view="bank">← Question Bank</button>
      <span class="tag">${esc(label)}</span></div>
      <section class="panel stack"><h2>Build your practice session</h2>
      <div class="filtergrid">
      ${selectHtml('bankLecture',list[0].aimt?'Section':'Lecture',[['',list[0].aimt?'All sections':'All lectures'],...uniq(list.map(q=>q.lecture)).map(l=>[l,l+' · '+list.find(q=>q.lecture===l).topic])],'')}
      ${selectHtml('bankStatus','Question status',Object.entries(STATUS),'all')}
      ${selectHtml('bankOrder','Order',[['source','PDF order'],['shuffle','Shuffle']],'source')}
      ${sizeField('practiceSize')}
      </div><div class="field"><label for="bankQuery">Search by ID, topic or question text</label>
      <input id="bankQuery" type="search" placeholder="e.g. Q012"></div>
      <div class="between"><strong id="bankMatches" role="status"></strong>
      <div class="row"><button id="bankReset">Reset filters</button><button class="primary" id="startBtn">Start practice</button></div></div></section>
      <section class="panel"><h2 class="sectiontitle">Matching questions</h2><div id="bankList"></div></section>`;
    let pool=[];
    function refresh(){
      const term=$('bankQuery').value.trim().toLowerCase(), lecture=$('bankLecture').value;
      pool=list.filter(q=>(!lecture||lecture===q.lecture)&&matches(q,$('bankStatus').value)&&
        [q.id,q.topic,q.text].join(' ').toLowerCase().includes(term));
      $('bankMatches').textContent=pool.length+' matching questions';
      $('bankList').innerHTML=matchList(pool);
      setupSize(pool.length);
    }
    panel.addEventListener('progresschange',refresh);
    $('practiceSize').oninput=()=>setupSize(pool.length);
    $('bankLecture').onchange=$('bankStatus').onchange=$('bankQuery').oninput=refresh;
    $('bankReset').onclick=()=>{
      $('practiceSize').value=$('bankLecture').value=$('bankQuery').value='';
      $('bankStatus').value='all';$('bankOrder').value='source';refresh();
    };
    $('startBtn').onclick=()=>{
      const size=setupSize(pool.length);
      if(size)startSession(sessionList(pool,size,$('bankOrder').value==='shuffle'),false,label);
    };
    refresh();
  }).catch(err=>{
    if(panel.isConnected)panel.innerHTML=`<p class="notice warn" role="alert">${esc(err.message)}</p><div class="row"><button data-view="bank">Back</button><button data-action="bankPractice" data-value="${code}">Retry</button></div>`;
  });
}

function bankChoice(q,o){
  return q.bank&&q.options&&/^[A-E]$/.test(o)?q.options[o.charCodeAt(0)-65]||o:o;
}
function bankPrompt(q){
  if(q.aimt)return `<div class="question-image"><img class="qimg" src="data:image/webp;base64,${q.figure}" alt="${esc(q.text)}"></div>`;
  function format(text){
    return text.split('\n').map(line=>{
      const table=(!/^[A-E]\. /.test(line)&&/ {3,}/.test(line))||(q.bank==='DBMS'&&/^\s*(SELECT|FROM|WHERE|HAVING|GROUP BY)\b/i.test(line));
      return '<span class="'+(table?'bank-data':'bank-line')+'">'+esc(line)+'</span>';
    }).join('');
  }
  const diagram=q.diagram
    ? `<a class="bank-diagram" href="question-bank/super-1500/${esc(q.diagram)}" target="_blank" rel="noopener" title="Open full-size diagram"><img src="question-bank/super-1500/${esc(q.diagram)}" alt="${esc(q.diagramAlt)}"></a>`
    : '';
  return `<div class="bank-prompt">${diagram}${q.context?`<details open><summary>Context from Q${String(q.n-1).padStart(3,'0')}</summary>${format(q.context)}</details>`:''}${format(window.GateMobile?.options(q)?.stem??q.text)}${q.hint?'<strong>'+esc(q.hint)+'</strong>':''}</div>`;
}

function bankWritten(q){
  if(showingResult)return '';
  if(writtenTime!==null)return `<section class="stack bank-written">
    <div><b>Your answer</b><p>${esc(selected[0])}</p></div>
    <div><b>Reference answer</b><p>${esc(q.key)}</p></div>
    ${workedExplanation(q)}
    <strong>Compare your work, then record your result.</strong>
    <div class="row"><button class="primary" id="writtenYes">Mark correct</button><button id="writtenNo">Mark incorrect</button></div></section>`;
  return `<div class="field"><label for="bankDraft">Your answer · Self-check</label>
    <textarea rows="5" id="bankDraft" maxlength="5000" placeholder="Enter your answer or working here">${esc(selected[0])}</textarea>
    <p class="small muted">Compare your response with the worked solution and grade it yourself.</p>
    <div><button class="primary" id="compareAnswer">Check answer</button></div></div>`;
}
function bindWritten(q){
  if(showingResult)return;
  if(writtenTime!==null){
    $('writtenYes').onclick=()=>submit(q,selected[0],true);
    $('writtenNo').onclick=()=>submit(q,selected[0],false);
    return;
  }
  $('bankDraft').oninput=e=>{selected=[changedField(e).value];};
  $('compareAnswer').onclick=()=>{
    const answer=$('bankDraft').value.trim();
    if(!answer){toast('Enter your answer first.');return;}
    selected=[answer];writtenTime=questionSeconds();syncQuestionClock();
    $('answerArea').innerHTML=bankWritten(q);bindWritten(q);
  };
}

// Only the signed-in user's own progress store receives their report responses.
async function gradeReports(input){
 const rows=[],seen=new Set();
 for(const line of input.trim().split(/\n+/)){
  const [code,day,...tokens]=line.trim().split(/\s+/);
  const date=day+'T12:00:00+05:30';
  if(!/^GO[12]$/.test(code)||!/^\d{4}-\d\d-\d\d$/.test(day)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==day||!tokens.length)throw Error('Enter a test, date and responses on each line.');
  const list=await loadBank(code);
  for(const token of tokens){
   const m=/^(\d+):([A-D]+|-?\d+(?:\.\d+)?):(\d+)$/.exec(token);
   const q=m&&list[Number(m[1])-1];
   if(!q||seen.has(q.id)||Number(m[3])>86400)throw Error('Check question number, time or duplicate entry in '+token);
   const raw=m[2],letters=/^[A-D]+$/.test(raw);
   if(q.kind==='NAT'?letters:!letters||new Set(raw).size!==raw.length||(q.kind==='MCQ'&&raw.length!==1))throw Error('Invalid response for '+q.id);
   const answer=letters?[...raw].sort().join(', '):raw;
   const correct=isCorrect(q,answer);
   seen.add(q.id);
   rows.push({q,attempt:{id:'report-'+q.id,date:new Date(date).toISOString(),answer,correct,seconds:Number(m[3]),marks:correct?q.marks:-q.penalty,maxMarks:q.marks,practiceMarks:false}});
  }
 }
 return rows;
}
function recordReports(rows){
 let added=0;
 for(const {q,attempt} of rows){
  const list=ensure(q).attempts;
  if(list.some(a=>a.id===attempt.id))continue;
  list.push(attempt);
  list.sort(StudyContracts.compareAttempts);
  added++;
 }
 return added;
}

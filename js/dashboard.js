/* Shared UI helpers, dashboard, subject statistics. */
function updateSide(){let s=stats(Q);$('sideBar').style.width=pct(s.attempted,s.total)+'%';$('sideCount').textContent=`${s.attempted} / ${s.total} attempted · ${percent(s.attempted,s.total)}`;}
function toast(t){
 $('toast').dataset.tone=/failed|invalid|unavailable|could not|cannot|enter a|unable/i.test(t)?'error':'info';
 $('toast').textContent=t;$('toast').classList.remove('hidden');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.add('hidden'),3000);}
const STATUS={'all':'All questions','unattempted':'Unattempted','attempted':'Previously attempted','correct':'Correctly solved','incorrect':'Incorrectly solved (latest)','bookmarked':'Bookmarked','review':'Marked for review','notcorrect':'Attempted but never solved correctly','previouswrong':'Previously incorrect (ever)','repeatwrong':'Repeatedly wrong (2+ incorrect attempts)','evercorrect':'Ever solved correctly'};
function matches(q,f){let r=rec(q),st=questionStatus(q);switch(f){case'unattempted':return st==='unattempted';case'attempted':return !!latest(q);case'correct':return st==='correct';case'incorrect':return st==='incorrect';case'notcorrect':return r.attempts.length>0&&!r.attempts.some(a=>a.correct);case'bookmarked':return r.bookmarked;case'review':return r.review;case'combinedrevision':return st==='incorrect'||r.bookmarked||r.review;case'previouswrong':return wrongCount(q)>0;case'repeatwrong':return wrongCount(q)>=2;case'evercorrect':return r.attempts.some(a=>a.correct);default:return true;}}
function tag(q){let st=questionStatus(q),r=rec(q);return `<span class="tag ${st}">${st==='correct'?'✓ Correct':st==='incorrect'?'✕ Incorrect':'○ Unattempted'}</span>${r.review?'<span class="tag review">⚑ Review</span>':''}${r.bookmarked?'<span class="tag bookmark">★ Bookmarked</span>':''}`;}
function progress(s){return `<div class="progress" role="img" aria-label="${s.correct} correct, ${s.incorrect} incorrect, ${s.unattempted} unattempted"><i class="correct" style="width:${pct(s.correct,s.total)}%"></i><i class="incorrect" style="width:${pct(s.incorrect,s.total)}%"></i><i class="unattempted" style="width:${pct(s.unattempted,s.total)}%"></i></div>`;}
function statCard(name,num,cl='',sub=''){return `<div class="stat ${cl}"><div class="small muted">${esc(name)}</div><strong>${esc(num)}</strong>${sub?`<div class="tiny muted">${esc(sub)}</div>`:''}</div>`;}
function statCards(s){return `<div class="statgrid">${statCard('Total questions',s.total)}${statCard('Unattempted',s.unattempted)}${statCard('Attempted',s.attempted,'',percent(s.attempted,s.total)+' completion')}${statCard('Correctly solved',s.correct,'good')}${statCard('Incorrectly solved',s.incorrect,'bad')}${statCard('Bookmarked',s.bookmarked,'bookmark')}${statCard('Marked for review',s.review,'review')}${statCard('Current accuracy',s.attempted?percent(s.correct,s.attempted):'—','','Latest results only')}</div>`;}
function statTable(groups,withPlan=false){return `<div class="tablewrap"><table><thead><tr><th>Subject / topic</th><th class="num">Total</th><th class="num">Unattempted</th><th class="num">Attempted</th><th class="num">Correct</th><th class="num">Incorrect</th><th class="num">Accuracy</th><th class="num">Completion</th><th>Progress</th>${withPlan?PLAN_FIELDS.map(([,label])=>`<th class="plan-heading">${esc(label)}</th>`).join(''):''}</tr></thead><tbody>${groups.map(({name,qs,action})=>{let s=stats(qs);return `<tr><td>${action?`<button class="linkbutton" data-action="${action.type}" data-value="${esc(action.value)}">${esc(name)}</button>`:esc(name)}</td><td class="num">${s.total}</td><td class="num">${s.unattempted}</td><td class="num">${s.attempted}</td><td class="num" style="color:var(--good)">${s.correct}</td><td class="num" style="color:var(--bad)">${s.incorrect}</td><td class="num">${s.attempted?percent(s.correct,s.attempted):'—'}</td><td class="num">${percent(s.attempted,s.total)}</td><td style="min-width:105px">${progress(s)}</td>${withPlan?PLAN_FIELDS.map(([f,label])=>`<td class="plan-cell"><input class="plan-check" type="checkbox" data-plan-subject="${esc(name)}" data-plan-field="${f}" aria-label="${esc(name+' — '+label)}" title="${esc(label)}" ${state.milestones[name]?.[f]===true?'checked':''}></td>`).join(''):''} </tr>`}).join('')}</tbody></table></div>`;}
const bankSubjects=[['COA','COA'],['OS','Operating System'],['DE','Digital Electronics'],['DBMS','DBMS'],['ALG','Algorithms'],['GO1','GO Test 1'],['GO2','GO Test 2']];
const bankSubjectNames=bankSubjects.map(([code])=>bankCatalog[code][0]);
function setView(v){
 window.GateMobile?.dismiss();
 if(view!==v&&inQuiz())window.GateCloud?.leaveQuiz?.();
 if(v==='bankQuiz'&&(!state.bankSession||state.bankSession.done))v='bank';
 if(view!==v&&['library','bankLibrary'].includes(view)&&!['library','bankLibrary'].includes(v))window.GateAdvanced?.clearEditor();
 view=v;window.GateFocus?.syncFullscreen(true);syncQuestionClock();document.documentElement.dataset.view=v;$('profileMenu').open=false;/** @type {NodeListOf<HTMLButtonElement>} */(document.querySelectorAll('#nav button')).forEach(b=>b.classList.toggle('active',b.dataset.view===(v.startsWith('bank')?'bank':v)));let meta={
 bankQuiz:['Question Bank','Practice','Practise your Question Bank set.'],
 bankBookmarks:['Question Bank','Bookmarks','Saved questions from the Question Bank.'],
 bankMistakes:['Question Bank','Mistake notebook','Review mistakes from Question Bank sessions.'],
 bankHistory:['Question Bank','Attempt history','Results from Question Bank sessions.'],
 bankLibrary:['Question Bank','Formula & notes','Your Question Bank notebook.'],
 dashboard:['Study overview','Dashboard','Track your practice and plan your next session.'],bank:['Workspace','Question Bank','Choose a subject to practise online or open its PDF.'],practice:['Question bank','Practice','Create a focused session from your selected questions.'],revision:['Learn from mistakes','Revision','Revisit questions based on their latest result or complete history.'],bookmarks:['Saved questions','Bookmarks','Browse and practise saved questions by subject and topic.'],subjects:['Syllabus progress','Subjects','Track completion and accuracy at subject, topic and subtopic level.'],history:['Activity log','Attempt history','Every submitted answer stays in your record.'],settings:['Your data','Backup & settings','Keep your progress safe and portable.'],tasks:['Study planning','Tasks','Organize your GATE preparation with your own subject-wise to-do lists.'],accuracy:['Performance analytics','Accuracy insights','Track daily answer accuracy and long-term improvement across your study history.'],time:['Performance analytics','Time insights','Track your average solving time and question pacing across your study history.'],forecast:['Preparation planning','Preparation forecast','See whether your current pace meets your revision deadline.'],library:['Revision resources','Formula & notes','Your personal revision notebook.'],mistakes:['Learn from mistakes','Mistake notebook','Classify and revisit incorrect attempts.'],weak:['Adaptive practice','Weak topics','Practice the concepts that need attention.'],mock:['Exam simulation','Mock tests','Timed practice with answers revealed only after submission.'],calculator:['Exam tools','GATE calculator','Scientific calculator for examination practice.']}[v];$('eyebrow').textContent=meta[0];$('pageTitle').textContent=meta[1];$('subtitle').textContent=meta[2];
 const back=$('bankBack');
 if(back)back.remove();
 if(v.startsWith('bank')&&v!=='bank'&&v!=='bankQuiz'){
   const button=document.createElement('button');
   button.className='linkbutton';button.id='bankBack';button.dataset.view='bank';
   button.textContent='← Question Bank';
   $('eyebrow').replaceChildren(button);
 }
 render(true);
 const activePage=v.startsWith('bank')?'bank':v;
 /** @type {NodeListOf<HTMLButtonElement>} */(document.querySelectorAll('#nav [data-view],.phone-tabs [data-view]')).forEach(button=>{
  if(button.dataset.view===activePage)button.setAttribute('aria-current','page');
  else button.removeAttribute('aria-current');
 });
 document.title=$('pageTitle').textContent+' · GATE Study Lab';
 window.scrollTo({top:0,behavior:'instant'});}
function render(navigating=false){document.documentElement.dataset.theme=state.theme;refreshRail();$('storageWarning').textContent=storageError;updateSide();if(view==='dashboard')renderDashboard();if(view==='practice')renderPractice();if(view==='bank'){
  const setup=$('bankSetupPanel');
  if(!navigating&&setup?.isConnected)setup.dispatchEvent(new Event('progresschange'));
  else renderQuestionBank();
 }
 if(view==='bankQuiz')renderQuiz();
 if(view==='bankBookmarks')window.renderBookmarks();
 if(view==='bankHistory')renderHistory();
 if(view==='bankMistakes'||view==='bankLibrary')window.GateAdvanced.render();
 if(view==='revision')renderRevision();if(view==='bookmarks')window.renderBookmarks();if(view==='weak')app.innerHTML='<section class="panel weak-topics" id="weakTopics"></section>';if(view==='forecast'||view==='library'||view==='mistakes')window.GateAdvanced.render();if(view==='mock')window.GateMock.render();if(view==='calculator')window.GateCalculator.renderPage();window.GateStudyTools?.afterRender();if(view==='subjects')renderSubjects();if(view==='history')renderHistory();if(view==='settings')renderSettings();if(view==='tasks')window.GateTasks.render();if(view==='accuracy')window.GateAccuracy.render();if(view==='time')window.GateTimeInsights.render();window.GatePlan?.refresh();window.GateActivity?.refresh();window.GateWeakTopics?.refresh();window.GateAdvanced?.refreshForecast();window.GateFocus?.syncFullscreen();}
function refreshRail(){
 const s=stats(Q);
 $('railAccuracyValue').textContent=s.attempted?percent(s.correct,s.attempted):'—';
 $('railCorrect').textContent=String(s.correct);$('railIncorrect').textContent=String(s.incorrect);
 $('railBookmarks').textContent=String(s.bookmarked);$('railReview').textContent=String(s.review);
}
function compactSubjectTable(groups){
 return '<div class="tablewrap dashboard-table"><table><thead><tr><th scope="col">Subject</th><th scope="col">PYQ progress</th>'+PLAN_FIELDS.map(([,label])=>'<th scope="col" class="plan-heading">'+esc(label)+'</th>').join('')+'</tr></thead><tbody>'+groups.map(({name,qs})=>{
 const s=stats(qs);
 return '<tr><td><button class="linkbutton" data-action="subject" data-value="'+esc(name)+'">'+esc(name)+'</button></td><td><div class="subject-progress"><span>'+s.attempted+' / '+s.total+'</span>'+progress(s)+'</div></td>'+PLAN_FIELDS.map(([f,label])=>'<td class="plan-cell"><input class="plan-check" type="checkbox" data-plan-subject="'+esc(name)+'" data-plan-field="'+f+'" aria-label="'+esc(name+' — '+label)+'" title="'+esc(label)+'" '+(state.milestones[name]?.[f]===true?'checked':'')+'></td>').join('')+'</tr>';
 }).join('')+'</tbody></table></div>';
}
function renderDashboard(){
 const s=stats(Q),groups=subjects.map(name=>({name,qs:Q.filter(q=>q.subject===name),action:{type:'subject',value:name}}));
 const resume=state.session&&!state.session.done;
 const next=resume?byId.get(state.session.ids[state.session.index]):null;
 const analyticsOpen=$('dashboardAnalytics')?.open||false;
 app.innerHTML=`<div class="stack dashboard-left">
 <section class="panel study-hero">
  <div class="study-summary">
   <div>
    <span class="study-kicker">GATE CSE 2027 · PYQ PRACTICE</span>
    <h2>${s.attempted} <span>/ ${s.total}</span></h2>
    <p>Questions attempted</p>
   </div>
   <div class="study-ring" role="img" aria-label="${percent(s.attempted,s.total)} completed">
    <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43"/>
     <circle class="ring-value" cx="50" cy="50" r="43" pathLength="100" stroke-dasharray="${pct(s.attempted,s.total)} 100" transform="rotate(-90 50 50)"/></svg>
    <strong>${Number(pct(s.attempted,s.total).toFixed(1))}%</strong>
   </div>
  </div>
  <div class="study-progress">
    <span><i class="dot correct"></i>${s.correct} correct</span>
    <span><i class="dot incorrect"></i>${s.incorrect} incorrect</span>
    <span><i class="dot unattempted"></i>${s.unattempted} left</span>
  </div>
  ${next?'<p class="study-context">'+esc(next.subject+' · Question '+(state.session.index+1)+' of '+state.session.ids.length)+'</p>':''}
  <div class="row study-actions">
   ${resume?'<button class="primary" data-action="resume">Resume practice →</button>':
     '<button class="primary" data-action="quick" data-value="unattempted" '+(!s.unattempted?'disabled':'')+'>'+(s.unattempted?'Practice unseen questions →':'All questions attempted')+'</button><button data-view="practice">Choose questions</button>'}
   <button data-view="revision">Revision</button>
  </div>
 </section><section class="panel activity-panel" id="dailyActivity" aria-label="Daily question activity"></section><section class="panel forecast-mini" id="forecastMini"></section><div class="row dashboard-shortcuts"><button data-view="weak">Weak topics →</button><button data-view="library">Formula & notes →</button><button data-view="mock">Mock tests →</button></div><section class="panel subject-preparation"><div class="between sectiontitle"><div><h2>Subject-wise progress</h2><p class="small muted">Your preparation checklist</p></div><button data-view="subjects">Topic breakdown</button></div><p id="planSummary" class="small muted plan-summary">Tick each study milestone manually.</p>${compactSubjectTable(groups)}</section>
 <details class="panel analytics-section" id="dashboardAnalytics" ${analyticsOpen?'open':''}><summary><span><strong>Detailed performance</strong><small class="muted">All statistics, historical attempts and full subject breakdown</small></span><span class="analytics-chevron" aria-hidden="true">⌄</span></summary><div class="stack analytics-body">${statCards(s)}<section class="panel stack"><h2>Historical performance</h2><div class="historybars"><div class="barline"><span>Correct attempts</span><div class="progress"><i class="correct" style="width:${pct(s.historyCorrect,s.attempts)}%"></i></div><strong>${s.historyCorrect}</strong></div><div class="barline"><span>Incorrect attempts</span><div class="progress"><i class="incorrect" style="width:${pct(s.attempts-s.historyCorrect,s.attempts)}%"></i></div><strong>${s.attempts-s.historyCorrect}</strong></div></div><div class="between"><span class="muted">All attempts: <b>${s.attempts}</b></span><span>Historical accuracy: <b>${s.attempts?percent(s.historyCorrect,s.attempts):'—'}</b></span></div><div class="row"><span class="tag review">Ever wrong: ${s.previousWrong}</span><span class="tag incorrect">Repeated mistakes: ${s.repeatWrong}</span></div><button data-view="history">View all attempts</button></section><section class="panel"><h2 class="sectiontitle">Full subject statistics</h2>${statTable(groups)}</section><p class="small muted">Latest answer determines current results. Review and bookmark flags are independent.</p></div></details>
 <p class="tiny muted">690 selected PYQs · 13 subjects</p></div>`;
}
function renderSubjects(){let arr=subjectDetail?Q.filter(q=>q.subject===subjectDetail):Q;let groups=subjectDetail?uniq(arr.map(q=>q.topic)):subjects;app.innerHTML=`<div class="stack"><section class="panel"><div class="between"><div><h2>${esc(subjectDetail||'All subjects')}</h2><p class="small muted">${subjectDetail?'Expand a topic to inspect its subtopics.':'Choose any subject to inspect its detailed syllabus progress.'}</p></div><select id="subjectSelect" aria-label="Subject"><option value="">All subjects</option>${subjects.map(s=>`<option ${s===subjectDetail?'selected':''}>${esc(s)}</option>`).join('')}</select></div></section>${statCards(stats(arr))}${!subjectDetail?`<section class="panel">${statTable(subjects.map(name=>({name,qs:Q.filter(q=>q.subject===name),action:{type:'subject',value:name}})),true)}</section>`:`<section class="panel stack"><div class="between"><h2>Topics & subtopics</h2><button class="primary" data-action="subjectPractice" data-value="${esc(subjectDetail)}">Practice subject</button></div>${groups.map(t=>{let qs=arr.filter(q=>q.topic===t),s=stats(qs);return `<details class="subtree"><summary>${esc(t)} · ${s.attempted}/${s.total} attempted · ${percent(s.attempted,s.total)} complete</summary><div style="margin:10px 0">${progress(s)}</div><div class="row"><button data-action="topicPractice" data-value="${esc(t)}">Practice topic</button><span class="small muted">Correct ${s.correct} · Incorrect ${s.incorrect} · Unattempted ${s.unattempted} · Accuracy ${s.attempted?percent(s.correct,s.attempted):'—'}</span></div>${statTable(uniq(qs.map(q=>q.subtopic)).map(name=>({name,qs:qs.filter(q=>q.subtopic===name),action:{type:'subtopicPractice',value:JSON.stringify([t,name])}})))}</details>`}).join('')}</section>`}</div>`;}

function renderQuestionBank(){
  /** @type {Array<[string, number, number, string]>} */
  const sets = [
    ['COA', 175, 29, 'COA_Practice_175.pdf'],
    ['Operating System', 117, 30, 'OS_Practice.pdf?v=117'],
    ['Digital Electronics', 137, 28, 'DE_Practice.pdf'],
    ['DBMS', 87, 30, 'DBMS_Practice.pdf?v=87'],
    ['Algorithms', 19, 10, 'ALG_Practice.pdf']
  ];
  const folderIcon = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M2 7V5a1 1 0 0 1 1-1h6l3 3h9a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7ZM2 9h20"/></svg>';
  app.innerHTML = `<div class="stack bank-folders">
    <details class="panel">
      <summary>${folderIcon}<span>Super 1500<small>${sets.length} subjects · ${sets.reduce((n,s)=>n+s[1],0)} questions</small></span></summary>
      ${sets.map(([name,count,pages,file])=>{
        const code=file.split("_")[0];
        const summary=stats(bankQuestions.filter(q=>q.bank===code));
        const url = 'question-bank/super-1500/' + file;
        return `<section class="between bank-subject">
          <div><h3>${name}</h3><p class="small muted">${count} questions · ${pages} pages · ${summary.attempted} attempted</p></div>
          <div class="row">
            <button class="primary" data-action="bankPractice" data-value="${code}" aria-label="Practice ${name} online">Practice</button>
            <a href="${url}" target="_blank" rel="noopener" aria-label="Open ${name} practice PDF in a new tab">Open PDF ↗</a>
            <a href="${url}" download aria-label="Download ${name} practice PDF">Download</a>
          </div>
        </section>`;
      }).join('')}
    </details>
    <details class="panel">
      <summary>${folderIcon}<span>AIMT<small>2 tests · 130 questions</small></span></summary>
      ${['GO1','GO2'].map(code=>{
        const list=bankQuestions.filter(q=>q.bank===code),name=bankCatalog[code][0];
        const marks=list.map(q=>rec(q).attempts.find(a=>a.id==='report-'+q.id)).filter(Boolean);
        const right=marks.filter(a=>a.correct).length;
        const summary=stats(list);
        return `<section class="between bank-subject"><div><h3>${name}</h3>
          <p class="small muted">65 questions · 100 marks · ${summary.attempted} attempted</p>
          ${marks.length?`<p class="small">Original report · ${right} correct · ${marks.length-right} incorrect · ${65-marks.length} unattempted · ${marks.reduce((s,a)=>s+a.marks,0).toFixed(2)}/100</p>`:''}</div>
          <button class="primary" data-action="bankPractice" data-value="${code}" aria-label="Practice ${name} online">Practice</button></section>`;
      }).join('')}
      <details class="bank-subject"><summary>Import GO test responses</summary>
        <div class="stack"><p class="small muted">Paste one line per test. Start with GO1 or GO2 and the report date (YYYY-MM-DD), then enter each attempted question as number:answer:seconds. For example, GO1 2026-12-29 1:B:90 11:AC:45. Omit unanswered questions. Saved report entries are skipped.</p>
        <textarea id="goResponses" rows="4" aria-label="GO test responses"></textarea>
        <button id="goImport">Import responses</button><p role="status" id="goFeedback"></p></div>
      </details>
    </details>
    ${state.bankSession&&!state.bankSession.done?`<div class="panel between">
      <div><strong>${esc(state.bankSession.label)}</strong>
      <p class="small muted">${esc(byId.get(state.bankSession.ids[state.bankSession.index])?.bank)} · Question ${state.bankSession.index+1} of ${state.bankSession.ids.length}</p></div>
      <button data-view="bankQuiz">Resume</button></div>`:''}
    <div id="bankRevision"></div>
    <section class="panel activity-panel" id="bankDailyActivity" aria-label="Question Bank daily study activity"></section>
  </div>`;
  renderRevision(true);
  $('goImport').onclick=async()=>{
    const button=$('goImport'),feedback=$('goFeedback'),owner=storageKey;
    button.disabled=true;
    try{
      const rows=await gradeReports($('goResponses').value);
      if(owner!==storageKey||!button.isConnected)return;
      const added=recordReports(rows);
      if(added)save();
      render();
      $('goImport').closest('details').parentElement.closest('details').open=true;
      toast(added+' report attempts added');
    }catch(err){feedback.textContent=err.message;button.disabled=false;}
  };
}

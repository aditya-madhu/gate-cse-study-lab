/* Timed simulations are deliberately separate from regular PYQ attempts. */
function createGateMock() {
'use strict';
let active='',subject='',length='10';
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
function generate(questions,records,full,sub='',count=10){
 const order=qs=>shuffle(qs).sort((a,b)=>Number(!!records[a.id]?.attempts?.length)-Number(!!records[b.id]?.attempts?.length));
 const tagged=questions.filter(q=>[1,2].includes(q.marks));
 if(!full)return order(tagged.filter(q=>!sub||q.subject===sub)).slice(0,count);
 const ga=tagged.filter(q=>q.subject==='General Aptitude'),rest=tagged.filter(q=>q.subject!=='General Aptitude');
 const a=[...order(ga.filter(q=>q.marks===1)).slice(0,5),...order(ga.filter(q=>q.marks===2)).slice(0,5)],b=[...order(rest.filter(q=>q.marks===1)).slice(0,25),...order(rest.filter(q=>q.marks===2)).slice(0,30)];
 return a.length===10&&b.length===55?[...a,...shuffle(b)]:[];
}
function score(mock,questions,check){
 const map=new Map(questions.map(q=>[q.id,q]));let correct=0,incorrect=0,blank=0,marks=0,max=0;
 const rows=mock.ids.map(id=>{const q=map.get(id),answer=mock.answers[id]||'',m=q.marks??1;max+=m;const ok=!!answer&&check(q,answer),points=!answer?0:ok?m:q.kind==='MCQ'?-m/3:0;if(!answer)blank++;else if(ok)correct++;else incorrect++;marks+=points;return {q,answer,ok,points};});
 return {correct,incorrect,blank,marks,max,rows};
}
function current(){return state.mocks[active];}
function touch(m){m.updated=Math.max(Date.now(),m.updated+1);save();}
function finish(m){if(m.submitted)return;m.submitted=true;touch(m);window.GateFocus?.syncFullscreen();}
function expired(m){return Date.now()>=m.deadline;}
function begin(full){
 const list=generate(Q,state.records,full,subject,Number(length));if(!list.length){toast('Not enough source-tagged questions.');return;}
 if(!full&&list.length<Number(length)&&!confirm('Only '+list.length+' tagged questions available. Start this shorter test?'))return;
 active=crypto.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);const now=Date.now();state.mocks[active]={ids:list.map(q=>q.id),answers:{},review:{},index:0,started:now,deadline:now+(full?180:Math.ceil(list.length*180/65))*60000,updated:now,submitted:false,label:full?'Full-length PYQ simulation':'Sectional practice mock'};save();window.GateFocus?.syncFullscreen(true);render();
}
function timerText(m){const n=Math.max(0,Math.ceil((m.deadline-Date.now())/1000));return [Math.floor(n/3600),Math.floor(n%3600/60),n%60].map(x=>String(x).padStart(2,'0')).join(':');}
function home(){
 const all=Object.entries(state.mocks).sort((a,b)=>b[1].started-a[1].started);
 app.innerHTML='<div class="stack"><section class="panel stack official-mocks"><div class="between"><div><h2>Official GATE 2027 mock tests</h2><p class="small muted">IIT Madras · Computer Science &amp; Information Technology</p></div><span class="tag">Official website</span></div><p>Familiarize yourself with the official exam interface. Open the relevant CS row on the official mock-test list and click its link.</p><div class="row"><a class="official-mock-link" href="https://gate2027.iitm.ac.in/mock_test_links#:~:text=CS-1" target="_blank" rel="noopener noreferrer">CS-1 mock · official listing ↗</a><a class="official-mock-link" href="https://gate2027.iitm.ac.in/mock_test_links#:~:text=CS-2" target="_blank" rel="noopener noreferrer">CS-2 mock · official listing ↗</a></div><a class="small" href="https://gate2027.iitm.ac.in/mock_test_links" target="_blank" rel="noopener noreferrer">All official mock-test links ↗</a><p class="tiny muted">These external demos are not evaluated and do not generate scorecards or sync results to Study Lab. The actual exam interface may differ. Your locally generated scored mocks are below.</p></section><section class="panel stack"><h2>Full-length GATE-style mock</h2><p>65 questions · 100 marks · 180 minutes. Includes 10 General Aptitude questions (15 marks) and 55 remaining questions (85 marks).</p><p class="small muted">Generated from the existing PYQ bank, preferring unattempted questions. This is a simulation, not an official paper; topic distribution and familiarity may affect scores. Only source-tagged mark values are used.</p><button class="primary" id="fullMock">Start full-length mock</button></section><section class="panel stack"><h2>Sectional timed test</h2><div class="filtergrid">'+selectHtml('mockSubject','Subject',[['','All subjects'],...subjects.map(s=>[s,s])],subject)+selectHtml('mockLength','Questions',[['10','10'],['20','20'],['30','30']],length)+'</div><button id="sectionMock">Start sectional test</button></section><section class="panel stack"><h2>Mock history</h2><p class="small muted">Timers continue when you leave the page. Results and drafts are saved separately from normal practice.</p>'+ (all.length?all.map(([k,m])=>'<div class="between mock-history-row"><div><b>'+esc(m.label)+'</b><p class="tiny muted">'+esc(dateFmt(new Date(m.started).toISOString()))+' · '+m.ids.length+' questions · '+(m.submitted?'Submitted':expired(m)?'Time expired':'In progress')+'</p></div><button data-mock-open="'+k+'">'+(m.submitted||expired(m)?'View result':'Resume')+'</button></div>').join(''):'<p class="muted">No mocks yet.</p>')+'</section></div>';
 $('fullMock').onclick=()=>begin(true);$('sectionMock').onclick=()=>begin(false);$('mockSubject').onchange=e=>subject=changedField(e).value;$('mockLength').onchange=e=>length=changedField(e).value;/** @type {NodeListOf<HTMLButtonElement>} */(app.querySelectorAll('[data-mock-open]')).forEach(b=>b.onclick=()=>{active=b.dataset.mockOpen;window.GateFocus?.syncFullscreen(true);render();});
}
function render(){
 const m=current();if(!m){active='';home();return;}if(expired(m))finish(m);if(m.submitted){results(m);return;}
 const q=byId.get(m.ids[m.index]),answer=m.answers[q.id]||'',chosen=answer.split(',').map(s=>s.trim());
 app.innerHTML='<div class="stack"><section class="panel between"><div><h2>'+esc(m.label)+'</h2><p id="mockProgress" class="small muted">Question '+(m.index+1)+' of '+m.ids.length+' · '+Object.values(m.answers).filter(Boolean).length+' answered</p></div><div class="mock-time" id="mockTimer" role="timer">'+timerText(m)+'</div><div class="row"><button id="mockCalc">± Calculator</button><button id="mockHome">Exit to mock list</button></div></section><div class="quizgrid"><section class="panel stack"><div class="between"><span class="tag">'+esc(q.kind)+' · '+q.marks+' marks</span><button id="mockReview">'+(m.review[q.id]?'⚑ Review marked':'⚑ Mark review')+'</button></div><div class="question-image">'+q.images.map(src=>'<img class="qimg" src="'+esc(src)+'" alt="Question image">').join('')+'</div>'+(q.kind==='NAT'?'<div class="field"><label for="mockNat">Numerical answer (auto-saved)</label><input id="mockNat" maxlength="200" inputmode="decimal" value="'+esc(answer)+'" autocomplete="off"></div>':'<div class="choicegrid">'+['A','B','C','D'].map(o=>'<button class="choice '+(chosen.includes(o)?'selected':'')+'" data-mock-choice="'+o+'" aria-pressed="'+chosen.includes(o)+'">'+o+'</button>').join('')+'</div>')+'<div class="row"><button id="mockClear">Clear answer</button><button id="mockPrev" '+(!m.index?'disabled':'')+'>← Previous</button><button id="mockNext" '+(m.index===m.ids.length-1?'disabled':'')+'>Save & next →</button></div></section><aside class="panel stack"><h2>Question navigator</h2><div class="qnums">'+m.ids.map((k,i)=>'<button class="qnum '+(m.answers[k]?'mock-answered':'unattempted')+' '+(i===m.index?'active':'')+'" data-mock-jump="'+i+'">'+(i+1)+(m.review[k]?' ⚑':'')+'</button>').join('')+'</div><button class="primary" id="mockSubmit">Submit test</button><p class="tiny muted">No answers or solutions are shown before submission.</p></aside></div></div>';
 const update=a=>{if(expired(m)){finish(m);render();return;}if(a)m.answers[q.id]=a;else delete m.answers[q.id];touch(m);};
 if(q.kind==='NAT')$('mockNat').oninput=e=>{
   update(changedField(e).value.trim());
   if(m.submitted)return;
   $('mockProgress').textContent='Question '+(m.index+1)+' of '+m.ids.length+' · '+Object.keys(m.answers).length+' answered';
   const button=app.querySelector('[data-mock-jump="'+m.index+'"]');
   button.classList.toggle('mock-answered',!!m.answers[q.id]);
   button.classList.toggle('unattempted',!m.answers[q.id]);
 };
 /** @type {NodeListOf<HTMLButtonElement>} */(app.querySelectorAll('[data-mock-choice]')).forEach(b=>b.onclick=()=>{const o=b.dataset.mockChoice,arr=q.kind==='MCQ'?[o]:chosen.includes(o)?chosen.filter(x=>x!==o):[...chosen.filter(Boolean),o];update(arr.sort().join(', '));render();});
 $('mockClear').onclick=()=>{update('');render();};$('mockReview').onclick=()=>{m.review[q.id]=!m.review[q.id];touch(m);render();};
 function jump(i){m.index=i;touch(m);render();} $('mockPrev').onclick=()=>jump(m.index-1);$('mockNext').onclick=()=>jump(m.index+1);/** @type {NodeListOf<HTMLButtonElement>} */(app.querySelectorAll('[data-mock-jump]')).forEach(b=>b.onclick=()=>jump(Number(b.dataset.mockJump)));
 $('mockCalc').onclick=()=>window.GateCalculator.open();$('mockHome').onclick=()=>{active='';window.GateFocus?.syncFullscreen();home();};
 $('mockSubmit').onclick=()=>{if(confirm('Submit this test? Unanswered questions score zero.')){finish(m);render();}};
}
function results(m){
 const valid=(q,a)=>q.kind==='NAT'?/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(a)&&isCorrect(q,a):isCorrect(q,a);
 const s=score(m,Q,valid),fmt=n=>Number(n.toFixed(2));
 app.innerHTML='<div class="stack"><section class="panel stack"><div class="between"><h2>Mock test result</h2><button id="mockBack">All mock tests</button></div><div class="advanced-metrics">'+[['Score',fmt(s.marks)+' / '+s.max],['Correct',s.correct],['Incorrect',s.incorrect],['Unanswered',s.blank]].map(([l,v])=>'<div><strong>'+v+'</strong><span>'+l+'</span></div>').join('')+'</div><p class="small muted">MCQ incorrect: −1/3 of question marks. MSQ and NAT: no negative marking. Exact-match MSQ, source numerical ranges for NAT. Mock results do not change your normal practice progress.</p></section><section class="panel stack"><h2>Question-wise review</h2><div class="tablewrap"><table><thead><tr><th>Question</th><th>Your answer</th><th>Correct answer</th><th>Marks</th></tr></thead><tbody>'+s.rows.map(({q,answer,points})=>'<tr><td><button class="linkbutton" data-mock-review="'+esc(q.id)+'">'+esc(q.id)+'</button></td><td>'+esc(answer||'—')+'</td><td>'+esc(q.answer)+'</td><td>'+fmt(points)+'</td></tr>').join('')+'</tbody></table></div><div id="mockSolution"></div></section></div>';
 $('mockBack').onclick=()=>{active='';home();};/** @type {NodeListOf<HTMLButtonElement>} */(app.querySelectorAll('[data-mock-review]')).forEach(b=>b.onclick=async()=>{const q=byId.get(b.dataset.mockReview),root=$('mockSolution');root.dataset.question=q.id;root.textContent='Loading explanation…';try{await window.GateData.loadSubject(q.subject);if(!root.isConnected||root.dataset.question!==q.id)return;root.innerHTML='<div class="stack"><h3>'+esc(q.title)+'</h3><div class="question-image">'+q.images.map(src=>'<img class="qimg" src="'+esc(src)+'" alt="Question image">').join('')+'</div>'+workedExplanation(q)+discussionLink(q)+'</div>';root.scrollIntoView({behavior:'smooth'});}catch(e){if(root.isConnected&&root.dataset.question===q.id)root.textContent=e.message;}});
}
setInterval(()=>{
 let expiredOnList=false;
 for(const m of Object.values(state.mocks||{})){
  if(!m.submitted&&expired(m)){finish(m);expiredOnList=true;}
 }
 if(view!=='mock')return;
 const m=current();
 if(!m){
  if(expiredOnList)home();
 }else if(!m.submitted){
  const timer=$('mockTimer');
  if(timer)timer.textContent=timerText(m);
 }else if($('mockTimer'))render();
},1000);
return {render,current,generate,score,isActive:()=>!!current()&&!current().submitted&&!expired(current()),clear:()=>{active='';window.GateFocus?.syncFullscreen();}};
}
window.GateMock=createGateMock();

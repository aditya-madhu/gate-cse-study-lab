// Run with node tests/regression.cjs from the project root. No network or user state.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const elements=new Map(), disk=new Map();
function element(){
 const classes=new Set();
 return {get value(){return this.val||""},set value(v){this.val=String(v)},style:{},dataset:{},focus(){},before(){},remove(){},replaceChildren(){},append(){},
 classList:{add(x){classes.add(x)},remove(x){classes.delete(x)},toggle(x,v){v?classes.add(x):classes.delete(x)},contains:x=>classes.has(x)},
 getAttribute(){},setAttribute(){},querySelectorAll:()=>[],querySelector:()=>get('child'),addEventListener(k,f){const old=this[k];this[k]=e=>{old?.(e);f(e)}}};
}
function get(id){if(!elements.has(id))elements.set(id,element());return elements.get(id)}
const document={getElementById:get,body:element(),documentElement:element(),createElement:element,
 querySelectorAll:()=>[],querySelector:element,addEventListener(){}};
const env={navigator:{onLine:true},document,assert,performance,console,crypto,confirm:()=>true,setTimeout(){},clearTimeout(){},setInterval(){},
 localStorage:{setItem:(k,v)=>disk.set(k,v),getItem:k=>disk.get(k)},
 fetch:async path=>({ok:true,json:()=>JSON.parse(fs.readFileSync(path.split('?')[0]))}),
 window:{scrollTo(){},addEventListener(){}}};
vm.createContext(env);
function load(name){vm.runInContext(fs.readFileSync('js/'+name+'.js','utf8'),env,{filename:name+'.js'})}
async function test(){
 load('data-loader');
 await env.window.GateData.init();
 for(const name of ['contracts','storage','dashboard','quiz','history-settings','study-tools','advanced-study','calculator','mock-tests','accuracy-math','time-math','daily-activity','weak-topics','tasks','study-plan','accuracy-charts','accuracy','time-charts','time-insights'])load(name);
 env.renderBookmarks=env.window.renderBookmarks;
 for(const [code,minimum] of Object.entries({DE:65,OS:65,COA:107,DBMS:81})){
  const rows=JSON.parse(fs.readFileSync('question-bank/super-1500/'+code+'.json'));
  const illustrated=rows.filter(q=>q.diagram);
  assert(illustrated.length>=minimum,code);
  for(const q of illustrated){
   const path='question-bank/super-1500/'+q.diagram;
   assert.match(fs.readFileSync(path,'utf8'),/<svg[ >]/,path);
   assert(q.diagramAlt?.trim(),path);
   const html=env.bankPrompt(q);
   assert(html.includes('src="'+path+'"')&&html.includes('href="'+path+'"'),path);
  }
 }
 await vm.runInContext('('+checks.toString()+')()',env);
}
async function checks(){
 assert.equal(subjects.length,13);
 await Promise.all(subjects.map(window.GateData.loadSubject));
 await Promise.all(Object.keys(bankCatalog).map(loadBank));
 assert.equal(byId.size,1355);
 for(const code of ['GO1','GO2']){
  const test=bankQuestions.filter(q=>q.bank===code);
  assert.equal(test.length,65);
  assert.equal(test.reduce((n,q)=>n+q.marks,0),100);
  assert(test.every(q=>q.aimt&&q.figure&&q.id.startsWith('AIMT_')));
  const sample=await gradeReports(code+' 2026-12-29 1:'+test[0].answer+':30');
  assert(sample[0].attempt.correct);
  assert.equal(recordReports(sample),1);
  assert.equal(recordReports(sample),0);
  delete state.records[test[0].id];
 }
 for(const q of byId.values()){
  assert(q.solution.trim()&&(q.bank?q.text:q.images.length),q.id);
  if(q.kind==='Self-check'){assert(q.key);continue;}
  if(q.kind==='NAT'){
   for(const range of q.answer.split(';'))for(const x of range.split(':'))assert(isCorrect(q,x),q.id);
   assert(!isCorrect(q,'NaN'));
  }else{
   const letters=answerLetters(q);
   assert(letters.length&&isCorrect(q,letters.slice().reverse().join(', ')),q.id);
   for(const l of letters)assert(answerControls(q).includes('data-choice="'+l+'"'),q.id);
   assert(!isCorrect(q,''),q.id);
  }
 }
 const [p]=Q,[b]=bankQuestions;
 const old=validateState({records:{},session:{ids:[p.id,b.id],index:1}});
 assert.equal(old.session.ids[0],p.id);assert.equal(old.bankSession.ids[0],b.id);
 for(const q of [p,b]){
  startSession([q]);$('bookmarkBtn').onclick();$('reviewBtn').onclick();
  $('notes').oninput({target:{value:q.id}});
  submit(q,'wrong');submit(q,'wrong');
  assert.equal(rec(q).attempts.length,1);
  assert.equal($('railIncorrect').textContent,'1');
  assert.equal($('railBookmarks').textContent,'1');
 }
 state=validateState(JSON.parse(localStorage.getItem(KEY)));
 for(const bank of [true,false]){
  for(const kind of ['bookmarked','review','combinedrevision','previouswrong','incorrect']){
   const pool=revisionPool(bank,kind);assert.equal(pool.length,1);assert.equal(pool[0],bank?b:p);
  }
  setView(bank?'bankQuiz':'practice');assert.equal(sessionQuestion(),bank?b:p);
  assert.equal(rec(sessionQuestion()).note,sessionQuestion().id);
 }
 for(const bank of [true,false]){
  for(const [kind] of revisionItems){
   const options=revisionChoices(bank,kind);
   assert.equal(options.length,bank?8:14);
   const all=options[0].list;
   assert.equal(all.length,revisionPool(bank,kind).length);
   assert.equal(options.slice(1).reduce((n,c)=>n+c.list.length,0),all.length);
   assert(all.every(q=>!!q.bank===bank&&matches(q,kind)));
  }
  const question=bank?b:p;
  const chosen=revisionChoices(bank,'bookmarked',question.subject);
  assert.equal(chosen.find(c=>c.selected).list[0],question);
  const topic=revisionChoices(bank,'bookmarked',question.subject,question.topic);
  assert.equal(topic[0].list[0],question);assert(topic[0].selected);
  const options=revisionChoices(bank,'unattempted');
  let selection=new Set([0]);
  const toggle=(index,on)=>{selection=changeRevisionSelection(selection,options,index,on);return revisionSelection(options,selection).list};
  assert.equal(toggle(1,true).length,options[1].list.length);
  const pair=toggle(2,true);
  assert.equal(sessionSize('',pair.length),pair.length);
  for(const bad of ['0','-1','2.5','1e2','a',String(pair.length+1)])assert.equal(sessionSize(bad,pair.length),0);
  assert.equal(sessionSize('10',pair.length),10);
  const snapshot=pair.slice();
  assert.deepEqual(sessionList(pair,5,false),pair.slice(0,5));
  const mixed=sessionList(pair,10,true,()=>0.99);
  assert.equal(new Set(mixed).size,10);
  assert.deepEqual(pair,snapshot);
  const fixed=sessionList([1,2,3,4],2,true,()=>0);
  assert.deepEqual(fixed,[2,3]);
  assert.equal(sessionList(pair,pair.length,true).length,pair.length);
  assert.equal(pair.length,options[1].list.length+options[2].list.length);
  assert.equal(new Set(pair.map(q=>q.id)).size,pair.length);
  assert(pair.every(q=>!!q.bank===bank&&[options[1].subject,options[2].subject].includes(q.subject)));
  assert.equal(toggle(1,false).length,options[2].list.length);
  assert.equal(toggle(2,false).length,0);
  toggle(1,true);assert.equal(toggle(0,true).length,options[0].list.length);
  assert.equal(selection.size,1);
  const withTopic=changeRevisionSelection(new Set([0]),topic,2,true);
  assert(!withTopic.has(0));

 }
 setView('practice');$('retryBtn').onclick();submit(p,p.answer);
 assert.equal($('railCorrect').textContent,'1');
 assert.equal(revisionPool(false,'incorrect').length,0);
 setView('history');$('historySubject').onchange({target:{value:subjects[1]}});
 assert(!app.innerHTML.includes(p.id));assert(app.innerHTML.includes('Total attempts</div><strong>0'));
 filters.subject=subjects[0];setView('revision');$('revisionSubject').onchange({target:{value:subjects[1]}});
 assert.equal(filters.subject,subjects[0]);assert(revisionPool(false,'all').every(x=>x.subject===subjects[1]));
 const M=window.GateMock,C=window.GateCalculator,A=window.GateAccuracyMath,T=window.GateTimeMath;
 for(let i=0;i<30;i++){
  const list=M.generate(Q,{},true);
  assert.equal(new Set(list.map(q=>q.id)).size,65);
  const answers=Object.fromEntries(list.map(q=>[q.id,q.kind==='NAT'?q.answer.split(/[:;]/)[0]:q.answer]));
  const score=M.score({answers,ids:Object.keys(answers)},Q,isCorrect);
  assert.equal(score.marks,100);assert.equal(score.correct,65);
 }
 for(const s of subjects)assert(M.generate(Q,{},false,s).every(q=>q.subject===s));
 const nat=Q.find(q=>q.kind==='NAT');
 setView('mock');$('sectionMock').onclick();
 const mock=M.current();mock.ids[0]=nat.id;M.render();
 $('mockNat').oninput({target:{value:'12.5'}});assert($('mockProgress').textContent.endsWith('1 answered'));
 $('mockNat').oninput({target:{value:''}});assert($('mockProgress').textContent.endsWith('0 answered'));
 mock.deadline=Date.now()-1;M.render();assert(mock.submitted);
 assert.equal(stats(Q).attempts,2);
 for(const [exp,val] of [['sin(30)',.5],['2^3^2',512],['-2^2',-4],['5!',120],['sqrt(81)',9]])assert(Math.abs(C.evaluate(exp)-val)<1e-8);
 for(const exp of ['1/0','(-2)!','sqrt(-1)','1+'])assert.throws(()=>C.evaluate(exp));
 assert.equal(A.sum(A.aggregate(Q,state.records).days).total,2);
 assert.equal(T.sum(T.aggregate(Q,state.records).days).timed,2);
 assert.equal(A.sum(A.aggregate(Q,state.records,'','daily').days).total,1);
 assert.equal(A.key(A.dayOf(Date.parse('2026-12-24T18:30Z'))),'2026-12-25');
 assert(!A.bounds({today:1},'custom','2026-02-30','2026-03-01'));
 const now=Date.parse('2027-02-05T13:00:00+05:30');
 const sample=Q.slice(0,10), records={};
 for(const q of sample.slice(0,5))records[q.id]={attempts:[{date:new Date(now).toISOString()}]};
 const plan=window.GateActivity.planGoal(sample,records,'2027-02-06',now,0);
 assert.equal(plan.daysLeft,1);assert.equal(plan.goal,10);assert.equal(plan.newToday,5);
 assert.equal(window.GateAdvanced.forecast(sample,records,'2027-02-06',0,14,now).available,1);
 assert.equal(window.GateActivity.planGoal(sample,records,'2027-02-06',now+86400000,0).goal,0);
 for(const q of byId.values()){
  assert(workedExplanation(q).length>0,q.id);
  if(q.bank)assert.equal(discussionLink(q),'');
 }
 for(const name of ['dashboard','practice','bank','tasks','accuracy','time','forecast','revision','weak','mistakes','bookmarks','mock','calculator','subjects','library','history','settings','bankHistory','bankLibrary','bankBookmarks','bankMistakes']){
  setView(name);assert(app.innerHTML.length>30,name);
 }
 setView('tasks');$('taskAdd').onclick();
 $('taskTitle').value='Read SQL';$('taskSubject').value=subjects[0];$('taskNote').value='practice';
 $('taskForm').onsubmit({preventDefault(){}});
 const key=Object.keys(state.tasks)[0];assert.equal(state.tasks[key].title,'Read SQL');
 app.change({target:{matches:s=>s==='[data-task-toggle]',dataset:{taskToggle:key},checked:true}});
 assert(state.tasks[key].done);
 app.click({target:{matches:()=>false,closest:s=>s==='[data-task-delete]'?{dataset:{taskDelete:key}}:null}});
 assert(state.tasks[key].deleted);
 for(const name of ['library','bankLibrary']){
  setView(name);$('noteNew').onclick();$('noteTitle').value=name;$('noteSave').onclick();
  assert($('noteList').innerHTML.includes('bankLibrary')===(name==='bankLibrary'));
 }
 assert.equal(Object.keys(validateState(state).library).length,2);
 setView('settings');$('revisionDaysInput').value='-2';$('revisionDaysSave').onclick();assert.equal(state.revisionDays,null);
 $('revisionDaysInput').value='14';$('revisionDaysSave').onclick();assert.equal(state.revisionDays,14);
 assert(window.GatePlan.countdownAt('2027-02-06',Date.parse('2027-02-05T18:30:00Z')).reached);
 const original=state;await $('restoreFile').onchange({target:{files:[{text:async()=>'bad'}]}});assert.equal(state,original);
 const backup=JSON.stringify({format:FORMAT,questionCount:690,data:state});
 state=empty();await $('restoreFile').onchange({target:{files:[{text:async()=>backup}]}});
 assert.equal(state.revisionDays,14);assert.equal(stats(Q).attempts,2);assert.equal(stats(bankQuestions).attempts,1);
 // A shared subject name must never cause attempts from one collection to
 // appear in the other's chart, goal, totals, or streak.
 {
  const prior=state;
  state=empty();
  const bankQ=bankQuestions[0],pyq=Q.find(q=>q.subject===bankQ.subject);
  const day=new Date().toISOString();
  ensure(bankQ).attempts=[{id:'a',date:day,correct:false},{id:'b',date:day,correct:true}];
  const bankHTML=()=>$('bankDailyActivity').innerHTML;
  const mainHTML=()=>$('dailyActivity').innerHTML;
  const filter=(key,value)=>$('activity'+key).onchange({target:{value}});
  setView('dashboard');
  assert(mainHTML().includes('0 new questions today'));
  assert(mainHTML().includes('0</strong><span>Study streak'));
  setView('bank');
  assert(bankHTML().includes('1 new questions today'));
  assert(bankHTML().includes('1</strong><span>Study streak'));
  assert(bankHTML().includes('1</strong><span>Period total'));
  filter('Mode','attempts');filter('Range','30');
  assert(bankHTML().includes('2</strong><span>Period total'));
  const snapshot=bankHTML();
  ensure(pyq).attempts=[{id:'c',date:day,correct:false}];
  window.GateActivity.refresh();assert.equal(bankHTML(),snapshot);
  filter('Subject',bankCatalog.OS[0]);
  assert(bankHTML().includes('0</strong><span>Period total'));
  setView('dashboard');
  assert(mainHTML().includes('1</strong><span>Period total'));
  assert(mainHTML().includes('Last 7 days')&&mainHTML().includes('1 incorrect'));
  setView('bank');assert(bankHTML().includes('0</strong><span>Period total'));
  filter('Subject','');assert.equal(bankHTML(),snapshot);
  filter('Mode','unique');filter('Range','7');
  state=prior;
 }
 console.log('Passed question data, scoring, sessions, revision, backup, mock, calculator and analytics checks');
}
test().catch(err=>{console.error(err);process.exitCode=1});

// Two isolated app instances with separate stores and a shared Firestore test double.
// Run from the project root with node tests/sync.cjs
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const docs=new Map(),listeners=new Set();
function notify(){
 const snap={metadata:{fromCache:false},docs:Array.from(docs,([id,data])=>({id,data:()=>structuredClone(data)}))};
 for(const listener of listeners)listener(snap);
}
const firestore={
 collection(){},doc:(db,users,uid,progress,key)=>key,serverTimestamp:()=>Date.now(),
 onSnapshot(ref,options,fn){listeners.add(fn);notify();return ()=>listeners.delete(fn)},
 writeBatch(){
  const changes=new Map();
  return {set:(k,v)=>changes.set(k,structuredClone(v)),async commit(){
   for(const [k,v] of changes)docs.set(k,v);
   notify();
  }};
 }
};
async function device(){
 const disk=new Map(),els=new Map();
 function get(id){
  if(!els.has(id))els.set(id,{classList:{add(){},remove(){},toggle(){}},dataset:{},style:{},addEventListener(){},remove(){},replaceChildren(){},setAttribute(){}});
  return els.get(id);
 }
 const context=vm.createContext({console,assert,crypto,performance,firestore,
  fetch:async path=>({ok:true,json:()=>JSON.parse(fs.readFileSync(path.split('?')[0]))}),
  setTimeout(){},setInterval(){},clearTimeout(){},confirm:()=>false,
  document:{getElementById:get,querySelectorAll:()=>[],addEventListener(){},documentElement:get('html')},
  navigator:{onLine:true},window:{QUESTIONS:JSON.parse(fs.readFileSync('data/index.json')).questions,addEventListener(){},scrollTo(){}},
  localStorage:{get length(){return disk.size},key:i=>[...disk.keys()][i],getItem:k=>disk.get(k),setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)}
 });
 const run=s=>vm.runInContext(s,context);
 for(const mod of ['contracts','storage','dashboard','quiz'])run(fs.readFileSync('js/'+mod+'.js','utf8'));
 run('render=()=>{};const p=Q[0],b=bankQuestions[0];');
 const cloud=fs.readFileSync('js/cloud-sync.js','utf8').split('(async()=>{try{const [M,AA,FF]')[0];
 run(cloud+'F=firestore;db={};window.mock={account,flush};})();');
 await run("window.mock.account({uid:'test'})");
 return run;
}
(async()=>{
 const a=await device(),b=await device();
 a("ensure(p).bookmarked=true;ensure(b).review=true;state.session={ids:Q.slice(0,2).map(q=>q.id),index:0,label:'test',until:false,done:false};save()");
 await a('window.mock.flush()');
 b("assert(rec(p).bookmarked&&rec(b).review);assert.equal(state.session.index,0);setView('practice')");
 a('state.session.index=1;save()');await a('window.mock.flush()');
 b("assert.equal(state.session.index,0);setView('dashboard');assert.equal(state.session.index,1)");
 a("navigator.onLine=false;ensure(b).note='offline';save()");
 b("ensure(p).review=true;save()");await b('window.mock.flush()');
 a("navigator.onLine=true;assert(rec(p).review);assert.equal(rec(b).note,'offline')");
 await a('window.mock.flush()');b("assert.equal(rec(b).note,'offline')");
 for(const [run,id] of [[a,'one'],[b,'two']])run("ensure(p).attempts.push({id:'"+id+"',answer:'B',correct:false,date:new Date().toISOString()});save()");
 await a('window.mock.flush()');await b('window.mock.flush()');
 for(const run of [a,b])run('assert.equal(rec(p).attempts.length,2)');
 // Synthetic AIMT results must arrive on both devices without duplicate attempts.
 const sample="gradeReports('GO1 2026-01-01 1:B:31 2:A:12\\nGO2 2026-01-02 1:D:22')";
 await a(sample+'.then(rows=>{assert.equal(recordReports(rows),3);save()})');
 await a('window.mock.flush()');
 for(const run of [a,b]){
  run("assert.equal(stats(bankQuestions.filter(q=>q.aimt)).attempts,3);assert.equal(stats(Q).attempts,2)");
  run("assert.equal(questionStatus(byId.get('AIMT_GO1_Q001')),'correct');assert.equal(questionStatus(byId.get('AIMT_GO1_Q002')),'incorrect')");
  run("assert.equal(questionStatus(byId.get('AIMT_GO2_Q002')),'unattempted')");
  await run(sample+'.then(rows=>assert.equal(recordReports(rows),0))');
 }
 await b('window.mock.account(null)');b("assert.equal(stats(Q).attempts,0)");
 // Broken account or guest cache must not prevent a fresh server snapshot.
 b("localStorage.setItem(KEY+'.cloud.test.state',JSON.stringify({records:[]}));localStorage.setItem(KEY,JSON.stringify({records:[]}))");
 await b("window.mock.account({uid:'test'})");
 b("assert.equal(stats(Q).attempts,2);assert.equal(stats(bankQuestions).attempts,3)");
 await b("window.mock.account(null)");
 b("assert.equal(stats(Q).attempts,0)");
 console.log('Passed two-client sync, delayed session updates, offline queue, simultaneous attempts and sign-out');
})().catch(err=>{console.error(err);process.exitCode=1});

/* Google login and private Firestore synchronization. No build step or server secrets. */
(()=>{
'use strict';
const config={apiKey:'AIzaSyAivnnVK6HEklgZ5gkjzHT9sNniTu-2E-c',authDomain:'gate-cse-study-lab.firebaseapp.com',projectId:'gate-cse-study-lab',storageBucket:'gate-cse-study-lab.firebasestorage.app',messagingSenderId:'641818844721',appId:'1:641818844721:web:1adb6d65120b349f113f10'};
const CDN='https://www.gstatic.com/firebasejs/13.4.0/';
const clone=x=>JSON.parse(JSON.stringify(x));
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const blank=()=>({attempts:[],bookmarked:false,review:false,note:''});
const sorted=as=>[...new Map(as.map(a=>[a.id,a])).values()].sort(StudyContracts.compareAttempts);
let auth,db,F,A,user=null,stop=null,baseline=clone(state),timer,flushing=false,epoch=0,ready=false,serverSeen=false,remote=new Map(),lastError='',lastSync='',memoryPending=new Map();
const prefix=uid=>`${KEY}.cloud.${uid}.pending.`;
const acctKey=uid=>`${KEY}.cloud.${uid}.state`;
function readLocal(k){try{let v=localStorage.getItem(k);return v?JSON.parse(v):null;}catch{return null;}}
function cachedState(key){
 const data=readLocal(key);
 if(!data)return null;
 try{return validateState(data);}
 catch{
  lastError='Saved progress could not be read. Check your backup or sync again.';
  return null;
 }
}
function pending(uid){let all=new Map();try{let pre=prefix(uid);for(let i=0;i<localStorage.length;i++){let k=localStorage.key(i);if(k?.startsWith(pre)){let v=readLocal(k);if(v?.docId&&v?.token)all.set(v.docId,v);}}}catch{ /* Continue with the in-memory queue. */ }for(let [k,v] of memoryPending)if(k.startsWith(prefix(uid)))all.set(v.docId,v);return [...all.values()];}
function queue(docId,data){if(!user)return;let uid=user.uid,k=prefix(uid)+docId,op={docId,data,token:crypto.randomUUID?.()||`${Date.now()}-${Math.random()}`};try{localStorage.setItem(k,JSON.stringify(op));memoryPending.delete(k);}catch{memoryPending.set(k,op);lastError='Browser storage is full. Export a backup before closing.';}}
function clearOp(uid,op){let k=prefix(uid)+op.docId;if(memoryPending.get(k)?.token===op.token)memoryPending.delete(k);try{if(readLocal(k)?.token===op.token)localStorage.removeItem(k);}catch{ /* The same write token can be replayed on reconnect. */ }}
function docKey(qid,field){return `q_${qid}_${field}`;}
function attemptKey(qid,id){return `a_${qid}_${encodeURIComponent(id)}`;}
let deferredSession=null;
function leaveQuiz(){
 const pending=deferredSession;
 deferredSession=null;
 if(!pending||!user||!equal(state[pending.slot],pending.before))return;
 state[pending.slot]=pending.next;
 baseline[pending.slot]=clone(pending.next);
 saveLocal();
}
function changed(){if(!user){baseline=clone(state);return;}let old=baseline;
 if(deferredSession&&!equal(state[deferredSession.slot],deferredSession.before))deferredSession=null;
 for(let [id,r] of Object.entries(state.records)){let before=old.records[id]||blank();let ids=new Set(before.attempts.map(a=>a.id));for(let a of r.attempts)if(!ids.has(a.id))queue(attemptKey(id,a.id),{kind:'attempt',qid:id,attempt:a});for(let f of ['bookmarked','review','note'])if(r[f]!==before[f])queue(docKey(id,f),{kind:'field',qid:id,field:f,value:r[f]});}if(!equal(old.session,state.session))queue('session',{kind:'session',value:state.session});if(!equal(old.bankSession,state.bankSession))queue('bankSession',{kind:'session',scope:'bank',value:state.bankSession});if(old.theme!==state.theme)queue('theme',{kind:'theme',value:state.theme});for(const s of subjects)for(const [f] of PLAN_FIELDS){const val=state.milestones[s]?.[f];if(typeof val==='boolean'&&val!==old.milestones?.[s]?.[f])queue('plan_'+encodeURIComponent(s)+'_'+f,{kind:'milestone',subject:s,field:f,value:val});}if(state.examDate!==old.examDate&&state.examDate!==null)queue('examDate',{kind:'examDate',value:state.examDate});if(state.dailyGoal!==old.dailyGoal&&state.dailyGoal!==null)queue('dailyGoal',{kind:'dailyGoal',value:state.dailyGoal});if(state.revisionDays!==old.revisionDays&&state.revisionDays!==null)queue('revisionDays',{kind:'revisionDays',value:state.revisionDays});for(const kind of ['library','mistakes','mocks','tasks'])for(const [id,value] of Object.entries(state[kind]||{}))if(!equal(value,old[kind]?.[id]))queue(kind+'_'+id,{kind,id,value});baseline=clone(state);paint();schedule();}
function mergeBackup(incoming,preferIncoming=true){let out=clone(state);for(let [id,r] of Object.entries(incoming.records)){let base=out.records[id]||blank();out.records[id]={...base,...(preferIncoming?{note:r.note,bookmarked:r.bookmarked,review:r.review}:{}),attempts:sorted([...base.attempts,...r.attempts])};}if(preferIncoming){out.theme=incoming.theme;out.session=incoming.session;out.bankSession=incoming.bankSession||null;for(const [s,fields] of Object.entries(incoming.milestones||{}))out.milestones[s]={...out.milestones[s],...fields};if(incoming.examDate!==null&&incoming.examDate!==undefined)out.examDate=incoming.examDate;if(incoming.dailyGoal!=null)out.dailyGoal=incoming.dailyGoal;if(Number.isInteger(incoming.revisionDays)&&incoming.revisionDays>=0&&incoming.revisionDays<=365)out.revisionDays=incoming.revisionDays;}for(const kind of ['library','mistakes','mocks','tasks'])for(const [id,v] of Object.entries(incoming[kind]||{})){const prev=out[kind][id];if(!prev||v.updated>=prev.updated)out[kind][id]=v;}return out;}
function paint(){let id=$('cloudIdentity'),label=$('cloudStatus'),login=$('cloudLogin'),logout=$('cloudLogout'),sync=$('cloudSync');id.textContent=user?`Google account: ${user.email||user.displayName||user.uid}`:'Guest mode — progress stays on this device';login.hidden=!!user;login.disabled=!ready;logout.hidden=!user;sync.hidden=!user;let count=user?pending(user.uid).length:0;label.dataset.error=String(!!lastError);label.textContent=lastError||(user?(!navigator.onLine?`Offline · ${count} pending cloud changes`:!serverSeen?'Connecting to your cloud progress…':count?`${count} changes waiting to sync`:lastSync?`Cloud synced · ${lastSync}`:'Cloud connected'):(ready?'Sign in to sync your progress across devices.':'Connecting to Firebase…'));}
function schedule(delay=650){clearTimeout(timer);if(user&&navigator.onLine)timer=setTimeout(flush,delay);}
async function flush(){if(!user||!navigator.onLine||flushing||!db)return;let uid=user.uid,gen=epoch,ops=pending(uid).slice(0,200);if(!ops.length){paint();return;}flushing=true;try{let batch=F.writeBatch(db);for(let op of ops){batch.set(F.doc(db,'users',uid,'progress',op.docId),{...op.data,token:op.token,updatedAt:F.serverTimestamp()});}await batch.commit();for(let op of ops)clearOp(uid,op);if(gen===epoch){lastError='';lastSync=new Date().toLocaleTimeString();}}catch(e){if(gen===epoch)lastError=`Cloud save failed (${e.code||e.message}). Progress is kept locally; retry sync.`;}finally{if(gen===epoch){flushing=false;paint();if(pending(uid).length)schedule(lastError?5000:50);}}}
function applyCloud(){if(!user)return;let out=empty();let entries=new Map(remote);for(let op of pending(user.uid))entries.set(op.docId,op.data);for(let v of entries.values()){if(v.kind==='attempt'&&byId.has(v.qid)&&typeof v.attempt?.id==='string'&&typeof v.attempt.date==='string'){(out.records[v.qid]??=blank()).attempts.push(v.attempt);}else if(v.kind==='field'&&byId.has(v.qid)&&['note','review','bookmarked'].includes(v.field)){(out.records[v.qid]??=blank())[v.field]=v.value;}else if(v.kind==='session'&&v.scope==='bank')out.bankSession=v.value;else if(v.kind==='session')out.session=v.value;else if(v.kind==='theme')out.theme=v.value;else if(v.kind==='milestone'&&subjects.includes(v.subject)&&PLAN_FIELDS.some(([f])=>f===v.field)&&typeof v.value==='boolean')(out.milestones[v.subject]??={})[v.field]=v.value;else if(v.kind==='examDate'&&EXAM_DATES.includes(v.value))out.examDate=v.value;else if(v.kind==='dailyGoal')out.dailyGoal=v.value;else if(v.kind==='revisionDays')out.revisionDays=v.value;else if(['library','mistakes','mocks','tasks'].includes(v.kind)&&validKey(v.id)&&v.value)out[v.kind][v.id]=v.value;}
// Never lose a locally cached attempt if a delayed cloud snapshot does not yet include it.
for(let [id,r] of Object.entries(state.records)){if(r.attempts.length){let dst=out.records[id]??=blank();dst.attempts=sorted([...dst.attempts,...r.attempts]);}}
for(const kind of ['library','mistakes','mocks','tasks'])for(const [id,v] of Object.entries(state[kind]||{})){const prev=out[kind][id];if(!prev||v.updated>prev.updated)out[kind][id]=v;}
if(entries.has('bankSession')&&out.session?.ids?.every?.(id=>byId.get(id)?.bank))out.session=null;let next=validateState(out);for(let r of Object.values(next.records))r.attempts=sorted(r.attempts);let active=inQuiz()&&sessionQuestion();if(active){
 // Keep the visible question stable. Adopt a remote move upon leaving unless
 // the learner has since navigated locally, which queues their newer position.
 const slot=sessionSlot(),before=clone(currentSession());
 deferredSession=equal(next[slot],before)?null:{slot,before,next:next[slot]};
 next[slot]=before;
 }let changedState=!equal(next,state);// Preserve the object bound to the mock controls on equivalent snapshots.
for(const [id,m] of Object.entries(next.mocks)){
 if(equal(m,state.mocks[id]))next.mocks[id]=state.mocks[id];
}
const mock=view==='mock'&&window.GateMock?.current();state=next;baseline=clone(state);saveLocal();if(mock&&mock!==window.GateMock.current())render();else if(changedState&&!active&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))render();else if(changedState)document.documentElement.dataset.theme=state.theme;window.GatePlan?.refresh();window.GateActivity?.refresh();if(changedState)window.GateWeakTopics?.refresh();window.GateAdvanced?.refreshForecast();if(changedState&&view==='tasks')window.GateTasks?.refreshList();}
function stopAccount(){deferredSession=null;epoch++;clearTimeout(timer);if(stop){stop();stop=null;}flushing=false;serverSeen=false;remote.clear();lastError='';lastSync='';}
async function account(u){
 // The initial guest notification may arrive after the user has begun studying.
 if(!u&&!user&&storageKey===KEY){paint();return;}
 stopAccount();user=u;let gen=epoch;if(!u){storageKey=KEY;state=cachedState(KEY)||empty();baseline=clone(state);resetAttempt();setView('dashboard');paint();return;}
storageKey=acctKey(u.uid);state=cachedState(storageKey)||empty();baseline=clone(state);resetAttempt();setView('dashboard');paint();
// Guest data remains separate. Explicit consent is needed before attaching it to an account.
let guest=cachedState(KEY),migrationKey=`${storageKey}.guestMigrationAsked`;
if(guest?.records&&(guest.session||guest.bankSession||Object.keys(guest.records).length||Object.keys(guest.milestones||{}).length||guest.examDate||guest.revisionDays!=null||Object.keys(guest.library||{}).length||Object.keys(guest.mistakes||{}).length||Object.keys(guest.mocks||{}).length||Object.keys(guest.tasks||{}).length)&&!readLocal(migrationKey)){let yes=confirm('Import the guest progress on this device into this Google account? Your original guest progress will remain separate. Choose Cancel to keep it local.');try{localStorage.setItem(migrationKey,'true');}catch{ /* The migration prompt may appear again next time. */ }if(yes){state=mergeBackup(guest,true);save();render();}}
listen(u,gen);schedule(50);}
function listen(u,gen){
 stop?.();stop=null;serverSeen=false;
 stop=F.onSnapshot(F.collection(db,'users',u.uid,'progress'),{includeMetadataChanges:true},snap=>{if(gen!==epoch)return; if(snap.metadata.fromCache)return;remote=new Map(snap.docs.map(d=>[d.id,d.data()]));serverSeen=true;lastError='';lastSync=new Date().toLocaleTimeString();applyCloud();paint();schedule(50);},err=>{if(gen!==epoch)return;stop=null;serverSeen=false;lastError=`Cloud read failed (${err.code||err.message}). Check your Firestore rules and internet.`;paint();});}
window.GateCloud={changed,leaveQuiz,signedIn:()=>!!user,mergeBackup};
$('cloudLogin').onclick=async()=>{try{lastError='';$('cloudLogin').disabled=true;await A.signInWithPopup(auth,new A.GoogleAuthProvider());}catch(e){lastError=`Google sign-in failed (${e.code||e.message}). Allow pop-ups and check authorised domains.`;}finally{paint();}};
$('cloudLogout').onclick=async()=>{if(user&&pending(user.uid).length&&!confirm('Some changes are still waiting to sync. Sign out anyway? They remain on this browser and can sync next time this account signs in.'))return;try{await A.signOut(auth);}catch(e){lastError=e.message;paint();}};
$('cloudSync').onclick=()=>{
 if(!user)return;
 lastError='';
 listen(user,epoch);
 paint();schedule(0);
};
window.addEventListener('online',()=>{paint();schedule(0);});window.addEventListener('offline',paint);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&user)schedule(0);});
(async()=>{try{const [M,AA,FF]=await Promise.all([import(CDN+'firebase-app.js'),import(CDN+'firebase-auth.js'),import(CDN+'firebase-firestore.js')]);A=AA;F=FF;let app=M.initializeApp(config);auth=A.getAuth(app);db=F.getFirestore(app);ready=true;A.onAuthStateChanged(auth,account,e=>{lastError=e.message;paint();});paint();}catch{lastError='Firebase unavailable. Guest mode still works; reload when connected.';paint();}})();
})();

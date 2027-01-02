/* Device-local focus reminders. No destination-tab inspection or cloud data. */
function createGateFocus() {
'use strict';
const KEY_FOCUS='gateStudyLab.focus.v1';
const QUOTES=[
 'Progress comes from the questions you return to, not the distractions you follow.',
 'One concept understood today is one less uncertainty on exam day.',
 'Small, consistent study sessions build strong foundations.',
 'You do not need a perfect day. You need a useful next step.',
 'Practise with purpose. Revise with patience. Trust your preparation.',
 'A difficult question is an opportunity to learn something new.',
 'Your next focused hour can make a difference.',
 'Take breaks when you need them, then return with a clear goal.',
 'Every honest attempt teaches you something.',
 'Focus on the next question, not the entire syllabus at once.',
 'Consistency matters more than a single perfect session.',
 'Prepare today for the confidence you want on exam day.'
];
const defaults={enabled:true,exceptions:true,notify:false,autoFullscreen:true,mockFullscreen:true,fullscreenReminder:true,tabReminder:true,chatException:true,overflowException:true,calcException:true};
const dayKey=(ms=Date.now())=>new Date(ms+19800000).toISOString().slice(0,10);
const zero=day=>({day,count:0,ms:0});
let data={settings:{...defaults},today:zero(dayKey())};
function load(){
 try{const saved=JSON.parse(localStorage.getItem(KEY_FOCUS)||'null');if(saved&&typeof saved==='object'){for(const k of Object.keys(defaults))if(typeof saved.settings?.[k]==='boolean')data.settings[k]=saved.settings[k];const t=saved.today;if(t?.day===dayKey()&&Number.isFinite(t.count)&&Number.isFinite(t.ms)&&t.count>=0&&t.ms>=0)data.today={day:t.day,count:Math.floor(t.count),ms:t.ms};else data.today=zero(dayKey());}}catch{ /* Use the default focus preferences. */ }
 if(data.today.day!==dayKey())data.today=zero(dayKey());
}
function persist(){try{localStorage.setItem(KEY_FOCUS,JSON.stringify(data));}catch{ /* Keep the in-memory settings for this session. */ }}
load();
let away=null,exemptUntil=0,authUntil=0,noticeTimer=null,notice=null,lastQuote=-1,previousFocus=null;
const reminder=$('focusReminder'),config=$('focusConfig');
const fullscreenSettings={focusAutoFullscreen:'autoFullscreen',focusMockFullscreen:'mockFullscreen',focusFullscreenReminder:'fullscreenReminder',focusTabReminder:'tabReminder',focusChatException:'chatException',focusOverflowException:'overflowException',focusCalcException:'calcException'};
let ownedFullscreen=false,requesting=false,exitPending=false,exitTimer=null,quietExit=false,returnGrace=0,lastReminder=0,reminderKind='',fullscreenMessage='';
function activeStudy(){return inQuiz()&&!!sessionQuestion()?'practice':view==='mock'&&window.GateMock?.isActive()?'mock':'';}
function fullscreenElement(){return document.fullscreenElement||document.webkitFullscreenElement||null;}
function canFullscreen(){return !!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)&&document.fullscreenEnabled!==false;}
function autoFor(kind){return data.settings.enabled&&(kind==='practice'?data.settings.autoFullscreen:kind==='mock'?data.settings.mockFullscreen:false);}
function updateFullscreenUI(){
 const b=$('fullscreenEnter'),kind=activeStudy();
 b.hidden=!data.settings.enabled||!kind||!!fullscreenElement()||!canFullscreen();
 $('focusFullscreenStatus').textContent=fullscreenMessage||(canFullscreen()?'Fullscreen needs a user click. Esc always remains available.':'Fullscreen is unavailable in this browser; normal practice still works.');
}
function clearExit(){clearTimeout(exitTimer);exitTimer=null;exitPending=false;}
function exemptNow(now=Date.now()){return data.settings.exceptions&&(now<=exemptUntil||now<=authUntil||!!away?.exempt||now<=returnGrace);}
function requestFullscreen(userInitiated=true){
 if(!data.settings.enabled||!activeStudy()||!canFullscreen()||document.hidden)return false;
 if(fullscreenElement()){updateFullscreenUI();return true;}
 if(requesting)return false;
 if(userInitiated&&navigator.userActivation&&navigator.userActivation.isActive===false){fullscreenMessage='Click Enter fullscreen to resume fullscreen study.';updateFullscreenUI();return false;}
 clearExit();quietExit=false;requesting=true;
 const el=document.documentElement;
 try{
  const result=(el.requestFullscreen||el.webkitRequestFullscreen).call(el);
  Promise.resolve(result).then(()=>{
   requesting=false;fullscreenMessage='';
   if(fullscreenElement()){ownedFullscreen=true;if(!activeStudy()||!data.settings.enabled)leaveFullscreen();}
   updateFullscreenUI();
  }).catch(()=>{requesting=false;fullscreenMessage='Browser declined fullscreen. Click Enter fullscreen to try again.';updateFullscreenUI();});
  return true;
 }catch{requesting=false;fullscreenMessage='Browser declined fullscreen. You can continue normally.';updateFullscreenUI();return false;}
}
function leaveFullscreen(){
 clearExit();
 if(!ownedFullscreen||!fullscreenElement())return;
 quietExit=true;ownedFullscreen=false;
 try{const fn=document.exitFullscreen||document.webkitExitFullscreen;if(fn)Promise.resolve(fn.call(document)).catch(()=>{quietExit=false;});}catch{quietExit=false;}
}
function syncFullscreen(auto=false){
 const kind=activeStudy();
 if(!kind||!data.settings.enabled){leaveFullscreen();if(reminder.open&&reminderKind==='fullscreen')closeReminder();}
 else if(auto&&autoFor(kind)&&!fullscreenElement())requestFullscreen();
 updateFullscreenUI();
}
function queueFullscreenReminder(){
 if(!data.settings.enabled||!data.settings.fullscreenReminder||!activeStudy()||exemptNow())return;
 exitPending=true;clearTimeout(exitTimer);
 // Let visibilitychange arrive in either order; if hidden, defer until return.
 exitTimer=setTimeout(()=>{exitTimer=null;if(!exitPending)return;if(document.hidden)return;exitPending=false;if(!fullscreenElement()&&activeStudy()&&!exemptNow())showReminder(0,false,'fullscreen');},700);
}
function fullscreenChanged(){
 const on=!!fullscreenElement();
 if(on){if(requesting||ownedFullscreen)ownedFullscreen=true;quietExit=false;clearExit();if(ownedFullscreen&&(!activeStudy()||!data.settings.enabled))leaveFullscreen();}
 else{const wasOwned=ownedFullscreen;ownedFullscreen=false;if(quietExit){quietExit=false;clearExit();}else if(wasOwned)queueFullscreenReminder();}
 updateFullscreenUI();
}
document.addEventListener('fullscreenchange',fullscreenChanged);
document.addEventListener('webkitfullscreenchange',fullscreenChanged);
$('fullscreenEnter').onclick=()=>requestFullscreen();

function duration(ms){let n=Math.max(0,Math.floor(ms/1000)),h=Math.floor(n/3600),m=Math.floor(n%3600/60),s=n%60;return h?h+'h '+m+'m':m?m+'m '+s+'s':s+'s';}
function target(){const d=state.examDate;return d&&d!=='auto'?d:'2027-02-06';}
function countdown(){return window.GatePlan.countdownAt(target());}
function countText(t){return t.reached?'Target day reached':t.days+' days · '+t.hours+' hours remaining';}
function quote(){let i=Math.floor(Math.random()*QUOTES.length);if(i===lastQuote)i=(i+1)%QUOTES.length;lastQuote=i;return QUOTES[i];}
function notifySupported(){return typeof window.Notification==='function'&&window.isSecureContext;}
function permissionText(){return !notifySupported()?'System notifications are unavailable in this browser. In-page reminders still work.':Notification.permission==='denied'?'Notifications are blocked. You can change permission in browser site settings.':Notification.permission==='granted'?'Browser permission granted. Notifications work only while this study page is open, subject to browser and OS restrictions.':'Notifications require your permission; no permission is requested until you enable them.';}
function update(){
 if(data.today.day!==dayKey()){data.today=zero(dayKey());persist();}
 const enabled=data.settings.enabled;
 $('focusToggle').textContent='◎ Focus: '+(enabled?'ON':'OFF');
 $('focusToggle').setAttribute('aria-pressed',String(enabled));
 $('focusStrip').classList.toggle('focus-off',!enabled);
 $('focusStats').textContent='Today: '+data.today.count+' '+(data.today.count===1?'departure':'departures')+' · '+duration(data.today.ms)+' away';
 $('focusEnabled').checked=enabled;$('focusExceptions').checked=data.settings.exceptions;for(const [id,k] of Object.entries(fullscreenSettings)){/** @type {HTMLInputElement} */($(id)).checked=data.settings[k];if(['chatException','overflowException','calcException'].includes(k))/** @type {HTMLInputElement} */($(id)).disabled=!data.settings.exceptions;}updateFullscreenUI();
 $('focusNotify').checked=data.settings.notify&&notifySupported()&&Notification.permission==='granted';
 $('focusNotify').disabled=!notifySupported()||(notifySupported()&&Notification.permission==='denied');
 $('focusPermission').textContent=permissionText();
}
function cancelNotice(){clearTimeout(noticeTimer);noticeTimer=null;if(notice){try{notice.close();}catch{ /* The notification may already be closed. */ }notice=null;}}
function setEnabled(value){load();data.settings.enabled=value;if(!value){away=null;exemptUntil=authUntil=returnGrace=0;cancelNotice();leaveFullscreen();if(reminder.open)reminder.close();}persist();update();}
function allowStudyExit(kind='other'){if(!data.settings.exceptions)return false;const k={chat:'chatException',overflow:'overflowException',calculator:'calcException'}[kind];if(k&&!data.settings[k])return false;exemptUntil=Date.now()+12000;clearExit();return true;}
function allowAuthExit(){if(data.settings.exceptions)authUntil=Date.now()+12000;}
function openDialog(d){if(!d.open){if(typeof d.showModal==='function')d.showModal();else d.setAttribute('open','');}}
function closeDialog(d){if(d.open){if(typeof d.close==='function')d.close();else d.removeAttribute('open');}}
function updateCountdown(){if(!reminder.open)return;const t=countdown();$('focusDays').textContent=String(t.days);$('focusHours').textContent=t.reached?'Target day reached':'+ '+String(t.hours).padStart(2,'0')+' hours';}
function showReminder(ms,preview=false,kind='tab'){
 if(reminder.open||(!preview&&Date.now()-lastReminder<1200))return;
 clearExit();reminderKind=kind;lastReminder=Date.now();
 if(config.open)closeDialog(config);
 previousFocus=document.activeElement;
 $('focusQuote').textContent='“'+quote()+'”';
 $('focusReminderKicker').textContent=kind==='fullscreen'?'FOCUS MODE · FULLSCREEN EXITED':'BACK TO YOUR GOAL';
 $('focusAway').textContent=preview?'Preview · Your counters are unchanged.':kind==='fullscreen'?'You left fullscreen during your study session. Your progress is saved.':'You were away for '+duration(ms)+' · '+data.today.count+' '+(data.today.count===1?'departure':'departures')+' today.';
 const resume=!!activeStudy()&&!fullscreenElement()&&canFullscreen();$('focusResume').textContent=resume?'⛶ Return to fullscreen':'Back to studying';$('focusContinue').hidden=!resume;
 openDialog(reminder);updateCountdown();$('focusResume').focus();
}
function closeReminder(){closeDialog(reminder);}
reminder.addEventListener('close',()=>{if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});previousFocus=null;});
function startAway(now){
 if(!data.settings.enabled||away)return;
 const exempt=exemptNow(now);
 exemptUntil=0;authUntil=0;returnGrace=0;
 if(exempt)clearExit();
 away={start:now,exempt};
 if(!exempt&&data.settings.tabReminder&&data.settings.notify&&notifySupported()&&Notification.permission==='granted'){
  noticeTimer=setTimeout(()=>{
   if(!away||away.exempt||!document.hidden||!data.settings.enabled)return;
   try{notice=new Notification('GATE CSE 2027 · Stay focused',{body:countText(countdown())+'. '+quote(),tag:'gate-focus-reminder',silent:true});notice.onclick=()=>{window.focus();cancelNotice();};}
   catch{ /* Browsers that require service workers (often mobile) use the in-page popup instead. */ }
  },5000);
 }
}
function endAway(now){
 if(!away)return;
 const visit=away;away=null;cancelNotice();
 const fsExit=exitPending;clearExit();
 if(visit.exempt){returnGrace=now+1500;exemptUntil=authUntil=0;updateFullscreenUI();return;}
 if(!data.settings.enabled)return;
 const elapsed=Math.max(0,now-visit.start);
 if(elapsed<2000){if(fsExit&&data.settings.fullscreenReminder&&!fullscreenElement()&&activeStudy())showReminder(0,false,'fullscreen');return;}
 load();
 if(!data.settings.enabled){update();return;}
 // Count the portion of the absence that occurred today in IST.
 const todayStart=Date.parse(dayKey(now)+'T00:00:00+05:30');
 data.today.count++;data.today.ms+=Math.max(0,now-Math.max(visit.start,todayStart));persist();update();if(data.settings.tabReminder)showReminder(elapsed);else if(fsExit&&data.settings.fullscreenReminder&&!fullscreenElement()&&activeStudy())showReminder(0,false,'fullscreen');
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)startAway(Date.now());else endAway(Date.now());});
// Capture intentional link clicks before the browser hides the current tab.
function exemptLink(e){
 if(e.defaultPrevented)return;
 const a=eventElement(e).closest?.('a');
 if(a?.href){try{const u=new URL(a.href,location.href),h=u.hostname.toLowerCase();const officialCalculator=(h==='www.tcsion.com'||h==='tcsion.com')&&u.pathname==='/OnlineAssessment/ScientificCalculator/Calculator.html'&&u.protocol==='https:';const officialMocks=h==='gate2027.iitm.ac.in'&&u.pathname.replace(/\/$/,'')==='/mock_test_links'&&u.protocol==='https:';const allowed=officialCalculator||officialMocks||h==='gateoverflow.in'||h.endsWith('.gateoverflow.in')||h==='chatgpt.com'||h.endsWith('.chatgpt.com')||(u.origin===location.origin&&a.closest('#helpImages'));if(allowed&&(a.target==='_blank'||e.ctrlKey||e.metaKey||e.button===1)&&!a.hasAttribute('download'))allowStudyExit(officialCalculator?'calculator':h==='gateoverflow.in'||h.endsWith('.gateoverflow.in')?'overflow':h==='chatgpt.com'||h.endsWith('.chatgpt.com')?'chat':'other');}catch{ /* Unknown destinations do not qualify for a focus exception. */ }}
 if(eventElement(e).closest?.('#cloudLogin'))allowAuthExit();
}
document.addEventListener('click',exemptLink,true);
document.addEventListener('auxclick',exemptLink,true);
$('focusToggle').onclick=()=>setEnabled(!data.settings.enabled);
function showConfig(){load();update();openDialog(config);}
$('focusSettings').onclick=showConfig;
document.addEventListener('click',e=>{if(eventElement(e).closest?.('#focusSettingsInPage'))showConfig();});
$('focusConfigClose').onclick=()=>closeDialog(config);
$('focusDismiss').onclick=closeReminder;$('focusContinue').onclick=closeReminder;$('focusResume').onclick=()=>{closeReminder();if(activeStudy()&&!fullscreenElement()&&canFullscreen())requestFullscreen();};
$('focusDisable').onclick=()=>setEnabled(false);
$('focusEnabled').onchange=e=>setEnabled(changedInput(e).checked);
$('focusExceptions').onchange=e=>{load();data.settings.exceptions=changedInput(e).checked;exemptUntil=authUntil=returnGrace=0;persist();update();};
for(const [id,k] of Object.entries(fullscreenSettings))$(id).onchange=e=>{load();data.settings[k]=changedInput(e).checked;if(k==='fullscreenReminder'&&!changedInput(e).checked)clearExit();if(k==='tabReminder'&&!changedInput(e).checked)cancelNotice();persist();update();};
$('focusNotify').onchange=async e=>{
 const checked=changedInput(e).checked;
 if(!checked){load();data.settings.notify=false;persist();cancelNotice();update();return;}
 if(!notifySupported()){update();return;}
 let permission=Notification.permission;
 try{if(permission==='default')permission=await Notification.requestPermission();}catch{ /* The in-page reminder is still available. */ }
 load();data.settings.notify=permission==='granted';persist();update();
};
$('focusPreview').onclick=()=>{closeDialog(config);showReminder(0,true);};
$('focusReset').onclick=()=>{if(!confirm('Reset today’s focus counters on this browser? Your question progress is not affected.'))return;load();data.today=zero(dayKey());persist();update();};
window.addEventListener('storage',e=>{if(e.key===KEY_FOCUS){load();if(!data.settings.enabled){away=null;cancelNotice();closeReminder();leaveFullscreen();}update();}});
update();setInterval(updateCountdown,1000);setInterval(()=>{if(data.today.day!==dayKey())update();syncFullscreen();},1000);
return {allowStudyExit,syncFullscreen,requestFullscreen};
}
window.GateFocus=createGateFocus();

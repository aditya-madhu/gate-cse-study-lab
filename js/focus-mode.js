/* Device-local focus reminders. No destination-tab inspection or cloud data. */
(()=>{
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
const defaults={enabled:true,exceptions:true,notify:false};
const dayKey=(ms=Date.now())=>new Date(ms+19800000).toISOString().slice(0,10);
const zero=day=>({day,count:0,ms:0});
let data={settings:{...defaults},today:zero(dayKey())};
function load(){
 try{const saved=JSON.parse(localStorage.getItem(KEY_FOCUS)||'null');if(saved&&typeof saved==='object'){for(const k of Object.keys(defaults))if(typeof saved.settings?.[k]==='boolean')data.settings[k]=saved.settings[k];const t=saved.today;if(t?.day===dayKey()&&Number.isFinite(t.count)&&Number.isFinite(t.ms)&&t.count>=0&&t.ms>=0)data.today={day:t.day,count:Math.floor(t.count),ms:t.ms};else data.today=zero(dayKey());}}catch{}
 if(data.today.day!==dayKey())data.today=zero(dayKey());
}
function persist(){try{localStorage.setItem(KEY_FOCUS,JSON.stringify(data));}catch{}}
load();
let away=null,exemptUntil=0,authUntil=0,noticeTimer=null,notice=null,lastQuote=-1,previousFocus=null;
const reminder=$('focusReminder'),config=$('focusConfig');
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
 $('focusEnabled').checked=enabled;$('focusExceptions').checked=data.settings.exceptions;
 $('focusNotify').checked=data.settings.notify&&notifySupported()&&Notification.permission==='granted';
 $('focusNotify').disabled=!notifySupported()||(notifySupported()&&Notification.permission==='denied');
 $('focusPermission').textContent=permissionText();
}
function cancelNotice(){clearTimeout(noticeTimer);noticeTimer=null;if(notice){try{notice.close();}catch{}notice=null;}}
function setEnabled(value){load();data.settings.enabled=value;if(!value){away=null;exemptUntil=0;cancelNotice();if(reminder.open)reminder.close();}persist();update();}
function allowStudyExit(){if(data.settings.exceptions)exemptUntil=Date.now()+12000;}
function allowAuthExit(){if(data.settings.exceptions)authUntil=Date.now()+12000;}
function openDialog(d){if(!d.open){if(typeof d.showModal==='function')d.showModal();else d.setAttribute('open','');}}
function closeDialog(d){if(d.open){if(typeof d.close==='function')d.close();else d.removeAttribute('open');}}
function updateCountdown(){if(!reminder.open)return;const t=countdown();$('focusDays').textContent=String(t.days);$('focusHours').textContent=t.reached?'Target day reached':'+ '+String(t.hours).padStart(2,'0')+' hours';}
function showReminder(ms,preview=false){
 if(config.open)closeDialog(config);
 previousFocus=document.activeElement;
 $('focusQuote').textContent='“'+quote()+'”';
 $('focusAway').textContent=preview?'Preview · Your counters are unchanged.':'You were away for '+duration(ms)+' · '+data.today.count+' '+(data.today.count===1?'departure':'departures')+' today.';
 openDialog(reminder);updateCountdown();$('focusResume').focus();
}
function closeReminder(){closeDialog(reminder);}
reminder.addEventListener('close',()=>{if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});previousFocus=null;});
function startAway(now){
 if(!data.settings.enabled||away)return;
 const exempt=data.settings.exceptions&&(now<=exemptUntil||now<=authUntil);
 exemptUntil=0;authUntil=0;
 away={start:now,exempt};
 if(!exempt&&data.settings.notify&&notifySupported()&&Notification.permission==='granted'){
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
 if(visit.exempt||!data.settings.enabled)return;
 const elapsed=Math.max(0,now-visit.start);
 if(elapsed<2000)return;
 load();
 if(!data.settings.enabled){update();return;}
 // Count the portion of the absence that occurred today in IST.
 const todayStart=Date.parse(dayKey(now)+'T00:00:00+05:30');
 data.today.count++;data.today.ms+=Math.max(0,now-Math.max(visit.start,todayStart));persist();update();showReminder(elapsed);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)startAway(Date.now());else endAway(Date.now());});
// Capture intentional link clicks before the browser hides the current tab.
function exemptLink(e){
 if(e.defaultPrevented)return;
 const a=e.target.closest?.('a[href]');
 if(a){try{const u=new URL(a.href,location.href),h=u.hostname.toLowerCase();const officialCalculator=(h==='www.tcsion.com'||h==='tcsion.com')&&u.pathname==='/OnlineAssessment/ScientificCalculator/Calculator.html'&&u.protocol==='https:';const officialMocks=h==='gate2027.iitm.ac.in'&&u.pathname.replace(/\/$/,'')==='/mock_test_links'&&u.protocol==='https:';const allowed=officialCalculator||officialMocks||h==='gateoverflow.in'||h.endsWith('.gateoverflow.in')||h==='chatgpt.com'||h.endsWith('.chatgpt.com')||(u.origin===location.origin&&a.closest('#helpImages'));if(allowed&&(a.target==='_blank'||e.ctrlKey||e.metaKey||e.button===1)&&!a.hasAttribute('download'))allowStudyExit();}catch{}}
 if(e.target.closest?.('#cloudLogin'))allowAuthExit();
}
document.addEventListener('click',exemptLink,true);
document.addEventListener('auxclick',exemptLink,true);
$('focusToggle').onclick=()=>setEnabled(!data.settings.enabled);
function showConfig(){load();update();openDialog(config);}
$('focusSettings').onclick=showConfig;
document.addEventListener('click',e=>{if(e.target.closest?.('#focusSettingsInPage'))showConfig();});
$('focusConfigClose').onclick=()=>closeDialog(config);
$('focusDismiss').onclick=closeReminder;$('focusResume').onclick=closeReminder;
$('focusDisable').onclick=()=>setEnabled(false);
$('focusEnabled').onchange=e=>setEnabled(e.target.checked);
$('focusExceptions').onchange=e=>{load();data.settings.exceptions=e.target.checked;exemptUntil=authUntil=0;persist();update();};
$('focusNotify').onchange=async e=>{
 const checked=e.target.checked;
 if(!checked){load();data.settings.notify=false;persist();cancelNotice();update();return;}
 if(!notifySupported()){update();return;}
 let permission=Notification.permission;
 try{if(permission==='default')permission=await Notification.requestPermission();}catch{}
 load();data.settings.notify=permission==='granted';persist();update();
};
$('focusPreview').onclick=()=>{closeDialog(config);showReminder(0,true);};
$('focusReset').onclick=()=>{if(!confirm('Reset today’s focus counters on this browser? Your question progress is not affected.'))return;load();data.today=zero(dayKey());persist();update();};
window.addEventListener('storage',e=>{if(e.key===KEY_FOCUS){load();if(!data.settings.enabled){away=null;cancelNotice();closeReminder();}update();}});
window.GateFocus={allowStudyExit};
update();setInterval(updateCountdown,1000);setInterval(()=>{if(data.today.day!==dayKey())update();},30000);
})();

/* Layout controls, subject-wise bookmarks, and safe contextual ChatGPT handoff. */
function createGateStudyTools() {
'use strict';
const layoutKey='gateStudyLab.layout.v1';
let layout={sidebar:false,navigator:false};
try{const saved=JSON.parse(localStorage.getItem(layoutKey)||'{}');layout={sidebar:!!saved.sidebar,navigator:!!saved.navigator};}catch{ /* Keep both panels visible by default. */ }
let lastBank=false,bookmarkSubject='',bookmarkTopic='',helpQuestion=null;
const panel=$('askPanel');
const shell=document.querySelector('.shell');
function persistLayout(){try{localStorage.setItem(layoutKey,JSON.stringify(layout));}catch{ /* Keep the layout for the current tab. */ }}
function applyLayout(){
 shell.classList.toggle('sidebar-hidden',layout.sidebar);
 const mainToggle=$('sidebarToggle');mainToggle.textContent=layout.sidebar?'☰ Show sidebar':'☰ Hide sidebar';mainToggle.setAttribute('aria-expanded',String(!layout.sidebar));
 const quiz=document.querySelector('.quizgrid'),toggle=$('navigatorToggle');
 if(quiz)quiz.classList.toggle('navigator-hidden',layout.navigator);
 if(toggle&&!window.GateMobile?.phone.matches){toggle.textContent=layout.navigator?'▤ Show navigator':'▤ Hide navigator';toggle.setAttribute('aria-expanded',String(!layout.navigator));toggle.onclick=()=>{layout.navigator=!layout.navigator;persistLayout();applyLayout();};}
}
$('sidebarToggle').onclick=()=>{layout.sidebar=!layout.sidebar;persistLayout();applyLayout();};
function closeHelp(){helpQuestion=null;panel.hidden=true;document.body.classList.remove('question-help-open');panel.replaceChildren();}
function afterRender(){applyLayout();if(!inQuiz()||!sessionQuestion())closeHelp();}
function bookmarkList(){
 const fromBank=view==='bankBookmarks';
 const subjects=fromBank?bankSubjectNames:uniq(Q.map(q=>q.subject));
 if(fromBank!==lastBank){bookmarkSubject='';bookmarkTopic='';lastBank=fromBank;}
 const all=(fromBank?bankQuestions:Q).filter(q=>rec(q).bookmarked), scoped=all.filter(q=>!bookmarkSubject||q.subject===bookmarkSubject);
 const topics=uniq(scoped.map(q=>q.topic));
 if(bookmarkTopic&&!topics.includes(bookmarkTopic))bookmarkTopic='';
 const list=scoped.filter(q=>!bookmarkTopic||q.topic===bookmarkTopic);
 const counts=new Map(subjects.map(s=>[s,all.filter(q=>q.subject===s).length]));
 const button=(s,n)=>'<button class="bookmark-subject '+(s===bookmarkSubject?'active':'')+'" data-bookmark-subject="'+esc(s)+'" aria-pressed="'+(s===bookmarkSubject)+'"><span>'+esc(s||'All subjects')+'</span><small>'+n+'</small></button>';
 app.innerHTML='<div class="stack"><section class="panel stack"><div class="between"><div><h2>Saved questions</h2><p class="muted small">Filter by subject or topic to start a revision session.</p></div><span class="tag bookmark">★ '+all.length+' saved</span></div><div class="bookmark-picker">'+selectHtml('bookmarkSubject','Subject',[['','All subjects'],...subjects.map(s=>[s,s+' ('+counts.get(s)+')'])],bookmarkSubject)+'</div><div class="bookmark-groups">'+button('',all.length)+subjects.map(s=>button(s,counts.get(s))).join('')+'</div></section><section class="panel stack"><div class="between"><div><h2>'+esc(bookmarkSubject||'All bookmarked questions')+'</h2><p class="small muted">'+list.length+' matching bookmarked questions</p></div><div class="row">'+selectHtml('bookmarkTopic','Topic',[['','All topics'],...topics.map(t=>[t,t])],bookmarkTopic)+'<button class="primary" id="practiceBookmarks" '+(!list.length?'disabled':'')+'>Practice these bookmarks</button></div></div>'+matchList(list)+'</section></div>';
 /** @type {NodeListOf<HTMLButtonElement>} */(app.querySelectorAll('[data-bookmark-subject]')).forEach(b=>b.onclick=()=>{bookmarkSubject=b.dataset.bookmarkSubject;bookmarkTopic='';bookmarkList();});
 $('bookmarkSubject').onchange=e=>{bookmarkSubject=changedField(e).value;bookmarkTopic='';bookmarkList();};
 $('bookmarkTopic').onchange=e=>{bookmarkTopic=changedField(e).value;bookmarkList();};
 $('practiceBookmarks').onclick=()=>chooseRevision(fromBank,'bookmarked',bookmarkSubject,bookmarkTopic);
}
window.renderBookmarks=bookmarkList;
function buildContext(q){
 const links=q.images.map(src=>new URL(src,document.baseURI).href);
 return [
 'I am studying for GATE CSE. Please help me understand this exact previous-year question as a beginner. Read the original question (including diagrams and options) from the source or image links below. If you cannot access them, tell me rather than guessing.',
 'Question ID: '+q.id, 'Subject: '+q.subject, 'Topic: '+q.topic+' / '+q.subtopic,
 'Exam: '+(q.exam||('GATE '+q.year)), 'Question label: '+(q.title||q.id),
 'Question image(s):\n'+links.join('\n'), 'Original GATE Overflow discussion: '+(q.link||'Not available'),
 'Provided answer key: '+q.answer,
 (q.detailed?'Provided worked solution:':'Provided solving guidance (not a complete worked solution):')+'\n'+(q.solution||'Not available'),
 q.theory?'Related theory from my study guide:\n'+q.theory:'',
 'Explain the reasoning step by step, define the relevant concepts, and check whether the provided solution is correct. If my follow-up doubt is specified below, address it directly.'
 ].filter(Boolean).join('\n\n');
}
function fullPrompt(){return buildContext(helpQuestion)+($('helpDoubt').value.trim()?'\n\nMy doubt:\n'+$('helpDoubt').value.trim():'');}
async function copyText(text){if(navigator.clipboard&&window.isSecureContext){try{await navigator.clipboard.writeText(text);return true;}catch{ /* Try the legacy selection fallback. */ }}const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';panel.append(ta);ta.select();let ok=false;try{ok=document.execCommand('copy');}catch{ /* The manual copy prompt remains available. */ }ta.remove();return ok;}
function showBankHelp(q){
 helpQuestion=q;
 panel.hidden=false;
 document.body.classList.add('question-help-open');
 panel.innerHTML=`<div class="between"><h2>✦ Ask ChatGPT</h2>
   <button id="helpClose" aria-label="Close question help">✕</button></div>
   <p class="small muted">Copy the question and paste it into a new chat. Nothing is sent automatically.</p>
   <pre class="help-context" id="helpPreview"></pre>
   <div class="help-actions"><button id="helpCopy">Copy question</button>
   <a href="https://chatgpt.com/" id="helpOpen" target="_blank" rel="noopener noreferrer">Open ChatGPT ↗</a></div>
   <p id="helpStatus" role="status"></p>`;
 $('helpPreview').textContent=[q.context,q.text].filter(Boolean).join('\n\n');
 $('helpClose').onclick=closeHelp;
 $('helpOpen').onclick=()=>window.GateFocus?.allowStudyExit('chat');
 $('helpCopy').onclick=async()=>{
   const ok=await copyText($('helpPreview').textContent);
   if(helpQuestion===q)$('helpStatus').textContent=ok?'Question copied.':'Select the question above to copy it manually.';
 };
 $('helpClose').focus();
}
function showHelp(q){
 if(q.bank)return showBankHelp(q);

 helpQuestion=q;panel.hidden=false;document.body.classList.add('question-help-open');panel.innerHTML='<div class="between"><div><h2>✦ Ask ChatGPT</h2><p class="small muted">'+esc(q.subject)+' · '+esc(q.id)+'</p></div><button id="helpClose" aria-label="Close question help">✕</button></div><p class="small muted">The current question links, answer key and available solution are prepared automatically. Your notes, answers, account details and attempt history are not included.</p><div class="field"><label for="helpDoubt">Your doubt (optional)</label><textarea id="helpDoubt" rows="3" placeholder="e.g. Why is option B wrong? Explain step 2 more simply."></textarea></div><div class="help-actions"><button class="primary" id="helpOpen">Open ChatGPT with question ↗</button><button id="helpCopy">Copy prepared question &amp; solution</button></div><p class="small muted" id="helpStatus" role="status">ChatGPT opens in a separate window (or tab on mobile). If prefill is unavailable, use the copied prompt. Question images are passed as links, not attachments.</p><details class="subtree"><summary>Preview prepared context</summary><pre class="help-context" id="helpPreview"></pre></details><div class="help-images" id="helpImages"></div><p class="tiny muted">Only use this if you want to see the answer. Follow-up questions stay in the ChatGPT conversation. No paid API or API key is used.</p>';
 $('helpPreview').textContent=buildContext(q);
 const imageBox=$('helpImages');q.images.forEach((src,i)=>{const a=document.createElement('a');a.href=new URL(src,document.baseURI).href;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Open original question image '+(i+1)+' ↗';imageBox.append(a);const d=document.createElement('a');d.href=a.href;d.download=q.id+'-'+(i+1)+'.webp';d.textContent='Download image '+(i+1);imageBox.append(d);});
 $('helpClose').onclick=closeHelp;
 $('helpCopy').onclick=async()=>{$('helpStatus').textContent=await copyText(fullPrompt())?'Question context copied. Paste it into ChatGPT only if needed.':'Clipboard unavailable. Expand the context preview to copy the text.';};
 $('helpOpen').onclick=()=>{
   const prompt=fullPrompt();
   // Prefill is best-effort, not a documented integration contract. Do not send private user data.
   const url='https://chatgpt.com/?q='+encodeURIComponent(prompt);
   // Very long URLs can be rejected; clipboard preserves the full context in that case.
   const safeUrl=url.length<=14000?url:'https://chatgpt.com/';
   window.GateFocus?.allowStudyExit('chat');
   window.open(safeUrl,'_blank','popup,width=520,height=780,noopener,noreferrer');
   copyText(prompt).then(ok=>{if(helpQuestion!==q)return;$('helpStatus').textContent=(safeUrl===url?'ChatGPT opened with the prepared context where supported. Review the prompt and send it.':'This solution is too long for a reliable prefill link. ChatGPT opened normally.')+(ok?' Full context also copied as a fallback.':' If needed, use Copy prepared question & solution.');});
 };
 $('helpClose').focus();
}
function bindQuiz(q){
 applyLayout();
 if(helpQuestion&&helpQuestion.id!==q.id)closeHelp();
 const b=$('askQuestion');if(b)b.onclick=()=>showHelp(q);
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){closeHelp();$('askQuestion')?.focus();}});
applyLayout();
return {afterRender,bindQuiz};
}
window.GateStudyTools=createGateStudyTools();

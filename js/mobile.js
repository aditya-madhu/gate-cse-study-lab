/* Phone navigation and practice controls. Keep the same session and input handlers
   as the desktop layout, including when rotating the device. */
function createGateMobile() {
  'use strict';
  const phone = matchMedia('(max-width: 930px)');
  const paths = {
    home:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
    practice:'M6 3 20 12 6 21Z',
    bank:'M4 4v16M9 4v16M14 5l5 15',
    revision:'M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v5l3 2',
    menu:'M3 6h18M3 12h18M3 18h18',
    arrow:'M20 12H4m7-7-7 7 7 7',
    next:'M4 12h16m-7-7 7 7-7 7',
    clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',
    zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6M7 10h6M10 7v6',
    grid:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    flag:'M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0',
    bookmark:'M6 3h12v18l-6-4-6 4Z',
    calc:'M5 2h14v20H5zM8 6h8M9 11h.2M15 11h.2M9 15h.2M15 15h.2M9 18h.2M15 18h.2',
    more:'M5 12h.1M12 12h.1M19 12h.1',
    close:'M6 6l12 12M6 18 18 6',
    user:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 8 0 0 1 16 0',
    theme:'M21 13A9 9 0 1 1 11 3a8 8 0 0 0 10 10Z',
    notes:'M5 3h14v18H5zM9 8h6M9 12h6M9 16h3',
    tasks:'M20 12v8H4V4h11M9 10l4 4 8-9',
    trend:'M3 18l6-7 4 4 8-10M14 5h7v7',
    chart:'M4 20V10M12 20V4M20 20v-7',
    target:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    settings:'M3 6h3m4 0h11M3 18h11m4 0h3M10 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    sparkle:'M10 4Q10 13 2 13Q10 13 10 22Q10 13 18 13Q10 13 10 4ZM18 2v6M15 5h6',
    chevron:'M6 9l6 6 6-6'
  };
  function icon(name) {
    return `<svg class="phone-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${name==='more'?4:1.8}"><path d="${paths[name]}"/></svg>`;
  }
  function iconButton(button,name,label) {
    button.setAttribute('aria-label',label);
    button.title=label;
    button.innerHTML=icon(name);
    button.classList.add('phone-action');
    return button;
  }

  const tabs=document.createElement('nav');
  tabs.className='phone-tabs';
  tabs.setAttribute('aria-label','Quick navigation');
  tabs.innerHTML=[['dashboard','home','Home'],['practice','practice','Practice'],['bank','bank','Bank'],['revision','revision','Revision'],['','menu','More']]
    .map(([page,symbol,title])=>`<button ${page?'data-view="'+page+'"':'aria-haspopup="dialog"'}>${icon(symbol)}${title}</button>`).join('');
  document.body.append(tabs);
  tabs.querySelector('button:last-child').addEventListener('click',menu);
  const menuIcons={dashboard:'home',accuracy:'chart',time:'clock',forecast:'trend',weak:'target',
    mistakes:'flag',bookmarks:'bookmark',mock:'clock',calculator:'calc',subjects:'grid',library:'notes',history:'revision'};
  for(const button of /** @type {NodeListOf<HTMLButtonElement>} */($('nav').querySelectorAll('[data-view]'))){
    const key=button.dataset.view;
    button.insertAdjacentHTML('afterbegin',icon(menuIcons[key]||key));
  }
  $('themeBtn').innerHTML=icon('theme')+'<span>◐</span> Theme';
  $('profileMenu').querySelector('summary').insertAdjacentHTML('afterbegin',icon('user'));
  const logo=document.createElement('img');
  logo.className='phone-logo';
  logo.alt='GATE Study Lab';
  logo.src='assets/branding/gate-cap.svg';
  document.querySelector('.top').prepend(logo);

  // Move live controls into the modal so user progress and listeners stay intact.
  const sheet=document.createElement('dialog');
  sheet.className='phone-sheet';
  sheet.setAttribute('aria-labelledby','sheetTitle');
  document.body.append(sheet);
  let restore=[];
  function dismiss() {
    if(sheet.open)sheet.close();
    for(const [node,slot] of restore)slot.replaceWith(node);
    restore=[];
    sheet.replaceChildren();
  }
  function open(title,nodes) {
    dismiss();
    sheet.innerHTML=`<header><h2 id="sheetTitle">${esc(title)}</h2><button aria-label="Close" class="phone-action" autofocus>${icon('close')}</button></header><div class="sheet-body"></div>`;
    sheet.querySelector('button').onclick=dismiss;
    for(const node of nodes){
      const slot=document.createComment('sheet');
      node.replaceWith(slot);
      restore.push([node,slot]);
      sheet.lastElementChild.append(node);
    }
    sheet.showModal();
  }
  sheet.oncancel=e=>{e.preventDefault();dismiss();};
  sheet.addEventListener('click',e=>{
    if(e.target===sheet||eventElement(e).closest('button[data-view],button[data-action="jump"]'))dismiss();
  });
  function enlarge(image) {
    const large=image.cloneNode();
    large.className='enlarged-question';
    open('Question image',[large]);
  }
  function menu() {
    $('profileMenu').open=false;
    open('Study menu',[$('focusToggle'),$('fullscreenEnter'),$('mainSidebar')]);
  }

  // Split only a complete, ordered list of lettered answers. Leave diagrams,
  // true/false questions and any ambiguous formatting in their original form.
  function options(q) {
    if(!q.bank||q.aimt||!['MCQ','MSQ'].includes(q.kind))return null;
    const letters=q.options||['A','B','C','D'];
    if(letters.some((v,i)=>v!=='ABCDE'[i]))return null;
    const start=q.text.search(/\nA\.\s/);
    if(start<0)return null;
    const tail=q.text.slice(start);
    const marks=[...tail.matchAll(/\s([A-E])\.\s+/g)];
    if(marks.length!==letters.length||marks.some((m,i)=>m[1]!==letters[i]))return null;
    const answers=marks.map((m,i)=>tail.slice(m.index+m[0].length,marks[i+1]?.index).trim());
    if(answers.some(x=>!x))return null;
    return {stem:q.text.slice(0,start),answers};
  }
  function choices(q) {
    const list=options(q);
    if(!list)return;
    const grid=$('answerArea').querySelector('.choicegrid');
    grid.classList.add('answer-options');
    /** @type {NodeListOf<HTMLButtonElement>} */(grid.querySelectorAll('[data-choice]')).forEach((b,i)=>{
      const letter=b.dataset.choice;
      const mark=b.textContent.slice(letter.length);
      b.innerHTML=`<span class="option-letter">${letter}</span><span>${esc(list.answers[i])}</span>${esc(mark)}`;
    });
  }
  function fold(title,symbol,node) {
    const details=document.createElement('details');
    details.className='phone-fold';
    details.innerHTML=`<summary>${icon(symbol)}${esc(title)}${icon('chevron')}</summary>`;
    node.replaceWith(details);
    details.append(node);
    return details;
  }
  function quiz(q) {
    if(!phone.matches)return;
    const session=currentSession(), record=rec(q);
    const bar=/** @type {HTMLElement} */(app.querySelector('.quiz-toolbar'));
    const question=app.querySelector('.question');
    for(const image of /** @type {NodeListOf<HTMLImageElement>} */(question.querySelectorAll('.qimg'))){
      const zoom=iconButton(document.createElement('button'),'zoom','Enlarge question image');
      zoom.classList.add('zoom-question');
      zoom.onclick=()=>enlarge(image);
      image.after(zoom);
      image.onclick=zoom.onclick;
    }
    const back=iconButton(bar.querySelector('[data-action=endSession]'),'arrow','End session and go back');
    const timer=$('questionStopwatch');
    timer.querySelector('.stopwatch-icon').innerHTML=icon('clock');
    const jump=iconButton($('navigatorToggle'),'grid','Open question navigator');
    jump.setAttribute('aria-haspopup','dialog');
    jump.removeAttribute('aria-expanded');
    const navigator=$('quizNavigator');
    jump.onclick=()=>{
      open('Questions',[navigator]);
      const active=navigator.querySelector('.active');
      active?.scrollIntoView({block:'center'});
    };
    const title=document.createElement('div');
    title.className='session-title';
    const position=session.until?eligibleRemaining().length+' remaining':(session.index+1)+' of '+session.ids.length;
    const subject=q.bank==='DBMS'||q.bank==='COA'?q.bank:q.subject;
    title.innerHTML=`<strong title="${esc(q.subject)}">${esc(subject)}</strong><small>${esc(position)} · ${esc(session.label)}</small>`;
    bar.replaceChildren(back,title,timer,jump);
    bar.style.setProperty('--position',((session.index+1)/session.ids.length*100)+'%');
    const flag=iconButton($('reviewBtn'),'flag','Mark for review');
    const bookmark=iconButton($('bookmarkBtn'),'bookmark','Bookmark');
    flag.setAttribute('aria-pressed',String(record.review));
    bookmark.setAttribute('aria-pressed',String(record.bookmarked));
    const meta=question.querySelector('.question-info');
    const head=question.querySelector('.question-status');
    head.innerHTML=`<div><h2>Question ${String(q.n).padStart(2,'0')}</h2><span>${esc(q.kind)}</span></div>`;
    head.append(flag,bookmark);
    const topic=document.createElement('p');
    topic.className='phone-topic';
    topic.textContent=q.topic+(q.marks?' · '+q.marks+(q.marks===1?' mark':' marks'):'');
    head.after(topic);
    const tools=question.querySelector('.discussion-row');
    $('saveRevisionNote').innerHTML=icon('notes')+'Add to notebook';
    $('askQuestion').innerHTML=icon('sparkle')+'Ask ChatGPT';
    const calc=iconButton($('practiceCalc'),'calc','Calculator');
    const more=iconButton(document.createElement('button'),'more','More tools');
    const prev=iconButton($('prevBtn'),'arrow','Previous question');
    const next=$('skipBtn');
    next.innerHTML=(session.index===session.ids.length-1&&!session.until?'Finish':'Next')+icon('next');
    next.classList.add('primary');
    const foot=document.createElement('div');
    foot.className='quiz-dock';
    foot.append(prev,calc,more,next);
    question.append(foot);
    const history=/** @type {HTMLDetailsElement} */(question.querySelector(':scope > details.subtree'));
    history.open=false;
    history.className='phone-fold';
    history.querySelector('summary').innerHTML=icon('revision')+'Attempt history ('+record.attempts.length+')'+icon('chevron');
    fold(record.note?'Personal notes · Saved':'Personal notes','notes',$('notes').closest('.field'));
    const source=question.querySelector(':scope > .tiny');
    more.onclick=()=>{
      open('Study tools',[tools,$('focusToggle'),$('fullscreenEnter'),$('themeBtn'),meta,source]);
      const nav=document.createElement('button');
      nav.innerHTML=icon('menu')+'Study menu';
      nav.onclick=menu;
      tools.after(nav);
    };
    tools.addEventListener('click',e=>{
      if(eventElement(e).closest('button,a'))dismiss();
    },true);
    if($('lastBtn'))$('lastBtn').textContent='View last result';
    if(!showingResult&&record.attempts.length){
      const tag=document.createElement('small');
      tag.className='previous-status '+questionStatus(q);
      tag.textContent=latest(q).correct?'Last attempt correct':'Last attempt incorrect';
      $('lastBtn')?.before(tag);
    }
    if(showingResult){
      const label=$('answerArea').querySelector('.choicegrid')?.previousElementSibling;
      if(label)label.textContent='Your result';
    }
    if(showingResult)question.querySelector('.answerbox')?.scrollIntoView({block:'nearest'});
  }
  phone.addEventListener('change',()=>{
    dismiss();
    if(inQuiz()&&sessionQuestion())renderQuiz();
  });
  return {quiz,options,choices,dismiss,phone};
}
window.GateMobile=createGateMobile();

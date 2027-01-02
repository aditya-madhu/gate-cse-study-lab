/* Scientific expression parser. No eval, Function, or external service. */
function createGateCalculator() {
'use strict';
let degrees=true,memory=0,ans=0;
const OFFICIAL='https://www.tcsion.com/OnlineAssessment/ScientificCalculator/Calculator.html';
function officialMarkup(){
 return '<section class="official-calc stack"><div><span class="tag">TCS iON · original demo</span><h2>GATE virtual calculator</h2><p class="small muted">Practise the original mouse-operated scientific calculator. Opens in a separate compact window when your browser permits it; internet required.</p></div><button type="button" class="primary" data-official-calc>Open original TCS iON calculator ↗</button><p class="tiny muted" role="status" data-calc-status></p><a href="'+OFFICIAL+'" target="_blank" rel="noopener noreferrer">Open directly in a new tab if the popup is blocked ↗</a></section>';
}
function launchOfficial(){
 // Open synchronously during the click so browsers can allow the popup.
 // Isolate its opener before loading the external site.
 let popup=null;
 window.GateFocus?.allowStudyExit('calculator');
 try{popup=window.open('about:blank','_blank','popup=yes,width=760,height=620,resizable=yes,scrollbars=yes');if(!popup)return false;popup.opener=null;popup.location.replace(OFFICIAL);try{popup.focus();}catch{ /* The opened window may not accept focus. */ }return true;}catch{try{popup?.close();}catch{ /* The browser may already have closed the popup. */ }return false;}
}
function mountChoices(root){
 root.innerHTML='<div class="stack">'+officialMarkup()+'<details class="offline-calc" '+(navigator.onLine?'':'open')+'><summary>Built-in scientific calculator (offline fallback)</summary><div data-offline-calculator></div></details></div>';
 const status=root.querySelector('[data-calc-status]');
 root.querySelector('[data-official-calc]').onclick=()=>{status.textContent=launchOfficial()?'Opened the TCS iON calculator window. Return here when finished.':'Popup could not open. Use the direct link below or the built-in calculator.';};
 mount(root.querySelector('[data-offline-calculator]'));
}
function evaluate(source,deg=true,previous=0,mem=0){
 const input=source.replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-').replaceAll('π','pi').replaceAll('√','sqrt');
 const tokens=input.match(/\d*\.?\d+(?:e[+-]?\d+)?|[A-Za-z]+|[()+\-*/^!,%]/gi)||[];
 if(tokens.join('')!==input.replace(/\s+/g,'')||tokens.length>250)throw Error('Invalid expression');
 let i=0;const peek=()=>tokens[i],take=()=>tokens[i++],expect=t=>{if(take()!==t)throw Error('Expected '+t);};
 const angle=x=>deg?x*Math.PI/180:x,back=x=>deg?x*180/Math.PI:x;
 const fn={sin:x=>Math.sin(angle(x)),cos:x=>Math.cos(angle(x)),tan:x=>Math.tan(angle(x)),asin:x=>back(Math.asin(x)),acos:x=>back(Math.acos(x)),atan:x=>back(Math.atan(x)),sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh,log:Math.log10,ln:Math.log,sqrt:Math.sqrt,abs:Math.abs,exp:Math.exp,floor:Math.floor,ceil:Math.ceil};
 function atom(){const t=take();if(t==='('){const v=expr();expect(')');return v;}if(t===undefined)throw Error('Incomplete expression');if(/^(?:\d|\.)/.test(t))return Number(t);const k=t.toLowerCase();if(k==='pi')return Math.PI;if(k==='e')return Math.E;if(k==='ans')return previous;if(k==='mem')return mem;if(!Object.hasOwn(fn,k))throw Error('Unknown function');expect('(');const x=expr();expect(')');return fn[k](x);}
 function post(){let x=atom();while(peek()==='!'||peek()==='%'){if(take()==='%')x/=100;else{if(!Number.isInteger(x)||x<0||x>170)throw Error('Factorial domain');let f=1;for(let n=2;n<=x;n++)f*=n;x=f;}}return x;}
 function power(){let x=post();if(peek()==='^'){take();x=Math.pow(x,unary());}return x;}
 function unary(){if(peek()==='+'){take();return unary();}if(peek()==='-'){take();return -unary();}return power();}
 function term(){let x=unary();while(peek()==='*'||peek()==='/'){const op=take(),y=unary();x=op==='*'?x*y:x/y;}return x;}
 function expr(){let x=term();while(peek()==='+'||peek()==='-'){const op=take(),y=term();x=op==='+'?x+y:x-y;}return x;}
 const value=expr();if(i!==tokens.length||!Number.isFinite(value))throw Error('Math error');return value;
}
const keys=['sin(','cos(','tan(','log(','ln(','asin(','acos(','atan(','sqrt(','^','sinh(','cosh(','tanh(','exp(','!','(',')','pi','e','%','7','8','9','/','AC','4','5','6','*','DEL','1','2','3','-','Ans','0','.','+','=', 'MR','MC','M+','M-'];
function mount(root){
 root.innerHTML='<div class="stack calc-widget"><div class="between"><div><h2>GATE-style scientific calculator</h2><p class="tiny muted">Practice simulator · not an official replica</p></div><button class="calc-angle">'+(degrees?'DEG':'RAD')+'</button></div><input class="calc-input" aria-label="Calculator expression" autocomplete="off" placeholder="e.g. sin(30)+2^3"><div class="calc-result" role="status">0</div><div class="calc-keys">'+keys.map(k=>'<button type="button" data-calc-key="'+esc(k)+'" '+(k==='='?'class="primary"':'')+'>'+esc(k)+'</button>').join('')+'</div><p class="tiny muted">Use explicit multiplication (*). Trig, inverse trig, hyperbolic functions, logs, powers, roots, factorials, percentages and memory. Press Enter to evaluate.</p></div>';
 const input=root.querySelector('.calc-input'),result=root.querySelector('.calc-result'),angle=root.querySelector('.calc-angle');
 const solve=()=>{try{ans=evaluate(input.value,degrees,ans,memory);result.textContent=String(Number(ans.toPrecision(13)));return ans;}catch(e){result.textContent=e.message;return null;}};
 angle.onclick=()=>{degrees=!degrees;angle.textContent=degrees?'DEG':'RAD';};
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();solve();}};
 /** @type {NodeListOf<HTMLButtonElement>} */(root.querySelectorAll('[data-calc-key]')).forEach(b=>b.onclick=()=>{const k=b.dataset.calcKey;if(k==='=')solve();else if(k==='AC'){input.value='';result.textContent='0';}else if(k==='DEL'){input.value=input.value.slice(0,-1);}else if(k==='MC'){memory=0;result.textContent='Memory cleared';}else if(k==='M+'||k==='M-'){const v=solve();if(v!==null){memory+=k==='M+'?v:-v;result.textContent='M = '+memory;}}else if(k==='MR'){input.value+='mem';}else input.value+=k;});
}
function open(){let d=$('gateCalcDialog');if(!d){d=document.createElement('dialog');d.id='gateCalcDialog';d.className='calc-dialog';d.innerHTML='<div class="between"><span class="small muted">EXAM TOOL</span><button id="gateCalcClose" aria-label="Close calculator">✕</button></div><div id="gateCalcBody"></div>';document.body.append(d);$('gateCalcClose').onclick=()=>d.close();}mountChoices($('gateCalcBody'));if(!d.open)d.showModal();}
function renderPage(){app.innerHTML='<section class="panel" id="calcPage"></section>';mountChoices($('calcPage'));}
return {open,renderPage,evaluate,launchOfficial};
}
window.GateCalculator=createGateCalculator();

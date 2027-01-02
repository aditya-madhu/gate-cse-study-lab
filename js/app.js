/* Ordered bootstrap for a dependency-free GitHub Pages deployment. */
(async()=>{
  const app=document.getElementById('app');
  const scripts=['data-loader','contracts','storage','dashboard','quiz','history-settings','study-tools','study-plan','focus-mode','daily-activity','weak-topics','calculator','advanced-study','mock-tests','tasks','accuracy-math','accuracy-charts','accuracy','time-math','time-charts','time-insights','mobile','navigation'];
  function load(name){return new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=`js/${name}.js?v=design2`;script.onload=resolve;script.onerror=()=>reject(new Error(`Failed to load ${name}.js`));document.head.appendChild(script);});}
  const nav=/** @type {NodeListOf<HTMLButtonElement>} */(document.querySelectorAll('#nav button, #themeBtn, #quickBackup'));nav.forEach(b=>b.disabled=true);
  app.innerHTML='<section class="panel loading-panel" role="status"><h2>Loading Study Lab…</h2><div class="skeleton" aria-hidden="true"></div></section>';
  try{
    if(location.protocol==='file:')throw new Error('Open through a local HTTP server or GitHub Pages; this version fetches separate JSON files.');
    await load(scripts[0]);await window.GateData.init();
    for(const name of scripts.slice(1))await load(name);
    nav.forEach(b=>b.disabled=false);
    load('cloud-sync').catch(()=>{document.getElementById('cloudStatus').textContent='Cloud module could not load. Guest progress remains local.';});
  }catch(err){
    app.replaceChildren();const box=document.createElement('section');box.className='panel stack';const h=document.createElement('h2');h.textContent='Unable to start Study Lab';const p=document.createElement('p');p.className='notice warn';p.setAttribute('role','alert');p.textContent=err.message;const tip=document.createElement('p');tip.textContent='For local use, run python -m http.server 8000 in the project folder, then open http://localhost:8000/.';const btn=document.createElement('button');btn.textContent='Reload';btn.onclick=()=>location.reload();box.append(h,p,tip,btn);app.append(box);
  }
})();


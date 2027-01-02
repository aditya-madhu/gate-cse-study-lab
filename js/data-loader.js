/* Subject metadata is indexed at startup. Full solutions are fetched only on demand. */
function createGateData() {
  const loaded = new Set(), pending = new Map();
  let manifest, byId;
  async function json(path){
    const response = await fetch(path);
    if(!response.ok)throw new Error(`Could not load ${path} (HTTP ${response.status}).`);
    return response.json();
  }
  async function init(){
    manifest=await json('data/index.json');
    if(manifest.questionCount!==690 || manifest.questions.length!==690)throw new Error('Question index is incomplete.');
    byId=new Map(manifest.questions.map(q=>[q.id,q]));
    if(byId.size!==690)throw new Error('Duplicate question IDs in index.');
    window.QUESTIONS=manifest.questions;
  }
  function loadSubject(subject){
    if(loaded.has(subject))return Promise.resolve();
    if(pending.has(subject))return pending.get(subject);
    const slug=manifest.subjects[subject];
    if(!slug)return Promise.reject(new Error('Unknown subject.'));
    const promise=(async()=>{
      const rows=await json(`data/${slug}.json`);
      const expected=manifest.questions.filter(q=>q.subject===subject);
      if(!Array.isArray(rows)||rows.length!==expected.length||new Set(rows.map(r=>r.id)).size!==expected.length||rows.some(r=>byId.get(r.id)?.subject!==subject||typeof r.solution!=='string'||typeof r.theory!=='string'))throw new Error('Subject data is incomplete or does not match the question index.');
      for(const row of rows){const q=byId.get(row.id);q.solution=row.solution;q.theory=row.theory;}
      loaded.add(subject);
    })().finally(()=>pending.delete(subject));
    pending.set(subject,promise);return promise;
  }
  return {init,loadSubject,isLoaded:subject=>loaded.has(subject)};
}
window.GateData=createGateData();

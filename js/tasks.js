/* User-created subject-wise study tasks; no seeded tasks. */
function createGateTasks() {
'use strict';
let filter='',accountKey=null,draft=null;
const list=()=>Object.entries(state.tasks||{}).filter(([,t])=>!t.deleted).sort((a,b)=>a[1].created-b[1].created||a[0].localeCompare(b[0]));
const nowAfter=t=>Math.max(Date.now(),(t?.updated||0)+1);
function account(){if(accountKey!==storageKey){accountKey=storageKey;filter='';draft=null;}}
function options(selected,all=false){
 return '<option value="">'+(all?'All subjects':'Select subject')+'</option>'+subjects.map(s=>'<option value="'+esc(s)+'" '+(selected===s?'selected':'')+'>'+esc(s)+'</option>').join('');
}
function readDraft(){
 if(!draft||!$('taskEditor'))return;
 draft.subject=$('taskSubject').value;draft.title=$('taskTitle').value;draft.note=$('taskNote').value;
}
function openEditor(id=null){
 const t=id?state.tasks[id]:null;if(id&&(!t||t.deleted))return;
 draft={id,subject:t?.subject||filter,title:t?.title||'',note:t?.note||'',baseUpdated:t?.updated??null};
 render(false);$('taskTitle').focus();
}
function closeEditor(){draft=null;render(false);$('taskAdd').focus();}
function renderForm(){
 if(!draft)return '';
 return '<section class="panel stack task-editor" id="taskEditor"><h2>'+(draft.id?'Edit task':'New task')+'</h2><form id="taskForm" class="stack"><div class="field"><label for="taskSubject">Subject</label><select id="taskSubject" required>'+options(draft.subject)+'</select></div><div class="field"><label for="taskTitle">Task / Study topic</label><input id="taskTitle" maxlength="500" required placeholder="What do you want to study?" value="'+esc(draft.title)+'"></div><div class="field"><label for="taskNote">Important points (optional)</label><textarea id="taskNote" rows="4" maxlength="12000" placeholder="Add reminders, formulas or important concepts...">'+esc(draft.note)+'</textarea></div><div class="row task-editor-actions"><button type="button" id="taskCancel">Cancel</button><button type="submit" class="primary">Save task</button></div></form></section>';
}
function refreshList(){
 if(view!=='tasks'||!$('taskList'))return;
 const all=list(),visible=filter?all.filter(([,t])=>t.subject===filter):all,done=all.filter(([,t])=>t.done).length;
 $('taskTotal').textContent=String(all.length);$('taskCompleted').textContent=String(done);$('taskPending').textContent=String(all.length-done);
 $('taskListTitle').textContent=filter||'All tasks';$('taskCount').textContent=visible.length+' '+(visible.length===1?'task':'tasks');
 const group=subjects.filter(s=>visible.some(([,t])=>t.subject===s));
 $('taskList').innerHTML=visible.length?group.map(s=>{
  const ts=visible.filter(([,t])=>t.subject===s);
  return '<section class="task-group"><div class="between task-group-head"><h3>'+esc(s)+'</h3><span class="tiny muted">'+ts.filter(([,t])=>t.done).length+' / '+ts.length+' completed</span></div>'+ts.map(([id,t])=>'<div class="task-row '+(t.done?'task-done':'')+'"><label class="task-check"><input type="checkbox" data-task-toggle="'+esc(id)+'" '+(t.done?'checked':'')+' aria-label="Mark '+esc(t.title)+' '+(t.done?'pending':'complete')+'"><span class="task-text"><span class="task-title">'+esc(t.title)+'</span>'+(t.note?'<span class="task-note"><span class="task-note-label">Important points</span><span>'+esc(t.note)+'</span></span>':'')+'</span></label><div class="task-actions"><button type="button" data-task-edit="'+esc(id)+'" aria-label="Edit '+esc(t.title)+'">Edit</button><button type="button" class="danger" data-task-delete="'+esc(id)+'" aria-label="Delete '+esc(t.title)+'">Delete</button></div></div>').join('')+'</section>';
 }).join(''):'<div class="task-empty"><span class="task-empty-icon" aria-hidden="true">☷</span><h3>No tasks yet</h3><p class="muted small">Create your first study task'+(filter?' for this subject':'')+' to get started.</p><button type="button" id="taskCreateEmpty">+ Create task</button></div>';
 const empty=$('taskCreateEmpty');if(empty)empty.onclick=()=>openEditor();
}
function render(preserve=true){
 account();if(preserve)readDraft();
 app.innerHTML='<div class="stack task-page"><div class="between"><div><h2>My Tasks</h2><p class="small muted">Organize your GATE preparation</p></div><button id="taskAdd" class="primary" type="button">+ Add task</button></div><div class="task-stats"><div class="stat"><span class="small muted">Total tasks</span><strong id="taskTotal">0</strong></div><div class="stat good"><span class="small muted">Completed</span><strong id="taskCompleted">0</strong></div><div class="stat bad"><span class="small muted">Pending</span><strong id="taskPending">0</strong></div></div><div class="field task-filter"><label for="taskFilter">Filter by subject</label><select id="taskFilter">'+options(filter,true)+'</select></div>'+renderForm()+'<section class="panel stack task-list-panel"><div class="between"><h2 id="taskListTitle">All tasks</h2><span class="small muted" id="taskCount">0 tasks</span></div><div id="taskList"></div></section></div>';
 $('taskFilter').value=filter;
 $('taskFilter').onchange=e=>{readDraft();filter=changedField(e).value;refreshList();};
 $('taskAdd').onclick=()=>openEditor();
 if(draft){
  $('taskSubject').value=draft.subject;
  $('taskCancel').onclick=closeEditor;
  $('taskTitle').oninput=e=>changedInput(e).setCustomValidity('');
  $('taskForm').onsubmit=e=>{
   e.preventDefault();readDraft();
   if(!subjects.includes(draft.subject))return;
   if(!draft.title.trim()){
    $('taskTitle').setCustomValidity('Enter a task title.');
    $('taskTitle').reportValidity();
    return;
   }
   const old=draft.id?state.tasks[draft.id]:null;
   if(draft.id&&(!old||old.deleted)){toast('This task was deleted on another device. Create a new task instead.');return;}
   if(old&&old.updated!==draft.baseUpdated&&!confirm('This task changed on another device. Save your edited text anyway?'))return;
   const id=draft.id||(globalThis.crypto?.randomUUID?.()||'task-'+Date.now()+'-'+Math.random().toString(36).slice(2));
   const updated=nowAfter(old);
   state.tasks[id]={subject:draft.subject,title:draft.title.trim().slice(0,500),note:draft.note.trim().slice(0,12000),done:old?.done===true,created:old?.created??updated,updated,deleted:false};
   draft=null;save();render(false);toast(old?'Task updated.':'Task added.');
  };
 }
 refreshList();
}
app.addEventListener('change',e=>{
 if(view!=='tasks'||!eventElement(e).matches('[data-task-toggle]'))return;
 const id=eventElement(e).dataset.taskToggle,t=state.tasks[id];if(!t||t.deleted)return;
 state.tasks[id]={...t,done:changedInput(e).checked,updated:nowAfter(t)};save();refreshList();
 // Preserve keyboard focus after updating the list.
 Array.from(/** @type {NodeListOf<HTMLInputElement>} */(app.querySelectorAll('[data-task-toggle]'))).find(x=>x.dataset.taskToggle===id)?.focus({preventScroll:true});
});
app.addEventListener('click',e=>{
 if(view!=='tasks')return;
 const edit=/** @type {HTMLButtonElement} */(eventElement(e).closest('[data-task-edit]'));
 const del=/** @type {HTMLButtonElement} */(eventElement(e).closest('[data-task-delete]'));
 if(edit){openEditor(edit.dataset.taskEdit);return;}
 if(del){
  const id=del.dataset.taskDelete,t=state.tasks[id];if(!t||t.deleted)return;
  if(!confirm('Delete this task and its important points?'))return;
  state.tasks[id]={updated:nowAfter(t),deleted:true};
  if(draft?.id===id){draft=null;save();render(false);}else{save();refreshList();}
  toast('Task deleted.');
 }
});
return {render,refreshList};
}
window.GateTasks=createGateTasks();

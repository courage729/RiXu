const dlg=$('#dialog');
const priorityLabels=['普通','重要','紧急'];
let touched=false,editTimer=0,composing=false,session=null;
function dismiss(){
 if(!editing||(!session.saved&&!touched)){closePanel();return}
 saveEditor(true)
}
function closePanel(){
 clearTimeout(editTimer);touched=false;composing=false;editing=null;session=null;
 dlg.close();dlg.replaceChildren();if(atlas.open)refreshAtlas()
}
function editorStatus(){
 const el=$('#editStatus',dlg);
 if(!el||!editing)return;
 const warning=failed||(!$('#title').value.trim()&&touched);
 el.classList.toggle('warning',!!warning);
 const message=failed?'未写入文件，收起后可重试':warning?'请填写事项标题':touched?'正在编辑':changed!==stored?'正在保存…':session.ready?'分项已完成，收起后归档':demoMode?'演示 · 刷新复原':session.saved?'已保存':'自动保存';
 if(el.textContent!==message)el.textContent=message
}
function panel(c,title,body,foot,kind=''){
 hideTip();
 dlg.className='c'+c+' '+kind;
 dlg.innerHTML='<div class="phead"><h2 id="panelTitle"><span class="dot"></span>'+esc(title)+'</h2><button aria-label="关闭" type="button" class="icon" data-do="close">'+ico('X')+'</button></div><div class="body">'+body+'</div><div class="pfoot">'+foot+'</div>';
 if(!dlg.open)dlg.showModal();
 $('.body',dlg).scrollTop=0;
}
function handleSubs(){
 const list=$$('.sub',dlg),pending=$('#newsub',dlg).value.trim();
 let value=list.map(row=>({name:$('[type=text]',row).value.trim(),done:$('[type=checkbox]',row).checked})).filter(s=>s.name);
 if(pending)value.push({name:pending,done:false});
 const count=value.filter(s=>s.done).length;
 $('#ratio').textContent=count+' / '+value.length;
 $('#apply').textContent=value.length&&value.length===count?'完成并归档':'收起';
 return value
}
function addSub(name='',done=false){
 const row=document.createElement('div');row.className='sub';
 row.innerHTML='<input type="checkbox" aria-label="完成分项 '+esc(name)+'" '+(done?'checked':'')+'><input type="text" aria-label="编辑分项" maxlength="140" value="'+esc(name)+'"><button class="icon danger" title="删除分项" aria-label="删除分项" type="button" data-do="removesub">'+ico('X',15)+'</button>';
 $('#subs').append(row)
}
function appendSub(keepFocus=true){
 const field=$('#newsub'),name=field.value.trim();
 if(name){field.value='';addSub(name);formChanged(true)}
 if(keepFocus){field.focus({preventScroll:true});field.scrollIntoView({block:'nearest'})}
}
function openEditor(id,c,opener=null){
 const t=id?lookup(id):{id:null,lane:c,title:'',priority:0,due:'',time:'',notes:'',subs:[]};
 if(!t)return;
 editing={...t};c=t.lane;touched=false;
 session={isNew:!id,originalTitle:t.title,originalLane:c,ready:false,saved:false,beforeFinish:null,opener};
 const body=`<input autocomplete="off" id="title" maxlength="160" required aria-label="事项标题" placeholder="写下要做的事" value="${esc(t.title)}">
 <div class="field"><label>所属板块<select id="group">${lanes.map((l,j)=>`<option value="${j}" ${j===c?'selected':''}>${esc(l)}</option>`).join('')}</select></label>
 <label>优先级<select id="priority">${priorityLabels.map((l,j)=>`<option value="${j}" ${j===t.priority?'selected':''}>${esc(l)}</option>`).join('')}</select></label></div>
 <div class="field"><label>截止日期<input id="due" type="date" value="${esc(t.due)}"></label><label>截止时间<input id="time" type="time" value="${esc(t.time)}"></label></div>
 <label class="notelabel">备注<textarea class="notes" id="notes" rows="2" placeholder="补充背景、想法或下一步…">${esc(t.notes)}</textarea></label>
 <div class="subtop">分项清单<span id="ratio"></span></div><div id="subs"></div>
 <div class="addrow">${ico('Plus',16)}<input id="newsub" aria-label="新分项" placeholder="输入分项，回车保存并继续" maxlength="140"><button type="button" data-do="newsub">加入</button></div>`;
 panel(c,id?lanes[c]+' · 事项详情':'添加事项',body,(id?'<button class="icon danger" title="删除事项" aria-label="删除事项" data-do="remove">'+ico('Trash2')+'</button>':'')+'<div class="saves"><span id="editStatus" role="status"></span><button class="action" id="apply" data-do="close">收起</button></div>','taskEditor');
 for(const s of t.subs)addSub(s.name,s.done);
 handleSubs();editorStatus();
 if(!id)$('#title').focus();
}
function formChanged(immediate=false){
 if(!editing)return;
 touched=true;session.opener=null;
 clearTimeout(editTimer);
 $('#title').setCustomValidity('');
 handleSubs();editorStatus();
 if(composing)return;
 if(immediate)saveEditor(false);
 else editTimer=setTimeout(()=>saveEditor(false),420)
}
// Update one task in place. A pending row is included once, even before Enter.
function saveEditor(closing=false){
 if(!editing||(!closing&&composing))return;
 clearTimeout(editTimer);
 const old=editing.id?lookup(editing.id):null;
 const subs=handleSubs(),lane=+$('#group').value,notes=$('#notes').value.trim();
 let title=$('#title').value.trim();
 if(!title){
  if(!closing){editorStatus();return}
  if(session.isNew){
   if(subs.length||notes){
    $('#title').setCustomValidity('先给这条事项起个名字，就能保留备注和分项。');
    $('#title').reportValidity();return
   }
   closePanel();
   if(old){state.tasks.splice(state.tasks.indexOf(old),1);commit()}
   return
  }
  title=session.originalTitle
 }
 const fields={title,lane,notes,priority:+$('#priority').value,due:$('#due').value||($('#time').value?today:''),time:$('#time').value,subs};
 const modified=!old||Object.keys(fields).some(k=>JSON.stringify(fields[k])!==JSON.stringify(old[k]));
 const ready=subs.length>0&&subs.every(s=>s.done);
 if(modified){
  const next={...fields,id:editing.id||newId(),created:editing.created||today,changed:today};
  if(ready&&!session.ready)session.beforeFinish=old;
  if(!ready)session.beforeFinish=null;
  if(old)state.tasks[state.tasks.indexOf(old)]=next;else state.tasks.push(next);
  editing=next;session.saved=true;session.ready=ready;
  if(old&&old.lane!==lane)layout(old.lane);
  layout(lane)
 }
 touched=false;
 const id=editing.id;
 if(closing&&ready&&session.saved){
  const previous=session.beforeFinish;
  closePanel();complete(id,$('[data-id="'+id+'"].task'),previous,true);return
 }
 if(modified)save();
 editorStatus();
 if(!closing)return;
 const locate=session.isNew||session.originalLane!==lane;
 closePanel();
 if(locate)$('[data-id="'+id+'"].task')?.scrollIntoView({block:'nearest'})
}
function openArchive(day,group){
 editing=null;
 const selected=state.archive.filter(t=>(!day||t.finished.slice(0,10)===day)&&(group==null||t.lane===group));
 const rows=selected.slice().reverse().map((t,k)=>`<div class="archiveRow"><button class="record" data-id="${t.id}" data-do="record"><i class="recordMark c${t.lane}"></i>${esc(t.title)}</button><time>${t.finished.slice(0,10)===today?'今天':t.finished.slice(0,10)} ${t.finished.slice(11)}</time><button class="icon" data-id="${t.id}" data-do="restore" title="恢复到${esc(lanes[t.lane])}" aria-label="恢复 ${esc(t.title)}">${ico('RotateCcw',16)}</button></div>`).join('');
 panel(group??0,(day?day.slice(5).replace('-',' / ')+(group==null?'':' · '+lanes[group]):'已完成')+' · '+selected.length+' 项',rows||'<div class="empty">还没有归档的事项</div>','<button class="light" data-do="md">'+ico('FileDown',17)+'导出全部 Markdown</button>'+(day?'<button class="light" data-do="archive">全部</button>':'')+'<button class="action" data-do="close">关闭</button>','archBox')
}
function openRecord(id){
 const t=state.archive.find(r=>id===r.id);if(!t)return;
 editing=null;
 const extra=t.due?'<p class="archiveLine">原定截止　'+esc(t.due+'  '+t.time)+'</p>':'';
 const body=`<h3 class="recordName">${esc(t.title)}</h3><div class="archiveLine"><span>${priorityLabels[t.priority]}</span><span>${esc(t.finished.replace('T',' '))} 完成</span></div>${extra}
 ${t.notes?'<div class="archiveNotes">'+esc(t.notes)+'</div>':''}
 ${t.subs.length?'<div class="subtop">分项清单<span>'+t.subs.length+' / '+t.subs.length+'</span></div>'+t.subs.map(s=>'<div class="sub">'+ico('CircleCheckBig',16)+esc(s.name)+'</div>').join(''):''}`;
 panel(t.lane,lanes[t.lane]+' · 已归档',body,'<button class="light" data-do="archive">查看全部</button><button class="action" data-do="restore" data-id="'+id+'">'+ico('RotateCcw',16)+' 恢复事项</button>','archBox')
}
function outputMD(){
 let lines=['# 日序 · '+today,''];
 const plain=s=>String(s).replace(/[<>]/g,k=>k==='<'?'&lt;':'&gt;');
 for(let k=0;k<4;k++){
  const rows=k===3?state.archive.slice().reverse():state.tasks.filter(t=>t.lane===k);
  lines.push('## '+(lanes[k]||'已完成')+'（'+rows.length+'）','');
  for(const t of rows){
   lines.push('- ['+(k===3?'x':' ')+'] '+plain(t.title));
   lines.push('  - '+[lanes[t.lane],priorityLabels[t.priority],'创建 '+t.created,t.due?'截止 '+t.due+' '+t.time:'',t.finished?'完成 '+t.finished.replace('T',' '):''].filter(Boolean).join(' · '));
   if(t.notes)lines.push('  - 备注　'+plain(t.notes).replaceAll('\n','\n    '));
   for(const s of t.subs)lines.push('  - ['+(s.done?'x':' ')+'] '+plain(s.name));
   lines.push('')
  }
 }
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/markdown;charset=utf-8'}));link.href=url;link.download='日序-归档-'+today+'.md';link.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function initDialogs(){
 dlg.addEventListener('click',e=>{
  const first=session?.opener;
  if(first){
   session.opener=null;
   // The first click opens the modal. Only a rapid second click on the same spot
   // should complete the original card, even though it is now behind the dialog.
   if(e.detail>0&&e.button===0&&!touched&&e.timeStamp-first.time<300&&
      Math.hypot(e.clientX-first.x,e.clientY-first.y)<=5){
    e.preventDefault();const id=editing.id;closePanel();complete(id,first.card);return
   }
  }
  const b=e.target.closest('[data-do]');
  // Move the pending entry only after the click has landed. Moving the form
  // during blur can shift the close button or checkbox out from under the mouse.
  if(editing&&!composing&&!b&&e.target!==dlg&&!e.target.closest('.addrow')&&$('#newsub').value.trim()){
   appendSub(false)
  }
  if(!b){if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()}return}
  const id=b.dataset.id;
  switch(b.dataset.do){
   case'close':dismiss();break;
   case'newsub':appendSub();break;
   case'removesub':b.closest('.sub').remove();formChanged(true);break;
   case'remove':{const key=editing.id;closePanel();removeTask(key);break}
   case'archive':openArchive();break;
   case'restore':closePanel();if($('#atlas').open)closeAtlas();restore(id);break;
   case'record':openRecord(id);break;
   case'md':outputMD();break;
   case'import':$('#importMD').click();break;
   case'pick':showChoices(examples().tasks,false);break;
   case'accept':acceptChoices();break;
   case'all':selectChoices(true);break;
   case'none':selectChoices(false);break;
   case'files':filesPanel();break;
   case'copy':copyFolder();break;
  }
 });
 dlg.addEventListener('compositionstart',()=>{if(editing){composing=true;clearTimeout(editTimer)}});
 dlg.addEventListener('compositionend',()=>{if(editing){composing=false;formChanged()}});
 dlg.addEventListener('input',e=>{
  if(!editing)return;
  if(e.target.id==='group'){
   dlg.className='c'+e.target.value+' taskEditor';
   $('#panelTitle',dlg).lastChild.textContent=session.isNew?'添加事项':lanes[+e.target.value]+' · 事项详情'
  }
  formChanged(e.target.matches('select,[type=checkbox],[type=date],[type=time]'))
 });
 dlg.addEventListener('focusout',()=>{
  if(editing&&touched&&!composing)saveEditor(false)
 });
 dlg.addEventListener('cancel',e=>{e.preventDefault();if(!composing)dismiss()});
 dlg.addEventListener('keydown',e=>{
  if(!editing||e.key!=='Enter'||e.isComposing||composing||e.keyCode===229||e.target.tagName==='BUTTON')return;
  if(e.metaKey||e.ctrlKey||e.target.id==='title'){e.preventDefault();dismiss();return}
  if(e.target.id==='newsub'){e.preventDefault();appendSub();return}
  if(e.target.closest('.sub')&&e.target.type==='text'){e.preventDefault();saveEditor(false);$('#newsub').focus()}
 });
 const flushField=()=>{if(editing&&touched&&!composing)saveEditor(false)};
 window.addEventListener('blur',flushField);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flushField()});
 window.addEventListener('beforeunload',flushField)
}

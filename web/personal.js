// Presentation settings stay separate from the fixed lane IDs in the Markdown store.
const prefKey='rixu.preferences.v1';
const choices={
 theme:['昼夜变化',{auto:'跟随时间',day:'日光',sunset:'暮色',night:'夜色'}],
 pet:['桌面伙伴',{cat:'橘猫',dog:'小狗',bunny:'白兔',none:'不显示'}],
 cover:['隐私画面',{snow:'飘雪',bubble:'泡泡'}],
 alert:['到期前一天',{regular:'9 点、14 点、17 点',once:'仅上午 9 点',off:'不提醒'}]
};
const prefs={theme:'auto',pet:'cat',cover:'snow',alert:'regular'};
function loadPrefs(){
 try{
  const saved=demoMode?{theme:'day'}:JSON.parse(localStorage.getItem(prefKey)||'{}');
  for(const k in choices)if(Object.hasOwn(choices[k][1],saved[k]))prefs[k]=saved[k];
  if(Array.isArray(saved.lanes)&&saved.lanes.length===3&&new Set(saved.lanes).size===3&&saved.lanes.every(validLane))lanes.splice(0,3,...saved.lanes)
 }catch{}
 applyLight()
}
function storePrefs(){
 if(demoMode)return;
 try{localStorage.setItem(prefKey,JSON.stringify({...prefs,lanes}))}
 catch{toast('无法保存偏好设置，本次修改仅在当前页面生效')}
}
function applyLight(now=new Date()){
 const h=now.getHours();
 const theme=prefs.theme==='auto'?(h<7||h>=19?'night':h>=17?'sunset':'day'):prefs.theme;
 if(document.documentElement.dataset.theme!==theme)document.documentElement.dataset.theme=theme
}
function validLane(name){return typeof name==='string'&&!!name.trim()&&name.length<=12&&!/[\r\n\0]/.test(name)}
function labelColumns(){
 $$('.heading h2').forEach((h,i)=>{
  h.textContent=lanes[i];
  const box=h.closest('section');
  $('.quick-title',box).setAttribute('aria-label','在'+lanes[i]+'添加事项');
  $('.quick-plus',box).setAttribute('aria-label','提交到'+lanes[i])
 });
 strip.setAttribute('aria-label','每日完成量，从上到下为'+lanes.join('、'));
 paintStrip()
}
function renameLane(h,i){
 if(h.hidden)return;
 const field=document.createElement('input');
 field.className='rename';field.maxLength=12;field.value=lanes[i];field.setAttribute('aria-label','修改栏目名称');
 h.hidden=true;h.after(field);field.select();
 let cancel=false;
 field.onkeydown=e=>{
  if(e.isComposing||e.keyCode===229)return;
  if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();cancel=e.key==='Escape';field.blur()}
 };
 field.onblur=()=>{
  const name=field.value.trim();
  field.remove();h.hidden=false;
  if(cancel||name===lanes[i]||!validLane(name))return;
  if(lanes.includes(name)){toast('三个栏目请使用不同的名字');return}
  lanes[i]=name;storePrefs();labelColumns()
 }
}
let keys={};
function settingsPanel(){
 const controls=Object.entries(choices).map(([key,[label,list]])=>
  '<label class="choice">'+label+'<select name="'+key+'">'+Object.entries(list).map(([v,name])=>
  '<option value="'+v+'" '+(prefs[key]===v?'selected':'')+'>'+name+'</option>').join('')+'</select></label>').join('');
 const hints=window.rixu?'<p>全局录入　'+esc(keys.capture||'快捷键被占用，可用窗口菜单')+'　　 隐私模式　'+esc(keys.privacy||'使用右上角图标')+'</p>':'';
 panel(0,'偏好设置',controls+'<div class="hint">'+hints+'<p>双击栏目标题改名。按 ⌘ K 搜索待办和归档。</p><p>直接输入「明天下午三点挑选照片」，点日期旁的 × 可保留原文。识别仅在本机进行。</p></div>',
 '<button class="light" id="previewCover">预览隐私画面</button><button class="action" data-do="close">完成</button>','preferences');
 for(const select of $$('select',dlg))select.onchange=()=>{
  prefs[select.name]=select.value;storePrefs();applyLight();
  if(select.name==='pet')paintPet()
 };
 $('#previewCover').onclick=()=>privacyMode(true)
}
function showSearch(){
 if($('#curtain').open)return;
 if($('#query')){$('#query').select();return}
 if(dlg.open){dismiss();if(dlg.open)return}
 panel(1,'历史搜索','<div class="queryBar">'+ico('Search')+'<input id="query" type="search" autocomplete="off" placeholder="搜索标题、分项、备注" aria-label="搜索标题、分项、备注"></div>'+
 '<div class="scopes"><button data-filter="all">全部</button><button data-filter="open">待办</button><button data-filter="done">已归档</button><span role="status"></span></div><div id="matches"></div>',
 '<span class="hint">↑ ↓ 选择　回车打开</span><button data-do="close" class="light">关闭</button>','searchPanel');
 const input=$('#query'),list=$('#matches');
 let scope='all',current=0;
 const norm=v=>v.normalize('NFKC').toLowerCase();
 function update(){
  const terms=norm(input.value.trim()).split(/\s+/).filter(Boolean);
  let rows=[];
  if(scope!=='done')rows.push(...state.tasks);
  if(scope!=='open')rows.push(...state.archive.slice().reverse());
  const matches=[];
  for(const t of rows){
   const lines=[t.title,...t.subs.map(s=>s.name),t.notes];
   const content=norm(lines.join('\n'));
   if(!terms.every(word=>content.includes(word)))continue;
   const detail=lines.slice(1).find(v=>terms.some(w=>norm(v).includes(w)));
   let snippet='';
   if(detail){
    const pos=Math.max(0,Math.min(...terms.map(w=>norm(detail).indexOf(w)).filter(n=>n>=0))-10);
    snippet='<small>'+(pos?'…':'')+esc(detail.slice(pos,pos+70))+'</small>'
   }
   matches.push(`<button class="result" data-id="${t.id}"><i class="recordMark c${t.lane}"></i><span>${esc(t.title)}${snippet}</span><small>${esc(lanes[t.lane])}<br>${t.finished?'已归档 · '+t.finished.slice(0,10):esc(due(t)||'待办')}</small></button>`)
  }
  list.innerHTML=matches.join('')||'<div class="empty">没有匹配的事项</div>';
  $('.scopes span').textContent=matches.length+' 项';
  for(const b of $$('[data-filter]',dlg))b.setAttribute('aria-pressed',String(b.dataset.filter===scope));
  current=0;list.scrollTop=0;
  list.firstElementChild.classList.add('active')
 }
 input.oninput=update;
 for(const b of $$('[data-filter]',dlg))b.onclick=()=>{scope=b.dataset.filter;update();input.focus()};
 list.onclick=e=>{
  const id=e.target.closest('.result')?.dataset.id;
  if(id){if(lookup(id))openEditor(id);else openRecord(id)}
 };
 input.onkeydown=e=>{
  if(e.isComposing||e.keyCode===229)return;
  const rows=$$('.result',list);
  if(!rows.length)return;
  if(e.key==='Enter'){e.preventDefault();rows[current].click()}
  else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
   e.preventDefault();rows[current].classList.remove('active');
   current=(current+(e.key==='ArrowUp'?-1:1)+rows.length)%rows.length;
   rows[current].classList.add('active');rows[current].scrollIntoView({block:'nearest'})
  }
 };
 update();input.focus()
}
// Catch up at most one missed time slot on wake. Never reorder or scroll a list.
let reminderDay='';
const reminded=new Map();
function checkDue(now=new Date()){
 if(!rev||failed||prefs.alert==='off'||document.hidden||drag||document.querySelector('dialog[open],.writing,.rename'))return;
 const slots=prefs.alert==='once'?[9]:[9,14,17],slot=slots.filter(h=>h<=now.getHours()).at(-1);
 if(slot==null)return;
 const next=new Date(now);next.setDate(now.getDate()+1);
 const dueDate=dateISO(next),key=dueDate+'-'+slot;
 if(reminderDay!==dueDate){reminded.clear();reminderDay=dueDate}
 let n=0;
 const marked=new Set();
 for(const t of state.tasks){
  if(t.due!==dueDate||reminded.get(t.id)===key)continue;
  const card=$('.task[data-id="'+t.id+'"]');
  if(!card||card.matches(':hover,:focus-within'))continue;
  const area=card.closest('.lane').getBoundingClientRect(),rect=card.getBoundingClientRect();
  const marker=rect.bottom<=area.top||rect.top>=area.bottom?$('.counter',card.closest('section')):card;
  reminded.set(t.id,key);
  if(marked.has(marker))continue;
  marked.add(marker);
  const frames=quiet()?[{opacity:1},{opacity:.6},{opacity:1}]:
    [0,-2,2,-2,2,-1,1,0,0].map((x,i)=>({transform:'translateX('+x+'px) rotate('+x*.45+'deg)',filter:'brightness('+(1+.2*Math.sin(i*Math.PI/8))+')'}));
  marker.animate(frames,{duration:950,easing:'ease-in-out',delay:Math.min(n++,5)*120})
 }
}
function initPersonal(){
 $('#find').innerHTML=ico('Search');$('#find').onclick=showSearch;
 $('#preferences').innerHTML=ico('SlidersHorizontal');$('#preferences').onclick=settingsPanel;
 $$('.heading h2').forEach((h,i)=>{
  h.ondblclick=()=>renameLane(h,i);
  h.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)renameLane(h,i)}
 });
 labelColumns();initPrivacy();
 window.rixu?.onKeys(k=>{keys=k;$('#privacy').title='隐私模式 '+(k.privacy||'')});
 if(window.rixu)window.rixu.onItem(receiveCapture);
 window.addEventListener('keydown',e=>{
  if(e.isComposing||e.keyCode===229)return;
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();showSearch()}
  if(!window.rixu&&e.ctrlKey&&e.altKey&&e.code==='KeyP'&&!e.repeat){e.preventDefault();privacyMode(!$('#curtain').open)}
 });
 const refresh=()=>{applyLight();checkDue()};
 setInterval(refresh,15000);setTimeout(refresh,2000);
 document.addEventListener('visibilitychange',refresh)
}

// Keep each input outside the list so sorting and local refreshes preserve focus.
function quickMarkup(name,c){
 const options=priorityLabels.map((label,n)=>`<button type="button" data-level="${n}" aria-pressed="${n===0}">${ico('Flag',16)}${label}${ico('Check',15)}</button>`).join('');
 return `<div class="add" data-lane="${c}">
  <input class="quick-title" type="text" maxlength="160" autocomplete="off" aria-label="在${esc(name)}添加事项" enterkeyhint="send">
  <button type="button" class="quick-plus" tabindex="-1" aria-label="提交到${esc(name)}">${ico('Plus',22,2)}</button>
  <button class="literal" type="button" hidden title="保留原文，取消自动识别" aria-label="取消自动识别">${ico('X',13)}</button>
  <div class="quick-tools">
   <button type="button" data-pick="priority" aria-label="优先级" aria-controls="quick-priority-${c}" aria-expanded="false">${ico('Flag',17)}</button>
   <button type="button" data-pick="date" aria-label="截止日期" aria-controls="quick-date-${c}" aria-expanded="false">${ico('CalendarDays',17)}<span></span></button>
  </div>
  <div class="quick-menu quick-priority" id="quick-priority-${c}" role="group" aria-label="选择优先级" hidden>${options}</div>
  <div class="quick-menu quick-date" id="quick-date-${c}" role="group" aria-label="选择截止日期" hidden>
   <button type="button" data-days="0">今天</button><button type="button" data-days="1">明天</button><button type="button" data-days="mon">下周一</button>
   <label>自定义<input type="date" max="9999-12-31" aria-label="自定义截止日期"></label>
   <button type="button" data-days="">不设日期</button>
  </div>
 </div>`
}
function initQuickAdd(){
 let pointerDown=false;
 document.addEventListener('pointerdown',()=>{pointerDown=true},true);
 for(const type of ['pointerup','pointercancel','dragend'])document.addEventListener(type,()=>{pointerDown=false},true);
 for(const box of $$('.add')){
  const c=+box.dataset.lane,field=$('.quick-title',box),plus=$('.quick-plus',box);
  const flag=$('[data-pick=priority]',box),calendar=$('[data-pick=date]',box),custom=$('[type=date]',box);
  let priority=0,deadline='',ime=false,manualDate=null,manualLevel=null,literal=false,parsed;
  const rawButton=$('.literal',box);
  function preview(){
   parsed=literal?{title:field.value.trim()}:interpret(field.value);
   rawButton.hidden=parsed.title===field.value.trim();
   choose(manualLevel??parsed.priority??0,manualDate??parsed.due??'')
  }
  rawButton.onclick=()=>{literal=true;preview();focusTitle()};
  field.addEventListener('input',()=>{if(!field.value.trim())literal=false;preview()});
  const active=()=>box.classList.contains('writing');
  function menu(which=''){
   for(const b of [flag,calendar]){
    const open=which===b.dataset.pick;
    b.setAttribute('aria-expanded',String(open));
    $('#'+b.getAttribute('aria-controls')).hidden=!open
   }
  }
  function choose(level,date){
   priority=level;deadline=date;
   flag.dataset.level=level;
   flag.title='优先级 · '+priorityLabels[level];
   for(const b of $$('.quick-priority button',box))b.setAttribute('aria-pressed',String(+b.dataset.level===level));
   custom.value=date;
   const time=manualDate===null?parsed?.time:'';
   calendar.title=date?'截止日期 · '+date+' '+(time||''):'截止日期';
   $('span',calendar).textContent=shortWhen(date,time);
   calendar.classList.toggle('chosen',!!date)
  }
  const focusTitle=()=>field.focus({preventScroll:true});
  function submit(again){
   if(!active()||ime)return;
   preview();const title=parsed.title;
   menu();
   if(title){
    const id=newId(),day=shifted(0);
    state.tasks.push({id,lane:c,title,priority,due:deadline,time:manualDate===null?parsed.time||'':'',notes:'',subs:[],created:day,changed:day});
    field.value='';
    save();
    const present=()=>{
     layout(c);
     const el=$('.task[data-id="'+id+'"]');
     if(!el)return;
     const lane=el.closest('.lane');
     if(again&&el.getBoundingClientRect().bottom>lane.getBoundingClientRect().bottom)lane.scrollTop=lane.scrollHeight;
     if(!quiet())el.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'translateY(0)'}],{duration:200,easing:'ease-out'})
    };
    // An outside click may still be completing a checkbox or opening a card.
    if(again)present();else setTimeout(present,0)
   }
   if(title||!again){field.value='';manualLevel=manualDate=null;literal=false;preview()}
   if(again)focusTitle();
   else box.classList.remove('writing')
  }
  choose(0,'');
  field.addEventListener('compositionstart',()=>{ime=true});
  field.addEventListener('compositionend',()=>{
   ime=false;
   if(!document.hasFocus()||!box.contains(document.activeElement))submit(false)
  });
  box.addEventListener('focusin',e=>{
   box.classList.add('writing');
   if(e.target===field)menu()
  });
  box.addEventListener('focusout',e=>{
   if(pointerDown||box.contains(e.relatedTarget))return;
   queueMicrotask(()=>{if(document.hasFocus()&&!box.contains(document.activeElement))submit(false)})
  });
  box.addEventListener('keydown',e=>{
   if(ime||e.isComposing||e.keyCode===229)return;
   if(e.key==='Enter'&&e.target===field){e.preventDefault();submit(true)}
   if(e.key==='Escape'){
    e.preventDefault();
    if($('.quick-menu:not([hidden])',box)){menu();focusTitle()}
    else{submit(false);e.target.blur()}
   }
  });
  box.addEventListener('click',e=>{
   const b=e.target.closest('button');
   if(b===rawButton)return;
   if(!b){if(!e.target.closest('.quick-menu')){menu();focusTitle()}return}
   if(b===plus){if(active())submit(true);else focusTitle();return}
   if(b.dataset.pick){
    const open=b.getAttribute('aria-expanded')==='true';
    menu(open?'':b.dataset.pick);
    if(open)focusTitle();
    return
   }
   if(b.hasAttribute('data-level'))manualLevel=+b.dataset.level;
   if(b.hasAttribute('data-days')){
    const offset=b.dataset.days;
    manualDate=offset===''?'':shifted(offset==='mon'?8-(new Date().getDay()||7):+offset)
   }
   preview();menu();focusTitle()
  });
  custom.addEventListener('change',()=>{
   if(!custom.validity.valid)return;
   manualDate=custom.value;preview();menu();focusTitle()
  });
  document.addEventListener('click',e=>{
   if(e.composedPath().includes(box))return;
   if(!active()&&e.target.closest('section.vacant .lane')?.parentElement===box.parentElement)focusTitle();
   else submit(false)
  });
  function flushDraft(){
   pointerDown=false;
   if(!active())return;
   submit(false);
   if(box.contains(document.activeElement))document.activeElement.blur()
  }
  window.addEventListener('blur',()=>{if(document.activeElement!==custom)flushDraft()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)flushDraft()});
  window.addEventListener('beforeunload',flushDraft)
 }
}

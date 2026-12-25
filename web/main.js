'use strict';
const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>[...p.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
const ico=(s,n=18,w=1.8)=>`<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${icons[s]}</svg>`;
const defaultLanes=['冥想池','进行中','重点跟进'],pad=n=>String(n).padStart(2,'0');
function dateISO(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function shifted(n){let d=new Date();d.setDate(d.getDate()+n);return dateISO(d)}
const span=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/86400000);
const dateText=d=>d.slice(5).replace('-','/');
const lanes=defaultLanes.slice();
const newId=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
let lastMinute='',today=shifted(0),state,noticeTimer,drag=null,editing=null;
function toast(message,undo){
 clearTimeout(noticeTimer);const box=$('#feedback');box.hidden=false;
 box.innerHTML='<span>'+esc(message)+'</span>'+(undo?'<button>'+ico('Undo2',15)+' 撤销</button>':'');
 if(undo)$('button',box).onclick=()=>{box.hidden=true;undo()};
 noticeTimer=setTimeout(()=>{box.hidden=true},undo?9000:3500)
}
const para=[
 ['Start with','one small step.','You can find the rest of the way as you go. For now, just begin.'],
 ['Leave room for','a better idea.','Look again at the question you set aside. You may see it differently today.'],
 ['Give this hour','your attention.','Choose one thing that matters. Let the rest of the day wait a little.'],
 ['Take the time','to do it well.','There is no need to rush the whole journey. Give the next small step your care.'],
 ['Make space for','quiet progress.','An hour of thoughtful work today can make tomorrow a little lighter.'],
 ['Notice how far','you have come.','Take a breath before the next task. Let yourself enjoy the work already done.'],
 ['Follow your','curiosity.','A question you notice today might become the project you begin tomorrow.']
];
function tick(){
 const d=new Date(),now=dateISO(d),key=pad(d.getHours())+'<span>:</span>'+pad(d.getMinutes());
 if($('#clock').innerHTML!==key)$('#clock').innerHTML=key;
 const hm=pad(d.getHours())+':'+pad(d.getMinutes()),same=today===now;
 const crossed=state&&lastMinute&&state.tasks.some(t=>t.due===now&&t.time&&t.time>=lastMinute&&t.time<hm);
 if(same&&$('#today').textContent&&!crossed){lastMinute=hm;return}
 if(drag)return;
 lastMinute=hm;
 const [first,flourish,rest]=para[Math.floor(Date.parse(now)/86400000)%para.length];
 $('#lead').innerHTML=first+' <em>'+flourish+'</em>';$('#after').textContent=rest;
 $('#today').textContent=(d.getMonth()+1)+' 月 '+d.getDate()+' 日　星期'+'日一二三四五六'[d.getDay()];
 today=now;if(state&&!drag)render()
}
const measure=document.createElement('canvas').getContext('2d');
const lookup=id=>state.tasks.find(t=>t.id===id);
const left=t=>t.due?span(t.due,today):Infinity;
const past=t=>left(t)<0||left(t)===0&&t.time&&t.time<lastMinute;
function due(t){
 const n=left(t);return !t.due?'':(n<0?'逾期 '+(-n)+' 天':n===0?(past(t)?'已逾期':'今天'):n===1?'明天':n<=4?n+' 天后':dateText(t.due))+(t.time?' '+t.time:'')
}
const score=t=>t.priority*40+(past(t)?65:left(t)===0?50:left(t)===1?35:left(t)<=4?24:0)+Math.min(16,Math.max(0,span(today,t.changed))*2);
function buildTask(t,c,top,level){
 const el=document.createElement('article');el.className='task'+(top?' large':level?' weight':'')+(past(t)?' late':'');el.dataset.id=t.id;el.draggable=true;
 const done=t.subs.filter(s=>s.done).length,total=t.subs.length;
 const prog=total?'<span class="track"><em style="width:'+100*done/total+'%"></em></span><small>'+done+' / '+total+'</small>':'';
 const age=span(today,t.changed);
 const reason=due(t)||(t.priority===2?'高优先级':top&&age>=7?age+' 天未推进':t.priority?'优先处理':'');
 const tag=reason||(total?done+' / '+total:'');
 const sub=top?'<span class="extra">'+ico(t.due?'Clock3':'Flag',14)+esc(reason)+prog+'</span>'+tacks[c]:tag?'<span class="when">'+esc(tag)+'</span>':'';
 el.innerHTML=`<label class="check" title="完成并归档"><input type="checkbox" aria-label="完成 ${esc(t.title)}"></label><button class="content" aria-label="查看 ${esc(t.title)}" title="单击查看详情，双击完成"><span class="label">${esc(t.title)}</span>${sub}</button><button class="kill" aria-label="删除 ${esc(t.title)}" title="删除事项">${ico('Trash2',13)}</button>`;
 return el
}
function layout(c){
 const lane=$$('.lane')[c],pile=$('.pile',lane);
 const tasks=state.tasks.filter(t=>t.lane===c),now=lane.scrollTop;
 $('.counter',lane.parentNode).textContent=pad(tasks.length);
 const ranked=tasks.slice().sort((a,b)=>score(b)-score(a));
 const top=ranked.find(t=>t.priority===2||left(t)<=0||span(today,t.changed)>=7);
 const medium=ranked.filter(t=>t!==top&&(t.priority>=1||left(t)<=4)).slice(0,2);
 let probe=buildTask({title:'测试',subs:[],id:'sample',changed:today},c,false,false);
 probe.style.visibility='hidden';pile.append(probe);
 const st=getComputedStyle(probe),fontSize=parseFloat(st.fontSize),check=$('.check',probe).offsetWidth;
 measure.font=st.fontWeight+' '+fontSize+'px '+st.fontFamily;
 const width=pile.clientWidth-parseFloat(getComputedStyle(pile).gap);
 const need=t=>Math.ceil(measure.measureText(t.title).width+check+16);
 const can=t=>t&&t!==top&&!medium.includes(t)&&!t.due&&!t.subs.length&&!t.priority;
 const frag=document.createDocumentFragment();
 lane.parentNode.classList.toggle('vacant',!tasks.length);
 for(let k=0;k<tasks.length;k++){
   let a=tasks[k],b=tasks[k+1],row=document.createElement('div');row.className='row';
   const item=buildTask(a,c,a===top,medium.includes(a));
   row.append(item);
   if(can(a)&&can(b)&&need(a)+need(b)<=width){
     item.style.flex='0 0 '+Math.ceil(Math.max(need(a),Math.min(width/2,width-need(b))))+'px';
     row.append(buildTask(b,c,false,false));k++;
   }
   frag.append(row);
 }
 pile.replaceChildren(frag);lane.scrollTop=now;
}
function render(){for(let c=0;c<3;c++)layout(c);paintStrip()}
function commit(){save();render()}
let blockingUntil=0;
function complete(id,el,previous,fromPanel=false){
 const t=lookup(id);if(!t||el?.classList.contains('closing')||(!fromPanel&&performance.now()<blockingUntil)){if(el)$('input',el).checked=false;return}
 
 const oldIndex=state.tasks.indexOf(t),prev=t.subs.map((s,k)=>previous?.subs[k]?.name===s.name?!!previous.subs[k].done:!!s.done);
 const finished={...t,oldIndex,prev,subs:t.subs.map(s=>({...s,done:true})),finished:today+'T'+new Date().toTimeString().slice(0,5)};
 let rect=el?.getBoundingClientRect();
 if(el){el.classList.add('closing');$('input',el).checked=true}
 state.tasks.splice(oldIndex,1);state.archive.push(finished);save();
 blockingUntil=performance.now()+345;
 const points=rect?{x:rect.left+rect.width*.5,y:rect.top+rect.height*.52}:{x:innerWidth/2,y:innerHeight/2};
 if(el&&!quiet())el.animate([{opacity:1},{opacity:1,offset:.42},{opacity:0,transform:'scale(.87)'}],{duration:315,fill:'forwards'});
 const destination=paintStrip(id);celebrate(points,t.lane,destination);
 setTimeout(()=>{layout(t.lane)},quiet()?0:320);
 const n=prev.filter(v=>!v).length;
 toast('已归档「'+t.title+'」'+(n?'，同时完成 '+n+' 个分项':''),()=>restore(id));
}
function restore(id){
 const k=state.archive.findIndex(t=>t.id===id);if(k<0)return;
 const t=state.archive.splice(k,1)[0],idx=t.oldIndex??0;
 t.subs=t.subs.map((s,i)=>({...s,done:t.prev?.[i]??s.done}));delete t.finished;delete t.oldIndex;delete t.prev;
 state.tasks.splice(Math.min(idx,state.tasks.length),0,t);commit();toast('已恢复到'+lanes[t.lane])
}
function removeTask(id){
 const idx=state.tasks.findIndex(t=>t.id===id);if(idx<0)return;
 const t=state.tasks.splice(idx,1)[0];commit();
 toast('已删除「'+t.title+'」',()=>{state.tasks.splice(idx,0,t);commit();toast('已恢复')})
}
function events(){
 const main=$('main');
 main.addEventListener('click',e=>{
  const a=e.target.closest('.task');if(!a||a.classList.contains('closing'))return;
  if(performance.now()<blockingUntil){e.preventDefault();return}
  if(e.target.closest('.kill')){removeTask(a.dataset.id);return}
  if(e.target.closest('.content'))openEditor(a.dataset.id,undefined,e.detail?{card:a,time:e.timeStamp,x:e.clientX,y:e.clientY}:null)
 });
 main.addEventListener('change',e=>{if(e.target.matches('.check input')){let a=e.target.closest('article');complete(a.dataset.id,a)}});
 main.addEventListener('dragstart',e=>{
  const el=e.target.closest('.task');if(!el||el.classList.contains('closing'))return;
  drag=el.dataset.id;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',drag);el.classList.add('dragging');
 });
 function clear(){for(const b of $$('.target,.before,.after'))b.classList.remove('target','before','after')}
 function stop(){drag=null;clear();$('.dragging')?.classList.remove('dragging')}
 main.addEventListener('dragover',e=>{
   const box=e.target.closest('section');if(!drag||!box)return;e.preventDefault();clear();box.classList.add('target');
   const over=e.target.closest('.task');if(over&&over.dataset.id!==drag){const r=over.getBoundingClientRect();over.classList.add(e.clientX>r.left+r.width/2?'after':'before')}
 });
 main.addEventListener('dragend',stop);
 main.addEventListener('drop',e=>{
   const dest=e.target.closest('section'),el=e.target.closest('.task');if(!drag||!dest||el?.dataset.id===drag){stop();return}
   e.preventDefault();let t=lookup(drag);if(!t){stop();return}
   state.tasks.splice(state.tasks.indexOf(t),1);if(t.lane!==+dest.dataset.lane)t.changed=today;t.lane=+dest.dataset.lane;
   let idx=el?state.tasks.findIndex(a=>a.id===el.dataset.id)+(el.classList.contains('after')?1:0):state.tasks.length;
   state.tasks.splice(idx,0,t);stop();commit()
 });
 $('#allDone').onclick=$('#doneTotal').onclick=()=>openArchive();
}
function boot(){
 loadPrefs();tick();freshMarkup();state={tasks:[],archive:[]};initStrip();render();events();initDialogs();initQuickAdd();initFullscreen();initKitten();initPersonal();
 initFiles();
 let pending;
 addEventListener('resize',()=>{cancelAnimationFrame(pending);pending=requestAnimationFrame(()=>{render()})});
 document.fonts.ready.then(render);setInterval(tick,15000);
}
function freshMarkup(){
 $('main').innerHTML=lanes.map((s,c)=>`<section class="c${c}" data-lane="${c}"><div class="heading"><h2 tabindex="0" title="双击改名，或按回车编辑">${esc(s)}</h2><span class="counter"></span></div><div class="lane"><div class="pile"></div></div>${quickMarkup(s,c)}</section>`).join('');
 $('#allDone').innerHTML='查看归档'+ico('ChevronRight',16)
}
function initFullscreen(){
 const b=$('#fullscreen'),doc=document,root=doc.documentElement;
 const active=()=>!!(doc.fullscreenElement||doc.webkitFullscreenElement);
 function sync(){
  const full=active();
  b.innerHTML=ico(full?'Minimize':'Maximize',20,2);
  b.title=full?'退出全屏':'进入全屏';
  b.setAttribute('aria-label',b.title);
  b.setAttribute('aria-pressed',String(full))
 }
 doc.addEventListener('fullscreenchange',sync);
 doc.addEventListener('webkitfullscreenchange',sync);
 b.onclick=async()=>{
  try{
   if(active())await (doc.exitFullscreen||doc.webkitExitFullscreen).call(doc);
   else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);
   sync()
  }catch{
   toast('当前窗口无法全屏，请用浏览器的全屏菜单打开')
  }
 };
 sync()
}

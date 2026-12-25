// Route the floating window through the board's single writer, including when a detail is open.
async function receiveCapture(entry){
 if(failed||!rev||$('#curtain').open)return 'wait';
 if(!lookup(entry.id)&&!state.archive.some(t=>t.id===entry.id)){
  state.tasks.push(entry);save();layout(entry.lane);
  const el=$('.task[data-id="'+entry.id+'"]');
  if(el&&!dlg.open&&!atlas.open){
   const lane=el.closest('.lane');lane.scrollTop=lane.scrollHeight;
   if(!quiet())el.animate([{opacity:.55,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:240})
  }
 }
 const generation=changed;
 if(stored<generation&&!failed)await new Promise(resolve=>{
  const done=()=>{
   if(!failed&&stored<generation)return;
   document.removeEventListener('rixu-write',done);resolve()
  };
  document.addEventListener('rixu-write',done)
 });
 return stored>=generation?'saved':'pending'
}
// On a single display at login the board has no window yet. Use the same revision check.
async function addWhenParked(entry){
 const data=await api();
 if(idsOf(data).includes(entry.id))return;
 await api(JSON.stringify({rev:data.rev,tasks:[...data.tasks,entry],archive:data.archive,removed:[]}))
}
function bootCapture(){
 const bridge=window.rixuCapture;
 loadPrefs();
 document.title='日序 · 快速录入';
 document.body.className='capture';
 document.body.innerHTML=`<div id="captureBox">
  <div class="captureLine"><i class="recordMark c0"></i><input id="captureText" placeholder="要记下什么？" maxlength="160" aria-label="快速录入" autocomplete="off"><button id="sendCapture" aria-label="加入看板">${ico('ArrowRight',20)}</button></div>
  <div class="captureBar"><select id="destination" aria-label="目标栏目"></select><button id="parsed" title="取消识别，保留原文"></button><span id="captureStatus" role="status"></span></div>
 </div>`;
 const input=$('#captureText'),lane=$('#destination'),raw=$('#parsed'),note=$('#captureStatus'),send=$('#sendCapture');
 let literal=false,busy=false,id=newId(),ime=false;
 function read(){return literal?{title:input.value.trim(),priority:0,due:'',time:''}:interpret(input.value)}
 function preview(){
  const result=read();
  $('.recordMark').className='recordMark c'+lane.value;
  raw.hidden=result.title===input.value.trim();
  raw.textContent=[shortWhen(result.due,result.time),result.priority?priorityLabels[result.priority]:''].filter(Boolean).join(' · ')+' ×';
  note.textContent=input.value.trim()?'↵ 录入':'⌘ 1–3 切换栏目　 Esc 取消';
  send.disabled=!input.value.trim()
 }
 function reset(){
  input.value='';lane.value='0';literal=false;id=newId();preview()
 }
 function activate(){
  loadPrefs();
  const old=lane.value;
  lane.replaceChildren(...lanes.map((s,i)=>new Option(s,String(i))));
  lane.value=old||'0';preview();input.focus()
 }
 async function submit(){
  const values=read();
  if(!values.title||busy||ime)return;
  busy=true;send.disabled=input.disabled=lane.disabled=raw.disabled=true;
  note.textContent='正在保存…';
  const day=shifted(0);
  const entry={...values,id,lane:+lane.value,notes:'',subs:[],created:day,changed:day};
  try{
   const result=await bridge.submit(entry);
   if(result==='parked')await addWhenParked(entry);
   if(result==='pending'){
    reset();note.textContent='已留在看板，请在看板重试保存';return
   }
   if(result!=='saved'&&result!=='parked')throw Error('wait');
   reset();bridge.hide()
  }catch{note.textContent='未确认保存，请检查日序后重试'}
  finally{busy=false;input.disabled=lane.disabled=raw.disabled=false;send.disabled=!input.value.trim();input.focus()}
 }
 input.oninput=()=>{if(!input.value)literal=false;preview()};
 input.oncompositionstart=()=>{ime=true};input.oncompositionend=()=>{ime=false;preview()};
 raw.onclick=()=>{literal=true;preview();input.focus()};
 lane.onchange=()=>{preview();input.focus()};
 send.onclick=submit;
 window.addEventListener('keydown',e=>{
  if(e.isComposing||e.keyCode===229||ime||busy)return;
  if(e.key==='Escape'){e.preventDefault();reset();bridge.hide()}
  if(e.key==='Enter'&&e.target===input){e.preventDefault();submit()}
  if(e.metaKey&&/^[123]$/.test(e.key)){e.preventDefault();lane.value=String(+e.key-1);preview();input.focus()}
 });
 bridge.onShow(activate);activate();
 bridge.ready(localStorage.getItem(shieldKey)==='1')
}

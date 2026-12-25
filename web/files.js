// The authoritative copy is the set of UTF-8 Markdown files read via the app bridge or the web server.
let rev='',folder='',baseline=[],changed=0,stored=0,pushing=false,reading=false,failed=false;
const idsOf=data=>[...data.tasks,...data.archive].map(t=>t.id);
function showStatus(message='',conflict=false){
 const problem=$('#syncError'),button=$('#files'),dirty=changed!==stored;
 failed=!!message;
 button.title=message||(dirty?'正在写入 Markdown':rev?'本地文件 · 已保存':'正在读取本地文件');
 button.setAttribute('aria-label','本地文件');
 button.innerHTML=ico(message?'CircleAlert':'FolderOpen',18);
 button.className=message?'failed':dirty?'saving':'';
 problem.hidden=!message;
 $('span',problem).textContent=message;
 $('#tryAgain').hidden=conflict;
 $('#reopen').hidden=!dirty;
 $('#keepCopy').hidden=!dirty;
 $('main').inert=$('footer').inert=button.disabled=!rev||!!message;
 editorStatus()
}
async function api(body){
 if(window.rixuStore){
  const {status,data}=await window.rixuStore.request(body??null,rev);
  if(status!==200)throw Object.assign(new Error(data.error),{code:status});
  return data
 }
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 try{
  const r=await fetch('/api/board',{method:body?'POST':'GET',cache:'no-store',signal:controller.signal,keepalive:!!body&&new Blob([body]).size<60000,
    headers:body?{'Content-Type':'application/json'}:{'X-Board-Rev':rev},body});
  const data=await r.json();
  if(!r.ok)throw Object.assign(new Error(data.error||'无法读写事项文件夹'),{code:r.status});
  return data
 }catch(e){
  if(e.code>=400)throw e;
  throw new Error('请启动本地服务 python3 board.py 后重试。')
 }finally{clearTimeout(timer)}
}
async function readLocal(){
 if(reading||pushing||changed!==stored||drag||dlg.open||atlas.open||document.hidden)return;
 reading=true;
 const generation=changed;
 try{
  const data=await api();
  if(generation!==changed||dlg.open||drag||atlas.open)return;
  if(!data.same){
   const initial=!rev;
   state={tasks:data.tasks,archive:data.archive};
   rev=data.rev;folder=data.folder;baseline=idsOf(state);
   if(!initial){$('#feedback').hidden=true;toast('已读取本地更新')}
   render();
   if(initial&&window.rixu&&!baseline.length)welcome()
  }
  if(failed||$('#files').disabled)showStatus()
 }catch(e){if(generation===changed)showStatus(e.message)}
 finally{reading=false}
}
function save(){changed++;if(!failed)flush();else editorStatus()}
async function flush(){
 if(pushing||!rev||changed===stored)return;
 pushing=true;showStatus();
 try{
  while(changed!==stored){
   const sending=changed,ids=idsOf(state),set=new Set(ids);
   const body=JSON.stringify({...state,rev,removed:baseline.filter(id=>!set.has(id))});
   const result=await api(body);
   rev=result.rev;stored=sending;baseline=ids
  }
  showStatus()
 }catch(e){showStatus('本页改动尚未保存。'+e.message,e.code===409)}
 finally{pushing=false;document.dispatchEvent(new Event('rixu-write'))}
}
function initFiles(){
 $('#files').onclick=filesPanel;
 $('#tryAgain').onclick=()=>changed!==stored?flush():readLocal();
 $('#reopen').onclick=()=>{if(confirm('放弃本页未保存的修改，重新读取磁盘文件？')){stored=changed;location.reload()}};
 $('#keepCopy').onclick=outputMD;
 $('#importMD').onchange=async e=>{
  const f=e.target.files?.[0];if(!f)return;e.target.value='';
  try{
   if(f.size>16000000)throw new Error('文件过大，请分批导入。');
   const list=readExport(await f.text());
   if(dlg.open)showChoices(list,true)
  }catch(err){const note=$('#importError');if(note)note.textContent=err.message}
 };
 addEventListener('beforeunload',e=>{if(changed!==stored||touched){e.preventDefault();e.returnValue=''}});
 addEventListener('focus',readLocal);
 document.addEventListener('visibilitychange',readLocal);
 setInterval(readLocal,30000);
 showStatus();readLocal()
}
function filesPanel(){
 editing=null;
 panel(1,'本地文件',
 '<div class="storageIntro"><strong>每条事项保存为一个 Markdown 文件</strong><p>已完成事项和分项也会保留。删除的事项会移到「回收站」。</p></div>'+
 '<button data-do="copy" class="path" title="'+(window.rixu?'在访达中显示数据文件夹':'复制文件夹路径')+'">'+ico('FolderOpen',19)+'<span>'+esc(window.rixu?'本机数据 · 事项、备份和回收站':folder)+'</span><b>'+(window.rixu?'打开':'复制')+'</b></button>'+
 '<div class="fileChoices"><button data-do="import">'+ico('ArrowDownToLine')+'导入看板 Markdown'+ico('ChevronRight',16)+'</button>'+
 '<button data-do="pick">'+ico('ListChecks')+'挑选示例事项'+ico('ChevronRight',16)+'</button></div>'+
 '<div id="importError" role="alert"></div><p class="hint">可导入日序导出的汇总文件。导入前会列出明细供你选择。</p>',
 '<button data-do="md" class="light">'+ico('FileDown',16)+' 导出全部 Markdown</button><button class="action" data-do="close">完成</button>','filesBox')
}
async function copyFolder(){
 if(window.rixu){window.rixu.openData();return}
 try{await navigator.clipboard.writeText(folder);if($('.path b'))$('.path b').textContent='已复制'}
 catch{const range=document.createRange();range.selectNodeContents($('.path span'));getSelection().removeAllRanges();getSelection().addRange(range)}
}
function item(title,lane,sub=[]){
 return {id:newId(),title,lane,changed:today,created:today,priority:0,time:'',due:'',notes:'',subs:sub.map(name=>({name,done:false}))}
}
function readExport(text){
 const rows=text.replace(/^\ufeff/,'').replace(/\r\n?/g,'\n').split('\n');
 const fail=()=>{throw new Error('请使用日序看板「导出全部 Markdown」生成的原文件。')};
 if(!/^# 日序 · \d{4}-\d\d-\d\d$/.test(rows[0]))fail();
 const plain=s=>s.replaceAll('&lt;','<').replaceAll('&gt;','>');
 const result=[];
 let current,notes=false;
 const headings=rows.filter(line=>line.startsWith('## ')).slice(0,3).map(line=>line.slice(3).replace(/（\d+）$/,''));
 for(const ln of rows.slice(1)){
  if(ln===''||ln.startsWith('## '))continue;
  let m;
  if(m=ln.match(/^- \[([ x])\] (.+)$/)){
   current=item(plain(m[2]),-1);
   if(m[1]==='x')current.finished='';
   result.push(current);notes=false
  }else if(!current)fail();
  else if(m=ln.trimEnd().match(/^  - (.{1,40}?) · (普通|重要|紧急) · 创建 (\d{4}-\d\d-\d\d)(?: · 截止 (\d{4}-\d\d-\d\d)(?: (\d\d:\d\d))?)?(?: · 完成 (\d{4}-\d\d-\d\d) (\d\d:\d\d))?$/)){
   if(current.lane!==-1)fail();
   Object.assign(current,{lane:(headings.length===3?headings:defaultLanes).indexOf(m[1]),priority:priorityLabels.indexOf(m[2]),changed:m[3],created:m[3],due:m[4]||'',time:m[5]||''});
   if(m[6]){if(!('finished' in current))fail();current.finished=m[6]+'T'+m[7]}
  }else if(ln.startsWith('  - 备注　')){current.notes=plain(ln.slice(7));notes=true}
  else if(m=ln.match(/^  - \[([ x])\] (.+)$/)){current.subs.push({name:plain(m[2]),done:m[1]==='x'});notes=false}
  else if(notes&&ln.startsWith('    '))current.notes+='\n'+plain(ln.slice(4));
  else fail()
 }
 if(!result.length)throw new Error('没有可导入的事项。');
 for(const row of result){
  if(row.lane<0||row.finished===''||!row.title.trim())fail();
  for(const d of [row.created,row.due,row.finished?.slice(0,10)].filter(Boolean)){
   if(!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d)fail()
  }
  for(const h of [row.time,row.finished?.slice(11)].filter(Boolean))if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(h))fail();
  if(row.finished){row.prev=row.subs.map(()=>false);row.oldIndex=state.tasks.length;if(row.subs.some(s=>!s.done))fail()}
 }
 return result
}
let candidates=[];
function showChoices(list,imported){
 candidates=list;editing=null;
 const existing=new Set([...state.tasks,...state.archive].map(t=>t.title+'|'+(t.finished||'')));
 const rows=list.map((t,i)=>{
  const duplicate=existing.has(t.title+'|'+(t.finished||''));
  
  const hint=[t.finished?'已完成 · '+t.finished.slice(0,10):lanes[t.lane],duplicate?'已有同名事项':'',t.subs.length?t.subs.length+' 个分项':''].filter(Boolean).join('　');
  return '<label class="option"><input type="checkbox" value="'+i+'" '+(!duplicate?'checked':'')+'><span>'+esc(t.title)+'<small>'+esc(hint)+'</small></span></label>'
 }).join('');
 panel(1,imported?'选择要导入的事项':'挑选示例事项',
 '<p class="hint">'+(imported?'同名事项默认不勾选，可手动选回。导入会新建文件。':'这些是虚构的示例。选中的事项会写入本地文件夹，演示归档不会导入。')+'</p>'+rows,
 '<button class="light" data-do="all">全选</button><button class="light" data-do="none">取消全选</button><button class="action" data-do="accept">加入看板</button>','filesBox');
 $$('.option input',dlg).forEach(b=>b.onchange=countChoices);countChoices()
}
function countChoices(){
 const n=$$('.option input:checked',dlg).length,b=$('[data-do="accept"]',dlg);
 b.disabled=!n;b.textContent='加入看板 · '+n
}
function selectChoices(value){$$('.option input',dlg).forEach(b=>b.checked=value);countChoices()}
function acceptChoices(){
 const rows=$$('.option input:checked',dlg).map(b=>candidates[+b.value]);
 if(!rows.length)return;
 state.tasks.push(...rows.filter(t=>!t.finished));state.archive.push(...rows.filter(t=>t.finished).reverse());
 state.archive.sort((a,b)=>a.finished.localeCompare(b.finished));
 candidates=[];closePanel();commit();toast('已加入 '+rows.length+' 项')
}

function welcome(){
 if(dlg.open||atlas.open||$('#curtain').open||state.tasks.length||state.archive.length)return;
 try{if(localStorage.getItem('rixu.welcome'))return}catch{}
 panel(0,'欢迎使用日序',
  '<div class="greeting"><img src="icon.svg" alt=""><h3>先记下一件小事。</h3>'+
  '<p>点击任意栏底的 ＋，试试输入「明天下午三点去看展」，按回车保存。</p>'+
  '<p>每条事项都会保存在这台 Mac 上，随时可以从右上角的文件夹里找到原文。</p></div>',
  '<button data-do="pick" class="light">挑几条示例</button><button data-do="close" class="action" autofocus>从空白开始</button>','welcome');
 try{localStorage.setItem('rixu.welcome','1')}catch{}
}

'use strict'
// A single writer in the Electron main process. The renderer cannot specify paths.
// Each document uses the same UTF-8 front matter and checklist as the web edition.
const fs=require('node:fs')
const path=require('node:path')
const {createHash,randomUUID}=require('node:crypto')
const {isDeepStrictEqual:equal,TextDecoder}=require('node:util')
const utf8=new TextDecoder('utf-8',{fatal:true})
const lanes=['冥想池','进行中','重点跟进'],flags=['普通','重要','紧急']
const names={id:'编号',lane:'栏目',priority:'优先级',created:'创建日期',changed:'更新日期',due:'截止日期',time:'截止时间',rank:'顺序',finished:'完成时间',oldIndex:'原顺序',prev:'完成前分项'}
const byName=new Map(Object.entries(names).map(([key,label])=>[label,key]))
const allowed=new Set([...Object.keys(names),'title','notes','subs'])
const line=s=>typeof s==='string'&&s.trim()&&!/[\n\r\0]/.test(s)
const index=n=>Number.isSafeInteger(n)&&n>=0
const date=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&s.slice(0,4)!=='0000'&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
const time=s=>typeof s==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s)
function check(ok,message='请检查事项内容',code=422){
  if(!ok)throw Object.assign(new Error(message),{status:code})
}
function validate(t){
  check(Object.keys(t).every(k=>allowed.has(k)))
  check(typeof t.id==='string'&&/^[A-Za-z0-9_-]{8,64}$/.test(t.id),'编号无效')
  check(line(t.title)&&typeof t.notes==='string'&&!t.notes.includes('\r'),'标题或备注格式有误')
  check([0,1,2].includes(t.lane)&&[0,1,2].includes(t.priority)&&index(t.rank))
  check(Array.isArray(t.subs)&&t.subs.every(s=>s&&line(s.name)&&typeof s.done==='boolean'&&Object.keys(s).length===2),'分项格式有误')
  check(date(t.created)&&date(t.changed)&&(t.due===''||date(t.due)),'日期格式有误')
  check(t.time===''||(t.due&&time(t.time)),'时间格式有误')
  if(Object.hasOwn(t,'finished')){
    check(typeof t.finished==='string'&&t.finished[10]==='T'&&date(t.finished.slice(0,10))&&time(t.finished.slice(11)))
    check(t.subs.every(s=>s.done)&&index(t.oldIndex)&&Array.isArray(t.prev)&&t.prev.every(v=>typeof v==='boolean'))
  }else check(!('oldIndex' in t)&&!('prev' in t))
}
function encode(t){
  validate(t)
  const data={...t,lane:lanes[t.lane],priority:flags[t.priority]}
  const header=Object.keys(names).filter(k=>k in data).map(k=>names[k]+': '+JSON.stringify(data[k])).join('\n')
  const rows=t.subs.map(s=>'- ['+(s.done?'x':' ')+'] '+s.name).join('\n')
  return Buffer.from(['---',header,'---','','# '+t.title,'','## 分项','',rows,'','## 备注','',t.notes,''].join('\n'))
}
function splitAt(s,sep){
  const pos=s.indexOf(sep)
  check(pos>=0)
  return [s.slice(0,pos),s.slice(pos+sep.length)]
}
function decode(raw){
  const source=utf8.decode(raw).replace(/\r\n?/g,'\n')
  check(source.startsWith('---\n'))
  const [meta,body]=splitAt(source.slice(4),'\n---\n')
  const t={}
  for(const row of meta.split('\n')){
    if(!row.trim())continue
    const [label,value]=splitAt(row,':')
    const k=byName.get(label.trim()),v=value.trim()
    check(k&&!(k in t))
    t[k]=v.startsWith('"')||['rank','oldIndex','prev'].includes(k)?JSON.parse(v):v
  }
  t.lane=lanes.indexOf(t.lane)
  t.priority=flags.indexOf(t.priority)
  const [heading,section]=splitAt(body,'\n## 分项\n')
  const [items,notes]=splitAt(section,'\n## 备注\n')
  check(heading.trim().startsWith('# '))
  t.title=heading.trim().slice(2)
  t.notes=notes.replace(/^\n/,'').replace(/\n$/,'')
  t.subs=items.split('\n').filter(row=>row.trim()).map(row=>{
    const match=/^[-*] \[([xX ])\] (.+)$/.exec(row)
    check(match)
    return {name:match[2],done:match[1]!==' '}
  })
  validate(t)
  return t
}
function directory(dir){
  if(!fs.lstatSync(dir,{throwIfNoEntry:false}))fs.mkdirSync(dir,{recursive:true,mode:0o700})
  check(fs.lstatSync(dir).isDirectory(),'请使用独立的本地文件夹存放日序数据')
}
function current(file){
  const stat=fs.lstatSync(file,{throwIfNoEntry:false})
  if(!stat)return null
  check(stat.isFile(),'事项必须是普通文件')
  return fs.readFileSync(file)
}
function atomic(file,raw){
  const tmp=path.join(path.dirname(file),'.writing-'+randomUUID())
  const fd=fs.openSync(tmp,'wx',0o600)
  try{
    try{fs.writeFileSync(fd,raw);fs.fsyncSync(fd)}finally{fs.closeSync(fd)}
    fs.renameSync(tmp,file)
  }finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp)}
}
function snapshot(backup,entries){
  if(!entries.size)return
  const now=new Date()
  const key=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-')
  const dest=path.join(backup,key)
  if(fs.lstatSync(dest,{throwIfNoEntry:false})){directory(dest);return}
  const tmp=fs.mkdtempSync(path.join(backup,'.snapshot-'))
  for(const {file,raw} of entries.values()){
    fs.writeFileSync(path.join(tmp,path.basename(file)),raw,{flag:'wx',mode:0o600})
  }
  fs.renameSync(tmp,dest)
}
function readAll(folder){
  const entries=new Map(),hash=createHash('sha256')
  for(const name of fs.readdirSync(folder).sort()){
    if(!name.endsWith('.md')||name.startsWith('.'))continue
    const file=path.join(folder,name),raw=current(file)
    let task
    try{
      task=decode(raw)
      check(!entries.has(task.id))
    }catch{check(false,'请检查「'+name+'」的格式或编号，原文件未覆盖。')}
    entries.set(task.id,{file,raw,task})
    hash.update(name+'\0').update(createHash('sha256').update(raw).digest())
  }
  const data={tasks:[],archive:[],folder,rev:hash.digest('hex')}
  for(const {task} of [...entries.values()].sort((a,b)=>a.task.rank-b.task.rank)){
    const {rank,...row}=task
    data[task.finished?'archive':'tasks'].push(row)
  }
  return {data,entries}
}
const conflict='本地文件已在别处更新。请先导出当前页，再重新读取。'
function writeAll(body,entries,folder,trash,backup){
  const changes=[],seen=new Set()
  for(const group of ['tasks','archive']){
    check(Array.isArray(body[group]))
    body[group].forEach((item,rank)=>{
      const task={...item,rank}
      validate(task)
      check(!seen.has(task.id)&&!!task.finished===(group==='archive'))
      seen.add(task.id)
      const old=entries.get(task.id)
      if(old&&equal(task,old.task))return
      const stem=Array.from(task.title.replace(/[/\\:*?"<>|\x00-\x1f]/g,'·')).slice(0,32).join('').replace(/^[. ]+|[. ]+$/g,'')||'事项'
      const file=old?.file||path.join(folder,stem+' · '+task.id+'.md')
      const after=encode(task)
      check(equal(decode(after),task),'请检查标题和分项格式')
      changes.push({file,before:old?.raw??null,after})
    })
  }
  const removed=[...entries.keys()].filter(id=>!seen.has(id))
  check(Array.isArray(body.removed)&&equal(body.removed.slice().sort(),removed.sort()),'删除列表与磁盘不一致')
  for(const id of removed){
    const {file,raw}=entries.get(id)
    changes.push({file,before:raw,move:path.join(trash,Date.now()+'-'+randomUUID()+'.md')})
  }
  if(!changes.length)return
  snapshot(backup,entries)
  const applied=[]
  try{
    for(const change of changes){
      const {file,before,move,after}=change
      check(equal(current(file),before),conflict,409)
      if(move)fs.renameSync(file,move)
      else atomic(file,after)
      applied.push(change)
    }
  }catch(e){
    for(const {file,before,move} of applied.reverse()){
      if(move)fs.renameSync(move,file)
      else if(before)atomic(file,before)
      else fs.unlinkSync(file)
    }
    throw e
  }
}
function createStore(root){
  const [folder,trash,backup]=['事项','回收站','备份'].map(key=>path.join(root,key))
  function setup(){for(const dir of [root,folder,trash,backup])directory(dir)}
  function request(body,rev){
    try{
      setup()
      const {data,entries}=readAll(folder)
      if(body==null)return {status:200,data:rev===data.rev?{same:true}:data}
      check(typeof body==='string'&&Buffer.byteLength(body)<32000000,'本次写入超出大小限制')
      const next=JSON.parse(body)
      check(next.rev===data.rev,conflict,409)
      writeAll(next,entries,folder,trash,backup)
      return {status:200,data:{rev:readAll(folder).data.rev}}
    }catch(error){
      const message=error.status?error.message:'无法读写本机数据。请检查磁盘空间和文件夹权限。'
      return {status:error.status||422,data:{error:message}}
    }
  }
  return {request,setup,folder,root}
}
module.exports={createStore,encode,decode}

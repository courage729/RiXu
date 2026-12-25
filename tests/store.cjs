'use strict'
const {createStore,decode}=require('../desktop/store.cjs')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const assert=require('node:assert/strict')
const root=fs.mkdtempSync(path.join(os.tmpdir(),'rixu-board-'))
try{
  const {request,folder}=createStore(root)
  const read=()=>{
    const result=request()
    assert.equal(result.status,200,result.data.error)
    return result.data
  }
  const post=(data,code=200)=>{
    const result=request(JSON.stringify({removed:[],...data}))
    assert.equal(result.status,code,result.data.error)
  }
  const task={id:'example-001',title:'小展览 / 选画框',lane:1,priority:1,notes:'第一行\n## 备注\n第二行',
    created:'2025-05-01',changed:'2025-05-02',due:'2025-05-03',time:'15:30',subs:[{name:'打印小样',done:false}]}
  const empty=read()
  assert.deepEqual(empty.tasks,[])
  assert.deepEqual(request(null,empty.rev).data,{same:true})
  post({...empty,tasks:[task]})
  assert.deepEqual(read().tasks,[task])
  const file=path.join(folder,fs.readdirSync(folder)[0])
  assert.match(fs.readFileSync(file,'utf8'),/- \[ \] 打印小样/)
  post(empty,409)
  const record=read()
  post({...record,tasks:[{...task,due:'2025-02-29'}]},422)
  post({...record,tasks:[]},422)
  const archived={...task,finished:'2025-05-02T09:10',prev:[false],oldIndex:0}
  post({...record,tasks:[],archive:[archived]},422)
  archived.subs=[{name:'打印小样',done:true}]
  post({...record,tasks:[],archive:[archived]})
  assert.deepEqual(read().archive,[archived])
  const backups=path.join(root,'备份')
  const snapshot=path.join(backups,fs.readdirSync(backups)[0],path.basename(file))
  assert.deepEqual(decode(fs.readFileSync(snapshot)),{...task,rank:0})
  post({...read(),tasks:[task],archive:[]})
  assert.deepEqual(read().tasks,[task])
  const prior=read()
  fs.appendFileSync(file,'补充记录\n')
  post({...prior,tasks:[],removed:[task.id]},409)
  assert.ok(read().tasks[0].notes.endsWith('补充记录'))
  post({...read(),tasks:[],removed:[task.id]})
  assert.equal(read().tasks.length,0)
  assert.equal(fs.readdirSync(path.join(root,'回收站')).length,1)
  fs.writeFileSync(file,'# 意外放入的文档\n')
  assert.equal(request().status,422)
  assert.equal(fs.readFileSync(file,'utf8'),'# 意外放入的文档\n')
  console.log('PASS desktop Markdown, conflicts, validation, snapshots, archive, restore and trash')
}finally{fs.rmSync(root,{recursive:true,force:true})}

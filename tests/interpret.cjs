'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const read=name=>fs.readFileSync(path.join(__dirname,'..','web',name),'utf8')
const context=vm.createContext({})
const helpers=read('main.js').split('const measure=')[0]
vm.runInContext(helpers+'\n'+read('interpret.js')+'\n'+read('examples.js'),context)
const now=new Date(2027,4,22,9,41)
for(const [query,title,due,time='',priority=0] of [
 ['明天下午三点挑选照片','挑选照片','2027-05-23','15:00'],
 ['下周一中午十二点去看展','去看展','2027-05-24','12:00'],
 ['紧急：下周五 14:30 确认布展时间','确认布展时间','2027-05-28','14:30',2],
 ['3天后骑行','骑行','2027-05-25'],
 ['重要 明早八点半出发','出发','2027-05-23','08:30',1],
 ['1月1号迎接新年','迎接新年','2028-01-01'],
 ['装订手记 2027-10-19 12:35','装订手记','2027-10-19','12:35']
]){
 const parsed=context.interpret(query,now)
 assert.deepEqual({...parsed},{title,due,time,priority},query)
}
for(const title of ['明天下午三点','2027-02-29 试映','今天 26:30 放映','为摄影展选出十二张照片']){
 assert.deepEqual({...context.interpret(title,now)},{title,due:'',time:'',priority:0})
}
const {tasks,archive}=context.examples()
assert.equal(tasks.length,15)
assert.equal(archive.length,48)
assert.equal(new Set([...tasks,...archive].map(t=>t.title)).size,63)
assert.ok(archive.every(t=>t.finished&&t.subs.every(s=>s.done)))
console.log('PASS date interpretation and fictional fixtures')

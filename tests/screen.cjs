const {strict:assert}=require('node:assert')
const fs=require('node:fs')
const vm=require('node:vm')
const {EventEmitter}=require('node:events')
const {target,initial,covers}=require('../desktop/screen.cjs')
const ext={bounds:{x:0,y:0,width:1920,height:1080},workArea:{x:0,y:30,width:1920,height:960},id:3,internal:false}
const laptop={bounds:{x:-1440,y:0,width:1440,height:900},workArea:{x:-1440,y:33,width:1440,height:867},id:1,internal:true}
assert(!target([ext]))
assert(!target([laptop]))
assert(!target([ext,{...laptop,bounds:ext.bounds}]))
assert(!target([ext,{...laptop,internal:false}]))
assert.equal(target([ext,laptop]),laptop)
assert.equal(target([laptop,ext]),laptop)
for (const [x,y] of [[-1440,0],[1920,0],[0,1080],[20,-900],[0,0]]){
 const d={...laptop,bounds:{...laptop.bounds,x,y},workArea:{...laptop.workArea,x,y:y+33}}
 const other={...ext,bounds:{...ext.bounds,x:x===0?-1920:0}}
 assert.equal(target([other,d]),d)
 const r=initial(d)
 assert(r.x>=x && r.y>=y && r.x+r.width<=x+1440 && r.y+r.height<=y+900)
}
console.log('PASS single, external-only, mirrored, primary swapped, left, right, above and below')
class Events extends EventEmitter{}
let displays=[laptop],win=null,created=0,cb
const screen=Object.assign(new Events(),{getAllDisplays:()=>displays,getPrimaryDisplay:()=>displays[0],getDisplayMatching:r=>r.x<0?laptop:ext})
const ipcMain=new Events();ipcMain.handle=ipcMain.on
const app=Object.assign(new Events(),{requestSingleInstanceLock:()=>true,setName:()=>{},whenReady:()=>({then:func=>{cb=func}}),isReady:()=>true,getPath:()=>'/tmp',getVersion:()=>'',quit:()=>{}})
const testURL=require('node:url').pathToFileURL(require('node:path').join(__dirname,'..','web','index.html')).href
class BrowserWindow extends Events{
 constructor(r){
  super()
  this.webContents=Object.assign(new Events(),{setWindowOpenHandler:()=>{},send:()=>{},mainFrame:{url:testURL}})
  this.placement=r;this.visible=false;this.full=false;this.simple=false;win=this;created++
 }
 isDestroyed(){return false}
 show(){this.visible=true}
 showInactive(){this.show()}
 moveTop(){}
 setVisibleOnAllWorkspaces(v){this.all=v}
 setAlwaysOnTop(v){this.pinned=v}
 hide(){this.visible=false}
 focus(){}
 isMinimized(){return false}
 isVisible(){return this.visible}
 setBounds(r){this.placement=r}
 getBounds(){return this.full?laptop.bounds:this.placement}
 setSimpleFullScreen(v){this.simple=v}
 isSimpleFullScreen(){return this.simple}
 setFullScreen(v){this.full=v; this.emit(v?'enter-full-screen':'leave-full-screen')}
 isFullScreen(){return this.full}
 async loadURL(){ipcMain.emit('rendered',{sender:this.webContents,senderFrame:this.webContents.mainFrame})}
}
const electron={globalShortcut:{register:()=>true},app,BrowserWindow,screen,ipcMain,powerMonitor:new Events(),session:{defaultSession:{setPermissionRequestHandler(){},setPermissionCheckHandler(){},webRequest:{onBeforeRequest(){}}}},Menu:{setApplicationMenu(){},buildFromTemplate(){}}}
const test=vm.createContext({
 __dirname:__dirname+'/../desktop',process:{env:{},argv:['app','--login'],versions:{chrome:'test'}},
 require:n=>n==='electron'?electron:n==='./store.cjs'?{createStore:()=>({})}:n==='node:fs'?{existsSync:()=>false,appendFileSync(){}}:n==='./screen.cjs'?require('../desktop/screen.cjs'):require(n),
 setTimeout:(fn,ms)=>setTimeout(fn,ms/50),clearTimeout
})
vm.runInContext(fs.readFileSync(__dirname+'/../desktop/main.cjs','utf-8'),test)
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
;(async()=>{
 cb()
 await wait(44)
 assert.equal(created,0)
 displays=[ext,laptop];screen.emit('display-added')
 await wait(70)
 assert.equal(created,1)
 assert(win.visible&&win.simple&&win.placement.x<0&&win.pinned&&win.all)
 app.emit('second-instance')
 await wait(30)
 assert.equal(created,1)
 displays=[laptop];screen.emit('display-removed')
 await wait(60)
 assert(!win.visible&&!win.simple)
 displays=[ext,laptop];screen.emit('display-added')
 await wait(60)
 assert(win.visible&&win.simple&&created===1)
 const own={sender:win.webContents,senderFrame:win.webContents.mainFrame}
 ipcMain.emit('toggle-full',own)
 assert(!win.simple&&!win.pinned&&!win.all)
 ipcMain.emit('toggle-full',own)
 assert(win.simple)
 console.log('PASS simulated login, dock reopen, unplug, reconnect, full-screen button')
})().catch(err=>{console.error(err);process.exitCode=1})

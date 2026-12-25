'use strict'
const {app,BrowserWindow,Menu,screen,powerMonitor,ipcMain,session}=require('electron')
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {createStore}=require('./store.cjs')
const {target,initial,covers}=require('./screen.cjs')
app.setName('RiXu')
const web=pathToFileURL(path.join(__dirname,'..','web')+path.sep).href
const url=web+'index.html'
const logPath=path.join(app.getPath('userData'),'rixu.log')
const store=createStore(path.join(app.getPath('userData'),'Board'))
const login=process.argv.includes('--login')||!!(process.platform==='darwin'&&app.isPackaged&&app.getLoginItemSettings().wasOpenedAtLogin)
function log(...args){
  if(process.env.RIXU_DEBUG!=='1')return
  try {
    if(fs.existsSync(logPath)&&fs.statSync(logPath).size>131072)fs.renameSync(logPath,logPath+'.1')
    fs.appendFileSync(logPath,new Date().toISOString()+' '+args.map(a=>typeof a==='string'?a:JSON.stringify(a)).join(' ')+'\n',{mode:0o600})
  } catch {}
}
let pageVisible=false,win=null, quit=false, parked=true, autoFull=true, first=true, monoAllowed=!login
let timer,loading=false,transition=false, screenKey='', pageReady=false
const displays=()=>screen.getAllDisplays()
const current=()=>target(displays()) || (monoAllowed?screen.getPrimaryDisplay():null)
const exists=()=>win&&!win.isDestroyed()
const full=()=>!!exists()&&(win.isFullScreen()||win.isSimpleFullScreen())
function schedule(ms=800) {
  clearTimeout(timer)
  if(!quit)timer=setTimeout(reconcile,ms)
}
function sync(){
  if(!exists()||!pageReady)return
  win.webContents.send('state',full())
}
function audit(){
  if(!exists()||parked)return
  const d=target(displays()),r=win.getBounds()
  log('window',{bounds:r,inScreen:!!d&&screen.getDisplayMatching(r).id===d.id,full:full(),covers:!!d&&covers(r,d.bounds),visible:win.isVisible(),minimized:win.isMinimized(),appHidden:app.isHidden?.(),pinned:win.isAlwaysOnTop?.(),allSpaces:win.isVisibleOnAllWorkspaces?.()})
  sync()
}
function keepOnDisplay(on){
  const pin=!!(on&&target(displays()))
  win.setVisibleOnAllWorkspaces(pin,{visibleOnFullScreen:pin})
  win.setAlwaysOnTop(pin,'floating')
}
function simple(on){
  win.setSimpleFullScreen(on)
  keepOnDisplay(on)
  sync()
  setTimeout(audit,700)
}
function toggle(){
  if(!exists()||transition||parked)return
  autoFull=!full()
  if(win.isFullScreen()&&!win.isSimpleFullScreen())win.setFullScreen(false)
  else simple(autoFull)
}
function park(){
  screenKey=''
  if(!parked||first)log('waiting for extended desktop')
  parked=true
  autoFull=true
  transition=false
  if(!exists())return
  keepOnDisplay(false)
  if(win.isSimpleFullScreen())win.setSimpleFullScreen(false)
  if(win.isFullScreen())win.setFullScreen(false)
  win.hide()
}
function present(){
  if(!exists()||!pageReady||quit)return
  const display=current()
  if(!display){park();return}
  const dual=!!target(displays())
  const key=JSON.stringify([display.id,display.bounds,dual])
  if(!parked && key===screenKey)return
  if(full()){
    transition=true
    if(win.isSimpleFullScreen())win.setSimpleFullScreen(false)
    else win.setFullScreen(false)
    schedule(1150)
    return
  }
  transition=false
  screenKey=key
  parked=false
  win.setBounds(initial(display),false)
  if(dual&&autoFull)win.showInactive()
  else win.show()
  if(dual&&autoFull){
    simple(true)
    // Once the login desktop settles, correct an occluded initial placement once.
    setTimeout(()=>{
      if(!exists()||quit||parked||screenKey!==key||!target(displays())||!full())return
      audit()
      if(!pageVisible&&!app.isHidden?.()&&!win.isMinimized()){
        win.showInactive()
        win.moveTop()
        setTimeout(audit,1200)
      }
    },2400)
  }
  else {sync();setTimeout(audit,800)}
}
function create(display){
  win=new BrowserWindow({
    ...initial(display),show:false,acceptFirstMouse:true,title:'日序',backgroundColor:'#fffaeb',fullscreenable:true,
    webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,
      nodeIntegration:false,webSecurity:true,devTools:false,webviewTag:false,spellcheck:false}
  })
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  win.webContents.on('will-navigate',(e,to)=>{if(to!==url)e.preventDefault()})
  win.webContents.on('will-redirect',e=>e.preventDefault())
  win.webContents.on('render-process-gone',(_,info)=>{
    log('renderer ended',info.reason)
    if(!quit){loading=false;pageReady=false;parked=true;schedule(1600)}
  })
  win.on('enter-full-screen',()=>{
    transition=false
    if(parked){win.setFullScreen(false);win.hide();return}
    sync()
    setTimeout(audit,500)
  })
  win.on('leave-full-screen',()=>{
    if(!transition&&!parked&&target(displays()))autoFull=false
    transition=false
    sync()
    if(parked)win.hide()
  })
  for (const kind of ['show','hide','minimize','restore','blur','focus'])win.on(kind,()=>log(kind))
  win.on('closed',()=>{win=null;app.quit()})
  win.on('focus',()=>setTimeout(sync,100))
}
async function reconcile(){
  clearTimeout(timer)
  if(quit)return
  const d=current()
  if(!d){park();first=false;return}
  first=false
  if(pageReady&&exists()){present();return}
  if(loading)return
  const fresh=d
  log('ready',fresh.bounds,{internal:fresh.internal})
  if(!exists())create(fresh)
  loading=true
  try{await win.loadURL(url)}
  catch{
    if(!quit)require('electron').dialog.showErrorBox('无法加载日序','请检查应用是否完整，再重新打开。')
    app.quit()
  }
  finally{loading=false}
}
function owned(e){return exists()&&e.sender===win.webContents&&e.senderFrame===win.webContents.mainFrame&&e.senderFrame?.url===url}
ipcMain.on('toggle-full',e=>{if(owned(e))toggle()})
ipcMain.on('rendered',e=>{if(owned(e)){pageReady=true;win.webContents.send('hotkeys',hotkeys);present();sync()}})
ipcMain.on('layout',(e,v)=>{
  if(!owned(e)||!v||typeof v!=='object')return
  pageVisible=v.visible===true
  const numbers=[v.left,v.top,v.w,v.h,v.viewport?.[0],v.viewport?.[1],v.scale]
  if(numbers.every(Number.isFinite))log('page',numbers,{visible:v.visible===true,loaded:v.loaded===true})
})
function reopen(){
  if(quit||!app.isReady())return
  if(parked||!exists()){
    monoAllowed=true
    schedule(100)
  }else{
    if(win.isMinimized())win.restore()
    win.show()
    win.focus()
  }
}
function adjust(){
  if(target(displays()))monoAllowed=false
  schedule(1350)
}
const {globalShortcut}=require('electron')
const hotkeys={capture:'',privacy:''}
let floating=null,protectedView=false,requested=false,queued=null,readyInput=false
const inputURL=url+'?capture'
function fromInput(e){
  return floating&&!floating.isDestroyed()&&e.sender===floating.webContents&&
    e.senderFrame===floating.webContents.mainFrame&&e.senderFrame?.url===inputURL
}
function hideInput(){
  requested=false
  if(floating&&!floating.isDestroyed())floating.hide()
}
function revealInput(){
  if(!requested||!readyInput||protectedView||!floating||floating.isDestroyed())return
  const area=screen.getPrimaryDisplay().workArea
  const width=Math.min(584,area.width-32)
  floating.setBounds({x:Math.round(area.x+(area.width-width)/2),y:Math.round(area.y+area.height*.27),width,height:124},false)
  floating.show()
  floating.focus()
  floating.webContents.send('begin-input')
}
async function quickWindow(){
  if(protectedView||quit)return
  if(floating?.isVisible()){hideInput();return}
  requested=true
  if(readyInput){revealInput();return}
  if(floating)return
  const panel=floating=new BrowserWindow({
    type:'panel',frame:false,show:false,alwaysOnTop:true,skipTaskbar:true,acceptFirstMouse:true,
    title:'日序 · 快速录入',backgroundColor:'#fff9e9',width:584,height:124,
    resizable:false,maximizable:false,minimizable:false,fullscreenable:false,hasShadow:true,
    webPreferences:{preload:path.join(__dirname,'capture.cjs'),sandbox:true,contextIsolation:true,
      nodeIntegration:false,webSecurity:true,devTools:false,webviewTag:false,spellcheck:false}
  })
  panel.setVisibleOnAllWorkspaces(true,{visibleOnFullScreen:true,skipTransformProcessType:true})
  panel.setAlwaysOnTop(true,'pop-up-menu')
  panel.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  for(const ev of ['will-navigate','will-redirect'])panel.webContents.on(ev,e=>e.preventDefault())
  panel.webContents.on('render-process-gone',()=>{if(!panel.isDestroyed())panel.destroy()})
  panel.on('blur',hideInput)
  panel.on('closed',()=>{if(floating===panel){floating=null;readyInput=false}})
  try{
    await panel.loadURL(inputURL)
    if(!readyInput)setTimeout(()=>{if(!panel.isDestroyed()&&panel===floating&&!readyInput)panel.destroy()},3500)
  }catch{log('capture unavailable');if(!panel.isDestroyed())panel.destroy();schedule(600)}
}
function privacyShortcut(){
  hideInput()
  if(exists()&&pageReady)win.webContents.send('privacy')
}
ipcMain.on('covered',(e,on)=>{
  if(!owned(e))return
  protectedView=on===true
  if(protectedView)hideInput()
})
ipcMain.on('input-ready',(e,covered)=>{
  if(!fromInput(e))return
  readyInput=true
  if(covered&&exists()){protectedView=true;hideInput();return}
  revealInput()
})
ipcMain.on('hide-input',e=>{if(fromInput(e))hideInput()})
ipcMain.handle('add-item',(e,entry)=>{
  if(!fromInput(e)||protectedView||queued||!entry||!/^[-a-z0-9]{8,64}$/.test(entry.id)||
     typeof entry.title!=='string'||!entry.title.trim()||entry.title.length>160||![0,1,2].includes(entry.lane))return 'wait'
  if(!exists())return 'parked'
  if(!pageReady)return 'wait'
  return new Promise(resolve=>{
    const timeout=setTimeout(()=>{queued=null;resolve('wait')},20000)
    queued={id:entry.id,done:result=>{clearTimeout(timeout);queued=null;resolve(result)}}
    win.webContents.send('new-item',entry)
  })
})
ipcMain.on('item-result',(e,id,result)=>{
  if(owned(e)&&queued&&queued.id===id)queued.done(result)
})
ipcMain.handle('local-board',(event,body,rev)=>{
  if(!owned(event)&&!fromInput(event))return {status:403,data:{error:'无法访问本机数据'}}
  return store.request(body,rev)
})
function showData(){
  try{
    store.setup()
    require('electron').shell.openPath(store.root).then(err=>{
      if(err)require('electron').dialog.showErrorBox('无法打开数据目录',err)
    })
  }catch{require('electron').dialog.showErrorBox('无法打开数据目录','请检查磁盘空间和文件夹权限。')}
}
ipcMain.on('open-data',event=>{if(owned(event))showData()})
function setupShortcuts(){
  function register(choices,callback){
    for(const [key,label] of choices){
      try{if(globalShortcut.register(key,callback))return label}catch{}
    }
    return ''
  }
  hotkeys.capture=register([['Alt+Space','⌥ 空格'],['Command+Shift+Space','⇧⌘ 空格']],quickWindow)
  hotkeys.privacy=register([['Control+Alt+P','⌃⌥ P'],['Control+Shift+P','⌃⇧ P']],privacyShortcut)
  log('shortcuts',hotkeys)
  app.on('will-quit',()=>globalShortcut.unregisterAll())
}

function setup(){
  setupShortcuts()
  log('start',{login,version:app.getVersion(),chromium:process.versions.chrome})
  if(target(displays()))monoAllowed=false
  session.defaultSession.setPermissionRequestHandler((wc,permission,callback)=>callback(false))
  session.defaultSession.setPermissionCheckHandler(()=>false)
  session.defaultSession.webRequest.onBeforeRequest((details,callback)=>{
    const s=details.url
    callback({cancel:!(s.startsWith(web)||s.startsWith('blob:')||s.startsWith('data:'))})
  })
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {label:'日序',submenu:[{label:'关于日序',role:'about'},
      {label:'在访达中显示数据文件夹',click:showData},
      {label:'登录时打开',type:'checkbox',visible:app.isPackaged&&process.platform==='darwin',
       checked:process.platform==='darwin'&&app.isPackaged?app.getLoginItemSettings().openAtLogin:false,
       click:item=>app.setLoginItemSettings({openAtLogin:item.checked})},
      {type:'separator'},{label:'隐藏日序',role:'hide'},{label:'退出日序',role:'quit'}]},
    {label:'编辑',submenu:['undo','redo','cut','copy','paste','selectAll'].map(role=>({role}))},
    {label:'窗口',submenu:[{label:'显示日序',click:reopen},{label:'快速录入',click:quickWindow},{label:'隐私模式',click:privacyShortcut},{label:'进入或退出全屏',accelerator:'Control+Command+F',click:toggle},{role:'minimize',label:'最小化'},{role:'close',label:'关闭'}]}
  ]))
  for(const name of ['display-added','display-removed','display-metrics-changed'])screen.on(name,adjust)
  for(const name of ['resume','unlock-screen'])powerMonitor.on(name,adjust)
  app.on('activate',()=>{if(!first&&!requested)reopen()})
  app.on('second-instance',reopen)
  app.on('before-quit',()=>{quit=true;clearTimeout(timer)})
  // A user who enabled launch at login with one screen should still get a window.
  if(login)setTimeout(()=>{if(!quit&&parked&&!target(displays())){monoAllowed=true;schedule(50)}},4200)
  schedule(login?1650:100)
}
if(!app.requestSingleInstanceLock())app.quit()
else app.whenReady().then(setup)

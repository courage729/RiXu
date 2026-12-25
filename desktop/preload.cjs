'use strict'
const {ipcRenderer}=require('electron')
let full=false, ready=false, button, original
function refresh(){
  if(!button)return
  button.title=full?'退出全屏':'进入全屏'
  button.setAttribute('aria-label',button.title)
  button.setAttribute('aria-pressed',String(full))
  button.innerHTML=full?'<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v5H3m18 0h-5V3M3 16h5v5m8 0v-5h5"/></svg>':original
}
function report(){
  if(!ready)return
  ipcRenderer.send('layout',{
    left:window.screenX,top:window.screenY,w:window.outerWidth,h:window.outerHeight,
    viewport:[innerWidth,innerHeight],scale:devicePixelRatio,visible:document.visibilityState==='visible',
    loaded:!!document.querySelector('main:not([inert]) .lane') && !!document.querySelector('#files:not([disabled])')
  })
}
ipcRenderer.on('state',(_,v)=>{full=v;refresh();report()})
window.addEventListener('DOMContentLoaded',()=>{
  button=document.querySelector('#fullscreen')
  if(!button)return
  original=button.innerHTML
  button.addEventListener('click',e=>{
    e.preventDefault();e.stopImmediatePropagation()
    ipcRenderer.send('toggle-full')
  },true)
  ready=true
  refresh()
  ipcRenderer.send('rendered')
  const main=document.querySelector('main')
  if(main) new MutationObserver(report).observe(main,{attributes:true,attributeFilter:['inert']})
  document.addEventListener('visibilitychange',report)
  let timer
  window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(report,400)})
  report()
})
const {contextBridge}=require('electron')
contextBridge.exposeInMainWorld('rixu',{
  openData:()=>ipcRenderer.send('open-data'),
  covered:on=>ipcRenderer.send('covered',on),
  onPrivacy:callback=>ipcRenderer.on('privacy',()=>callback()),
  onKeys:callback=>ipcRenderer.on('hotkeys',(_,keys)=>callback(keys)),
  onItem:callback=>ipcRenderer.on('new-item',async(_,entry)=>{
    let result='wait'
    try{result=await callback(entry)}finally{ipcRenderer.send('item-result',entry.id,result)}
  })
})

contextBridge.exposeInMainWorld('rixuStore',{
  request:(body,revision)=>ipcRenderer.invoke('local-board',body,revision)
})

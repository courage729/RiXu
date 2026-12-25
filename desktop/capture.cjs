'use strict'
const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('rixuCapture',{
  submit:entry=>ipcRenderer.invoke('add-item',entry),
  hide:()=>ipcRenderer.send('hide-input'),
  ready:covered=>ipcRenderer.send('input-ready',covered),
  onShow:callback=>ipcRenderer.on('begin-input',()=>callback())
})

contextBridge.exposeInMainWorld('rixuStore',{
  request:(body,revision)=>ipcRenderer.invoke('local-board',body,revision)
})

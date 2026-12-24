import {contextBridge,ipcRenderer,webUtils} from 'electron'
// 只暴露有限的操作名，不传递事件对象或任意文件 API。
contextBridge.exposeInMainWorld('desktop',{
 request:(name:string,data:unknown)=>name==='filesFromDrop'?Promise.reject():ipcRenderer.invoke('customizer',name,data),
 dropped:(files:File[])=>ipcRenderer.invoke('customizer','filesFromDrop',files.map(f=>webUtils.getPathForFile(f))),
 progress:(receive:(status:unknown)=>void)=>ipcRenderer.on('progress',(_,status)=>receive(status))
})

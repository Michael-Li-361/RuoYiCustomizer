import {app,BrowserWindow} from 'electron'
import path from 'node:path'
app.whenReady().then(()=>{
 const win=new BrowserWindow({width:1520,height:940,minWidth:960,minHeight:600,autoHideMenuBar:true,icon:path.join(__dirname,'../assets/logo.png'),webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,preload:path.join(__dirname,'preload.cjs')}})
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',event=>event.preventDefault())
 win.loadFile(path.join(__dirname,'../dist/index.html'))
})
app.on('window-all-closed',()=>app.quit())

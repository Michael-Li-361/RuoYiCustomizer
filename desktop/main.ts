import {app,BrowserWindow,ipcMain,shell,dialog,clipboard} from 'electron'
import {Worker} from 'node:worker_threads'
import path from 'node:path'
import fs from 'node:fs'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {pathToFileURL} from 'node:url'
import {z} from 'zod'
import {base,Config} from '../core/config'
import {config,restoreDraft} from '../core/templates'
import {mask,Plan} from '../core/engine'
import {exportFile,local,log,logs,read,select,store,templates} from './storage'

const page=path.join(__dirname,'../dist/index.html')
let win:BrowserWindow,inputs:string[]=[],output='',dirty=false
let active:Int32Array|undefined
let planned:{stamp:string;digest:string;state:string}|undefined
let generated:{dir:string;roots:Plan['roots'];settings:Config}|undefined
const recent=()=>read<string[][]>('recent.json',[])
const controls=z.object({collapsed:z.boolean(),dark:z.boolean(),last:z.string().max(80)})
function remember(){
 store('recent.json',[inputs,...recent().filter(paths=>JSON.stringify(paths)!==JSON.stringify(inputs))].slice(0,6))
}
function job(action:string,settings:Config,paths=inputs){
 if(active)throw Error('请等待当前任务完成')
 const state=JSON.stringify({inputs,output,settings})
 if(action==='generate'&&planned?.state!==state)throw Error('请先检查修改清单')
 const stamp=action==='generate'?planned!.stamp:new Date().toISOString().replace(/\D/g,'').slice(0,14)
 const cancel=new SharedArrayBuffer(4)
 active=new Int32Array(cancel)
 return new Promise<Plan&{list?:unknown[]}>((resolve,reject)=>{
 const worker=new Worker(path.join(__dirname,'job.cjs'),{workerData:{action,inputs:paths,output,settings,cancel,stamp,digest:planned?.digest}})
 worker.on('message',({progress,result,error})=>{
 if(progress){
 if(!win.isDestroyed())win.webContents.send('progress',progress)
 log('INFO',progress.percent+'% '+progress.label)
 }else if(error)reject(Error(error))
 else{
 if(action==='plan')planned={stamp,digest:result.digest,state}
 if(action==='generate'){
 generated={dir:result.dir,roots:result.roots,settings}
 planned=undefined
 }
 resolve(result)
 }
 })
 worker.once('error',reject)
 worker.once('exit',()=>reject(Error('后台任务意外结束')))
 }).finally(()=>{active=undefined})
}
async function compile(front:boolean){
 if(!generated)throw Error('请先生成项目')
 const dir=path.join(generated.dir,front?generated.roots.front:generated.roots.back)
 if(!generated.settings[front?'front':'back']||!fs.existsSync(path.join(dir,front?'package.json':'pom.xml')))throw Error('未生成对应工程')
 const run=promisify(execFile)
 const program=front?'npm':'mvn'
 const windows=process.platform==='win32'
 const exe=windows?path.join(process.env.SystemRoot!,'System32','cmd.exe'):program
 const args=(values:string[])=>windows?['/d','/c',program+'.cmd',...values]:values
 try{await run(exe,args(['--version']),{timeout:15000})}catch{throw Error('未找到可用的 '+program+'，请配置 PATH 和对应开发环境')}
 const msg=await dialog.showMessageBox(win,{type:'question',buttons:['取消','信任工程并执行'],defaultId:0,cancelId:0,message:'构建会执行工程脚本或插件。请仅在信任源码后继续。',detail:dir+'\n'+(front?'npm run build:prod（需要已安装依赖）':'mvn compile')})
 if(msg.response!==1)return
 try{
 await run(exe,args(front?['run','build:prod']:['compile']),{cwd:dir,timeout:900000,maxBuffer:16*1024*1024})
 return '编译通过'
 }catch(e){
 const error=e as {code?:number}
 throw Error(program+' 构建失败，退出码 '+error.code+'。请在输出目录检查依赖并在终端重试')
 }
}
async function handle(action:string,data:any){
 if(action==='cancel'){if(active)Atomics.store(active,0,1);return}
 if(action==='state')return {
   inputs,output,recent:recent(),
   prefs:read('prefs.json',{dark:false,collapsed:false,last:''}),
   ...restoreDraft(read('last.json',read('default.json',base)))
 }
 if(action==='persist'){
 store('prefs.json',controls.parse(data.prefs));store('last.json',config(data.settings));dirty=Boolean(data.dirty);return
 }
 if(action==='dirty'){dirty=Boolean(data);return}
 if(action==='template')return templates(data.action,data.name,data.settings,inputs)
 if(action==='logs')return logs()
 if(action==='copy'){clipboard.writeText(z.string().max(10000000).parse(data));return}
 if(action==='clearLogs'){
 for(const file of ['activity.log','previous.log'])fs.rmSync(local(file),{force:true})
 return
 }
 if(action==='exportLogs'){
 const result=await dialog.showSaveDialog(win,{defaultPath:'操作日志.txt',filters:[{name:'日志',extensions:['txt']}]})
 if(result.filePath)await exportFile(result.filePath,inputs,temp=>fs.writeFileSync(temp,logs(),{flag:'wx'}))
 return
 }
 if(action==='open'||action==='report'){
 if(!generated)throw Error('请先生成项目')
 if(action==='report')return fs.readFileSync(path.join(generated.dir,'修改报告.md'),'utf8')
 return shell.openPath(generated.dir)
 }
 if(action==='compile')return compile(z.boolean().parse(data))
 if(active)throw Error('任务执行中')
 if(action==='output'){
 const [folder]=await select([])
 if(folder)output=folder
 return output
 }
 if(action==='clear'){inputs=[];planned=undefined;return}
 if(['zip','folder','drop','recent','remove'].includes(action)){
 let paths:string[]
 if(action==='recent')paths=recent()[z.number().int().min(0).max(5).parse(data)]
 else if(action==='remove')paths=inputs.filter((_,i)=>i!==data)
 else{
 const selected=action==='drop'?z.array(z.string().min(1)).max(2).parse(data):await select(action==='zip'?['zip']:[],true)
 if(!selected.length)return
 paths=[...new Set([...inputs,...selected])]
 }
 if(paths.length>2)throw Error('最多选择两个输入，请先移除重复工程')
 const result=paths.length?await job('scan',base,paths):{list:[]}
 inputs=paths;planned=undefined
 if(paths.length)remember()
 log('INFO','识别结果 '+JSON.stringify(result.list))
 return {inputs,list:result.list,recent:recent()}
 }
 if(['plan','generate','check'].includes(action)){
 const result=await job(action,config(data))
 if(result.changes){
 log('DEBUG','文件编码 '+result.encodings.join(' ')+'，迁移目录 '+result.folders.length)
 for(const warning of result.warnings)log('WARN',warning)
 for(const item of result.changes)log('DEBUG',item.reason+' '+item.from+' → '+item.to)
 }
 return result
 }
 throw Error('未知操作')
}
app.whenReady().then(()=>{
 const bounds=read('window.json',{width:1520,height:940,max:false})
 win=new BrowserWindow({width:bounds.width,height:bounds.height,minWidth:900,minHeight:560,autoHideMenuBar:true,icon:path.join(__dirname,'../assets/logo.png'),webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,preload:path.join(__dirname,'preload.cjs')}})
 if(bounds.max)win.maximize()
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',event=>event.preventDefault())
 win.webContents.session.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false))
 ipcMain.handle('customizer',async(event,action,data)=>{
 if(event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame||event.senderFrame.url!==pathToFileURL(page).href||action==='drop')throw Error('来源未授权')
 try{return await handle(action==='filesFromDrop'?'drop':action,data)}
 catch(e){
 const detail=mask(e instanceof Error?e.stack||e.message:String(e))
 log('ERROR',action+' '+detail)
 throw Error(detail.split('\n').slice(0,5).join('\n'))
 }
 })
 win.on('close',event=>{
 if(active){event.preventDefault();Atomics.store(active,0,1);return}
 if(dirty&&dialog.showMessageBoxSync(win,{message:'配置尚未保存为模板，退出并保留草稿？',buttons:['继续编辑','退出'],cancelId:0})!==1){event.preventDefault();return}
 const {width,height}=win.getNormalBounds()
 store('window.json',{width,height,max:win.isMaximized()})
 })
 win.loadFile(page)
})
app.on('window-all-closed',()=>app.quit())

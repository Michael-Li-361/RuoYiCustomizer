import fs from 'node:fs'
import path from 'node:path'
import {app,dialog} from 'electron'
import {config,decodeTemplate,encodeTemplate} from '../core/templates'
import {safePart,readTree,writeZip} from '../core/files'
import {image,resources} from '../core/images'
import {mask} from '../core/engine'
import {Config} from '../core/config'

export const local=(name:string)=>path.join(app.getPath('userData'),name)
export function read<T>(name:string,fallback:T):T{
 try{return JSON.parse(fs.readFileSync(local(name),'utf8'))}catch{return fallback}
}
export function store(name:string,value:unknown){
 const file=local(name)
 fs.writeFileSync(file+'.partial',JSON.stringify(value))
 fs.renameSync(file+'.partial',file)
}
export function log(level:string,text:string){
 const file=local('activity.log')
 if(fs.existsSync(file)&&fs.statSync(file).size>3000000)fs.renameSync(file,local('previous.log'))
 fs.appendFileSync(file,new Date().toLocaleString('zh-CN')+' '+level+' '+mask(text).replace(/\r?\n/g,' ⏎ ')+'\n')
}
export function logs(){
 return ['previous.log','activity.log'].map(name=>fs.existsSync(local(name))?fs.readFileSync(local(name),'utf8'):'').join('')
}
export async function select(ext:string[],multi=false){
 const result=await dialog.showOpenDialog({properties:[ext.length?'openFile':'openDirectory',...(multi?['multiSelections' as const]:[])],filters:ext.length?[{name:'支持的文件',extensions:ext}]:[]})
 return result.filePaths
}
function templateFile(name:string){
 if(typeof name!=='string'||!name.trim()||name.length>80)throw Error('模板名称无效')
 return 'templates/'+safePart(name)+'.json'
}
export async function templates(action:string,name:string,raw:unknown){
 fs.mkdirSync(local('templates'),{recursive:true})
 switch(action){
 case 'list':return fs.readdirSync(local('templates')).filter(f=>f.endsWith('.json')).map(f=>f.slice(0,-5))
 case 'save':{
 const file=templateFile(name)
 const stored=fs.readdirSync(local('templates')).find(item=>item.normalize().toLowerCase()===path.basename(file).normalize().toLowerCase())
 if(stored){
 const response=await dialog.showMessageBox({type:'question',message:'覆盖模板 '+stored.slice(0,-5)+'？',buttons:['取消','覆盖'],defaultId:0,cancelId:0})
 if(response.response!==1)return
 }
 store(stored?'templates/'+stored:file,JSON.parse(encodeTemplate(config(raw))))
 return stored?stored.slice(0,-5):name
 }
 case 'load':return decodeTemplate(fs.readFileSync(local(templateFile(name)),'utf8'))
 case 'delete':fs.unlinkSync(local(templateFile(name)));return true
 case 'default':store('default.json',config(raw));return true
 case 'import':{
 const [file]=await select(['json','zip'])
 if(!file)return
 if(fs.statSync(file).size>72*1024*1024)throw Error('模板超过 72 MB')
 const bytes=file.toLowerCase().endsWith('.zip')?(await readTree(file,72*1024*1024,72*1024*1024)).get('template.json'):fs.readFileSync(file)
 if(!bytes)throw Error('缺少 template.json')
 const value=decodeTemplate(bytes.toString())
 await resources(value)
 return value
 }
 case 'export':case 'bundle':{
 const zip=action==='bundle'
 const result=await dialog.showSaveDialog({defaultPath:zip?'配置模板.zip':'配置模板.json',filters:[{name:'配置模板',extensions:[zip?'zip':'json']}]})
 if(result.canceled||!result.filePath)return
 const data=encodeTemplate(config(raw))
 if(zip)await writeZip(result.filePath,new Map([['template.json',Buffer.from(data)]]))
 else fs.writeFileSync(result.filePath,data,{flag:'wx'})
 return true
 }
 case 'image':{
 const [file]=await select(['jpg','jpeg','png','ico'])
 if(!file)return
 if(fs.statSync(file).size>8388608)throw Error('图片超过 8 MB')
 const bitmap=await image(fs.readFileSync(file))
 const png=await bitmap.getBuffer('image/png')
 if(png.length>8388608)throw Error('转为 PNG 后超过 8 MB，请缩小尺寸')
 return {src:'data:image/png;base64,'+png.toString('base64'),size:bitmap.width+' × '+bitmap.height}
 }
 }
 throw Error('不支持的模板操作')
}

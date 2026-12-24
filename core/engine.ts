import {inspect} from './validate'
import {verify,config} from './templates'
import {themeCss} from './theme'
import {menuScripts} from './menus'
import {layout} from './frontend'
import {frontend} from './frontend'
import {backend} from './backend'
import {resources} from './images'
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {createPatch} from 'diff'
import {decode,Files,safePath,safePart,writeZip} from './files'
import {scan,Side} from './scan'
import {move,naming,references} from './rename'
import {Config} from './config'

export type Progress=(percent:number,label:string)=>void
export type Change={from:string;to:string;reason:string;diff:string}
export const mask=(s:string)=>s.replace(/^.*(?:password|passwd|token|secret|private[-_ ]?key|api[-_ ]?key|authorization|jdbc:).*$/gim,'[敏感行已隐藏]')
export function destination(inputs:string[],output:string,c:Config){
 if(!output||!c.project)throw Error('请选择输出目录并填写项目英文名称')
 if(!/^[a-zA-Z][\w.-]*$/.test(c.project))throw Error('项目英文名称应以字母开头')
 const parent=fs.realpathSync(output)
 fs.accessSync(parent,fs.constants.W_OK)
 const dir=path.join(parent,safePart(c.project))
 for(const input of inputs){
 const src=fs.realpathSync(input).toLowerCase()
 const under=(a:string,b:string)=>{const rel=path.relative(a,b);return !path.isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+path.sep)}
 if(under(src,parent.toLowerCase())||under(dir.toLowerCase(),src))throw Error('输入与输出路径重叠')
 }
 for(const target of [dir,...(c.zip?[dir+'.zip']:[])])if(fs.lstatSync(target,{throwIfNoEntry:false}))throw Error('目标已存在，请换名或换目录 '+target)
 return dir
}
export async function plan(inputs:string[],output:string,c:Config,progress:Progress=()=>{},stamp=new Date().toISOString().replace(/[^0-9]/g,'').slice(0,14)){
 c=config(c)
 verify(c)
 const warnings:string[]=[],residual:string[]=[],encodings:string[]=[]
 progress(2,'检查项目结构')
 const dir=destination(inputs,output,c)
 progress(8,'读取源码快照')
 const sources=await scan(inputs)
 const files:Files=new Map(),paths=new Set<string>(),changes:Change[]=[]
 const folders=new Map<string,string>(),hash=createHash('sha256')
 if(!c.front&&!c.back)throw Error('至少选择一端')
 if(c.version&&!/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(c.version))throw Error('版本示例 1.0.0')
 const ui=safePart(c.uiDir||(c.prefix||'ruoyi')+'-ui'),server=safePart(c.serverDir||(c.prefix||'ruoyi')+'-server')
 const roots={front:ui+'/',back:c.merged?'':server+'/'}
 if(c.front&&c.back&&(c.merged?sources.back?.info.modules.some(m=>(c.modules[m]||m).toLowerCase()===ui.toLowerCase()):ui.toLowerCase()===server.toLowerCase()))throw Error('前后端目录冲突')
 for(const side of ['back','front'] as Side[]){
 if(!c[side])continue
 const src=sources[side]
 if(!src)throw Error('缺少'+(side==='front'?'前端':'后端')+'工程，请检查导入范围')
 const subset:Files=new Map()
 const p=src.info
 const n=side==='back'?naming(p,c):null
 progress(n?20:50,n?'分析工程引用、迁移 Java 包及 Maven 模块':'生成前端配置及页面')
 function add(file:string,data:Buffer,from='',before?:Buffer,reason='新增资源'){
 safePath(file)
 const target=roots[side]+file,key=target.normalize().toLowerCase()
 if(paths.has(key))throw Error('重复输出路径 '+target)
 subset.set(file,data);paths.add(key);files.set(target,data)
 hash.update(target).update(data)
 if(from===file&&before?.equals(data))return
 let diff=''
 if(before&&from!==file&&path.dirname(from)!==path.dirname(file))folders.set(path.dirname(from),path.dirname(file))
 if(/\.(java|xml|properties|ya?ml|vm|txt|bat|sh|cmd|json|vue|js|scss|css|html|sql)$|\.env\./i.test(file)&&data.length<512000){
 diff=createPatch(file,before?mask(decode(before).text):'',mask(decode(data).text),'原始','生成',{context:2}).slice(0,60000)
 }
 changes.push({from:from&&roots[side]+from,to:target,diff,reason})
 }
 const images=n?menuScripts(src.files,c,stamp):await resources(c)
 for(const [file,before] of src.files){
 try{
 const next=n?move(file,p,n):file
 let data=before
 if(n&&/\.(java|xml|properties|ya?ml|vm|txt|bat|sh|cmd)$/.test(file)){
 const source=decode(before)
 const parentPom=file===p.admin+'/pom.xml'&&p.springLaunchKeys?.length?decode(src.files.get('pom.xml')!).text:undefined
 data=source.encode(backend(file,references(file,source.text,p,n,c,parentPom),c,n.config))
 }else if(!n&&images.has(file)){
 data=images.get(file)!
 images.delete(file)
 }else if(!n&&/^(package.json|vue.config.js|\.env\..*|src\/.*\.(js|vue|scss))$/.test(file)){
 const source=decode(before)
 data=source.encode(layout(file,frontend(file,source.text,c),c))
 }
 add(next,data,file,before,n?'包路径、工程引用或后端配置':'页面与系统配置')
 }catch(e){throw Error(file+' · '+String(e))}
 }
 for(const [file,data] of images)add(file,data)
 if(!n&&c.theme)add('src/assets/styles/customizer.css',Buffer.from(themeCss(c)),'',undefined,'统一 Element UI 主题')
 progress(n?44:74,'执行完整性检查')
 const check=inspect(subset,side,p.pkg,c)
 warnings.push(...check.warnings)
 residual.push(...check.residual)
 encodings.push(JSON.stringify(check.encodings))
 }
 
 progress(78,'检查旧名称和生成清单')
 return {files,dir,roots,encodings,warnings,residual,changes,folders:[...folders],digest:hash.digest('hex')}
}
export type Plan=Awaited<ReturnType<typeof plan>>
// 临时目录与目标同卷。仅清理本次创建的临时资源，发布前再次检测已有目录。
export async function publish(plan:Plan,c:Config,report:string,cancel=()=>false,progress:Progress=()=>{},stamp=new Date().toISOString().replace(/[^0-9]/g,'').slice(0,14)){
 const {dir,files}=plan
 const stage=fs.mkdtempSync(path.join(path.dirname(dir),'.customizer-'))
 const temp=path.join(stage,'project')
 const archive=path.join(stage,'project.zip')
 let linked=false
 try{
 const all=new Map(files)
 if(all.has('修改报告.md'))throw Error('修改报告文件已存在')
 all.set('修改报告.md',Buffer.from(report))
 let i=0
 for(const [name,data] of all){
 if(cancel())throw Error('已取消生成')
 const file=path.join(temp,...safePath(name))
 fs.mkdirSync(path.dirname(file),{recursive:true})
 fs.writeFileSync(file,data,{flag:'wx'})
 if(i++%25===0)progress(80+Math.floor(i/all.size*15),'写入 '+name)
 }
 if(c.zip){
 progress(96,'打包 ZIP')
 await writeZip(archive,all)
 }
 if(cancel())throw Error('已取消生成')
 if(fs.existsSync(dir))throw Error('输出目录已被占用')
 if(c.zip){fs.copyFileSync(archive,dir+'.zip',fs.constants.COPYFILE_EXCL);linked=true}
 fs.renameSync(temp,dir)
 }catch(error){if(linked)fs.unlinkSync(dir+'.zip');throw error}
 finally{fs.rmSync(stage,{recursive:true,force:true})}
 progress(100,'项目已生成')
}

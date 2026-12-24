import type {Config} from './config'
import {mavenPropertyNames,pom,type Project} from './scan'
import {safePart} from './files'

const reserved=new Set('abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null _'.split(' '))
export function javaName(name:string){
 if(!/^[A-Za-z_]\w*$/.test(name)||reserved.has(name))throw Error('Java 标识符非法或为保留字 '+name)
 return name
}
function coordinate(name:string){
 if(!/^[\w-]+(?:\.[\w-]+)*$/.test(name))throw Error('Maven 坐标不合法 '+name)
 return safePart(name)
}
function unique(names:string[]){
 if(new Set(names.map(n=>n.toLowerCase())).size!==names.length)throw Error('模块名或类名重复，含大小写冲突')
}
export function naming(p:Project,c:Config){
 const pkg=c.pkg||p.pkg!,group=coordinate(c.group||p.group!),artifact=coordinate(c.artifact||p.name)
 pkg.split('.').forEach(javaName)
 const modules=new Map(p.modules.map(name=>[name,coordinate(c.modules[name]||(c.prefix&&name.startsWith(p.prefix!+'-')?c.prefix+name.slice(p.prefix!.length):name))]))
 unique([artifact,...modules.values()])
 const brand=p.application!.endsWith('Application')?p.application!.slice(0,-11):p.application!
 const classes=new Map(p.classes.map(name=>{
 const custom=name===p.application?c.application:name===brand+'ServletInitializer'?c.servlet:''
 return [name,javaName(custom||(c.brand?c.brand+name.slice(brand.length):name))]
 }))
 unique([...classes.values()])
 const config=c.config||p.config!
 if(!/^[a-z][a-z0-9-]*$/.test(config))throw Error('配置前缀需为小写英文开头，可含数字及短横线')
 return {pkg,group,artifact,modules,classes,config,jar:coordinate(c.jar||modules.get(p.admin!)!)}
}
export type Names=ReturnType<typeof naming>
const quote=(s:string)=>s.replace(/[.*+?^$()|[\]\\]/g,'\\$&')
export function move(file:string,p:Project,n:Names){
 const parts=file.split('/')
 parts[0]=n.modules.get(parts[0])||parts[0]
 const last=parts.pop()!
 const stem=last.slice(0,-5)
 parts.push(last.endsWith('.java')&&n.classes.has(stem)?n.classes.get(stem)+'.java':last)
 return parts.join('/').replace('/java/'+p.pkg!.replaceAll('.','/')+'/','/java/'+n.pkg.replaceAll('.','/')+'/')
}

// 每个 dependency/parent 独立判定归属。保护非本项目的坐标，即使 artifactId 同名。
export function maven(text:string,file:string,p:Project,n:Names,c:Config){
 const ids=new Map(n.modules).set(p.name,n.artifact)
 const version=c.version||p.version
 const property=p.name+'.version'
 const mapped=n.artifact+'.version'
 let result=text.replace(/<(dependency|parent|plugin)>[\s\S]*?<\/\1>|<artifactId>[^<]*<\/artifactId>|<groupId>[^<]*<\/groupId>|<version>[^<]*<\/version>|<module>[^<]*<\/module>|<name>[^<]*<\/name>/g,block=>{
 const nested=/^<(dependency|parent|plugin)>/.test(block)
 if(nested&&(!block.includes('<groupId>'+p.group+'</groupId>')||!ids.has(block.match(/<artifactId>(.*?)<\/artifactId>/)?.[1]||'')))return block
 return block.replace(/<(artifactId|groupId|version|module|name)>([^<]*)<\/\1>/g,(all,key,value)=>{
 let next=value
 if(key==='version'&&value===p.version)next=version
 if(key==='groupId'&&value===p.group)next=n.group
 if(['artifactId','module','name'].includes(key))next=ids.get(value)||value
 return '<'+key+'>'+next+'</'+key+'>'
 })
 })
 const propertyName=quote(property)
 result=result.replaceAll('$'+'{'+property+'}','$'+'{'+mapped+'}')
 result=result.replace(new RegExp('<'+propertyName+'>(\\s*)([^<]*?)(\\s*)</'+propertyName+'>'),(_,left,value,right)=>'<'+mapped+'>'+left+(value===p.version?version:value)+right+'</'+mapped+'>')
 if(file.startsWith(p.admin!+'/')&&c.jar)result=result.replace(/<finalName>.*?<\/finalName>/,'<finalName>'+n.jar+'</finalName>').replace(/<warName>.*?<\/warName>/,'<warName>'+n.jar+'</warName>')
 return result
}

// 在忽略注释的副本上定位参数，再按原始偏移写回，保留注释和布局。
function springLaunchReferences(text:string,before:string,after:string,springKeys:string[],mavenKeys:Set<string>){
 const xml=text.replace(/<!\[CDATA\[[\s\S]*?\]\]>|<!--[\s\S]*?-->/g,section=>
   section.startsWith('<!--')?' '.repeat(section.length):section)
 const edits:{offset:number;key:string;renamed:string}[]=[]
 for(const plugin of xml.matchAll(/<plugin\b[^>]*>[\s\S]*?<\/plugin\s*>/g)){
   if(!/<artifactId>\s*spring-boot-maven-plugin\s*<\/artifactId>/.test(plugin[0]))continue
   const launch=/<(arguments|commandlineArguments|jvmArguments|systemPropertyVariables|environmentVariables)\b[^>]*>[\s\S]*?<\/\1\s*>/g
   for(const arg of plugin[0].matchAll(launch)){
     for(const ref of arg[0].matchAll(/\$\{([^{}:\s]+)(?=[:}])/g)){
       const key=ref[1]
       if(!springKeys.includes(key))continue
       const renamed=after+key.slice(before.length)
       if(mavenKeys.has(renamed))throw Error('Spring 启动参数与 Maven 属性冲突 '+renamed+'，请选择其他配置前缀')
       edits.push({offset:plugin.index+arg.index+ref.index+2,key,renamed})
     }
   }
 }
 const parts:string[]=[]
 let offset=0
 for(const edit of edits){
   parts.push(text.slice(offset,edit.offset),edit.renamed)
   offset=edit.offset+edit.key.length
 }
 return parts.join('')+text.slice(offset)
}

export function references(file:string,text:string,p:Project,n:Names,c:Config,parentPom?:string){
 if(file.endsWith('pom.xml'))text=maven(text,file,p,n,c)
 if(/\.(bat|sh|cmd)$/.test(file)){
 const admin=quote(p.admin!)
 return text.replace(new RegExp('\\b'+admin+'(?=\\.jar\\b|[/\\\\])','g'),(v,i)=>text.startsWith('.jar',i+v.length)?n.jar:n.modules.get(p.admin!)!)
 }
 if(!/\.(java|xml|properties|yml|yaml|vm|txt)$/.test(file))return text
 // 包、类、路径采用单次映射，避免新标识符含旧标识符时二次替换。
 const tokens=new Map(n.classes)
 for(const sep of ['.','/','\\']){
 const prev=p.pkg!.replaceAll('.',sep),next=n.pkg.replaceAll('.',sep)
 for(const [from,to] of n.classes)tokens.set(prev+sep+from,next+sep+to)
 tokens.set(prev,next)
 }
 const pattern=new RegExp('https?://[^\\s"<>]+|(?<![\\w])(?:'+[...tokens.keys()].sort((a,b)=>b.length-a.length).map(quote).join('|')+')(?!\\w)','g')
 if(file.endsWith('pom.xml')){
 // 保留属性引用和 CDATA，只处理入口实际引用的父、子 POM 属性。
 const entryToken=new RegExp('\\$\\{[^{}]+\\}|'+pattern.source,'g')
 const replaceEntry=(value:string)=>value.replace(entryToken,t=>tokens.get(t)||t)
 const keys=p.mainProperties
 if(keys?.length&&(file==='pom.xml'||file===p.admin+'/pom.xml')){
   const property=/(<([\w.:-]+)(?:\s[^>]*)?>)([\s\S]*?)(<\/\2\s*>)/g
   text=text.replace(/(<properties\b[^>]*>)([\s\S]*?)(<\/properties\s*>)/g,(_,open,body:string,close)=>
     open+body.replace(property,(all,start,key,value,end)=>
       key!=='mainClass'&&keys.includes(key)?start+replaceEntry(value)+end:all)+close)
 }
 text=text.replace(/(<mainClass(?:\s[^>]*)?>)([\s\S]*?)(<\/mainClass\s*>)/g,(_,open,value:string,close)=>
   open+replaceEntry(value)+close)
 const springKeys=p.springLaunchKeys
 if(c.config&&c.config!==p.config&&springKeys?.length&&file===p.admin+'/pom.xml'){
   const parent=parentPom&&pom(Buffer.from(maven(parentPom,'pom.xml',p,n,c)))
   const managed=mavenPropertyNames(parent,pom(Buffer.from(text)))
   for(const key of p.mavenOptionKeys??[])managed.add(key)
   text=springLaunchReferences(text,p.config!,c.config,springKeys,managed)
 }
 }else text=text.replace(pattern,t=>tokens.get(t)||t)
 if(c.author)text=text.replace(/(@author\s+)ruoyi\b/gi,(_,prefix)=>prefix+c.author)
 // POM 中的 Spring 启动参数已单独处理，其余 Maven 占位符保持原引用。
 if(c.config&&!file.endsWith('pom.xml')){
 const prefix=quote(p.config!)
 text=text.replace(new RegExp('(@ConfigurationProperties\\(\\s*(?:prefix\\s*=\\s*)?"|\\$\\{|getProperty\\("|^|^\\s*)'+prefix+'(?=\\.|"|:)','gm'),(_,start)=>start+c.config)
 }
 return text
}

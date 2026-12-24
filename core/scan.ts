import {XMLParser,XMLValidator} from 'fast-xml-parser'
import {parseDocument} from 'yaml'
import {Files,decode,readTree,safePart} from './files'

export function pom(data:Buffer){
 const xml=decode(data).text
 if(XMLValidator.validate(xml)!==true)throw Error('pom.xml 格式错误')
 return new XMLParser({parseTagValue:false,processEntities:false}).parse(xml).project
}
export function yaml(text:string){
 const doc=parseDocument(text,{prettyErrors:false,uniqueKeys:true})
 if(doc.errors.length)throw Error('YAML 无法解析 '+doc.errors[0].code+' '+doc.errors[0].pos)
 return doc
}
export type Side='front'|'back'
export interface Project{
 side:Side; name:string; version:string; title:string; count:number; bytes:number;
 vue?:string; java?:string; boot?:string; group?:string; pkg?:string; modules:string[]
 prefix?:string; config?:string; application?:string; classes:string[]; admin?:string
 mainProperties?:string[]; springLaunchKeys?:string[]; mavenOptionKeys?:string[]
}
export interface Source{info:Project;files:Files}
// 注释、字符串和字符常量已移除。按括号层级跳过带参数或嵌套的 Java 注解。
function withoutAnnotations(code:string){
 const annotation=/@\s*[\w$]+(?:\s*\.\s*[\w$]+)*\s*/g
 let start=0, result=''
 for(let match=annotation.exec(code);match;match=annotation.exec(code)){
   result+=code.slice(start,match.index)+' '
   let end=annotation.lastIndex
   if(code[end]==='('){
     let depth=1
     for(end++;end<code.length&&depth;end++){
       if(code[end]==='(')depth++
       if(code[end]===')')depth--
     }
     annotation.lastIndex=end
   }
   start=end
 }
 return result+code.slice(start)
}

function isBootEntry(data:Buffer){
 if(!data.includes('SpringBootApplication'))return false
 // 同时跳过 Java 8 字面量和注释，避免引号内的 // 吞掉后续注解。
 const code=decode(data).text.replace(/"(?:\\.|[^"\\\r\n])*"|'(?:\\.|[^'\\\r\n])*'|\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g,' ')
 if(!/@\s*(?:org\.springframework\.boot\.autoconfigure\.)?SpringBootApplication\b/.test(code))return false
 // 其他配置类也可能使用 SpringBootApplication，只有可执行的 main 方法才是候选入口。
 const main=/\b((?:(?:public|static|final|synchronized|strictfp)\s+)+)void\s+main\s*\(\s*(?:final\s+)?(?:java\s*\.\s*lang\s*\.\s*)?String\s*(?:(?:\[\s*\]|\.\.\.)\s*[\p{ID_Continue}$]+|[\p{ID_Continue}$]+\s*\[\s*\])\s*\)/gu
 for(const [,modifiers] of withoutAnnotations(code).matchAll(main)){
   if(modifiers.includes('public')&&modifiers.includes('static'))return true
 }
 return false
}
// 只展开项目 POM 声明的属性，限制替换次数与长度以处理循环引用。
function resolveMainClass(value:unknown,properties:Record<string,unknown>,used:Set<string>){
 if(typeof value!=='string')return
 let name=value.trim()
 for(let i=0;i<64&&name.length<=4096;i++){
   const ref=/\$\{([^{}]+)\}/.exec(name)
   if(!ref)return name
   const replacement=properties[ref[1]]
   if(typeof replacement!=='string'||replacement.length>4096)return
   used.add(ref[1])
   name=name.replace(ref[0],()=>replacement.trim())
 }
}

// 打包执行项覆盖插件通用入口。存在多个不同的打包目标时保留歧义提示。
function packagedMainClass(admin:ReturnType<typeof pom>,properties:Record<string,unknown>,used:Set<string>){
 const plugins=admin.build?.plugins?.plugin
 const bootPlugin=[plugins].flat().find(plugin=>plugin?.artifactId==='spring-boot-maven-plugin')
 const fallback=resolveMainClass(bootPlugin?.configuration?.mainClass,properties,used)
 const executions=[bootPlugin?.executions?.execution].flat()
 const targets=new Set<string>()
 for(const execution of executions){
   if(![execution?.goals?.goal].flat().includes('repackage'))continue
   const main=resolveMainClass(execution.configuration?.mainClass??fallback,properties,used)
   if(!main)return
   targets.add(main)
 }
 if(targets.size>1)return
 return targets.size?[...targets][0]:fallback
}

export function mavenPropertyNames(...models:ReturnType<typeof pom>[]){
 const names=new Set<string>()
 for(const model of models){
   for(const scope of [model,...[model?.profiles?.profile].flat()]){
     for(const key of Object.keys(scope?.properties??{}))names.add(key)
   }
 }
 return names
}

// maven.config 随项目复制。仅提取 -D/--define 的键名用于冲突检查。
function mavenOptionKeys(data:Buffer|undefined){
 if(!data)return []
 const text=decode(data).text.replace(/^\s*#[^\r\n]*/gm,'')
 const args=text.match(/(?:[^\s'"]+|"[^"]*"|'[^']*')+/g)??[]
 const keys:string[]=[]
 for(let i=0;i<args.length;i++){
   const option=args[i].replace(/^(['"])([\s\S]*)\1$/,'$2')
   const definition=/^(?:-D|--define(?:=|$))(.*)$/.exec(option)
   if(!definition)continue
   const value=definition[1]||args[++i]
   const key=value?.match(/^['"]?([\w.-]+)(?==|['"]?$)/)?.[1]
   if(key)keys.push(key)
 }
 return keys
}

export function identify(files:Files,side:Side):Project{
 function required(file:string){
 const data=files.get(file)
 if(!data)throw Error('缺少 '+file+'，无法执行'+(side==='front'?'页面定制':'工程重命名'))
 return data
 }
 const stats={side,count:files.size,bytes:Array.from(files.values()).reduce((a,b)=>a+b.length,0)}
 if(side==='front'){
 const {name,version,dependencies}=JSON.parse(decode(required('package.json')).text)
 const vue=dependencies?.vue
 if(!/^[~^]?2\./.test(vue)||!dependencies['element-ui'])throw Error('需要 Vue 2 和 Element UI')
 for(const file of ['src/settings.js','src/views/login.vue','src/views/register.vue','src/views/index.vue','src/main.js','src/store/modules/settings.js','src/layout/components/Sidebar/Logo.vue','vue.config.js'])required(file)
 const title=decode(required('.env.production')).text.match(/^VUE_APP_TITLE\s*=\s*(.+)/m)?.[1].trim()
 return {...stats,name,version,title:title||name,vue,modules:[],classes:[]}
 }
 const root=pom(required('pom.xml'))
 const modules:string[]=[root.modules?.module].flat().filter(Boolean)
 const java=root.properties?.['java.version'],boot=root.properties?.['spring-boot.version']
 if(!['1.8','8'].includes(java)||!/^2\./.test(boot)||!modules.length)throw Error('需要 Java 8、Spring Boot 2 和 Maven 多模块结构')
 const names=[...files.keys()]
 for(const mod of modules){
 const child=pom(required(safePart(mod)+'/pom.xml'))
 if(child.artifactId!==mod||child.parent?.groupId!==root.groupId||child.parent.artifactId!==root.artifactId)throw Error('模块目录或父坐标不一致 '+mod)
 }
 const admin=modules.find(m=>files.has(m+'/src/main/resources/application.yml'))
 if(!admin)throw Error('缺少 application.yml 或 Spring Boot 主启动类')
 const javaRoot=admin+'/src/main/java/'
 const adminPom=required(admin+'/pom.xml')
 const adminModel=pom(adminPom)
 const properties={...root.properties,...adminModel.properties}
 const mainProperties=new Set<string>()
 const selected=packagedMainClass(adminModel,properties,mainProperties)
 let entries=names.filter(n=>n.startsWith(javaRoot)&&n.endsWith('.java')&&isBootEntry(files.get(n)!))
 if(entries.length>1&&selected){
   const configured=javaRoot+selected.replaceAll('.','/')+'.java'
   if(entries.includes(configured))entries=[configured]
 }
 if(entries.length>1)throw Error('检测到多个 Spring Boot 主启动类，请确认入口')
 const entry=entries[0]
 if(!entry)throw Error('缺少 application.yml 或 Spring Boot 主启动类')
 const pkg=decode(required(entry)).text.match(/package\s+([\w.]+)\s*;/)?.[1]
 const application=entry.split('/').pop()!.slice(0,-5)
 const brand=application.endsWith('Application')?application.slice(0,-11):''
 const classes=names.filter(n=>n.endsWith('.java')).map(n=>n.split('/').pop()!.slice(0,-5)).filter(n=>n===application||(brand&&n.startsWith(brand)))
 const configFile=names.find(n=>n.endsWith('Config.java')&&files.get(n)!.includes('@ConfigurationProperties')&&files.get(n)!.includes('captchaType'))
 const config=configFile&&decode(required(configFile)).text.match(/@ConfigurationProperties\(\s*(?:prefix\s*=\s*)?"([^"]+)"/)?.[1]
 if(!config||!pkg||!root.groupId||!root.artifactId)throw Error('无法定位若依配置类、根包或 Maven 坐标')
 const doc=yaml(decode(required(admin+'/src/main/resources/application.yml')).text)
 if(!doc.has(config))throw Error('配置前缀与 application.yml 不一致')
 // Maven 优先解析自身属性。仅将 YAML 已声明且不与 Maven 属性冲突的占位符视为 Spring 配置。
 const mavenLaunchKeys=mavenPropertyNames(root,adminModel)
 const optionKeys=[...mavenOptionKeys(files.get('.mvn/maven.config')),...mavenOptionKeys(files.get(admin+'/.mvn/maven.config'))]
 for(const key of optionKeys)mavenLaunchKeys.add(key)
 const springLaunchKeys=new Set<string>()
 for(const [,key] of decode(adminPom).text.matchAll(/\$\{([^{}:\s]+)(?=[:}])/g)){
   if(key.startsWith(config+'.')&&!mavenLaunchKeys.has(key)&&doc.hasIn(key.split('.')))springLaunchKeys.add(key)
 }
 return {...stats,name:root.artifactId,version:root.version,title:String(doc.getIn([config,'name'])),group:root.groupId,java,boot,pkg,application,classes,config,modules,admin,mainProperties:[...mainProperties],springLaunchKeys:[...springLaunchKeys],mavenOptionKeys:optionKeys,prefix:admin.replace(/-admin$/,'')}
}

// 先找根，再排除嵌套的另一端，避免整合工程重复复制。
export async function scan(inputs:string[]){
 const result:Partial<Record<Side,Source>>={}
 for(const input of inputs){
 const tree=await readTree(input)
 const roots:{side:Side;dir:string}[]=[]
 for(const [path,data] of tree){
 const dir=path.slice(0,path.lastIndexOf('/')+1)
 if(path===dir+'package.json'&&tree.has(dir+'src/main.js'))roots.push({side:'front',dir})
 if(path===dir+'pom.xml'&&data.includes('<modules>'))roots.push({side:'back',dir})
 }
 if(!roots.length)throw Error('未识别若依工程，检查 package.json、src/main.js 或父 pom.xml 的 modules')
 for(const root of roots){
 if(result[root.side])throw Error('发现多个同类型工程，请只选一个前端和一个后端')
 const files:Files=new Map()
 for(const [file,data] of tree)if(file.startsWith(root.dir)&&!roots.some(other=>other.dir.length>root.dir.length&&file.startsWith(other.dir)))files.set(file.slice(root.dir.length),data)
 result[root.side]={files,info:identify(files,root.side)}
 }
 }
 return result
}

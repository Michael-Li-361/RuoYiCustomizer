import {isScalar} from 'yaml'
import {yaml} from './scan'
import {Config} from './config'

export const escapeHtml=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')

// 用 YAML 节点的原始位置做补丁，避免序列化整个文档时丢失注释、缩进和空值。
export function patchYaml(text:string,fields:Record<string,string|number>){
 const doc=yaml(text)
 const edits:{start:number;end:number;value:string}[]=[]
 for(const [key,value] of Object.entries(fields)){
 if(value==='')continue
 const node=doc.getIn(key.split('.'),true)
 if(!isScalar(node)||!node.range)throw Error('未找到 YAML 属性 '+key)
 const [start,end]=node.range
 edits.push({start,end,value:JSON.stringify(value)})
 }
 for(const edit of edits.sort((a,b)=>b.start-a.start))text=text.slice(0,edit.start)+edit.value+text.slice(edit.end)
 yaml(text)
 return text
}
export function port(s:string){
 if(!s)return ''
 if(!/^\d{1,5}$/.test(s)||Number(s)>65535||!Number(s))throw Error('端口范围为 1 到 65535')
 return Number(s)
}
export function backend(file:string,text:string,c:Config,config:string){
 if(file.endsWith('/application.yml')){
 return patchYaml(text,{
 [config+'.name']:c.title,[config+'.version']:c.version,[config+'.profile']:c.upload,[config+'.captchaType']:c.captcha,
 'server.port':port(c.port),'server.servlet.context-path':c.context,'spring.profiles.active':c.profile,
 'spring.servlet.multipart.max-file-size':c.maxSize,'spring.servlet.multipart.max-request-size':c.maxSize,
 'spring.redis.host':c.redis,'spring.redis.port':port(c.redisPort),'spring.redis.database':c.redisIndex===''?'':Number(c.redisIndex),'spring.redis.timeout':c.timeout
 })
 }
 if(file.endsWith('/application-druid.yml')&&[c.dbType,c.dbHost,c.dbPort,c.database,c.dbUser,c.params].some(Boolean)){
 const prefix='spring.datasource.druid.master.'
 const url=String(yaml(text).getIn((prefix+'url').split('.')))
 const parts=url.match(/^jdbc:mysql:\/\/([^/:]+):(\d+)\/([^?]+)(.*)$/)
 if(!parts)throw Error('仅支持 MySQL 单主机 JDBC 地址')
 const next='jdbc:mysql://'+(c.dbHost||parts[1])+':'+(port(c.dbPort)||parts[2])+'/'+(c.database||parts[3])+(c.params?'?'+c.params.replace(/^\?/,''):parts[4])
 return patchYaml(text,{[prefix+'url']:next,[prefix+'username']:c.dbUser,[prefix+'password']:'$'+'{DB_PASSWORD}'})
 }
 if(file.endsWith('/generator.yml')&&c.author)return patchYaml(text,{'gen.author':c.author})
 if(file.endsWith('/logback.xml')&&c.log)return text.replace(/(<property name="log.path" value=")[^"]*/,(m,start)=>start+escapeHtml(c.log))
 if(file.endsWith('/banner.txt')&&c.title)return [c.title,c.english,c.company,c.copyright,text].filter(Boolean).join('\n')
 if(file==='pom.xml'&&(c.description||c.title))return text.replace(/<description>.*?<\/description>/,()=>'<description>'+escapeHtml(c.description||c.title)+'</description>')
 if(file.endsWith('Application.java')&&c.title)return text.replace('若依启动成功',()=>JSON.stringify(c.title).slice(1,-1)+'启动成功')
 return text
}

import {Config} from './config'
import {loginPage} from './login'
import {port} from './backend'
export function frontend(file:string,text:string,c:Config){
 const title=c.browser||c.title
 const footer=c.footer||c.copyright
 const js=(value:string)=>JSON.stringify(value).replaceAll('<','\\u003c')
 if(file==='package.json'){
 const pkg=JSON.parse(text)
 const fields={name:c.uiName||(c.prefix?c.prefix+'-ui':''),description:c.description||c.title,author:c.author||c.company,version:c.version}
 if(Object.values(fields).some(Boolean)){
 for(const [key,value] of Object.entries(fields))if(value)pkg[key]=value
 return JSON.stringify(pkg,null,2)+'\n'
 }
 }
 if(file.startsWith('.env.')&&title)text=text.replace(/^VUE_APP_TITLE\s*=.*$/m,()=>'VUE_APP_TITLE = '+js(title))
 if(file==='vue.config.js'){
 if(title)text=text.replace(/(const name = process.env.VUE_APP_TITLE \|\| )'[^']*'/,(_,start)=>start+js(title))
 if(c.proxy)text=text.replace(/const baseUrl = '[^']*'/,()=>'const baseUrl = '+js(c.proxy))
 if(c.webPort)text=text.replace(/(const port = .*?\|\| )\d+/,(_,start)=>start+port(c.webPort))
 }
 if(file==='src/settings.js'&&footer)text=text.replace(/footerContent: .*/m,()=>'footerContent: '+js(footer))
 if(file.endsWith('/Sidebar/Logo.vue')&&(c.top||c.short||c.title))text=text.replace('title: process.env.VUE_APP_TITLE',()=>'title: '+js(c.top||c.short||c.title))
 if(/^src\/views\/(login|register)\.vue$/.test(file))return loginPage(text,c,file.includes('register'))
 return text
}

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

import {homepage} from './home'
import {theme} from './theme'
import {createHash} from 'node:crypto'
export function layout(file:string,text:string,c:Config){
 if(file==='src/views/index.vue')return homepage(text,c)
 if(file==='src/layout/components/Navbar.vue'){
 const hidden=[c.hideGit&&'ruoyi-git',c.hideDoc&&'ruoyi-doc',c.hideScreen&&'screenfull',c.hideSearch&&'header-search',c.hideSize&&'size-select',c.theme&&!c.breadcrumb&&'breadcrumb-container'].filter(Boolean)
 for(const id of hidden)text=text.replace('id="'+id+'"','style="display:none" id="'+id+'"')
 if(c.hideSettings)text=text.replace('v-if="setting"','v-if="false"')
 }
 if(file==='src/layout/components/Settings/index.vue'&&c.hideTheme)text=text.replace('<theme-picker ','<theme-picker v-if="false" ')
 if(file==='src/layout/components/Copyright/index.vue'&&c.hideFooter)text=text.replace('v-if="visible"','v-if="false"')
 if(!c.theme)return text
 if(file==='src/main.js')return text.replace("Cookies.get('size') || 'medium'","Cookies.get('size') || '"+c.size+"'")+"\nimport './assets/styles/customizer.css'\n"
 if(file==='src/assets/styles/variables.scss')return text.replace(/\$base-sidebar-width:.*?;/,'$base-sidebar-width: '+c.menuWidth+'px;').replace(/\$base-menu-background:.*?;/,'$base-menu-background: '+c.menu+';')
 if(file==='src/assets/styles/element-variables.scss')return text.replace(/\$--color-(primary|success|warning|danger):.*?;/g,(_,key:keyof typeof theme)=>'$--color-'+key+': '+c[key]+';')
 if(file==='src/settings.js'){
 const settings={navType:['','左侧','混合','顶部'].indexOf(c.navType),tagsViewStyle:c.tagsViewStyle==='浏览器'?'chrome':'card',fixedHeader:c.fixedHeader,sidebarLogo:c.sidebarLogo,showSettings:c.showSettings&&!c.hideSettings,tagsView:c.tagsView,tagsIcon:c.tagsIcon,tagsViewPersist:c.tagsViewPersist,dynamicTitle:c.dynamicTitle,footerVisible:c.footerVisible&&!c.hideFooter}
 for(const [key,value] of Object.entries(settings))text=text.replace(new RegExp('^  '+key+': [^,\\n]+','m'),'  '+key+': '+JSON.stringify(value))
 }
 if(file==='src/store/modules/settings.js'||file==='src/layout/components/Settings/index.vue'){
 const revision=createHash('sha256').update(JSON.stringify(Object.keys(theme).map(k=>c[k as keyof typeof theme]))+c.project).digest('hex').slice(0,12)
 text=text.replaceAll('layout-setting','layout-setting-'+revision).replace("storageSetting.theme || '#409EFF'","storageSetting.theme || '"+c.primary+"'")
 }
 if(file==='src/layout/index.vue')text=text.replace('{hasTagsView:', '{rcFixed:fixedHeader,hasTagsView:').replace('.main-container:has(.fixed-header)', '.main-container.rcFixed')
 if(file.endsWith('/AppMain.vue'))text=text.replace('class="app-main"', 'class="app-main" :class="{rcFoot:$store.state.settings.footerVisible}"').replace('.app-main:has(.copyright)','.app-main.rcFoot')
 return text
}

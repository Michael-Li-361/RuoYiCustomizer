import {artwork,html} from './login'
import type {Config} from './config'
export const homes=['保留原首页','空白首页','简约欢迎','企业信息','系统工作台','电力行业']
export const home={home:'保留原首页',homeTitle:'',welcome:'',intro:'',clock:true,user:true,links:'',custom:'',notes:'',
 hideSite:false,hideGit:false,hideDoc:false,hidePromo:false,hideSettings:false,hideScreen:false,hideSearch:false,hideSize:false,hideTheme:false,hideFooter:false,
 hideGen:false,hideMonitor:false,hideOnline:false,hideJob:false,hideApi:false}
export function homeBody(c:Config,preview=false){
 const i=homes.indexOf(c.home)
 if(i===1)return '<div class="rc-home"></div>'
 if(i===0&&preview&&!c.hidePromo)return '<div class="rc-home"><h2>若依后台管理框架</h2>保留导入项目的首页内容</div>'
 const hero=i>=3
 const links=c.links.split(';').filter(Boolean).map(pair=>{
 const [name,url]=pair.split('|')
 if(!/^\/[\w/-]+$/.test(url||'')||url.startsWith('//'))return ''
 return preview?'<button>'+html(name)+'</button>':'<router-link to="'+html(url)+'">'+html(name)+'</router-link>'
 }).join('')
 return `<div class="rc-home"><section class="${hero?'rc-hero':''}">
 <small>${html(c.company)}</small>
 <h1>${html(c.homeTitle||c.title||'欢迎使用')}</h1>
 <p>${html(c.welcome)} ${c.user?(preview?'管理员':'{{ $store.getters.name }}'):''}</p>
 ${c.clock?(preview?new Date().toLocaleString():'{{ now }}'):''}
 </section>
 <article><h2>${i===4?'快捷入口':html(c.short||c.english)}</h2>${links}
 <p>${html(c.intro||c.description)}</p><p>${html(c.custom)}</p><p>${html(c.notes)}</p></article></div>`
}
export function homeCss(c:Config,preview=false){
 const bg=c.homeBg?'url("'+(preview?c.homeBg:'~@/assets/images/custom-home.png')+'") center/cover':c.home==='电力行业'?artwork('电力行业')+' center/cover,#007669':c.primary
 return `.rc-home{padding:24px}.rc-home section,.rc-home article{padding:32px;border-radius:12px;margin-bottom:18px;background:${c.panel};color:${c.rowText}}.rc-home section.rc-hero{background:${bg};color:white;min-height:200px}.rc-home h1{font-size:32px}.rc-home a,.rc-home button{display:inline-block;border:none;margin:8px 12px 8px 0;background:${c.primary};color:white;padding:14px 20px;border-radius:6px}`
}
export function homepage(text:string,c:Config){
 if(c.home===homes[0]&&!c.hidePromo){
 if(c.hideSite||c.hideGit)text=text.replace(/<el-(button|link)\b(?:(?!<\/el-(?:button|link))[\s\S])*?<\/el-\1\s*>/g,s=>(c.hideSite&&s.includes('ruoyi.vip'))||(c.hideGit&&s.includes('gitee.com'))?'':s)
 return text
 }
 return `<template>${homeBody(c)}</template>
<script>
export default {
  name: 'Index',
  data() { return { now: new Date().toLocaleString() } },
  mounted() { this.timer = setInterval(() => { this.now = new Date().toLocaleString() }, 1000) },
  beforeDestroy() { clearInterval(this.timer) }
}
</script>
<style scoped>${homeCss(c)}</style>
`
}

<script setup lang="ts">
import {ref,computed,watch,onMounted,onErrorCaptured} from 'vue'
import {ElMessage,ElMessageBox} from 'element-plus'
import {FolderOpen,PanelsTopLeft,Network,Database,Wallpaper,Palette,House,SlidersHorizontal,LayoutTemplate,PackageOpen,ListTree,Info,PanelLeft,Undo2,Redo2,Moon,Sun,Save,Import,FileArchive,ChevronRight,ArrowRight,CheckCircle2,Copy,Trash2,X,FolderOutput,FileCheck2,Settings,RefreshCw,Download,Plus,Play,HardDrive,Box,Monitor} from 'lucide-vue-next'
import Preview from './Preview.vue'
import Fields from './Fields.vue'
import {call,template,Status} from './api'
import {base,Config} from '../core/config'
import {presets,preset} from '../core/templates'
import {palette,themeNames} from '../core/theme'
import type {Project} from '../core/scan'
import type {Plan} from '../core/engine'
import mark from '../assets/logo.png'
import './style.css'
const menus='项目导入 基础信息 工程重命名 后端配置 登录页设计 系统主题 首页定制 系统精简 配置模板 项目生成 操作日志 关于软件'.split(' ')
const icons=[FolderOpen,PanelsTopLeft,Network,Database,Wallpaper,Palette,House,SlidersHorizontal,LayoutTemplate,PackageOpen,ListTree,Info]
const tips=['导入一个整合目录，或分别添加前端和后端源码。','各标题默认联动。留空时保留源码设置。','根据模块前缀推导目录与模块名，支持逐项覆盖。','仅填写需要替换的值。MySQL 密码通过环境变量传入。','登录和注册共用样式，原有认证逻辑保留。','选择主题后，可逐项微调组件样式。','快捷入口格式为 名称|/路径，多个入口用英文分号隔开。','隐藏界面元素。菜单 SQL 需要手动复核并执行。','配置可跨项目复用，导出时将图片一起保存。','检查实际文件差异，确认后写入新目录。','可按级别和关键字筛选本机记录。','']
const tab=ref(0),prefs=ref({dark:false,collapsed:false,last:''}),ready=ref(false)
const c=ref<Config>(structuredClone(base)),projects=ref<Project[]>([]),inputs=ref<string[]>([]),output=ref(''),recent=ref<string[][]>([])
const status=ref<Status>({percent:0,label:'等待导入'}),busy=ref(false),error=ref(''),pop=ref(''),popText=ref(''),drag=ref(false)
const logs=ref(''),level=ref('全部'),query=ref(''),templates=ref<string[]>([]),name=ref('')
const diffIndex=ref(0),filter=ref(''),done=ref(false)
type Result=Omit<Plan,'files'>&{stats:Record<string,number>;elapsed:number}
const plan=ref<Result>()
const back=computed(()=>projects.value.find(p=>p.side==='back'))
const design=computed(()=>tab.value>=4&&tab.value<=7)
const logsShown=computed(()=>logs.value.split('\n').filter(line=>(level.value==='全部'||line.includes(' '+level.value+' '))&&line.toLowerCase().includes(query.value.toLowerCase())).reverse().join('\n'))
const diffs=computed(()=>plan.value?.changes.filter(d=>(d.from+' '+d.to).toLowerCase().includes(filter.value.toLowerCase()))||[])
const message=(s:string)=>ElMessage({type:'success',message:s,duration:2000})
function fail(e:unknown){
 if(e==='cancel'||e==='close')return
 error.value=String(e)
 status.value={percent:0,label:'操作未完成'}
}
onErrorCaptured(e=>{fail(e);return false})
window.addEventListener('unhandledrejection',e=>{e.preventDefault();fail(e.reason)})
const snapshots:string[]=[],future:string[]=[]
let current='',saved='',timer:number,restoring=false
function invalidate(){plan.value=undefined;done.value=false}
function record(){
 if(!ready.value)return
 const next=JSON.stringify(c.value)
 if(next!==current){
 if(!restoring){snapshots.push(current);future.length=0}
 if(snapshots.length>45)snapshots.shift()
 current=next
 invalidate()
 }
 restoring=false
 clearTimeout(timer)
 void call('dirty',current!==saved)
 timer=window.setTimeout(persist,300)
}
function persist(){return call('persist',{settings:c.value,prefs:prefs.value,dirty:current!==saved})}
const historyVersion=ref(0)
function history(redo:boolean){
 const source=redo?future:snapshots
 if(!source.length)return
 restoring=true
 const item=source.pop()!
 ;(redo?snapshots:future).push(current)
 c.value=JSON.parse(item)
}
watch([c,prefs],()=>{record();historyVersion.value++},{deep:true})
watch(tab,async v=>{if(v===10)logs.value=await call('logs');if(v===8)await refresh()})
async function refresh(){templates.value=await template('list')}
onMounted(async()=>{
 window.desktop.progress(s=>status.value=s)
 const state=await call('state')
 Object.assign(prefs.value,state.prefs)
 recent.value=state.recent
 c.value=state.settings
 current=saved=JSON.stringify(c.value)
 await refresh()
 ready.value=true
 if(state.notice)ElMessage.warning({message:state.notice,duration:8000,showClose:true})
})
async function operation(fn:()=>Promise<void>){
 if(busy.value)return
 busy.value=true;error.value=''
 try{await fn()}catch(e){fail(e)}finally{busy.value=false}
}
function add(action:string,arg?:any){
 drag.value=false
 return operation(async()=>{
 const result=action==='drop'?await window.desktop.dropped(arg):await call(action,arg)
 if(!result)return
 invalidate()
 inputs.value=result.inputs;projects.value=result.list;recent.value=result.recent
 c.value.front=projects.value.some(p=>p.side==='front')
 c.value.back=!!back.value
 if(!inputs.value.length)status.value={percent:0,label:'等待导入'}
 })
}
async function folder(){
 const dest=await call('output')
 if(dest!==output.value){invalidate();output.value=dest}
}
async function confirm(text:string){
 try{await ElMessageBox.confirm(text,'请确认',{confirmButtonText:'确认',cancelButtonText:'取消'});return true}catch{return false}
}
function details(title:string,text:string){pop.value=title;popText.value=text}
async function check(){
 await operation(async()=>{
 const result=await call('check',c.value)
 details('导入工程静态校验通过',result.checks.map((s:any)=>'编码统计 '+JSON.stringify(s.encodings)+'\n警告 '+s.warnings.length+'\n'+s.warnings.join('\n')+'\n\n旧标识复核\n'+s.residual.join('\n')).join('\n'))
 })
}
function generate(write=false){
 tab.value=9
 return operation(async()=>{
 if(write&&!await confirm('确认使用以上修改清单生成项目？将创建新的工程目录。'))return
 const result=await call(write?'generate':'plan',c.value)
 plan.value=result;done.value=write;filter.value='';diffIndex.value=0
 status.value={label:write?'生成成功':'清单已就绪，请确认',percent:100}
 message(status.value.label)
 })
}
function reset(i=-1){
 c.value=i<0?structuredClone(base):preset(i)
 c.value.front=!projects.value.length||projects.value.some(p=>p.side==='front')
 c.value.back=!projects.value.length||!!back.value
}
async function save(as=false,copy=false){
 const reply=await ElMessageBox.prompt('填写本地模板名称','保存配置',{inputValue:copy?name.value+' 副本':as?'':name.value,inputPlaceholder:'例如 电力行业',confirmButtonText:'保存',cancelButtonText:'取消',inputPattern:/\S+/,inputErrorMessage:'请输入名称'})
 const value=reply.value.trim()
 const stored=await template('save',value,c.value)
 if(!stored)return
 prefs.value.last=name.value=stored
 saved=JSON.stringify(c.value)
 await refresh();await persist();message('模板已保存')
}
async function load(action:string,key=''){
 const settings=await template(action,key)
 if(!settings)return
 name.value=key
 if(key)prefs.value.last=key
 c.value=settings
 message('配置已载入')
}
async function remove(key:string){
 if(await confirm('删除模板 '+key+'？')){await template('delete',key);await refresh();if(key===name.value)name.value=''}
}
async function copy(text:string){await call('copy',text);message('已复制')}
async function build(front:boolean){
 await operation(async()=>{const result=await call('compile',front);if(result)message(result)})
}
function suggest(){
 const x=c.value,p=x.prefix
 if(!p)return
 x.group=x.group||x.pkg;x.artifact=x.artifact||p
 x.brand=x.brand||p.split('-').map(v=>v.charAt(0).toUpperCase()+v.slice(1)).join('')
 x.application=x.application||x.brand+'Application';x.servlet=x.servlet||x.brand+'ServletInitializer'
 x.uiName=x.uiName||p+'-ui';x.uiDir=x.uiDir||p+'-ui';x.serverDir=x.serverDir||p+'-server'
}
</script>
<template>
<div class="shell" :class="{dark:prefs.dark,mini:prefs.collapsed}" @dragover.prevent="drag=true" @dragleave.self="drag=false" @drop.prevent="add('drop',Array.from($event.dataTransfer!.files))">
<header>
<img :src="mark"><b>若依框架定制工具</b><div class="project"><Box/>{{c.project||projects[0]?.name||'未选择项目'}}</div><span class="grow"/>
<button title="撤销" :disabled="!historyVersion||!snapshots.length" @click="history(false)"><Undo2/></button><button title="重做" :disabled="!historyVersion||!future.length" @click="history(true)"><Redo2/></button>
<button @click="load('import')"><Import/>导入配置</button><button @click="save()"><Save/>保存配置</button>
<button class="primary" @click="tab=9"><PackageOpen/>生成项目</button>
<button title="外观设置 · 切换浅色或深色" @click="prefs.dark=!prefs.dark"><component :is="prefs.dark?Sun:Moon"/></button>
</header>
<aside>
<div class="asideHead"><span v-if="!prefs.collapsed">工作空间</span><button title="折叠导航" class="plain" @click="prefs.collapsed=!prefs.collapsed"><PanelLeft/></button></div>
<template v-for="(menu,i) in menus"><hr v-if="i===4||i===8">
<button :title="menu" :class="{active:tab===i}" @click="tab=i"><component :is="icons[i]"/><span>{{menu}}</span></button></template>
</aside>
<main>
<div class="heading"><div><h1>{{menus[tab]}}</h1><small>{{tips[tab]}}</small></div><span class="grow"/>
<button v-if="tab===0" :disabled="!inputs.length" @click="check"><FileCheck2/>独立校验</button>
<button v-if="tab===2" :disabled="!c.prefix" @click="suggest">推导空白项</button>
<button v-if="tab>0&&tab<9" @click="confirm('恢复所有默认设置？').then(ok=>{if(ok)reset()})"><RefreshCw/>全部重置</button>
</div>
<section v-if="tab===0" class="scroll">
<div class="panel block">
<div class="line"><h3>源码位置</h3><span class="grow"/><select v-if="recent.length" value="" @change="add('recent',Number(($event.target as HTMLSelectElement).value));($event.target as HTMLSelectElement).value=''"><option value="" disabled>最近使用的项目</option><option v-for="(r,i) in recent" :value="i">{{r.map(f=>f.split(/[\\/]/).pop()).join(' + ')}}</option></select></div>
<div class="drop" :class="{compact:inputs.length}">
<FolderOpen/><b>{{inputs.length?'继续添加源码':'拖放 ZIP 压缩包或源码目录到此处'}}</b><span class="grow"/><button @click="add('zip')"><FileArchive/>选择 ZIP</button><button @click="add('folder')"><FolderOpen/>选择目录</button></div>
<div class="fileRow" v-for="(file,i) in inputs"><FileCheck2/>{{file}}<span class="grow"/><button class="plain" title="移除" @click="add('remove',i)"><X/></button></div>
</div>
<div class="twins">
<div class="panel block" v-for="side in ['front','back']">
<h3><component :is="side==='front'?Monitor:Database"/>{{side==='front'?'前端工程':'后端工程'}}<span class="grow"/><small class="ok" v-if="projects.some(p=>p.side===side)"><CheckCircle2/>结构匹配</small></h3>
<template v-for="p in projects.filter(item=>item.side===side)">
<dl><dt>框架版本</dt><dd>RuoYi-Vue {{p.version}}</dd><dt>系统名称</dt><dd>{{p.title}}</dd><dt>项目名称</dt><dd>{{p.name}}</dd><dt>技术栈</dt><dd>{{p.vue?'Vue '+p.vue+' · Element UI':'Java '+p.java+' · Spring Boot '+p.boot}}</dd>
<template v-if="p.group"><dt>根包 / 组标识</dt><dd>{{p.pkg}} / {{p.group}}</dd><dt>模块前缀</dt><dd>{{p.prefix}}</dd></template><dt>源码文件</dt><dd>{{p.count}} 个 · {{(p.bytes/1048576).toFixed(2)}} MB</dd></dl>
<div class="chips"><span v-for="m in p.modules">{{m}}</span></div>
</template><small v-if="!projects.some(p=>p.side===side)">等待导入 {{side==='front'?'Vue 2 + Element UI':'Spring Boot 2 + Maven'}} 源码</small>
</div></div>
</section>
<section v-if="tab>=1&&tab<=7" :class="design?'split':'scroll'">
<Fields :tab="tab" :c="c" :back="back" @notify="message"/><Preview v-if="design" :tab="tab" :config="c"/>
</section>
<section v-if="tab===8" class="scroll">
<div class="panel block"><h3>内置模板</h3><div class="cards">
<button v-for="(item,i) in presets" @click="reset(i);name='';message('已载入 '+item)"><span class="swatch" :style="{background:preset(i).menu}"><i :style="{background:preset(i).primary}"></i></span>{{item}}</button></div></div>
<div class="panel block"><h3>当前配置 · {{name||'未命名'}}<span class="grow"/><small>最近使用　{{prefs.last||'无'}}</small></h3>
<div class="line wrap"><button @click="reset();name=''"><Plus/>新建</button><button @click="save()">保存</button><button @click="save(true)">另存为</button><button @click="save(false,true)">复制</button><button @click="template('default','',c).then(()=>message('默认模板已保存'))">设为默认</button><button @click="load('import')"><Import/>导入</button><button @click="template('export','',c)">导出 JSON</button><button @click="template('bundle','',c)">导出资源包</button></div>
</div><div class="panel block"><h3>本地模板</h3><small v-if="!templates.length">保存配置后，将在这里显示。</small>
<div class="fileRow" v-for="key in templates"><LayoutTemplate/>{{key}}<span class="grow"/><button @click="load('load',key)">载入编辑</button><button @click="remove(key)"><Trash2/></button></div></div>
</section>
<section v-if="tab===0||tab===9" :class="tab===9?'scroll':'fixed'">
<div v-if="!done||tab===0" class="block panel">
<div class="line wrap"><h3>输出设置</h3><span class="grow"/>
<label><input type="checkbox" v-model="c.front"> 前端</label><label><input type="checkbox" v-model="c.back"> 后端</label>
<label><input type="checkbox" v-model="c.merged"> 整合目录</label><label><input type="checkbox" v-model="c.zip"> 同时生成 ZIP</label></div>
<div class="line output"><button @click="folder"><FolderOutput/>选择输出目录</button><input readonly :value="output" placeholder="请选择新工程的存放位置" @click="folder"><input v-model="c.project" placeholder="项目英文名称" aria-label="项目英文名称"><button v-if="tab===0" class="primary" @click="tab=1">基础信息<ArrowRight/></button><button v-else class="primary" @click="generate()">检查修改清单</button></div></div>
<div class="block panel" v-if="tab===9&&plan">
<div class="line"><h3><CheckCircle2/>{{done?'项目生成成功':'修改清单'}} · {{(plan.elapsed/1000).toFixed(2)}} 秒</h3><span class="grow"/><button v-if="!done" class="primary" @click="generate(true)">确认生成</button></div>
<p class="path">{{plan.dir}}</p>
<div class="metrics"><div v-for="(n,k) in plan.stats"><b>{{n}}</b><small>{{k}}</small></div></div>
<div class="line wrap" v-if="done"><button @click="call('open')">打开目录</button><button @click="call('report').then(text=>details('修改报告',text))">查看报告</button><button @click="copy(plan.dir)">复制路径</button><button @click="tab=10">详细日志</button><button @click="template('bundle','',c)">导出模板</button><button @click="invalidate();tab=1">继续编辑</button>
<button v-if="c.back" @click="build(false)"><Play/>Maven 编译</button><button v-if="c.front" @click="build(true)"><Play/>前端构建</button></div>
<details><summary>静态检查与风险提示</summary><pre>{{plan.warnings.join('\n')||'未发现警告'}}{{'\n'+plan.residual.join('\n')}}</pre></details>
<details><summary>目录重命名</summary><p v-for="f in plan.folders">{{f.join(' → ')}}</p></details>
<input placeholder="筛选文件路径" v-model="filter" @input="diffIndex=0">
<div class="diff"><div><button v-for="(d,i) in diffs" :title="d.to" :class="{active:i===diffIndex}" @click="diffIndex=i">{{d.from?d.from===d.to?'修改':'迁移':'新增'}}　{{d.to}}</button></div><div v-if="diffs[diffIndex]"><b>{{diffs[diffIndex].reason}}</b><p>{{diffs[diffIndex].from}} → {{diffs[diffIndex].to}}</p><pre>{{diffs[diffIndex].diff||'二进制资源或路径变更'}}</pre></div></div>
</div>
</section>
<section v-if="tab===10" class="panel block scroll">
<div class="line wrap"><select v-model="level"><option v-for="v in ['全部','INFO','WARN','ERROR','DEBUG']">{{v}}</option></select><input placeholder="搜索日志" v-model="query"><button @click="copy(logsShown)">复制</button><button @click="call('exportLogs')">导出</button><button @click="confirm('清理历史日志？').then(async ok=>{if(ok){await call('clearLogs');logs=''}})">清理</button></div><pre>{{logsShown||'暂无记录'}}</pre></section>
<section v-if="tab===11" class="panel block scroll"><img :src="mark" width="64"><h2>若依框架定制工具</h2><p>RuoYiCustomizer　1.0.0</p><p>适用于 RuoYi-Vue 3.9.3 同结构的 Vue 2、Spring Boot 2 工程。</p><p>本地离线处理。新工程输出到独立目录。仅对可信工程手动执行编译。</p><button @click="prefs.dark=!prefs.dark"><Settings/>切换明暗外观</button></section>
</main>
<footer><span class="ok">●　{{projects[0]?.version||'就绪'}}</span><span class="status">{{status.label}}</span><span class="grow"/><span>{{error?1:0}} 错误　{{plan?.warnings.length||0}} 警告</span><progress :value="status.percent" max="100"/>{{status.percent}}%　v1.0.0</footer>
<div v-if="busy||drag||error||pop" class="veil" :style="{pointerEvents:drag?'none':'auto'}"><div class="panel block dialog">
<template v-if="drag">松开以导入源码</template>
<template v-else-if="busy"><h3>{{status.label}}</h3><progress max="100" :value="status.percent"/><button @click="call('cancel')">取消任务</button></template>
<template v-else><h3>{{error?menus[tab]+' · 操作失败':pop}}</h3><p v-if="error">请核对源码结构、配置格式和目录权限，修正后重试。</p><pre>{{error||popText}}</pre><div class="line"><button @click="copy(error||popText)"><Copy/>复制详情</button><span class="grow"/><button class="primary" @click="error='';pop=''">关闭</button></div></template>
</div></div>
</div>
</template>

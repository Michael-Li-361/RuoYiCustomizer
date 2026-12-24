<script setup lang="ts">
import {computed,ref,watch,onMounted,onUnmounted} from 'vue'
import {Maximize,Minimize,Columns2,RotateCcw} from 'lucide-vue-next'
import {preview,screens} from './preview'
import {base,Config} from '../core/config'
const props=defineProps<{config:Config;tab:number}>()
const screen=ref(0),host=ref<HTMLElement>(),width=ref(800),height=ref(500),full=ref(false),before=ref(false),zoom=ref(100),size=ref(0),collapsed=ref(false),page=ref(1),query=ref('')
const w=computed(()=>size.value||Math.max(width.value,1180))
const h=computed(()=>size.value?Math.round(size.value*9/16):Math.max(700,height.value*w.value/width.value))
const scale=computed(()=>Math.min(width.value/w.value,height.value/h.value)*zoom.value/100)
const doc=computed(()=>preview(before.value?base:props.config,screen.value,collapsed.value,page.value,query.value))
watch(()=>props.tab,v=>screen.value=v===6?2:v===5||v===7?3:0,{immediate:true})
const observer=new ResizeObserver(([entry])=>{width.value=Math.max(1,entry.contentRect.width-28);height.value=entry.contentRect.height-28})
onMounted(()=>observer.observe(host.value!))
onUnmounted(()=>observer.disconnect())
function bind(e:Event){
 const body=(e.target as HTMLIFrameElement).contentDocument?.body
 if(!body)return
 body.onclick=event=>{
 const item=event.target as HTMLElement,button=item.closest<HTMLElement>('[data-go]')
 if(button)screen.value=Number(button.dataset.go)
 if(item.dataset.page)page.value=Number(item.dataset.page)
 if(item.id==='toggle')collapsed.value=!collapsed.value
 if(item.id==='expand')body.querySelector('.el-submenu')?.toggleAttribute('hidden')
 if(item.id==='search')query.value=body.querySelector<HTMLInputElement>('#query')!.value
 if(item.id==='reset'){query.value='';body.querySelector<HTMLInputElement>('#query')!.value=''}
 if(item.closest('tbody tr'))item.closest('tr')!.classList.toggle('current-row')
 }
}
</script>
<template>
<section class="preview panel" :class="{full}">
 <div class="bar"><strong>实时预览</strong><span class="grow"/><button :class="{active:before}" @click="before=!before"><Columns2/>{{before?'查看修改后':'对比默认'}}</button><button title="恢复预览" @click="zoom=100;size=0;before=false;collapsed=false"><RotateCcw/></button><button title="全屏" @click="full=!full"><component :is="full?Minimize:Maximize"/></button></div>
 <div class="bar"><select v-model="screen"><option v-for="(name,i) in screens" :value="i">{{name}}</option></select><select v-model="size"><option :value="0">自适应窗口</option><option v-for="n in [1366,1600,1920,2560]" :value="n">{{n}} × {{Math.round(n*9/16)}}</option></select><input type="range" min="50" max="200" v-model.number="zoom" style="width:20%">{{zoom}}%</div>
 <div class="stage" ref="host"><div :style="{width:w*scale+'px',height:h*scale+'px',margin:'auto'}"><iframe title="隔离预览" sandbox="allow-same-origin" :srcdoc="doc" @load="bind" :style="{width:w+'px',height:h+'px',transform:'scale('+scale+')'}"/></div></div>
 <small>使用内置示例内容 · 可切换页面、搜索和点击表格行</small>
</section>
</template>
<style scoped>
.preview{display:flex;flex-direction:column;min-width:0;overflow:hidden}.bar{display:flex;align-items:center;gap:8px;padding:10px 14px;flex-wrap:wrap}.bar+.bar{border-top:1px solid var(--line)}.full{position:fixed;inset:6px;z-index:9}.stage{overflow:auto;flex:1;display:flex;padding:14px;background:radial-gradient(var(--line) 1px,transparent 1px) 0 0/12px 12px var(--bg)}iframe{transform-origin:top left;border:0;box-shadow:0 8px 32px #14346924;background:white}.preview small{padding:12px}
</style>

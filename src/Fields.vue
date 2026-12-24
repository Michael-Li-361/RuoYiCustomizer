<script setup lang="ts">
import {base,Config} from '../core/config'
import type {Project} from '../core/scan'
import {imageKeys,choices} from '../core/templates'
import {palette} from '../core/theme'
import {aliases,pages} from './fields'
import {template} from './api'
import {Undo2,ImagePlus,ChevronDown} from 'lucide-vue-next'
const props=defineProps<{c:Config;tab:number;back?:Project}>()
const emit=defineEmits<{notify:[string]}>()
function suggested(k:keyof Config){
 const c=props.c,b=props.back
 const map:Partial<Record<keyof Config,string>>={group:c.pkg||b?.group,pkg:b?.pkg,artifact:c.prefix||b?.name,uiName:(c.prefix||'ruoyi')+'-ui',uiDir:(c.prefix||'ruoyi')+'-ui',serverDir:(c.prefix||'ruoyi')+'-server',application:(c.brand||'RuoYi')+'Application',servlet:(c.brand||'RuoYi')+'ServletInitializer',jar:c.modules[b?.admin||'']||(c.prefix||b?.prefix||'ruoyi')+'-admin',proxy:'http://localhost:'+(c.port||8080),browser:c.title,top:c.short||c.title,loginTitle:c.title}
 return map[k]
}
function change(key:keyof Config,value:unknown){
 const c=props.c
 if(key==='theme')Object.assign(c,palette(String(value)))
 if(key==='loginStyle'){
 if(value==='电力行业')c.submitColor='#008771'
 if(value==='深蓝科技'||value==='电力行业')c.copyColor='#ffffff'
 }
 if(props.tab===5&&!c.theme&&key!=='theme')c.theme='若依原始'
 if(props.tab===4&&!c.loginStyle&&key!=='loginStyle')c.loginStyle='若依经典'
 Object.assign(c,{[key]:value})
}
async function upload(key:keyof Config){
 const result=await template('image')
 if(result){change(key,result.src);emit('notify','已载入图片 '+result.size)}
}
function max(key:string){return /^(opacity|alpha)$/.test(key)?100:/weight/i.test(key)?900:key==='brightness'?200:key==='width'||key==='height'?950:450}
</script>
<template>
<div class="fields">
 <details class="panel" v-for="(g,i) in pages[tab]" :open="i===0||tab===2" :key="g.title">
 <summary><ChevronDown/>{{g.title}}</summary>
 <div class="fieldGrid">
 <div class="field" v-for="{key,label,hint} in g.fields" :key="key">
 <label :for="key" :title="hint">{{label}}</label>
 <select :id="key" v-if="choices[key]" :value="c[key]" @change="change(key,($event.target as HTMLSelectElement).value)">
 <option v-for="v in choices[key]" :value="v">{{aliases[v]||v||'保留原设置'}}</option>
 </select>
 <div v-else-if="imageKeys.some(k=>k===key)" class="line"><img v-if="c[key]" class="sample" :src="String(c[key])"><button @click="upload(key)"><ImagePlus/>选择图片</button></div>
 <input :id="key" v-else-if="typeof c[key]==='boolean'" type="checkbox" class="switch" :checked="Boolean(c[key])" @change="change(key,($event.target as HTMLInputElement).checked)">
 <div class="line" v-else-if="typeof c[key]==='number'"><input type="range" :max="max(key)" :value="Number(c[key])" @input="change(key,Number(($event.target as HTMLInputElement).value))"><input :id="key" type="number" min="0" :max="max(key)" :value="String(c[key])" @change="change(key,Number(($event.target as HTMLInputElement).value))"></div>
 <div v-else-if="String(base[key]).startsWith('#')" class="line"><input :id="key" type="color" :value="String(c[key])" @input="change(key,($event.target as HTMLInputElement).value)">{{c[key]}}</div>
 <input v-else :id="key" :placeholder="suggested(key)||hint||'保留原设置'" :value="String(c[key])" @input="change(key,($event.target as HTMLInputElement).value)">
 <button title="重置此项" class="plain" @click="change(key,base[key])"><Undo2/></button>
 </div></div></details>
 <details v-if="tab===2&&back" open class="panel"><summary><ChevronDown/>Maven 模块</summary><div class="fieldGrid"><div class="field" v-for="name in back.modules"><label>{{name}}</label><input v-model="c.modules[name]" :placeholder="c.prefix?name.replace(back.prefix!,c.prefix):name"><button class="plain" @click="delete c.modules[name]"><Undo2/></button></div></div></details>
</div>
</template>

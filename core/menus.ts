import {Config} from './config'
import {Files,decode} from './files'
const menu={hideGen:'代码生成',hideMonitor:'系统监控',hideOnline:'在线用户',hideJob:'定时任务',hideApi:'系统接口',hideSite:'若依官网'}
export function menuScripts(files:Files,c:Config,stamp:string){
 const out:Files=new Map()
 const names=Object.entries(menu).filter(([key])=>c[key as keyof typeof menu]).map(([,name])=>name)
 if(!names.length)return out
 const sql=Array.from(files).filter(([file])=>/^sql\/.*\.sql$/i.test(file)).map(([,data])=>decode(data).text).join('\n')
 const conditions=names.map(name=>{
 const matches=[...sql.matchAll(new RegExp("insert into sys_menu values\\('(\\d+)',\\s*'"+name+"',[^\\n]*?,'?\\s*'[MC]',\\s*'0',","gi"))]
 if(matches.length!==1)throw Error('未能唯一匹配可见菜单 '+name+'，请关闭此精简项')
 return "menu_id = "+matches[0][1]+" AND menu_name = '"+name+"'"
 })
 for(const undo of [false,true]){
 const queries=conditions.map(where=>"UPDATE sys_menu SET visible = '"+(undo?0:1)+"' WHERE "+where+" AND visible = '"+(undo?1:0)+"';")
 out.set('sql/custom_'+stamp+(undo?'_rollback':'')+'.sql',Buffer.from('-- 仅适用于与初始化脚本一致的菜单。执行前核对当前可见状态。\n'+queries.join('\n')+'\n'))
 }
 return out
}

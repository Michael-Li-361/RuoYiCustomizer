import {base,Config} from './config'
import {palette,themeNames} from './theme'
import {fonts,loginNames} from './login'
import {homes} from './home'
export const choices:Partial<Record<keyof Config,string[]>>={
 theme:['',...themeNames],loginStyle:['',...loginNames],home:homes,bgMode:['模板','纯色','渐变','图片'],fit:['cover','contain','100% 100%'],position:['模板','左侧','居中','右侧'],titleFont:fonts,font:fonts,logoPos:['left','center','right'],size:['medium','small','mini'],navType:['左侧','混合','顶部'],mark:['色块','竖线','圆角'],userStyle:['圆形','方形'],tagsViewStyle:['卡片','浏览器','下划线'],captcha:['','math','char'],dbType:['','MySQL 5.7','MySQL 8.0']
}
export const imageKeys=['logo','icon','avatar','homeBg','background','navBg'] as const
export const presets=['若依默认','电力行业绿色','科技蓝色','政务管理','简约商务']
export function preset(index:number):Config{
 const style=palette(themeNames[[0,1,2,6,4][index]])
 return {...base,...style,modules:{},loginStyle:loginNames[[0,4,3,5,1][index]],submitColor:style.primary,home:homes[[0,5,4,3,2][index]],showLogo:index>0,copyColor:index===1||index===2?'#ffffff':'#657899'}
}
// 只接受版本化白名单字段。外部模板不能新增 IPC 路径、脚本或凭据字段。
export function config(raw:unknown):Config{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('配置对象无效')
 const obj:Config={...base,modules:{}}
 for(const [key,v] of Object.entries(raw)){
 if(!Object.hasOwn(base,key))throw Error('存在不支持的字段 '+key)
 const k=key as keyof Config,def=base[k]
 if(typeof v!==typeof def||v===null)throw Error('配置类型错误 '+k)
 if(k==='modules'){
 if(Array.isArray(v))throw Error('模块表无效')
 for(const [name,to] of Object.entries(v)){
 if(!/^[\w.-]+$/.test(name)||typeof to!=='string'||!/^[\w.-]{0,100}$/.test(to)||['__proto__','constructor','prototype'].includes(name))throw Error('模块配置无效')
 obj.modules[name]=to
 }
 continue
 }
 if(typeof v==='number'&&(!Number.isInteger(v)||v<0||v>4096))throw Error('尺寸无效 '+k)
 if(typeof v==='string'){
 if(v.includes("{{"))throw Error("配置文字不能包含 Vue 插值起始符 "+k)
 if(choices[k]&&!choices[k]!.includes(v))throw Error('选项无效 '+k)
 if(String(def).startsWith('#')&&!/^#[0-9a-f]{6}$/i.test(v))throw Error('颜色无效 '+k)
 if(imageKeys.some(i=>i===k)){
 if(v&&(v.length>11500000||!/^data:image\/(png|jpeg|x-icon);base64,[\w+/]+=*$/.test(v)))throw Error('图片格式或大小无效')
 }else if(v.length>2048||/[\x00-\x1f]|(?:passw(?:or)?d|pwd|token|secret|api[-_]?key)\s*[:=]|:\/\/[^/]*@/i.test(v))throw Error('不允许控制符或凭据 '+k)
 }
 Object.assign(obj,{[k]:v})
 }
 return obj
}
// 兼容旧版本在本地保存的双大括号文字。导入外部模板仍严格校验。
export function restoreDraft(raw:unknown){
 const updated:string[]=[]
 if(raw && typeof raw==='object' && !Array.isArray(raw)){
   const draft={...raw} as Record<string,unknown>
   for(const [key,value] of Object.entries(draft)){
     if(typeof value==='string' && value.includes('{{')){
       draft[key]=value.replaceAll('{{','｛｛')
       updated.push(key)
     }
   }
   try{
     const settings=config(draft)
     const notice=updated.length?'旧草稿中的双左大括号已转为全角，请核对 '+updated.join('、'):''
     return {settings,notice}
   }catch{
     // 本地草稿可能来自更早版本。让编辑器继续启动，并提示恢复方式。
   }
 }
 return {settings:config(base),notice:'本地草稿与当前版本不兼容，已加载初始配置。可从配置模板重新载入。'}
}

export function verify(c:Config){
 const checks:[string,RegExp,string][]=[
 [c.uiName,/^[a-z0-9][a-z0-9._-]*$/,'前端名称使用小写字母、数字、中划线'],
 [c.author,/^[\w\u3400-\u9fff .@-]+$/,'作者名称无效'],
 [c.context,/^\/[\w/-]*$/,'访问路径应以 / 开头'],
 [c.maxSize,/^[1-9]\d*(KB|MB|GB)$/,'上传大小示例 20MB'],
 [c.redisIndex,/^\d+$/,'Redis 库编号应为整数'],
 [c.timeout,/^\d+(ms|s|m)?$/,'超时示例 10s'],
 [c.proxy,/^https?:\/\/[\w.:-]+(\/[\w/-]*)?$/,'代理地址示例 http://localhost:8088'],
 [c.dbHost,/^[\w.-]+$/,'数据库地址不合法'],[c.database,/^[\w-]+$/,'数据库名称不合法'],
 [c.params,/^\??[\w.%=+&:/-]+$/,'JDBC 参数格式不合法']
 ]
 for(const [value,re,msg] of checks)if(value&&!re.test(value))throw Error(msg)
 if(c.links&&c.links.split(';').some(s=>!/^([^|;]+)\|\/[\w-][\w/-]*$/.test(s)))throw Error('快捷入口格式为 名称|/内部路径，多个用英文分号隔开')
 if(/[<>$]/.test(c.browser||c.title))throw Error('浏览器标题请勿包含尖括号或美元符')
 if(c.params&&/password|passwd|pwd|token|secret|keyStore/i.test(decodeURIComponent(c.params)))throw Error('JDBC 参数包含敏感字段')
}
export function encodeTemplate(c:Config){
 return JSON.stringify({schema:1,settings:config(c)},null,2)
}
export function decodeTemplate(json:string){
 const data=JSON.parse(json)
 if(data.schema!==1)throw Error('无法识别模板版本')
 return config(data.settings)
}

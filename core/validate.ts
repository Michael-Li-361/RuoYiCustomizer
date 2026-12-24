import {posix} from 'node:path'
import {XMLValidator} from 'fast-xml-parser'
import {Files,decode} from './files'
import {identify,Side,yaml,pom} from './scan'
import type {Config} from './config'

export function inspect(files:Files,side:Side,old='',expected?:Config){
 const p=identify(files,side)
 const residual:string[]=[],warnings:string[]=[],encodings:Record<string,number>={}
 if(expected&&side==='back'){
 if(expected.pkg&&p.pkg!==expected.pkg)throw Error('新根包不一致')
 if(expected.config&&p.config!==expected.config)throw Error('配置前缀不一致')
 if(expected.application&&p.application!==expected.application)throw Error('启动类不一致')
 }
 for(const [file,data] of files){
 if(!/\.(java|xml|properties|ya?ml|vm|txt|bat|sh|cmd|json|vue|js|scss|css|html|md|sql)$|\.env\.|LICENSE$/i.test(file))continue
 try{
 const {text,encoding}=decode(data)
 encodings[encoding]=(encodings[encoding]||0)+1
 if(file.endsWith('.xml')&&XMLValidator.validate(text)!==true)throw Error('XML 解析失败')
 if(file.endsWith('.json'))JSON.parse(text)
 if(/\.ya?ml$/.test(file))yaml(text)
 if(file.endsWith('.java')){
 const pkg=text.match(/^\s*package\s+([\w.]+)\s*;/m)?.[1]
 if(pkg&&!file.endsWith('/'+pkg.replaceAll('.','/')+'/'+posix.basename(file)))throw Error('Java 物理目录不匹配')
 const name=text.match(/^\s*public\s+(?:(?:final|abstract|strictfp)\s+)*(?:class|enum|@?interface)\s+(\w+)/m)?.[1]
 if(name&&name+'.java'!==posix.basename(file))throw Error('Java 类名与文件名不一致')
 }
 if(side==='back'&&file.endsWith('pom.xml')){
 const project=pom(data)
 if(project.parent&&(project.parent.artifactId!==p.name||project.parent.version!==p.version))throw Error('父工程名称或版本错误')
 for(const deps of [project.dependencies,project.dependencyManagement?.dependencies]){
 for(const dep of [deps?.dependency].flat())if(dep&&dep.groupId===p.group&&!p.modules.includes(dep.artifactId))throw Error('缺少内部依赖 '+dep.artifactId)
 }
 }
 if(side==='front'&&/\.(vue|js|css|scss)$/.test(file)){
 const refs=text.matchAll(/(?:from\s*|import\s*(?:\(\s*)?|require\(\s*|src=|url\()\s*['"]?((?:~?@\/|\.\.?\/)[\w./-]+)/g)
 for(const [,ref] of refs){
 const target=ref.startsWith('.')?posix.join(posix.dirname(file),ref):ref.replace(/^~?@\//,'src/')
 if(!['','.vue','.js','.json','.scss','/index.vue','/index.js'].some(ext=>files.has(target+ext)))warnings.push(file+' 待确认本地引用 '+ref)
 }
 if(/:has\(|backdrop-filter:|\bgap:/.test(text))warnings.push('Chrome 79 需检查样式降级 '+file)
 }
 if(old&&old!==p.pkg&&text.includes(old)&&!p.pkg?.startsWith(old+'.')&&/\.(java|xml|vm|yml)$/.test(file)){
 // Maven 的 groupId 和 Java 根包可以分别保留或修改。
 const javaReferences=file.endsWith('pom.xml')?text.replace(/<groupId>[^<]*<\/groupId>/g,''):text
 if(javaReferences.split('\n').some(line=>line.includes(old)&&!line.trim().startsWith('*')&&!line.includes('://')&&line.replaceAll(p.pkg!,'').includes(old)))throw Error('存在旧包引用 '+old)
 }
 if(/\bruoyi\b|若依/i.test(text)){
 const category=/LICENSE|\.md$/.test(file)?'许可证或历史说明':/https?:\/\/[^\s]*ruoyi/i.test(text)?'含外部链接':/\.sql$/.test(file)?'需确认的业务内容':'保留配置、组件标识或注释，需复核'
 residual.push(category+' · '+file)
 }
 }catch(e){throw Error(file+' · '+String(e))}
 }
 if(side==='front')for(const path of ['src/assets/logo/logo.png','public/favicon.ico','src/assets/images/login-background.jpg'])if(!files.has(path))throw Error('缺少资源 '+path)
 return {warnings:[...new Set(warnings)],residual,encodings}
}

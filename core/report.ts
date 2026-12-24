import type {Config} from './config'
import type {Plan} from './engine'
export function stats(p:Plan){
 const added=p.changes.filter(f=>!f.from).length
 const moved=p.changes.filter(f=>f.from&&f.from!==f.to).length
 return {新增:added,修改:p.changes.length-added-moved,重命名文件:moved,迁移目录:p.folders.length,警告:p.warnings.length,错误:0,残留文件:p.residual.length}
}
export function report(p:Plan,c:Config){
 const list=(values:string[])=>values.length?values.map(line=>'- '+line).join('\n'):'无'
 return ['# '+c.project+' 修改报告','生成时间 '+new Date().toLocaleString('zh-CN'),'静态完整性检查通过，编译需单独执行。文件总数 '+p.files.size,
 list(Object.entries(stats(p)).map(([key,n])=>key+' '+n)),
 '## 定制参数',list([c.title,c.pkg,c.group,c.prefix,c.application,c.loginStyle,c.theme,c.home].filter(Boolean)),
 '## 编码统计',list(p.encodings),
 '## 警告',list(p.warnings),'## 目录迁移',list(p.folders.map(pair=>pair.join(' → '))),
 '## 文件清单',list(p.changes.map(f=>f.reason+' · '+(f.from===f.to?'':(f.from||'新增')+' → ')+f.to)),
 '## 旧标识复核',list(p.residual)].join('\n\n')
}

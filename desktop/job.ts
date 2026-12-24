import {parentPort,workerData} from 'node:worker_threads'
import {scan,Side} from '../core/scan'
import {mask,plan,publish} from '../core/engine'
import {inspect} from '../core/validate'
import {report,stats} from '../core/report'
import {config} from '../core/templates'

async function run(){
 const {action,inputs,output,settings,cancel,digest,stamp}=workerData
 const start=Date.now()
 const stopped=()=>Atomics.load(new Int32Array(cancel),0)!==0
 function progress(percent:number,label:string){
 if(percent<100&&stopped())throw Error('已取消生成')
 parentPort!.postMessage({progress:{percent,label}})
 }
 if(action==='scan'||action==='check'){
 progress(8,'识别源码结构')
 const projects=await scan(inputs)
 const list=Object.values(projects).map(s=>s.info)
 if(!list.length)throw Error('请先导入项目')
 const checks=action==='check'?Object.values(projects).map(s=>inspect(s.files,s.info.side as Side)):[]
 progress(100,'已识别 '+list.map(p=>p.name+' '+p.version).join('、'))
 return {list,checks}
 }
 const c=config(settings)
 const result=await plan(inputs,output,c,progress,stamp)
 const {files,...view}=result
 if(action==='generate'){
 if(result.digest!==digest)throw Error('文件或配置已变化，请重新预览差异')
 await publish(result,c,report(result,c),stopped,progress)
 }
 return {...view,stamp,stats:stats(result),elapsed:Date.now()-start}
}
run().then(result=>parentPort!.postMessage({result})).catch(e=>parentPort!.postMessage({error:mask(String(e.stack||e))}))

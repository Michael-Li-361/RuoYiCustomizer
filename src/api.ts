export interface Status {percent:number;label:string}
declare global {
 interface Window {desktop:{request:(name:string,data?:unknown)=>Promise<any>;dropped:(files:File[])=>Promise<any>;progress:(fn:(status:Status)=>void)=>void}}
}
export const call=(action:string,data?:unknown)=>window.desktop.request(action,data===undefined?null:JSON.parse(JSON.stringify(data)))
export function template(action:string,name='',settings?:unknown){return call('template',{action,name,settings})}

import {theme} from "./theme"
import {home} from "./home"
import {login} from "./login"
export const base={...login,...theme,...home,
 title:'',english:'',project:'',short:'',version:'',company:'',author:'',description:'',copyright:'',browser:'',top:'',footer:'',
 pkg:'',group:'',artifact:'',prefix:'',brand:'',uiName:'',uiDir:'',serverDir:'',application:'',servlet:'',config:'',jar:'',
 port:'',context:'',webPort:'',proxy:'',upload:'',log:'',captcha:'',maxSize:'',profile:'',
 dbType:'',dbHost:'',dbPort:'',database:'',dbUser:'',params:'',redis:'',redisPort:'',redisIndex:'',timeout:'',
 merged:false,zip:false,front:true,back:true,modules:{} as Record<string,string>
}
export type Config=typeof base

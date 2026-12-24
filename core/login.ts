import type {Config} from './config'
import {escapeHtml} from './backend'
export const html=(s:string)=>escapeHtml(s).replaceAll('{','&#123;').replaceAll('}','&#125;')
export const loginNames=['若依经典','简约商务','左右分栏','深蓝科技','电力行业','政务管理']
export const fonts=['微软雅黑','宋体','黑体','Arial','Georgia','sans-serif']
export const login={
 loginStyle:'',loginTitle:'',subtitle:'',hint:'',userHint:'',passHint:'',submit:'',loginFooter:'',
 background:'',logo:'',icon:'',avatar:'',homeBg:'',navBg:'',
 bgMode:'模板',bgColor:'#eef5ff',bgEnd:'#a3cbff',fit:'cover',overlay:'#001633',opacity:0,brightness:100,
 position:'模板',width:400,height:0,padding:28,radius:12,box:'#ffffff',alpha:100,shadow:true,border:false,glass:false,
 titleFont:'微软雅黑',titleSize:23,titleColor:'#192e51',weight:600,subSize:14,subColor:'#687994',formSize:14,copyColor:'#8392a8',
 inputHeight:42,inputRadius:6,inputBorder:'#d8dfe9',inputBg:'#ffffff',inputIcon:true,focus:'#2365df',
 submitColor:'#2164de',submitEnd:'#2456bc',gradient:false,hover:'#1647ab',submitHeight:44,submitRadius:6,submitSize:15,submitText:'#ffffff',
 logoWidth:48,logoHeight:48,logoPos:'center',showLogo:false
}
export const rgba=(hex:string,a:number)=>'rgba('+[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(',')+','+a/100+')'
// 原创离线插画。内嵌到 CSS，使工作台和 Vue 2 项目共用同一套几何图形。
export function artwork(style:string){
 const tower='<path d="M0 0 L-58 250 H58 Z M-10 55 H10 L-25 108 H25 L-40 172 H40 L-58 250 M-10 55 L25 108 L-40 172 L58 250 M-77 65 H77 L0 15 L-77 65 M-96 122 H96 L0 64 Z"/>'
 const network=Array.from({length:15},(_,i)=>{
 const x=40+i*84,y=370+Math.round(Math.sin(i*1.5)*112)
 return '<path d="M'+x+' '+y+'L640 210 390 620Z"/><circle cx="'+x+'" cy="'+y+'" r="7" fill="white"/>'
 }).join('')
 const shapes=style==='电力行业'?'<g transform="translate(200 305)">'+tower+'</g><g transform="translate(550 383) scale(.68)">'+tower+'</g><path d="M0 290Q53 385 123 370Q340 550 498 427T1030 455M277 370Q435 550 602 427T1250 455"/>'+Array.from({length:37},(_,i)=>'<rect x="'+i*36+'" y="'+(650-(i*73)%120)+'" width="32" height="200"/>').join(''):style==='深蓝科技'?network:'<circle cx="350" cy="410" r="202"/><circle cx="350" cy="410" r="154"/><path d="M160 476L360 361L560 476L360 591Z M160 430L360 315L560 430L360 545Z M160 384L360 269L560 384L360 499Z" fill="white" fill-opacity=".25"/>'
 return 'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720"><g fill="none" stroke="#fff" stroke-width="2" opacity=".45">'+shapes+'</g></svg>')+'")'
}
export function loginCss(c:Config,preview=false){
 const i=Math.max(0,loginNames.indexOf(c.loginStyle))
 const side=i===2||i===4,art=artwork(c.loginStyle)
 const preset=['url('+ (preview?'none':'~@/assets/images/login-background.jpg')+') center/cover #4c6894','#f6f8fc',art+' center/cover,linear-gradient(90deg,#195acb 0%,#3387eb 53%,#f7f9fd 53%)',art+' center/cover,radial-gradient(ellipse at bottom,#105892,#061637)',art+' center/cover,linear-gradient(125deg,#006755,#009b87 48%,#054f5c)','linear-gradient(#124183 0%,#276bba 42%,#edf3fc 42%)'][i]
 const img=c.background?'url("'+(preview?c.background:'~@/assets/images/custom-login.png')+'") center/'+c.fit+' no-repeat':''
 const bg=c.bgMode==='纯色'?c.bgColor:c.bgMode==='渐变'?'linear-gradient(135deg,'+c.bgColor+','+c.bgEnd+')':img||preset
 const pos=({'左侧':'flex-start','右侧':'flex-end','居中':'center'} as Record<string,string>)[c.position]||(side?'flex-end':'center')
 const css=`
 .rc-login{position:relative;display:flex;align-items:center;justify-content:${pos};padding:45px 9%;min-height:100vh;height:auto;box-sizing:border-box;overflow:auto;isolation:isolate;font:${c.formSize}px "${c.titleFont}",sans-serif}
 .rc-login:before,.rc-login:after{content:"";position:absolute;inset:0;top:0;left:0;right:0;bottom:0;z-index:-2;background:${bg};filter:brightness(${c.brightness}%)}
 .rc-login:after{background:${rgba(c.overlay,c.opacity)};z-index:-1;filter:none}
 .rc-login .rc-brand{position:absolute;left:${pos==='flex-start'?'58%':'8%'};top:19%;color:${pos==='flex-start'&&i===2?'#19418d':'white'};max-width:41%;font-size:34px;letter-spacing:2px}
 .rc-brand small{display:block;font-size:16px;margin-top:15px}
 .rc-login .rc-form{box-sizing:border-box;position:relative;width:${c.width}px;max-width:100%;min-height:${c.height}px;padding:${c.padding}px;border-radius:${c.radius}px;background:${rgba(c.box,c.alpha)};border:${c.border?'1px solid #c9daef':'none'};box-shadow:${c.shadow?'0 12px 48px #092d5e24':'none'};${c.glass?'backdrop-filter:blur(16px);':''}}
 .rc-login .rc-form .title{font:${c.weight} ${c.titleSize}px "${c.titleFont}",sans-serif;color:${c.titleColor};margin:0 0 10px;text-align:center}
 .rc-login .rc-sub{font-size:${c.subSize}px;color:${c.subColor};text-align:center;margin:0 0 20px}
 .rc-login .rc-form .el-input,.rc-login .rc-form .el-input__inner{height:${c.inputHeight}px;font-size:${c.formSize}px}
 .rc-login .rc-form .el-input__inner{border:1px solid ${c.inputBorder};border-radius:${c.inputRadius}px;background:${c.inputBg}}
 .rc-login .rc-form .el-input__inner:focus{border-color:${c.focus};outline:none}
 .rc-login .input-icon{display:${c.inputIcon?'inline-block':'none'}}
 .rc-login .rc-form button.el-button{border:0;color:${c.submitText};font-size:${c.submitSize}px;height:${c.submitHeight}px;border-radius:${c.submitRadius}px;background:${c.gradient?'linear-gradient(95deg,'+c.submitColor+','+c.submitEnd+')':c.submitColor}}
 .rc-login .rc-form button.el-button:hover{background:${c.hover}}
 .rc-login .rc-copy{color:${c.copyColor};position:absolute;bottom:10px;width:100%;left:0;text-align:center;font-size:13px}
 .rc-login .rc-logo{text-align:${c.logoPos};margin-bottom:12px}.rc-logo img{width:${c.logoWidth}px;height:${c.logoHeight}px;object-fit:contain}
 @media(max-width:960px){.rc-brand{display:none}.rc-login{justify-content:center;padding:45px 14px}}
 `
 return css
}
export function heading(c:Config,title:string,logo:string){
 return (c.showLogo?'<div class="rc-logo"><img src="'+logo+'" alt="Logo"></div>':'')+'<h3 class="title">'+title+'</h3><div class="rc-sub">'+[c.english,c.subtitle,c.hint].filter(Boolean).map(html).join('<br>')+'</div>'
}
export function loginPage(text:string,c:Config,register:boolean){
 const name=register?'register':'login'
 const title=html(c.loginTitle||c.title)||'{{title}}'
 if(c.userHint)text=text.replace('placeholder="账号"',()=>'placeholder="'+html(c.userHint)+'"')
 if(c.passHint)text=text.replace('placeholder="密码"',()=>'placeholder="'+html(c.passHint)+'"')
 if(c.submit&&!register)text=text.replace('>登 录<',()=>'>'+html(c.submit)+'<')
 if(c.loginFooter)text=text.replace('{{ footerContent }}',()=>html(c.loginFooter))
 if(!c.loginStyle&&!c.background)return text.replace('{{title}}',()=>title)
 if(!text.includes('class="'+name+'-form"'))throw Error('无法识别登录或注册组件')
 const brand=['左右分栏','电力行业'].includes(c.loginStyle)&&c.position!=='居中'?'<strong class="rc-brand">'+title+'<small>'+html(c.english||c.company)+'</small></strong>':''
 return text.replace('class="'+name+'">',()=>'class="'+name+' rc-login">'+brand).replace(name+'-form"',name+'-form rc-form"').replace('el-'+name+'-footer"','el-'+name+'-footer rc-copy"').replace(/<h3 class="title">.*?<\/h3>/,()=>heading(c,title,'@/assets/logo/logo.png'))+'\n<style>\n'+loginCss(c)+'\n</style>\n'
}

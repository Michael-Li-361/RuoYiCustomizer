import {Config} from '../core/config'
import {html,loginCss,heading} from '../core/login'
import {themeCss} from '../core/theme'
import {homeBody,homeCss} from '../core/home'
import mark from '../assets/logo.png'
export const screens=['登录页','注册页','首页','后台管理','表格','表单','弹窗']
const foundation=`
 *{box-sizing:border-box}body{margin:0;font:14px "微软雅黑",sans-serif;color:#37465a}button,input{font:inherit;padding:0 14px;border:1px solid #dbe2ec;background:white;border-radius:5px;cursor:pointer}button:hover{filter:brightness(.94)}
 input{width:100%;cursor:text;height:36px}.rc-form input{margin-bottom:18px}.rc-form button{width:100%;color:white}.rc-form label{display:block;margin-bottom:22px}.rc-form input[type=checkbox]{width:auto;vertical-align:middle;height:auto}
 .sidebar-container{position:fixed;left:0;top:0;bottom:0}.sidebar-logo-container{text-align:center;overflow:hidden;white-space:nowrap}.sidebar-logo{vertical-align:middle;margin-right:12px}.el-menu-item,.el-submenu__title{padding-left:24px;cursor:pointer}
 .el-submenu div{padding-left:50px}.el-menu-item:hover{filter:brightness(1.1)}
 .navbar{padding:0 22px;display:flex;align-items:center;justify-content:space-between}.navbar button{border:none;color:inherit;background:transparent}
 .tags-view-container{padding:3px 15px}.tags-view-item{display:inline-block;padding:0 16px;cursor:pointer}
 .el-form--inline input{width:168px;margin-right:20px}.el-button{margin-right:10px}.el-button--primary{color:white}
 table{border-collapse:collapse;width:100%;margin:18px 0;text-align:left}td,th{padding-left:18px!important}.el-table tr{cursor:pointer}
 .mask{position:fixed;inset:0;background:rgba(8,27,55,.34);padding-top:12vh}.el-dialog{max-width:580px;margin:auto}.el-dialog>*{padding:20px}.el-dialog__title{font-size:18px}.el-dialog input{margin:8px 0 18px}.el-dialog__footer{text-align:right}
 footer{padding:14px 30px;text-align:right}small{line-height:2}
`
export function preview(c:Config,index:number,collapsed:boolean,page:number,query:string){
 const title=html(c.title||'若依管理系统'),logo=c.logo||mark
 const doc=(style:string,body:string)=>'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>'+foundation+style+'</style><body>'+body+'</body></html>'
 const footer=html(c.footer||c.copyright||'Copyright © 2018-2026 RuoYi. All Rights Reserved.')
 if(index<2){
 const t=html(c.loginTitle)||title
 const brand=['左右分栏','电力行业'].includes(c.loginStyle)&&c.position!=='居中'?'<strong class="rc-brand">'+t+'<small>'+html(c.english||c.company)+'</small></strong>':''
 return doc(loginCss(c,true),`<div class="rc-login">${brand}<div class="rc-form">${heading(c,t,logo)}
 <input class="el-input__inner" placeholder="${html(c.userHint)||'账号'}"><input type="password" class="el-input__inner" placeholder="${html(c.passHint)||'密码'}">
 ${index?'<input type="password" class="el-input__inner" placeholder="确认密码">':''}
 <input class="el-input__inner" style="width:65%" placeholder="验证码"><b style="float:right;letter-spacing:5px;font:italic bold 20px Georgia;padding:8px;background:#e3f1fc;color:#3765b5">7 + 1 =</b>
 ${index?'':'<label><input type="checkbox"> 记住密码</label>'}
 <button class="el-button" data-go="2">${index?'注册':html(c.submit)||'登 录'}</button></div><div class="rc-copy">${html(c.loginFooter)||footer}</div></div>`)
 }
 const side=c.navType!=='顶部',width=side?(collapsed?c.collapsed:c.menuWidth):0
 const navLogo=`<div class="sidebar-logo-container"><img class="sidebar-logo" src="${logo}"><b class="sidebar-title">${collapsed&&side?'':html(c.top||c.short)||title}</b></div>`
 const form=`<div class="el-dialog"><div class="el-dialog__header"><b class="el-dialog__title">添加用户</b></div><div class="el-dialog__body">用户名称<input class="el-input__inner" placeholder="请输入用户名称">所属部门<input class="el-input__inner" placeholder="请选择部门">手机号码<input class="el-input__inner" placeholder="请输入手机号码"></div><div class="el-dialog__footer"><button data-go="4" class="el-button">取消</button><button data-go="4" class="el-button el-button--primary">确定</button></div></div>`
 const rows=Array.from({length:8},(_,i)=>`<tr><td>${(page-1)*8+i+1}</td><td>示例用户 ${(page-1)*8+i+1}</td><td>${['开发部','综合部','管理部'][i%3]}</td><td style="color:${c.success}">正常</td><td>2026-03-${12+i}</td><td><button data-go="6" class="el-button--text">修改</button></td></tr>`).filter(v=>!query||v.includes(html(query))).join('')
 const table=`<div class="app-container"><div class="el-form--inline"><span class="el-form-item">用户名称　<span class="el-input"><input id="query" class="el-input__inner" value="${html(query)}" placeholder="请输入用户名称"></span></span>所属部门　<input class="el-input__inner" placeholder="请选择部门"><button class="el-button el-button--primary" id="search">搜索</button><button class="el-button el-button--default" id="reset">重置</button></div>
 <p>${['新增','修改','删除','导出'].map((name,i)=>`<button class="el-button is-plain" data-go="6"><i class="el-icon-${['plus','edit','delete','download'][i]}"></i><span>${name}</span></button>`).join('')}</p>
 <table class="el-table"><thead><tr>${['编号','用户名称','部门','状态','创建日期','操作'].map(s=>'<th>'+s+'</th>').join('')}</tr></thead><tbody>${rows}</tbody></table>
 <div style="text-align:right">共 24 条　${[1,2,3].map(n=>'<button data-page="'+n+'" style="padding:8px 12px;color:'+(page===n?c.primary:'#8090a4')+'">'+n+'</button>').join(' ')}</div></div>`
 return doc(themeCss(c,true)+homeCss(c,true),`<div id="app"><div class="${collapsed?'hideSidebar':''}">${side?`<aside class="sidebar-container">${c.sidebarLogo?navLogo:''}<div class="el-menu-item" data-go="2">⌂　首页</div><div class="el-submenu__title" id="expand">▦　系统管理　　　 ﹀</div><div class="el-submenu"><div class="el-menu-item is-active" data-go="4">用户管理</div><div class="el-menu-item" data-go="5">用户表单</div></div>${c.hideMonitor?'':'<div class="el-menu-item">◫　系统监控</div>'}<div class="el-menu-item">◇　系统工具</div></aside>`:''}
 <div style="margin-left:${width}px"><div class="navbar">${!side&&c.sidebarLogo?navLogo:''}<div><button id="toggle">☰</button> ${c.navType!=='左侧'?'系统管理　　 系统工具':c.breadcrumb?'首页　/　系统管理　/　用户管理':''}</div><div class="right-menu-item">${c.hideSearch?'':'搜索　'} 通知　 ◉　管理员</div></div>
 ${c.tagsView?'<div class="tags-view-container"><span class="tags-view-item" data-go="2">首页</span><span class="tags-view-item active" data-go="4">用户管理　×</span></div>':''}
 <main class="app-main">${index===2?homeBody(c,true):index===5?form:table}</main>${c.footerVisible&&!c.hideFooter?'<footer>'+footer+'</footer>':''}</div></div>${index===6?'<div class="mask">'+form+'</div>':''}</div>`)
}

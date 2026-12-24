import type {Config} from './config'
export const themeNames=['若依原始','电力行业绿色','科技蓝色','深蓝商务','清新浅色','青绿色','政务蓝白','深色']
export const theme={
 theme:'',primary:'#409eff',accent:'#396bce',success:'#16a574',warning:'#e89921',danger:'#e14b56',page:'#f4f6fa',panel:'#ffffff',font:'微软雅黑',fontSize:14,size:'medium',space:14,cardRadius:8,cardShadow:true,inset:20,
 navType:'左侧',sidebarLogo:true,fixedHeader:true,breadcrumb:true,tagsView:true,tagsIcon:false,tagsViewPersist:false,dynamicTitle:false,showSettings:true,footerVisible:false,
 menuWidth:212,collapsed:54,level1:50,level2:44,menu:'#1a1f2e',subMenu:'#141824',menuText:'#bfcbd9',menuIcon:'#99adc7',menuHover:'#273954',selected:'#409eff',selectedText:'#ffffff',mark:'色块',menuSize:14,logoBg:'#1a1f2e',logoSize:30,systemSize:16,
 navHeight:50,nav:'#ffffff',navEnd:'#ffffff',navGradient:false,navText:'#243754',navSize:14,userStyle:'圆形',tools:'#435572',
 tagsViewStyle:'卡片',tagHeight:34,tagRadius:4,tagActive:'#409eff',tag:'#ffffff',tagText:'#344764',tagGap:6,
 headerBg:'#f4f7fb',headerText:'#334461',headerHeight:44,headerSize:14,headerWeight:600,rowHeight:46,rowText:'#374968',rowSize:14,line:'#e5eaf2',odd:'#ffffff',even:'#f8fafe',rowHover:'#edf4ff',current:'#e4efff',stripe:true,tableBorder:true,compact:false,
 queryBg:'#ffffff',queryPadding:12,queryWidth:172,queryHeight:36,queryRadius:5,queryGap:14,search:'#409eff',reset:'#67768c',create:'#409eff',edit:'#12a47e',remove:'#ef5050',exportBtn:'#db911d',buttonHeight:34,buttonRadius:5,buttonSize:14,
 dialogHead:'#f3f6fb',dialogText:'#253b60',dialogHeight:56,dialogRadius:10,dialogBg:'#ffffff',dialogFoot:'#f8fafe',dialogShadow:true
}
export function palette(name:string){
 const index=themeNames.indexOf(name)
 if(index<=0)return {...theme,theme:name}
 const [primary,menu,page,nav,headerBg]=[
 ['#008771','#083f42','#edf5f3','#ffffff','#e6f4ef'],
 ['#1369e9','#102751','#eef4fe','#1358c1','#e5efff'],
 ['#3259a3','#12223c','#f1f3f8','#172d52','#e9edf5'],
 ['#5772d1','#ffffff','#f4f6fc','#ffffff','#eff3ff'],
 ['#0796a0','#103844','#effafb','#ffffff','#e5f6f7'],
 ['#155daa','#f9fbff','#eef3fa','#16589e','#e3effb'],
 ['#478bef','#131a27','#0e1420','#1a2332','#283449']
 ][index-1]
 const dark=index===7,light=index===4||index===6
 const panel=dark?'#1b2535':'#ffffff',ink=dark?'#e0e8f4':'#324663'
 const navText=nav===panel?ink:'#ffffff',menuText=light?ink:'#deebf5'
 return {...theme,theme:name,primary,menu,page,nav,headerBg,panel,navText,tools:navText,menuText,menuIcon:menuText,logoBg:menu,subMenu:menu,menuHover:light?headerBg:primary,selected:primary,tagActive:primary,tag:panel,tagText:ink,dialogHead:headerBg,dialogText:ink,dialogFoot:page,dialogBg:panel,queryBg:panel,search:primary,create:primary,accent:primary,headerText:ink,rowText:ink,odd:panel,even:page,rowHover:headerBg,current:headerBg,line:dark?'#374457':'#dee6ee'}
}
export function themeCss(t:Config,preview=false){
 const nav=t.navBg?'url("'+(preview?t.navBg:'~@/assets/images/custom-nav.png')+'") center/cover':t.navGradient?'linear-gradient(95deg,'+t.nav+','+t.navEnd+')':t.nav
 const shadow='0 5px 22px rgba(21,48,86,.09)'
 const line=t.tableBorder?'1px solid '+t.line:'0'
 const underline=t.tagsViewStyle==='下划线'
 // 对 Element UI 的内联主题色和局部 scoped 样式作有限覆盖，保留业务组件的事件和权限指令。
 const css=`
 body,#app .main-container,.app-main{background:${t.page};color:${t.rowText};font:${t.fontSize}px "${t.font}",sans-serif}
 .app-main{padding:${t.space}px}
 .app-container,.el-card{background:${t.panel};color:${t.rowText};padding:${t.inset}px;border-radius:${t.cardRadius}px;box-shadow:${t.cardShadow?shadow:'none'}}
 #app .sidebar-container,#app .sidebar-container .el-menu{background:${t.menu};width:${t.menuWidth}px}
 #app .hideSidebar .sidebar-container,#app .hideSidebar .sidebar-container .el-menu{width:${t.collapsed}px}
 #app .hideSidebar:not(.mobile) .main-container:not(.sidebarHide){margin-left:${t.collapsed}px}
 #app .sidebar-container .el-menu-item,#app .sidebar-container .el-submenu__title{height:${t.level1}px;line-height:${t.level1}px;background:${t.menu};color:${t.menuText};font-size:${t.menuSize}px}
 #app .sidebar-container .el-submenu .el-menu-item{height:${t.level2}px;line-height:${t.level2}px;background:${t.subMenu}}
 #app .sidebar-container .svg-icon,#app .sidebar-container i{color:${t.menuIcon}}
 #app .sidebar-container .el-menu-item:hover,#app .sidebar-container .el-submenu__title:hover{background:${t.menuHover}}
 #app .sidebar-container .el-menu-item.is-active{background:${t.selected};color:${t.selectedText};border-left:${t.mark==='竖线'?'4px solid '+t.selectedText:'none'};border-radius:${t.mark==='圆角'?10:0}px}
 #app .sidebar-logo-container{background:${t.logoBg};height:${t.navHeight}px;line-height:${t.navHeight}px}
 #app .sidebar-logo{height:${t.logoSize}px;width:${t.logoSize}px}
 #app .sidebar-title{font-size:${t.systemSize}px;color:${t.menuText}}
 #app .navbar{background:${nav};height:${t.navHeight}px;color:${t.navText};font-size:${t.navSize}px}
 #app .navbar .right-menu,#app .navbar .app-breadcrumb{line-height:${t.navHeight}px;height:${t.navHeight}px}
 #app .navbar .el-breadcrumb__inner,#app .navbar .user-nickname,#app .navbar .el-menu-item{color:${t.navText};font-size:${t.navSize}px}
 #app .navbar .user-avatar{border-radius:${t.userStyle==='圆形'?'50%':'4px'}}
 #app .navbar .svg-icon,#app .navbar .right-menu-item{color:${t.tools}}
 #app .tags-view-container{height:${t.tagHeight}px;background:${t.panel}}
 #app .tags-view-item{height:${t.tagHeight-6}px;line-height:${t.tagHeight-6}px;border-radius:${t.tagRadius}px;margin-right:${t.tagGap}px;background:${t.tag};color:${t.tagText}}
 #app .tags-view-item.active{background:${underline?t.tag:t.tagActive};color:${underline?t.tagActive:'#fff'};border-bottom:2px solid ${t.tagActive}}
 .fixed-header+.app-main{margin-top:${t.navHeight}px;height:calc(100vh - ${t.navHeight}px)}
 .hasTagsView .fixed-header+.app-main{margin-top:${t.navHeight+t.tagHeight}px;height:calc(100vh - ${t.navHeight+t.tagHeight}px)}
 .app-main .el-table,.el-table td.el-table__cell,.el-table th.el-table__cell,.el-table td,.el-table th{border:${line};color:${t.rowText};font-size:${t.rowSize}px;padding:${t.compact?0:5}px;height:${t.compact?Math.max(24,t.rowHeight-10):t.rowHeight}px}
 .el-table thead th.el-table__cell,.el-table thead th{background:${t.headerBg};color:${t.headerText};height:${t.headerHeight}px;font-size:${t.headerSize}px;font-weight:${t.headerWeight}}
 .el-table tbody tr:nth-child(odd)>td{background:${t.odd}}
 .el-table tbody tr:nth-child(even)>td{background:${t.stripe?t.even:t.odd}}
 .el-table tbody tr:hover>td{background:${t.rowHover}}
 .el-table tbody tr.current-row>td{background:${t.current}}
 .el-form--inline{background:${t.queryBg};padding:${t.queryPadding}px}
 .el-form--inline .el-form-item{margin-right:${t.queryGap}px}
 .el-form--inline .el-input{width:${t.queryWidth}px}
 .el-form--inline .el-input__inner,.el-dialog .el-input__inner{height:${t.queryHeight}px;border-radius:${t.queryRadius}px;background:${t.panel};color:${t.rowText};border:1px solid ${t.line}}
 .el-form-item__label,.el-dialog__body{color:${t.rowText}}
 .el-button:not(.el-button--text){height:${t.buttonHeight}px;border-radius:${t.buttonRadius}px;font-size:${t.buttonSize}px}
 .el-button--primary{background:${t.primary};border-color:${t.primary}}
 .el-button--text{color:${t.accent}}
 .el-button--success{color:${t.success}}
 .el-button--danger{color:${t.danger}}
 .el-button--warning{color:${t.warning}}
 .el-form--inline .el-button--primary{background:${t.search};border-color:${t.search}}
 .el-form--inline .el-button--default{color:${t.reset}}
 .el-dialog{background:${t.dialogBg};border-radius:${t.dialogRadius}px;overflow:hidden;box-shadow:${t.dialogShadow?shadow:'none'}}
 .el-dialog__header{background:${t.dialogHead};height:${t.dialogHeight}px}
 .el-dialog__title{color:${t.dialogText}}
 .el-dialog__footer{background:${t.dialogFoot}}
 ${[['plus',t.create],['edit',t.edit],['delete',t.remove],['download',t.exportBtn]].map(([name,color])=>'.el-button.is-plain .el-icon-'+name+',.el-button.is-plain .el-icon-'+name+'+span{color:'+color+'}').join('\n')}
 `
 return css.replace(/([;}])/g,(ch,i)=>ch===';'||css[i-1]!==';'?' !important'+ch:ch).replace(/ !important !important/g,' !important')
}

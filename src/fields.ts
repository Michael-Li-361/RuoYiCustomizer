import type {Config} from '../core/config'
type Field=keyof Config
export function group(title:string,s:string){
 return {title,fields:s.split(' ').map(item=>{
 const [key,label,hint]=item.split(':')
 return {key:key as Field,label,hint}
 })}
}
export const pages:Record<number,ReturnType<typeof group>[]>={
1:[group('系统信息','title:系统中文名称:智慧电力管理平台 english:系统英文名称 project:项目英文名称:power-grid short:项目简称 version:项目版本:1.0.0 author:开发作者 company:开发单位 description:系统描述 copyright:系统版权'),
group('标题联动 · 留空跟随系统名称','browser:浏览器标题 top:导航栏标题 loginTitle:登录页标题 footer:页面底部文字:默认使用系统版权'),
group('品牌资源','logo:系统标志 icon:浏览器图标:留空自动从标志生成')],
2:[group('工程标识','prefix:模块前缀:powergrid pkg:Java根包名:com.zcdl.powergrid group:Maven组标识 artifact:父工程标识 brand:Java类名前缀:PowerGrid application:主启动类 servlet:Servlet启动类 jar:打包名称:不含扩展名 config:属性前缀:留空保留原前缀'),group('目录与前端工程','uiName:前端项目名称 uiDir:前端目录 serverDir:后端目录 author:项目作者')],
3:[group('运行环境','port:服务端口:8088 context:访问路径:/ webPort:前端端口:8089 proxy:前端开发代理 upload:上传路径 log:日志目录 version:项目版本 captcha:验证码 maxSize:上传限制:20MB profile:运行环境:druid'),
group('MySQL · 修改后密码读取 DB_PASSWORD','dbType:数据库类型 dbHost:服务器 dbPort:端口 database:数据库名 dbUser:用户名 params:连接参数:禁止填写密码'),
group('Redis','redis:服务器 redisPort:端口 redisIndex:数据库编号 timeout:超时时间:10s')],
4:[group('登录模板','loginStyle:页面风格 loginTitle:中文标题 english:英文标题 subtitle:副标题 hint:登录提示语 userHint:账号提示 passHint:密码提示 submit:登录按钮 loginFooter:底部版权'),
group('页面背景','background:背景图 bgMode:背景类型 bgColor:背景色 bgEnd:渐变末色 fit:填充方式 overlay:遮罩颜色 opacity:遮罩透明度 brightness:亮度'),
group('登录框','position:位置 width:宽度 height:最小高度 padding:内边距 radius:圆角 box:背景颜色 alpha:背景不透明度 shadow:阴影 border:边框 glass:毛玻璃'),
group('字体','titleFont:字体 titleSize:标题字号 titleColor:标题颜色 weight:标题字重 subSize:副标题字号 subColor:副标题颜色 formSize:表单字号 copyColor:版权颜色'),
group('输入框','inputHeight:高度 inputRadius:圆角 inputBorder:边框颜色 inputBg:背景色 inputIcon:图标 focus:焦点颜色'),
group('登录按钮','submitColor:背景色 gradient:渐变 submitEnd:渐变末色 hover:悬停颜色 submitHeight:高度 submitRadius:圆角 submitSize:字号 submitText:文字颜色'),
group('标志','showLogo:显示标志 logo:上传标志 logoWidth:宽度 logoHeight:高度 logoPos:位置')],
5:[group('主题与布局','theme:主题风格 primary:主色 accent:辅助色 success:成功 warning:警告 danger:危险 page:页面背景 panel:内容背景 font:全局字体 fontSize:字号 size:组件尺寸 space:页面间距 cardRadius:卡片圆角 cardShadow:卡片阴影 inset:内容内边距'),
group('导航模式','navType:导航布局 sidebarLogo:显示标志 fixedHeader:固定顶部 breadcrumb:面包屑 tagsView:标签页 tagsIcon:标签图标 tagsViewPersist:持久化标签 dynamicTitle:动态标题 showSettings:布局设置 footerVisible:底部版权'),
group('左侧菜单','menuWidth:菜单宽度 collapsed:折叠宽度 level1:一级高度 level2:二级高度 menu:菜单背景 subMenu:子菜单背景 menuText:文字 menuIcon:图标 menuHover:悬停 selected:选中背景 selectedText:选中文字 mark:选中标识 menuSize:菜单字号 logoBg:标志区背景 logoSize:标志尺寸 systemSize:标题大小'),
group('顶部导航栏','navHeight:高度 nav:背景 navBg:背景图片 navGradient:渐变 navEnd:渐变末色 navText:文字 top:系统标题 logo:系统标志 navSize:字号 userStyle:头像样式 tools:工具图标'),
group('标签页','tagsViewStyle:标签风格 tagHeight:高度 tagRadius:圆角 tagActive:选中颜色 tag:未选中颜色 tagText:标签文字 tagGap:间距'),
group('数据表格','headerBg:表头背景 headerText:表头文字 headerHeight:表头高度 headerSize:表头字号 headerWeight:表头字重 rowHeight:行高 rowText:文字颜色 rowSize:字号 line:边框 odd:奇数行 even:偶数行 rowHover:悬停行 current:选中行 stripe:斑马纹 tableBorder:启用边框 compact:紧凑模式'),
group('查询与按钮','queryBg:查询背景 queryPadding:内边距 queryWidth:输入框宽度 queryHeight:高度 queryRadius:圆角 queryGap:间距 search:查询 reset:重置 create:新增 edit:修改 remove:删除 exportBtn:导出 buttonHeight:按钮高度 buttonRadius:按钮圆角 buttonSize:按钮字号'),
group('弹窗','dialogHead:标题背景 dialogText:标题文字 dialogHeight:标题高度 dialogRadius:圆角 dialogBg:弹窗背景 dialogFoot:底部背景 dialogShadow:弹窗阴影')],
6:[group('首页内容','home:首页模板 homeTitle:首页标题 welcome:欢迎语 intro:系统介绍 company:企业名称 homeBg:背景图片 clock:显示时间 user:当前用户 links:快捷入口:个人中心|/user/profile custom:自定义文字 notes:系统说明')],
7:[group('隐藏页面元素','hideSite:官网入口 hideGit:源码入口 hideDoc:文档入口 hidePromo:框架宣传 hideSettings:布局设置 hideScreen:全屏按钮 hideSearch:顶部搜索 hideSize:大小切换 hideTheme:主题切换 hideFooter:底部版权 avatar:默认头像 home:替换首页'),group('生成菜单隐藏与回滚 SQL','hideGen:代码生成器 hideMonitor:系统监控 hideOnline:在线用户 hideJob:定时任务 hideApi:接口文档')]
}
export const aliases:Record<string,string>={left:'左对齐',right:'右对齐',center:'居中',math:'算术',char:'字符',cover:'覆盖',contain:'完整显示','100% 100%':'拉伸',medium:'常规',small:'小型',mini:'紧凑'}

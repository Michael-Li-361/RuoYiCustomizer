# Windows 打包说明

1. 在 Windows x64 安装 Node.js 24 和 npm，再解压修改器源码。
2. 双击或在命令提示符运行 `build-win.bat`。脚本会安装锁定依赖，检查类型、运行测试并执行 `npm run dist:win`。首次构建需要下载 Electron 和 electron-builder 资源。
3. 在 `release` 目录取出「若依框架定制工具.exe」，可将单个 EXE 拷贝到目标 Windows 电脑。开发调试可运行 `start-dev.bat`，回归可运行 `test.bat`。

命令行方式为 `npm ci` 后执行 `npm run dist:win`。打包使用 electron-builder 的 x64 portable 目标。交付包的 NSIS 解包器使用 PE32 格式，内部 Electron 应用使用 PE32+ x86-64。首次启动会将运行资源解包至临时目录，请预留可写空间。

Ubuntu 上跨平台构建需要 Wine。当前构建机仅安装了 64 位 Wine，资源编辑阶段使用 electron-builder 自带的 x64 rcedit。Windows 本地打包无需这项适配。

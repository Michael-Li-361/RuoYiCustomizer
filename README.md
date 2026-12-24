# 若依框架定制工具

RuoYiCustomizer 是一个离线运行的桌面应用。它识别 Vue 2 + Element UI 和 Java 8 + Spring Boot 2 的若依源码，在新目录生成定制工程，附带可审阅的差异、校验结果和修改报告。

- [使用说明](docs/使用说明.md)
- [功能清单](docs/功能清单.md)
- [开发说明](docs/开发说明.md)
- [Windows 打包说明](docs/Windows打包说明.md)
- [已知问题](docs/已知问题.md)
- [第三方依赖及许可证说明](docs/第三方依赖及许可证说明.md)

## 开发

安装 Node.js 24 和 npm。运行 `npm ci` 安装锁定版本，`npm run dev` 启动，`npm run typecheck` 检查类型，`npm test` 运行核心测试。Windows 下可运行 `start-dev.bat`、`test.bat`、`build-win.bat`。

Windows 便携版无需安装 Node.js 或 Java。生成后的若依工程有自己的开发与运行环境要求。

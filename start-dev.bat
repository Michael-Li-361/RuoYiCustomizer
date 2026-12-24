@echo off
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul
pushd "%~dp0" || exit /b 1
where node >nul 2>&1 || goto :missing
where npm >nul 2>&1 || goto :missing
node -e "if (Number(process.versions.node.split('.')[0]) < 24) process.exit(1)" || goto :missing
echo 正在安装锁定的依赖并启动开发版。
call npm ci || goto :failed
call npm run dev || goto :failed
popd
exit /b 0

:missing
echo 请安装 Node.js 24 和 npm，并确认已加入 PATH。 1>&2
goto :failed

:failed
echo 命令未完成，请查看以上错误信息。 1>&2
popd
exit /b 1

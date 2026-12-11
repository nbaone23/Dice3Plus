@echo off
chcp 65001 >nul
set "PATH=C:\Program Files\nodejs;%PATH%"
cd /d "%~dp0"
echo ===================================================
echo   正在啟動《三線骰局 Dice Trio》本地 HTTP 網頁伺服器...
echo   啟動後將自動開啟瀏覽器 (http://localhost:5173)
echo ===================================================
call npm.cmd run dev -- --open
pause

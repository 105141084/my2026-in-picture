@echo off
chcp 65001 >nul
cd /d "%~dp0"
start "2026-Yearbook-Server" /min cmd /c "python -m http.server 4173 --bind 127.0.0.1"
timeout /t 1 /nobreak >nul
start "" "http://127.0.0.1:4173"
echo.
echo 2026 青春存档已启动：http://127.0.0.1:4173
echo 关闭弹出的本地服务器窗口即可停止预览。
timeout /t 3 /nobreak >nul

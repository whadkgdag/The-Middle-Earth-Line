@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动本地服务器 http://127.0.0.1:8080 ...
start "" http://127.0.0.1:8080/index.html
python -m http.server 8080 2>nul || py -m http.server 8080
pause
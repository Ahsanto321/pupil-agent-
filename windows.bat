@echo off
setlocal

title PUPIL AGENT
color 0B
cd /d "%~dp0"

echo ============================================================
echo                      PUPIL AGENT
echo                YOUR LOCAL AI WORKSPACE
echo ============================================================
echo.

set "APP=%~dp0app"
set "NODE=%APP%\tools\node-win\node.exe"
set "SERVE=%~dp0scripts\server\serve.cjs"

if not exist "%NODE%" (
    echo [!] Node not found
    pause
    exit /b 1
)

if not exist "%SERVE%" (
    echo [!] Server missing
    pause
    exit /b 1
)

echo [OK] Ready
echo.
echo Web UI: http://localhost:1420
echo.

start "" "http://localhost:1420"
"%NODE%" "%SERVE%"

pause

@echo off
title Network Dashboard
cd /d "%~dp0"

:: Kill any existing server on port 3847
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3847 ^| findstr LISTENING 2^>nul') do (
    taskkill /F /PID %%a >nul 2>&1
)

:: Start server in background
start /min "" "C:\Program Files\nodejs\node.exe" server.js

:: Wait for server to be ready, then open browser
timeout /t 2 /nobreak >nul
start "" "http://localhost:3847"

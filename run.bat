@echo off
title DigiManager - Development Mode

:: Check for Administrative privileges (Required because DigiManager requires Administrator)
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo [DigiManager] Requesting Administrator privileges...
    powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process '%~f0' -Verb RunAs"
    exit /b
)

:: Ensure working directory is this folder
cd /d "%~dp0"

:: Ensure development tools are in PATH
set "PATH=C:\Program Files\CMake\bin;%USERPROFILE%\.cargo\bin;C:\Program Files\nodejs;%PATH%"

echo ================================================================
echo Starting DigiManager in Development Mode (Administrator)...
echo Working Directory : %CD%
echo ================================================================
echo.

call npm run tauri dev
echo.
echo DigiManager process ended.
pause

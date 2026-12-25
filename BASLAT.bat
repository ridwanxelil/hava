@echo off
chcp 65001 >nul
echo Fotograflar hazirlaniyor...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0hazirla.ps1"
if errorlevel 1 pause

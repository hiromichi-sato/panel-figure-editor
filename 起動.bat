@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0update-fonts.ps1"
start "" "%~dp0index.html"

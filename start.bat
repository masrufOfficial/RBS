@echo off
title RBS localhost
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0ops\scripts\start-local.ps1" %*
if errorlevel 1 pause

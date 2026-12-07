@echo off
chcp 65001 >nul
cd /d "%~dp0"
if exist "JP-Nest-Agent.exe" (
  "JP-Nest-Agent.exe"
) else (
  python -u agent.py
)
pause

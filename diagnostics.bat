@echo off
cd /d "%~dp0"
setlocal
if not exist backend\.venv\Scripts\python.exe goto fail
backend\.venv\Scripts\python.exe backend\launcher.py diagnostics || goto fail
if not defined NEXUS_NO_BROWSER pause
exit /b 0
:fail
echo NEXUS diagnostics failed. Check Python 3.13, setup.bat and docs\TROUBLESHOOTING.md.
if not defined NEXUS_NO_BROWSER pause
exit /b 1

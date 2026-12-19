@echo off
cd /d "%~dp0"
setlocal
if not exist backend\.venv\Scripts\python.exe python -m venv backend\.venv
if errorlevel 1 goto fail
backend\.venv\Scripts\python.exe -m pip install --cache-dir .cache\pip -r backend\requirements.txt || goto fail
cd frontend
call npm.cmd ci --cache ..\.cache\npm --no-audit --no-fund || goto fail
call npm.cmd run build || goto fail
echo Ready. Open start.bat.
if not defined NEXUS_NO_BROWSER pause
exit /b 0
:fail
echo NEXUS setup failed. Check Python 3.13, setup.bat and docs\TROUBLESHOOTING.md.
if not defined NEXUS_NO_BROWSER pause
exit /b 1

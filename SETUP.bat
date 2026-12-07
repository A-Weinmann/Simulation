@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
  py -3 -c "import sys; print('Python',sys.version); assert sys.version_info >= (3,10)"
  if not errorlevel 1 goto :ready
)
where python >nul 2>nul
if not errorlevel 1 (
  python -c "import sys; print('Python',sys.version); assert sys.version_info >= (3,10)"
  if not errorlevel 1 goto :ready
)
where node >nul 2>nul
if errorlevel 1 goto :missing
node --version
if errorlevel 1 goto :missing
:ready
echo Setup complete. A local Python or Node.js server is available.
echo No third-party packages are required. Double-click START.bat to open the dashboard.
pause
exit /b 0
:missing
echo Install Python 3.10 or newer or Node.js 18 or newer, then run this file again.
pause
exit /b 1


@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 -c "import sys; print('Python',sys.version); assert sys.version_info >= (3,10)"
  if errorlevel 1 goto :missing
  echo Setup complete. No third-party packages are required.
  echo Double-click START.bat to open the dashboard.
  pause
  exit /b 0
)
where python >nul 2>nul
if %errorlevel%==0 (
  python -c "import sys; print('Python',sys.version); assert sys.version_info >= (3,10)"
  if errorlevel 1 goto :missing
  echo Setup complete. No third-party packages are required.
  echo Double-click START.bat to open the dashboard.
  pause
  exit /b 0
)
:missing
echo Python 3.10 or newer is required. Install it, then run this file again.
pause
exit /b 1

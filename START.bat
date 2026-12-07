@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 serve.py
  if not errorlevel 1 goto :eof
)
where python >nul 2>nul
if %errorlevel%==0 (
  python serve.py
  if not errorlevel 1 goto :eof
)
where node >nul 2>nul
if %errorlevel%==0 (
  node serve.js
  goto :eof
)
echo No usable Python or Node.js runtime was found.
echo Run SETUP.bat for the supported options, then try START.bat again.
pause


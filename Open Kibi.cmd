@echo off
setlocal
cd /d "%~dp0"
set "ELECTRON_RUN_AS_NODE="
if not exist ".env" copy /Y ".env.example" ".env" >nul
if not exist "node_modules\electron\dist\electron.exe" (
  call npm ci
  if errorlevel 1 goto problem
)
if not exist "dist\index.html" (
  call npm run build
  if errorlevel 1 goto problem
)
start "" "%~dp0node_modules\electron\dist\electron.exe" . --pet-only
exit /b 0
:problem
echo Please check the setup steps in README.md.
pause
exit /b 1

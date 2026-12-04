@echo off
title Demir Player
cd /d "%~dp0"
set "PATH=C:\Program Files\nodejs;%PATH%"
set "ELECTRON_RUN_AS_NODE="
if not exist "dist\index.html" (
  echo Demir Player ilk kez derleniyor...
  call npm.cmd run build
)
set "NODE_ENV=production"
start "" "node_modules\electron\dist\electron.exe" .

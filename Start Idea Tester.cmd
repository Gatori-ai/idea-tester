@echo off
rem Double-click to start Idea Tester on Windows. It opens the page in your browser.
rem Keep this window open while you use the page; close it to stop.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Idea Tester needs Node 20 or later. Install it from https://nodejs.org, then double-click this file again.
  pause
  exit /b 1
)
node bin\ideas.mjs serve --open
pause

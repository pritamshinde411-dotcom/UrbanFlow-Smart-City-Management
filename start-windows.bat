@echo off
setlocal
set "ROOT=%~dp0"
cd /d "%ROOT%"
title UrbanFlow Launcher

echo ==================================================
echo   URBANFLOW - SMART CITY OPERATIONS PLATFORM
echo ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo ERROR: Node.js was not found. Install Node.js 18 or newer, then reopen VS Code.
  pause
  exit /b 1
)
where javac >nul 2>nul
if errorlevel 1 (
  echo ERROR: Java JDK was not found. Install JDK 17 or newer and ensure javac is on PATH.
  pause
  exit /b 1
)

where py >nul 2>nul
if not errorlevel 1 (
  start "UrbanFlow Python Analytics" cmd /k "cd /d ""%ROOT%"" && py -3 ""%ROOT%services\python\analytics.py"""
) else (
  where python >nul 2>nul
  if errorlevel 1 (
    echo ERROR: Python 3 was not found. Install Python 3 and add it to PATH.
    pause
    exit /b 1
  )
  start "UrbanFlow Python Analytics" cmd /k "cd /d ""%ROOT%"" && python ""%ROOT%services\python\analytics.py"""
)

if not exist "%ROOT%services\java\out" mkdir "%ROOT%services\java\out"
echo Compiling Java municipal workflow service...
javac -d "%ROOT%services\java\out" "%ROOT%services\java\MunicipalWorkflowService.java"
if errorlevel 1 (
  echo ERROR: Java compilation failed. Check the Java window and installed JDK.
  pause
  exit /b 1
)
start "UrbanFlow Java Workflow" cmd /k "cd /d ""%ROOT%"" && java -cp ""%ROOT%services\java\out"" MunicipalWorkflowService"
timeout /t 2 /nobreak >nul
start "UrbanFlow Node API + Dashboard" cmd /k "cd /d ""%ROOT%"" && node server.js"

echo.
echo Services are launching in separate windows.
echo Open http://127.0.0.1:3000 in your browser.
echo Keep all three service windows open while using UrbanFlow.
echo.
endlocal

@echo off
setlocal enabledelayedexpansion

echo ====================================
echo  Starting AceBadminton Dev Servers
echo ====================================

:: Get script directory
set "SCRIPT_DIR=%~dp0"
set "SCRIPT_DIR=%SCRIPT_DIR:~0,-1%"

set "BACKEND_PORT=3000"
set "FRONTEND_PORT=5173"

:: --- 1. Detect services already running (do NOT start duplicates) ---
set "BACKEND_RUNNING=0"
for /f "tokens=5" %%a in ('netstat -ano ^| findstr /c:":%BACKEND_PORT% " ^| findstr "LISTENING"') do set "BACKEND_RUNNING=1"

set "FRONTEND_RUNNING=0"
for /f "tokens=5" %%a in ('netstat -ano ^| findstr /c:":%FRONTEND_PORT% " ^| findstr "LISTENING"') do set "FRONTEND_RUNNING=1"

if "!BACKEND_RUNNING!"=="1" echo [INFO] BACKEND already running on http://localhost:%BACKEND_PORT% - not starting a duplicate.
if "!FRONTEND_RUNNING!"=="1" echo [INFO] FRONTEND already running on http://localhost:%FRONTEND_PORT% - not starting a duplicate.

if "!BACKEND_RUNNING!"=="1" if "!FRONTEND_RUNNING!"=="1" goto :both_running

:: --- 2. Sanity checks before starting ---
if not exist "%SCRIPT_DIR%\backend\package.json" (
    echo [ERROR] Backend not found at "%SCRIPT_DIR%\backend". This script must sit at the project root.
    goto :end
)
if not exist "%SCRIPT_DIR%\frontend\package.json" (
    echo [ERROR] Frontend not found at "%SCRIPT_DIR%\frontend". This script must sit at the project root.
    goto :end
)
where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] npm not found in PATH. Install Node.js or fix your PATH.
    goto :end
)

:: --- 3. Start BACKEND first (only if not already running) ---
if "!BACKEND_RUNNING!"=="1" goto :start_frontend

echo Starting BACKEND in a new window (http://localhost:%BACKEND_PORT%)...
start "BACKEND - AceBadminton API :%BACKEND_PORT%" /d "%SCRIPT_DIR%\backend" cmd /k "echo Starting BACKEND (npm run dev in backend)\02& npm run dev"

:: Wait for the backend to actually listen (up to ~30s) so the frontend
:: starts AFTER the backend startup command has been launched and is reachable.
set "BACKEND_UP=0"
for /l %%i in (1,1,30) do (
    if "!BACKEND_UP!"=="1" goto :backend_done
    for /f "tokens=5" %%b in ('netstat -ano ^| findstr /c:":%BACKEND_PORT% " ^| findstr "LISTENING"') do set "BACKEND_UP=1"
    timeout /t 1 /nobreak >nul
)
:backend_done
if "!BACKEND_UP!"=="1" (
    echo [OK] BACKEND is now listening on http://localhost:%BACKEND_PORT%
) else (
    echo [ERROR] BACKEND did not start listening on port %BACKEND_PORT% within 30 seconds.
    echo [ERROR] Open the window titled "BACKEND - AceBadminton API :%BACKEND_PORT%" to see the error.
    echo [ERROR] Common causes: missing backend\node_modules (run "npm install" in backend),
    echo         missing backend\.env, or port %BACKEND_PORT% blocked by another app.
)

:: --- 4. Start FRONTEND (only if not already running) ---
:start_frontend
if "!FRONTEND_RUNNING!"=="1" goto :finish

echo Starting FRONTEND in a new window (http://localhost:%FRONTEND_PORT%)...
start "FRONTEND - AceBadminton Web :%FRONTEND_PORT%" /d "%SCRIPT_DIR%\frontend" cmd /k "echo Starting FRONTEND (npm run dev in frontend)\02& npm run dev"

:: Wait for the frontend to actually listen (up to ~30s).
set "FRONTEND_UP=0"
for /l %%i in (1,1,30) do (
    if "!FRONTEND_UP!"=="1" goto :frontend_done
    for /f "tokens=5" %%b in ('netstat -ano ^| findstr /c:":%FRONTEND_PORT% " ^| findstr "LISTENING"') do set "FRONTEND_UP=1"
    timeout /t 1 /nobreak >nul
)
:frontend_done
if "!FRONTEND_UP!"=="1" (
    echo [OK] FRONTEND is now listening on http://localhost:%FRONTEND_PORT%
) else (
    echo [ERROR] FRONTEND did not start listening on port %FRONTEND_PORT% within 30 seconds.
    echo [ERROR] Open the window titled "FRONTEND - AceBadminton Web :%FRONTEND_PORT%" to see the error.
    echo [ERROR] Common causes: missing frontend\node_modules (run "npm install" in frontend),
    echo         or port %FRONTEND_PORT% blocked by another app.
)

:finish
echo.
echo ====================================
echo  DONE!
echo   BACKEND:  http://localhost:%BACKEND_PORT%
echo   FRONTEND: http://localhost:%FRONTEND_PORT%
echo  Each server runs in its own window (BACKEND / FRONTEND).
echo  Closing one window does NOT stop the other.
echo ====================================
goto :end

:both_running
echo.
echo Both servers are already running. Nothing was started.
echo   BACKEND:  http://localhost:%BACKEND_PORT%
echo   FRONTEND: http://localhost:%FRONTEND_PORT%
goto :end

:end
pause
endlocal
exit /b 0

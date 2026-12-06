@echo off
setlocal enabledelayedexpansion

echo ===================================================
echo  AceBadminton Redesigned Frontend Launcher
echo  (feat/frontend-rebuild visual system)
echo ===================================================
echo:

:: --- 1. Locate repository root (directory containing this batch file) ---
set "SCRIPT_DIR=%~dp0"
set "SCRIPT_DIR=%SCRIPT_DIR:~0,-1%"
set "FRONTEND_DIR=%SCRIPT_DIR%\frontend"

if not exist "%FRONTEND_DIR%" (
    echo [ERROR] Frontend directory not found: "%FRONTEND_DIR%"
    echo This launcher must be run from the repository root.
    pause
    exit /b 1
)

:: --- 2. Check Node.js and npm availability ---
where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not found in PATH.
    pause
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] npm is not installed or not found in PATH.
    pause
    exit /b 1
)

:: --- 3. Verify frontend dependencies are installed (do NOT auto-install) ---
if not exist "%FRONTEND_DIR%\node_modules" (
    echo [ERROR] Frontend dependencies are missing in "%FRONTEND_DIR%\node_modules".
    echo Run:  cd "%FRONTEND_DIR%" ^&^& npm install
    echo then re-run this launcher.
    pause
    exit /b 1
)

:: --- 4. Determine Vite dev-server port ---
set "PORT=5173"
set "URL=http://localhost:%PORT%"

:: Check backend status (port 3000) - warning only
set "BACKEND_IN_USE=0"
for /f "tokens=*" %%a in ('powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue"') do set "BACKEND_IN_USE=1"

if "!BACKEND_IN_USE!"=="0" (
    echo [WARNING] Backend server is NOT detected on http://localhost:3000
    echo [WARNING] Some API features ^(products, cart, chatbot^) require the backend.
    echo [WARNING] You can start the backend separately with "npm run dev" in the "backend" folder.
    echo:
)

:: Check if frontend port 5173 is already in use
set "PORT_IN_USE=0"
for /f "tokens=*" %%a in ('powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue"') do set "PORT_IN_USE=1"

if "!PORT_IN_USE!"=="1" (
    echo [INFO] Port %PORT% is already in use - a frontend dev server appears to be running.
    echo [INFO] Opening existing server at %URL% ^(a new server will NOT be started^).
    start "" "%URL%"
    pause
    exit /b 0
)

echo [INFO] Starting frontend dev server on %URL% ...
echo ===================================================
echo:

:: --- 5. Open browser asynchronously when server becomes ready ---
start /b powershell -NoProfile -ExecutionPolicy Bypass -Command "$port = %PORT%; $url = '%URL%'; for ($i=0; $i -lt 25; $i++) { Start-Sleep -Seconds 1; try { $client = New-Object System.Net.Sockets.TcpClient('127.0.0.1', $port); if ($client.Connected) { $client.Close(); Start-Process $url; break } } catch {} }"

:: --- 6. Run the dev server in the foreground ---
cd /d "%FRONTEND_DIR%"
call npm run dev

if errorlevel 1 (
    echo:
    echo [ERROR] Frontend dev server exited with code %errorlevel%.
    pause
)

@echo off
REM ============================================================
REM  FineTrack - Double-click starter for Windows
REM  Starts MongoDB check, Backend :5000 and Frontend :5173
REM ============================================================
setlocal
title FineTrack Launcher
cd /d %~dp0

echo.
echo  ============================================
echo   FineTrack - Student Penalty Management
echo  ============================================
echo.

REM ---- 1. Node.js check ----
where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js not found. Install Node.js 18+ from https://nodejs.org/
  echo         then double-click this file again.
  pause
  exit /b 1
)
for /f "tokens=*" %%v in ('node -v') do echo [OK] Node %%v found.

REM ---- 2. Dependencies, first run only ----
if not exist "backend\node_modules" (
  echo.
  echo [..] Installing backend dependencies - one-time step, may take a few minutes...
  pushd backend
  call npm.cmd install
  popd
  echo [OK] Backend dependencies ready.
) else (
  echo [OK] Backend dependencies found.
)

if not exist "frontend\node_modules" (
  echo.
  echo [..] Installing frontend dependencies - one-time step, may take a few minutes...
  pushd frontend
  call npm.cmd install
  popd
  echo [OK] Frontend dependencies ready.
) else (
  echo [OK] Frontend dependencies found.
)

REM ---- 3. MongoDB check ----
echo.
echo [..] Checking MongoDB at 127.0.0.1:27017 ...
powershell -NoProfile -NonInteractive -Command "try { $c=New-Object Net.Sockets.TcpClient; $c.Connect('127.0.0.1',27017); $c.Close(); exit 0 } catch { exit 1 }"
if errorlevel 1 (
  echo [..] MongoDB not responding - trying to start Windows service MongoDB ...
  net start MongoDB >nul 2>nul
  timeout /t 3 /nobreak >nul
  powershell -NoProfile -NonInteractive -Command "try { $c=New-Object Net.Sockets.TcpClient; $c.Connect('127.0.0.1',27017); $c.Close(); exit 0 } catch { exit 1 }"
  if errorlevel 1 (
    echo [ERROR] MongoDB is still unreachable.
    echo         Start MongoDB manually, then double-click this file again.
    pause
    exit /b 1
  )
)
echo [OK] MongoDB is up.

REM ---- 4. Port warnings, never auto-kill ----
powershell -NoProfile -NonInteractive -Command "foreach ($p in 5000,5173) { if (Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue) { Write-Host \"[WARN] Port $p is already in use. Close the other app or run stop-finetrack.bat first.\" } }"

REM ---- 5. Start servers in their own windows ----
echo.
echo [..] Starting backend  at http://localhost:5000 ...
start "FineTrack Backend :5000" cmd /k "cd /d %~dp0backend && node server.js"

echo [..] Starting frontend at http://localhost:5173 ...
start "FineTrack Frontend :5173" cmd /k "cd /d %~dp0frontend && call npm.cmd run dev"

REM ---- 6. Wait for backend, then open browser ----
echo [..] Waiting for backend to become healthy ...
powershell -NoProfile -NonInteractive -Command "$ok=$false; for ($i=0; $i -lt 30 -and -not $ok; $i++) { try { $r=Invoke-WebRequest -UseBasicParsing http://localhost:5000/api/health -TimeoutSec 2; if ($r.StatusCode -eq 200) { $ok=$true } } catch {}; if (-not $ok) { Start-Sleep -Seconds 2 } }; if ($ok) { Write-Host '[OK] Backend healthy.' } else { Write-Host '[WARN] Backend did not answer in 60s - check the Backend window.' }"

echo [..] Opening http://localhost:5173 ...
start http://localhost:5173

echo.
echo  ============================================
echo   FineTrack is running.
echo   Frontend : http://localhost:5173
echo   Backend  : http://localhost:5000/api/health
echo   Demo admin   : admin@finetrack.edu / Admin@123
echo   Demo student : rifat.20220001@student.finetrack.edu or ID 20220001 / Student@123
echo.
echo   To stop everything, double-click stop-finetrack.bat
echo  ============================================
echo.
pause

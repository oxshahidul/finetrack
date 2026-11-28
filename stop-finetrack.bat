@echo off
REM ============================================================
REM  FineTrack - Stop all servers: Backend :5000, Frontend :5173
REM ============================================================
setlocal
title FineTrack Stopper

powershell -NoProfile -NonInteractive -Command "$found=$false; foreach ($p in 5000,5173) { $conns = Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue; foreach ($c in $conns) { try { Stop-Process -Id $c.OwningProcess -Force -ErrorAction Stop; Write-Host \"[OK] Stopped process $($c.OwningProcess) on port $p.\"; $found=$true } catch { Write-Host '[WARN] Could not stop process - try Run as Administrator.' } } }; if (-not $found) { Write-Host '[..] Nothing running on ports 5000 / 5173.' }"

echo.
pause

@echo off
title ResumeForge
echo.
echo  ╔══════════════════════════════════════╗
echo  ║   ResumeForge v2.1 - Starting up    ║
echo  ╚══════════════════════════════════════╝
echo.

:: ── Kill any existing processes on ports 8000 and 3000 ───────────────────────
echo [0/4] Stopping any existing ResumeForge processes...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8001 " 2^>nul') do (
    taskkill /PID %%a /F >nul 2>&1
)
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000 " 2^>nul') do (
    taskkill /PID %%a /F >nul 2>&1
)
timeout /t 1 /nobreak > nul
echo       Done.

:: ── Install backend deps ──────────────────────────────────────────────────────
echo [1/4] Installing backend dependencies...
pip install -r backend\requirements_backend.txt -q
echo       Done.

:: ── Install frontend deps ─────────────────────────────────────────────────────
echo [2/4] Installing frontend dependencies...
cd frontend
call npm install --silent
cd ..
echo       Done.

:: ── Start backend ─────────────────────────────────────────────────────────────
echo [3/4] Starting FastAPI backend on http://localhost:8001 ...
start "ResumeForge Backend" cmd /k "python -m uvicorn backend.main:app --host 0.0.0.0 --port 8001 --reload"
timeout /t 3 /nobreak > nul

:: ── Start frontend ────────────────────────────────────────────────────────────
echo [4/4] Starting React frontend on http://localhost:3000 ...
start "ResumeForge Frontend" cmd /k "cd frontend && npm run dev"
timeout /t 3 /nobreak > nul

:: ── Open browser ──────────────────────────────────────────────────────────────
echo.
echo  ✓ ResumeForge is running!
echo    Frontend : http://localhost:3000
echo    API docs : http://localhost:8001/docs
echo.
start http://localhost:3000

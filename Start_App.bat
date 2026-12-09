@echo off
cd /d "%~dp0"
echo Starting Student Internship Finder...

powershell -NoProfile -Command "try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:8000/api/health' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }"
if %errorlevel%==0 (
    echo Server is already running! Opening browser...
    start "" "http://localhost:8000"
    exit /b 0
)

echo Launching Student Internship Finder server...
start "Student Internship Finder Server" cmd /k "echo Keep this window open while using the website. Close it when done. && python server.py"
timeout /t 2 /nobreak >nul
start "" "http://localhost:8000"

@echo off
REM Starts StudyLab: a tiny web server inside WSL, then opens the app in your browser.
REM Keep the black server window open while you study. Close it to stop.
start "StudyLab server" wsl -e bash -c "cd ~/proyectos/studylab && python3 -m http.server 5173 --bind 127.0.0.1"
timeout /t 2 /nobreak >nul
start "" http://localhost:5173

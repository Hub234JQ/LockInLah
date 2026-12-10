@echo off
setlocal
set "LIL_VIDEO_ENV=%LOCALAPPDATA%\LockInLah\video-downloader-env"
set "LIL_VIDEO_PY=%LIL_VIDEO_ENV%\Scripts\python.exe"

if exist "%LIL_VIDEO_PY%" goto dependencies
where py >nul 2>&1
if errorlevel 1 (
    python -m venv "%LIL_VIDEO_ENV%"
) else (
    py -3 -m venv "%LIL_VIDEO_ENV%"
)
if errorlevel 1 goto failed

:dependencies
"%LIL_VIDEO_PY%" -c "import yt_dlp" >nul 2>&1
if errorlevel 1 (
    "%LIL_VIDEO_PY%" -m pip install "yt-dlp[default]"
    if errorlevel 1 goto failed
)
"%LIL_VIDEO_PY%" "%~dp0video-downloader.py" --open
if errorlevel 1 goto failed
exit /b 0

:failed
echo The video downloader could not start. Check the output above and make sure Python 3.10 or later is installed.
pause
exit /b 1

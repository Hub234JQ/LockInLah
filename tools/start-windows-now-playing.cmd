@echo off
setlocal
set "RQ_ENV=%LOCALAPPDATA%\RevisionQuiz\now-playing-env"
set "RQ_PY=%RQ_ENV%\Scripts\python.exe"

if not exist "%RQ_PY%" (
    set "RQ_LAUNCHER=python"
    where py >nul 2>&1
    if not errorlevel 1 goto use_py
    goto create_env
)
goto check_env

:use_py
set "RQ_LAUNCHER=py -3"

:create_env
%RQ_LAUNCHER% -c "import sys; raise SystemExit(sys.version_info < (3, 11))" >nul 2>&1
if errorlevel 1 goto no_python
%RQ_LAUNCHER% -m venv "%RQ_ENV%"
if errorlevel 1 goto failed

:check_env
"%RQ_PY%" -c "import winrt.windows.foundation, winrt.windows.media.control, winrt.windows.storage.streams" >nul 2>&1
if errorlevel 1 (
    "%RQ_PY%" -m pip install winrt-Windows.Foundation winrt-Windows.Media.Control winrt-Windows.Storage.Streams
    if errorlevel 1 goto failed
)
"%RQ_PY%" "%~dp0windows-now-playing.py"
if errorlevel 1 goto failed
exit /b 0

:no_python
echo Install Python 3.11 or newer from https://www.python.org/downloads/windows/ and run this file again.
pause
exit /b 1

:failed
echo The companion could not start. Check the messages above.
pause
exit /b 1

@echo off
cd /d "%~dp0"
node revi-bench.mjs --limit 20 %*
if errorlevel 1 goto end
choice /m "Continue through 10,000 prompts? This can take many hours"
if errorlevel 2 goto end
node revi-bench.mjs --limit 10000 %*
:end
pause

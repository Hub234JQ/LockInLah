@echo off
rem LockInLah AI Team page (laptop only). Rules: docs\AI-TEAM.md
cd /d "%~dp0.."
node tools\team-site.mjs
pause

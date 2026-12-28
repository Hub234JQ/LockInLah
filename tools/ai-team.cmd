@echo off
rem LockInLah AI Team page. Rules: docs\AI-TEAM.md
powershell -NoProfile -WindowStyle Hidden -Command "Start-Process -WindowStyle Hidden -WorkingDirectory '%~dp0' -FilePath node -ArgumentList '--max-old-space-size=48','--max-semi-space-size=1','team-site.mjs'"

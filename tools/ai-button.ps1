# LockInLah: one-time setup for the "Start AI" and "Stop AI" buttons (Windows, this user only, no admin needed).
# Run:     irm https://hub234jq.github.io/LockInLah/tools/ai-button.ps1 | iex
# Remove:  Remove-Item HKCU:\Software\Classes\lockinlah-ai-start, HKCU:\Software\Classes\lockinlah-ai-stop -Recurse; Remove-Item "$HOME\.lmstudio\lockinlah-ai.cmd"
# What it does: adds two links the site can open. They only start or stop LM Studio; nothing from the web page is passed on.
& {
  $ErrorActionPreference = 'Stop'
  $home2 = Join-Path $env:USERPROFILE '.lmstudio'
  if (-not (Test-Path (Join-Path $home2 'bin\lms.exe'))) { Write-Host 'LM Studio is not installed yet. Get it from https://lmstudio.ai, open it once, then run this again.' -ForegroundColor Yellow; return }
  $cmd = Join-Path $home2 'lockinlah-ai.cmd'
  $lines = @'
@echo off
setlocal
set "L=%USERPROFILE%\.lmstudio"
if "%~1"=="stop" goto stop
"%L%\bin\lms.exe" daemon status 2>nul | find "is running" >nul && goto serve
set "E="
for /d %%d in ("%L%\llmster\*") do if exist "%%d\llmster.exe" set "E=%%d\llmster.exe"
if not defined E goto serve
start "" /b "%E%"
for /l %%i in (1,1,20) do (
  "%L%\bin\lms.exe" daemon status 2>nul | find "is running" >nul && goto serve
  ping -n 2 127.0.0.1 >nul
)
:serve
"%L%\bin\lms.exe" server start --cors
exit /b
:stop
"%L%\bin\lms.exe" server stop
"%L%\bin\lms.exe" unload --all
"%L%\bin\lms.exe" daemon down
'@
  Set-Content -Path $cmd -Value $lines -Encoding Ascii
  $root = if ($env:LOCKINLAH_TEST_ROOT) { $env:LOCKINLAH_TEST_ROOT } else { 'HKCU:\Software\Classes' }
  foreach ($do in 'start', 'stop') {
    $key = "$root\lockinlah-ai-$do"
    New-Item -Path "$key\shell\open\command" -Force | Out-Null
    New-Item -Path "$key\Application" -Force | Out-Null
    Set-Item -Path $key -Value "URL:LockInLah AI $do"
    New-ItemProperty -Path $key -Name 'URL Protocol' -Value '' -Force | Out-Null
    New-ItemProperty -Path "$key\Application" -Name 'ApplicationName' -Value "LockInLah: $do AI" -Force | Out-Null
    Set-Item -Path "$key\shell\open\command" -Value "`"$env:SystemRoot\System32\conhost.exe`" --headless `"$env:SystemRoot\System32\cmd.exe`" /c call `"$cmd`" $do"
  }
  Write-Host 'Done. Go back to LockInLah and press Start AI.' -ForegroundColor Green
}

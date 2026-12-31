@echo off
setlocal
cd /d "%~dp0" || exit /b 1
set "PATH=%PATH%;C:\laragon\bin\git\cmd;C:\laragon\bin\git\bin;C:\Program Files\nodejs;%SystemRoot%\System32\OpenSSH"
node scripts\update-vps.cjs %1
set "result=%errorlevel%"
if not "%result%"=="0" echo Proses berhenti. Periksa pesan di atas.
pause
exit /b %result%

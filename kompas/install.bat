@echo off
setlocal
set DEST=C:\3dalytus
set PY="C:\Program Files\Python312\python.exe"
set PYW="C:\Program Files\Python312\pythonw.exe"

echo ============================================
echo  Magic Box - Kompas agent install
echo ============================================

if not exist "%DEST%" mkdir "%DEST%"
copy /Y "%~dp0kompas_agent.py" "%DEST%\kompas_agent.py" >nul
if not exist "%DEST%\config.json" copy /Y "%~dp0config.example.json" "%DEST%\config.json" >nul

echo.
echo Installing Python packages (tinytuya, requests)...
%PY% -m pip install --upgrade tinytuya requests

echo.
echo Registering startup task (runs the agent at logon)...
schtasks /Create /TN "3DAlytusKompasAgent" /TR "%PYW% \"%DEST%\kompas_agent.py\" run" /SC ONLOGON /RL LIMITED /F

echo Registering a 5-min watchdog (restarts the agent if it stopped)...
schtasks /Create /TN "3DAlytusKompasWatchdog" /TR "schtasks /Run /TN \"3DAlytusKompasAgent\"" /SC MINUTE /MO 5 /RL LIMITED /F

echo.
echo ============================================
echo  Next:
echo   1) Edit %DEST%\config.json  - set tuya.access_secret (key is already filled).
echo   2) Test one cycle:
echo        %PY% "%DEST%\kompas_agent.py" once
echo   3) When Tuya quota is live, grab local keys for quota-free LAN:
echo        %PY% "%DEST%\kompas_agent.py" fetch-keys
echo   4) Start it now:
echo        schtasks /Run /TN "3DAlytusKompasAgent"
echo ============================================
pause

@echo off
cd /d "%~dp0"
python --version
if errorlevel 1 goto fail
python -m pip install catt
if errorlevel 1 goto fail
python -m catt.cli --help
if errorlevel 1 goto fail
echo Installation complete. Run start.bat.
pause
exit /b 0
:fail
echo Installation failed. Check Python and pip.
pause
exit /b 1

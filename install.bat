@echo off
chcp 65001 >nul
cd /d "%~dp0"
python -m pip install -r requirements.txt
if errorlevel 1 goto fail
echo 설치가 완료되었습니다. 비공개 설정 파일을 준비한 뒤 start-agent.bat를 실행하세요.
pause
exit /b 0
:fail
echo 설치에 실패했습니다. Python과 pip를 확인하세요.
pause
exit /b 1

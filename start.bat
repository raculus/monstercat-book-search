@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "PATH=%USERPROFILE%\.bun\bin;%PATH%"

title 몬스터캣 도서검색 서버 (Port 3001)

where bun >nul 2>&1
if errorlevel 1 (
  echo [오류] Bun이 설치되어 있지 않습니다.
  echo 먼저 update.bat을 실행하거나 https://bun.sh 에서 Bun을 설치해 주세요.
  pause
  exit /b 1
)

echo [시작] 기존 3001 포트 프로세스 정리 중...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr /R /C:":3001 .*LISTENING"') do (
  taskkill /F /PID %%a >nul 2>&1
)

:loop
echo.
echo [업데이트] 시작 전 최신 버전 확인 중...
bun run updater.js
echo.
echo [실행] 몬스터캣 도서검색 서버를 시작합니다: http://localhost:3001
bun run app.js
echo.
echo [알림] 서버가 종료되었습니다. 3초 후 자동으로 재시작합니다... (중지: Ctrl+C)
timeout /t 3 /nobreak >nul
goto loop

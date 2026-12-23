@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "PATH=%USERPROFILE%\.bun\bin;%PATH%"

title 몬스터캣 도서검색 - 1클릭 설치/업데이트

echo ==================================================
echo   몬스터캣 도서검색 - 설치 및 원격 업데이트
echo ==================================================
echo.

echo [1/4] Bun 설치 확인 중...
where bun >nul 2>&1
if errorlevel 1 (
  echo Bun이 설치되어 있지 않습니다. 자동으로 설치합니다...
  powershell -NoProfile -ExecutionPolicy Bypass -Command "irm bun.sh/install.ps1 | iex"
  if errorlevel 1 (
    echo [오류] Bun 설치에 실패했습니다. 네트워크 연결을 확인해 주세요.
    pause
    exit /b 1
  )
  set "PATH=%USERPROFILE%\.bun\bin;%PATH%"
)
for /f "delims=" %%v in ('bun --version') do echo Bun 버전: %%v
echo.

echo [2/4] GitHub에서 최신 소스 확인 중...
where git >nul 2>&1
if errorlevel 1 (
  echo [오류] Git이 설치되어 있지 않습니다. https://git-scm.com 에서 Git을 설치해 주세요.
  pause
  exit /b 1
)

git pull --ff-only origin main
if errorlevel 1 (
  echo.
  echo [오류] GitHub 업데이트를 적용하지 못했습니다.
  echo 로컬 수정 파일이 있거나 네트워크에 문제가 있을 수 있습니다.
  pause
  exit /b 1
)
echo.

echo [3/4] 의존성 설치 중 (bun install)...
bun install
if errorlevel 1 (
  echo [오류] bun install에 실패했습니다.
  pause
  exit /b 1
)
echo.

echo [4/4] 기존 서버 종료 후 새 버전으로 시작합니다...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr /R /C:":3001 .*LISTENING"') do (
  taskkill /F /PID %%a >nul 2>&1
)

echo.
echo [완료] 업데이트가 끝났습니다. 서버를 백그라운드로 시작합니다.
wscript //nologo "%~dp0start-hidden.vbs"
timeout /t 2 /nobreak >nul
exit /b 0

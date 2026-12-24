@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "PATH=%USERPROFILE%\.bun\bin;%PATH%"

title 몬스터캣 도서검색 - 1클릭 설치/업데이트

set "REPO=raculus/monstercat-book-search"
set "ASSET_NAME=monstercat-book-search.zip"
set "DOWNLOAD_URL=https://github.com/%REPO%/releases/latest/download/%ASSET_NAME%"
set "TEMP_ZIP=%~dp0.update-temp.zip"
set "STAGING_DIR=%~dp0.update-staging"

echo ==================================================
echo   몬스터캣 도서검색 - 설치 및 릴리즈 업데이트
echo ==================================================
echo.

echo [1/3] Bun 설치 확인 중...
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

echo [2/3] GitHub Release에서 최신 버전 다운로드 및 적용 중...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ErrorActionPreference = 'Stop';" ^
  "$ProgressPreference = 'SilentlyContinue';" ^
  "$zip = '%TEMP_ZIP%';" ^
  "$staging = '%STAGING_DIR%';" ^
  "$target = '%~dp0'.TrimEnd('\');" ^
  "if (Test-Path $zip) { Remove-Item -LiteralPath $zip -Force };" ^
  "if (Test-Path $staging) { Remove-Item -LiteralPath $staging -Recurse -Force };" ^
  "try {" ^
  "  Invoke-WebRequest -Uri '%DOWNLOAD_URL%' -OutFile $zip -UseBasicParsing -TimeoutSec 60;" ^
  "  Expand-Archive -LiteralPath $zip -DestinationPath $staging -Force;" ^
  "  Get-ChildItem -LiteralPath $staging -Force | ForEach-Object {" ^
  "    if ($_.Name -ne 'update.bat') {" ^
  "      Copy-Item -LiteralPath $_.FullName -Destination $target -Recurse -Force" ^
  "    } else {" ^
  "      Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $target 'update.bat.new') -Force" ^
  "    }" ^
  "  };" ^
  "  if (Test-Path (Join-Path $target 'version.json')) {" ^
  "    $v = (Get-Content -LiteralPath (Join-Path $target 'version.json') -Raw | ConvertFrom-Json).version;" ^
  "    Write-Host ('적용된 버전: ' + $v)" ^
  "  }" ^
  "} finally {" ^
  "  if (Test-Path $zip) { Remove-Item -LiteralPath $zip -Force };" ^
  "  if (Test-Path $staging) { Remove-Item -LiteralPath $staging -Recurse -Force };" ^
  "}"

if errorlevel 1 (
  echo.
  echo [오류] GitHub Release 업데이트를 적용하지 못했습니다.
  echo 네트워크 연결이나 릴리즈 게시 상태를 확인해 주세요.
  pause
  exit /b 1
)
echo.

echo [3/3] 기존 서버 종료 후 새 버전으로 시작합니다...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr /R /C:":3001 .*LISTENING"') do (
  taskkill /F /PID %%a >nul 2>&1
)

echo.
echo [완료] 업데이트가 끝났습니다. 서버를 백그라운드로 시작합니다.
wscript //nologo "%~dp0start-hidden.vbs"

if exist "%~dp0update.bat.new" (
  start "" /b cmd /c "timeout /t 1 /nobreak >nul & move /y \"%~dp0update.bat.new\" \"%~dp0update.bat\" >nul"
)

timeout /t 2 /nobreak >nul
exit /b 0

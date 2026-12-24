@echo off
chcp 65001 >nul
cd /d "%~dp0"

title 몬스터캣 도서검색 - 시작 프로그램 등록

set "APP_DIR=%~dp0"
set "SHORTCUT=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\monstercat-book-search.lnk"

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$dir = '%APP_DIR%'.TrimEnd('\');" ^
  "$ws = New-Object -ComObject WScript.Shell;" ^
  "$s = $ws.CreateShortcut('%SHORTCUT%');" ^
  "$s.TargetPath = 'powershell.exe';" ^
  "$s.Arguments = '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command \"Start-Process -FilePath ''cmd.exe'' -ArgumentList ''/c'',''start.bat'' -WorkingDirectory ''' + $dir + ''' -WindowStyle Hidden\"';" ^
  "$s.WorkingDirectory = $dir;" ^
  "$s.WindowStyle = 7;" ^
  "$s.Save()"

if errorlevel 1 (
  echo [오류] 시작 프로그램 등록에 실패했습니다.
  pause
  exit /b 1
)

echo [완료] 시작 프로그램에 등록되었습니다!
echo 경로: %SHORTCUT%
echo 이제 노트북 부팅 시 터미널 창 없이 백그라운드로 자동 실행됩니다.
pause

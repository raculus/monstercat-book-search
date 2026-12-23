# monstercat-book-search

몬스터캣 만화카페 도서검색 웹앱 (Bun + Express + EJS)

## 빠른 시작 (Windows 온프레미스)

### 1) 최초 설치 / 원격 업데이트 (1클릭)
- [`update.bat`](update.bat)을 더블클릭하면 아래 작업을 순서대로 자동 수행합니다.
  1. **Bun** 설치 여부 확인 (미설치 시 자동 설치)
  2. **GitHub**(`origin main`)에서 최신 코드 가져오기 (`git pull --ff-only`)
  3. **의존성 설치** (`bun install`)
  4. 기존 `3001` 포트 서버 종료 후 터미널 창 없이 백그라운드로 재시작 ([`start-hidden.vbs`](start-hidden.vbs))

### 2) 노트북 부팅 시 터미널 없이 자동 실행
- [`register-startup.bat`](register-startup.bat)을 **한 번만** 더블클릭하면 Windows 시작 프로그램 폴더에 [`start-hidden.vbs`](start-hidden.vbs) 바로가기가 등록됩니다.
- 이후 노트북이 부팅될 때마다 터미널 창 없이 `http://localhost:3001` 서버가 자동 실행됩니다.
- 손님 화면은 Chrome에서 `http://localhost:3001` 접속 후 **앱으로 설치**하여 사용합니다.

### 3) 자동 업데이트 동작
- **시작할 때마다**: [`start.bat`](start.bat)이 서버 실행 전에 `bun run updater.js`로 GitHub(`origin/main`) 업데이트를 확인하고, 새 버전이 있으면 자동으로 `git pull --ff-only`와 `bun install`을 실행한 뒤 서버를 시작합니다.
- **매일 오전 03:00**: 노트북이 계속 켜져 있을 경우를 대비해 서버가 매일 오전 3시에 업데이트를 확인하고, 새 버전이 있으면 재시작하여 업데이트를 자동 적용합니다.
- 네트워크 연결이 없거나 로컬 충돌이 있을 경우에도 경고만 로그에 남기고 기존 버전으로 정상 실행됩니다.

### 4) 로그 확인 및 디버그
- 실행 로그와 에러는 `logs/YYYY-MM-DD.log` 형식으로 하루 1개씩 자동 저장되며, 최대 **10일분(10개)**만 유지하고 오래된 파일은 자동 삭제됩니다.
- 콘솔 창으로 로그를 직접 보고 싶을 때는 [`start.bat`](start.bat)을 직접 실행하면 됩니다.
- 비정상 종료 시 3초 후 자동으로 재시작됩니다.

# monstercat-book-search

몬스터캣 만화카페 도서검색 웹앱 (Bun + Express + EJS)

## 빠른 시작 (Windows 온프레미스)

### 1) 최초 설치 / 원격 업데이트 (1클릭)
- [`update.bat`](update.bat)을 더블클릭하면 아래 작업을 순서대로 자동 수행합니다.
  1. **Bun** 설치 여부 확인 (미설치 시 자동 설치)
  2. **GitHub Releases**(`latest`)에서 번들 패키지(`monstercat-book-search.zip`) 다운로드 및 압축 해제·적용
  3. 기존 `3001` 포트 서버 종료 후 터미널 창 없이 백그라운드로 재시작 ([`start-hidden.vbs`](start-hidden.vbs))
- **Git과 `node_modules`는 필요하지 않습니다.**

### 2) 노트북 부팅 시 터미널 없이 자동 실행
- [`register-startup.bat`](register-startup.bat)을 **한 번만** 더블클릭하면 Windows 시작 프로그램 폴더에 [`start-hidden.vbs`](start-hidden.vbs) 바로가기가 등록됩니다.
- 이후 노트북이 부팅될 때마다 터미널 창 없이 `http://localhost:3001` 서버가 자동 실행됩니다.
- 손님 화면은 Chrome에서 `http://localhost:3001` 접속 후 **앱으로 설치**하여 사용합니다.

### 3) 자동 업데이트 동작
- **시작할 때마다**: [`start.bat`](start.bat)이 서버 실행 전에 `bun run updater.js`로 GitHub Releases 최신 버전을 확인하고, 로컬 `version.json`과 다르면 zip을 받아 자동으로 덮어쓴 뒤 서버를 시작합니다.
- **매일 오전 03:00**: 노트북이 계속 켜져 있을 경우를 대비해 서버가 매일 오전 3시에 업데이트를 확인하고, 새 버전이 있으면 재시작하여 업데이트를 자동 적용합니다.
- 네트워크 연결이 없거나 다운로드에 실패해도 경고만 로그에 남기고 기존 버전으로 정상 실행됩니다.
- 개발용 Git 저장소(`.git` 폴더 존재)에서는 자동 릴리즈 덮어쓰기가 자동으로 건너뛰어집니다.

### 4) 빌드 & 릴리즈 자동화
- 로컬 번들 빌드:
  ```bash
  bun run build
  ```
  `dist/app.js`, `dist/updater.js`에 모든 의존성이 번들링됩니다.
- `main` 브랜치에 푸시하거나 GitHub Actions에서 수동 실행하면 [`.github/workflows/release.yml`](.github/workflows/release.yml)이 자동으로 번들을 빌드해 `monstercat-book-search.zip`을 GitHub Releases(`latest`)에 게시합니다.

### 5) 로그 확인 및 디버그
- 실행 로그와 에러는 `logs/YYYY-MM-DD.log` 형식으로 하루 1개씩 자동 저장되며, 최대 **10일분(10개)**만 유지하고 오래된 파일은 자동 삭제됩니다.
- 콘솔 창으로 로그를 직접 보고 싶을 때는 [`start.bat`](start.bat)을 직접 실행하면 됩니다.
- 비정상 종료 시 3초 후 자동으로 재시작됩니다.

# 🗼 도쿄 4박 5일 여행 일정표 웹앱 (2027.01.08 ~ 01.12 · 4인)

`도쿄 4박5일 여행계획서 1안 2안.md` 전체 데이터를 기반으로 만든 **모바일·PC 반응형 정적 웹사이트(GitHub Pages 즉시 배포용)**입니다. 별도 빌드(Node/React 설치 등) 없이 이 폴더 그대로 GitHub에 올리면 바로 사이트가 열립니다.

## ✨ 주요 기능
- **상단 확정 예약 대시보드**: 대한항공 `KE2109` / `KE2110` 예약번호(`DT3NN2`) 원클릭 복사, 숙소 2곳(`호텔 몬토레 긴자`, `히즈 호텔 긴자`) 구글맵 바로가기
- **1안 ↔ 2안 실시간 일정표**:
  - `🅰️ 1안(동서 종단 풀코스)` / `🅱️ 2안(동쪽·도심 여유 코스, Day 2 옵션 A/B 비교·토글 포함)` 전환
  - `Day 1~5` 일차별 필터, `식사·카페 / 관광·쇼핑 / 이동·숙소` 유형 필터 및 실시간 검색
  - **`🔗 현재 화면 공유`**: 지금 보고 있는 안/일차(`#tab=itinerary&plan=B&day=2`) 링크를 카카오톡 단톡방에 바로 공유 가능
- **1안 vs 2안 비교 & 정기휴무 충돌 점검**: 1/11 성인의 날(3연휴) 영향 및 주요 맛집 7곳 정기휴무 검증표
- **자동 저장 체크리스트**: 사전 예약 9개 + 1월 방한 준비물 9개 + **개인 준비물 직접 추가** (`localStorage` 자동 저장)
- **실시간 환율 예산 계산기**: `100엔 = 780~980원` 슬라이더 및 `1인 기준 / 4인 총합` 원화 자동 환산
- **오프라인 지원 (PWA & Service Worker)**: 외부 CDN 의존성 0개 — 한 번 열어두면 비행기 안이나 도쿄 지하철에서도 오프라인 열람 가능하며, 스마트폰 브라우저에서 **「홈 화면에 추가」** 가능

---

## 📁 폴더 구조
```text
tokyo-trip-2027/
├── index.html               # 메인 웹페이지 (Open Graph 카톡 미리보기 포함)
├── manifest.webmanifest     # 스마트폰 홈 화면 앱 추가(PWA) 설정
├── sw.js                    # 비행기·지하철 오프라인 캐시 서비스워커
├── .nojekyll                # GitHub Pages 정적 서빙 최적화
├── .gitignore               # macOS .DS_Store 업로드 방지
├── README.md                # 배포 안내 문서
└── assets/
    ├── css/
    │   └── styles.css       # 라이트/다크모드 반응형 스타일시트 (외부 CDN 불필요)
    ├── js/
    │   ├── data.js          # 여행계획서 1안·2안·예산·체크리스트·구글맵 전체 데이터
    │   └── app.js           # 탭·필터·검색·환율계산·체크리스트·링크공유 로직
    └── img/
        └── icon.svg         # 도쿄타워 & 후지산 앱 아이콘
```

---

## 🚀 GitHub Pages로 30초 만에 무료 사이트 배포하는 법

### 방법 1. GitHub 웹사이트에서 드래그 앤 드롭 (가장 쉬움)
1. [GitHub](https://github.com/new)에서 새 Repository를 만듭니다 (예: `tokyo-trip-2027`, **Public** 선택).
2. **`uploading an existing file`** 클릭 → 이 `tokyo-trip-2027` 폴더 **안의 파일·폴더들(`index.html`, `assets`, `docs`, `sw.js`, `manifest.webmanifest`, `.nojekyll`, `README.md`)을 통째로 드래그**해서 올리고 **`Commit changes`** 클릭!
3. 상단 **`Settings` → 왼쪽 메뉴 `Pages`** 이동
4. **Build and deployment → Branch**에서 **`main`** / **`/(root)`** 선택 후 **`Save`** 클릭!
5. 약 30~60초 뒤 `https://<본인깃허브아이디>.github.io/tokyo-trip-2027/` 주소가 생성됩니다. 이 링크를 4인 단톡방에 공유하세요!

### 방법 2. 터미널(`git`)로 올리기
```bash
cd "/Users/gotaeyeong/Downloads/student_folder/homework/output/tokyo-trip-2027"
git init
git add .
git commit -m "feat: Tokyo 4N5D interactive itinerary site"
git branch -M main
git remote add origin https://github.com/<본인깃허브아이디>/tokyo-trip-2027.git
git push -u origin main
```
이후 GitHub 저장소의 **`Settings → Pages`**에서 `main` 브랜치를 선택하면 배포 완료됩니다.

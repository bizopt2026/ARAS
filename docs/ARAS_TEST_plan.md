# ARAS 테스트 복제 사이트 — Claude Code 개발 작업지시서

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. 화면 구현 시 `dashboard-design:dashboard-layout`, `dashboard-design:data-display` 스킬을 함께 참고한다.

**Goal:** KT엔지니어링 안전관리 시스템 "아라스(ARAS)"의 메뉴·화면·데이터 구조를 그대로 따르는 **테스트용 복제 웹앱**을 로컬에서 실행 가능하게 만든다. 실제 데이터 없이 더미 데이터로 동작한다.

**Architecture:** Next.js(App Router) 단일 앱. DB는 파일형 SQLite(Prisma)를 써서 Docker 없이 `npm run dev` 한 번으로 실행한다. 목록 화면 20여 개는 공통 `ListPage` 컴포넌트에 화면별 설정(config)만 넘기는 방식으로 만들고, 상태값(임시저장/작성완료, 요청/승인/반려 등)은 공통 워크플로 모듈로 처리한다.

**Tech Stack:** Next.js 15 + TypeScript, Tailwind CSS + shadcn/ui, TanStack Table(원본 RealGrid 대체), Prisma + SQLite, Recharts(원본 Highcharts 대체, 달성율 도넛), Leaflet + OpenStreetMap(원본 네이버 지도 대체, API 키 불필요), SheetJS(xlsx, 엑셀 다운로드), Vitest(단위), Playwright(E2E).

**Spec:** 이 문서 하단의 「부록 A. 원본 사이트 탐색 결과」가 스펙이다. 2026-12-10에 원본(`/dashboard/pml` 외 주요 메뉴)을 탐색해 정리했다.

## Global Constraints

- **실제 데이터 금지:** 원본의 프로젝트명·인명·파트너사명·주소를 하나도 옮기지 않는다. 시드 데이터는 전부 가상(예: "테스트 무선망 구축공사_A", "홍길동", "가나테크")으로 만든다.
- **테스트 환경 표시:** 모든 화면 상단에 붉은 띠 `TEST 환경 — 실제 아라스가 아닙니다`를 고정 표시한다. 사이드바 로고는 텍스트 "아라스 TEST"로 하고 원본 로고 이미지 파일은 복사하지 않는다.
- **로그인:** 실제 계정·비밀번호를 받지 않는다. 로그인 화면은 "역할 선택(관리자 / PM / 파트너사 / 안전보건실)" 버튼만 두고, 선택한 역할을 쿠키에 저장하는 목업 인증으로 한다.
- **Docker 사용 금지** (회사 PC 보안 정책). DB는 `prisma/dev.db` SQLite 파일.
- 외부 API 키가 필요한 서비스(네이버 지도 등)를 쓰지 않는다.
- 언어: UI 문구는 원본과 같은 한국어. 날짜 형식 `YYYY-MM-DD`, 일시 `YYYY-MM-DD HH:mm`, 금액은 천 단위 콤마.
- 화면 폭: 데스크톱 1280px 기준. 그리드는 가로 스크롤 허용.
- 실행 명령: `npm install` → `npx prisma migrate dev` → `npm run seed` → `npm run dev` (http://localhost:3000).

## Review Focus

1. **빈 결과:** 검색 결과 0건일 때 그리드에 "검색결과가 없습니다."가 나오고 건수가 `(0)`으로 표시된다. 원본은 `(00)`처럼 보이는 곳이 있지만 따라 하지 않는다. → Task 2 테스트
2. **기간 검색 역전:** 시작일이 종료일보다 늦으면 검색하지 않고 "시작일이 종료일보다 늦습니다." 안내를 띄운다. → Task 2 테스트
3. **승인 상태 전이 위반:** 이미 `승인`된 문서를 다시 `요청`하거나 삭제할 수 없다. 반려 문서만 재요청 가능. → Task 5 테스트
4. **대시보드 달성율 0으로 나누기:** 대상이 0건이면 달성율은 `0%`(NaN 아님). → Task 10 테스트
5. **엑셀 다운로드 한글/대량:** 1,000행 이상, 한글 컬럼명이 깨지지 않는 .xlsx 생성. → Task 11 테스트

---

## 파일 구조

```
aras-test/
├─ prisma/
│  ├─ schema.prisma            # 전체 데이터 모델 (Task 1)
│  └─ seed.ts                  # 가상 시드 데이터 (Task 1)
├─ src/
│  ├─ app/
│  │  ├─ (auth)/login/page.tsx # 역할 선택 목업 로그인 (Task 0)
│  │  ├─ (main)/layout.tsx     # 사이드바+헤더+TEST 띠 (Task 0)
│  │  ├─ (main)/dashboard/pml/page.tsx           # Task 10
│  │  ├─ (main)/map/page.tsx                     # Task 9
│  │  ├─ (main)/[...menu]/page.tsx               # 설정 기반 목록 라우팅 (Task 2)
│  │  ├─ (main)/[...menu]/add/page.tsx           # 설정 기반 등록 폼 (Task 2)
│  │  ├─ (main)/[...menu]/[id]/page.tsx          # 상세/수정 (Task 2)
│  │  ├─ sinmungo_m/page.tsx   # 안전신문고 모바일 신고 (로그인 불필요, Task 8)
│  │  └─ api/[resource]/route.ts                 # 공통 CRUD API (Task 2)
│  ├─ config/
│  │  ├─ menu.ts               # 사이드바 메뉴 트리 + 메뉴코드 (Task 0)
│  │  ├─ codes.ts              # 공통 코드(BM, 본부, 교육구분 등) (Task 1)
│  │  └─ screens/*.ts          # 화면별 ListPage 설정 (Task 3~9)
│  ├─ components/
│  │  ├─ layout/Sidebar.tsx, Header.tsx, TestBanner.tsx
│  │  ├─ list/ListPage.tsx, FilterPanel.tsx, DataGrid.tsx, Pagination.tsx
│  │  ├─ form/FormPage.tsx, FileUpload.tsx
│  │  └─ dashboard/RateDonut.tsx, TodoCard.tsx
│  └─ lib/
│     ├─ db.ts                 # Prisma client
│     ├─ workflow.ts           # 상태 전이 규칙 (Task 5)
│     ├─ excel.ts              # 엑셀/양식 다운로드 (Task 11)
│     └─ dashboard.ts          # To-Do 집계 (Task 10)
└─ tests/ (unit/, e2e/)
```

---

### Task 0: 프로젝트 셋업 + 공통 레이아웃

**Files:** Create `package.json` 외 Next.js 기본, `src/app/(main)/layout.tsx`, `src/components/layout/*`, `src/config/menu.ts`, `src/app/(auth)/login/page.tsx`
**Interfaces — Produces:** `MENU: MenuNode[]` (`{ code: string; label: string; href?: string; children?: MenuNode[] }`), `getCurrentRole(): Role`

- [ ] **Step 1:** `create-next-app`(TypeScript, Tailwind, App Router, src 디렉터리) 후 shadcn/ui 초기화. Vitest·Playwright 설치.
- [ ] **Step 2: 실패 테스트** `tests/e2e/layout.spec.ts` — 로그인에서 "관리자" 선택 → `/dashboard/pml` 이동, 사이드바에 부록 A-1의 1단계 메뉴 10개가 순서대로 보이고, `안전보건관리` 클릭 시 하위 메뉴 15개가 펼쳐지며, 상단 TEST 띠가 보인다.
- [ ] **Step 3:** `menu.ts`에 부록 A-1 메뉴 트리를 메뉴코드(W02S01 등)와 함께 그대로 옮긴다. (구) 레거시 메뉴 4개는 제외.
- [ ] **Step 4:** 레이아웃 구현 — 다크 사이드바(폭 240px, 배경 #2b2b2b 계열, 선택 메뉴 굵게+밝게), 상단 아이콘(설정·알림·로그아웃), 사용자명 "○○○님", 본문 배경 #f4f5f7, 카드 흰색 라운드 12px. 아코디언은 한 번에 하나만 열림.
- [ ] **Step 5:** 테스트 통과 확인 `npx playwright test layout` → PASS, 커밋.

### Task 1: 데이터 모델 + 시드

**Files:** Create `prisma/schema.prisma`, `prisma/seed.ts`, `src/config/codes.ts`
**Interfaces — Produces:** Prisma 모델명(아래), `CODES` 객체(`BM`, `HQ`, `EDU_TYPE`, `PERMIT_WORK`, `OCR_TYPE`, `PROJECT_STATUS`)

모델(필드는 부록 A-2의 그리드 컬럼을 그대로 따른다):
`User`(이름, 역할, 소속), `Org`(본부), `Partner`(파트너사명, 사업자등록번호), `Project`, `Site`(사업장: 프로젝트 FK, 사업장명, 주소, 위도·경도, 계약기간, 상태 공사전/중/후), `WorkTask`(현장관리), `ProcessCode`(공정 대/중분류), `OcrData`, `RiskAssessment`(type: FIRST|MOMENT|REGULAR, 차수, 검토상태), `RiskMeeting`, `DailySafetyReport`, `SafetyEducation`, `WorkPermit`, `BoardPost`(boardCode로 게시판 구분, 첨부파일), `WorkSupportCheck`, `SafetyVoice`(안전신문고), `QualitySubject`, `QualityEvaluation`, `Attachment`.

- [ ] **Step 1: 실패 테스트** `tests/unit/seed.test.ts` — 시드 후 Project ≥ 30건, Site ≥ 60건, 각 문서 테이블 ≥ 20건, 모든 `Project.name`이 "테스트"로 시작, `User.name`이 원본 인명 목록과 겹치지 않음.
- [ ] **Step 2:** 스키마 작성 → `npx prisma migrate dev --name init`.
- [ ] **Step 3:** `codes.ts`에 부록 A-3 공통 코드를 그대로 옮기고, faker(ko) 대신 고정 가상 이름 배열로 시드 작성(재실행 시 같은 결과). 사업장 좌표는 서울·대전·부산 근처 임의 좌표.
- [ ] **Step 4:** `npm run seed` 후 테스트 PASS, 커밋.

### Task 2: 공통 목록·등록 화면 프레임 (핵심)

**Files:** Create `src/components/list/*`, `src/components/form/*`, `src/app/(main)/[...menu]/*`, `src/app/api/[resource]/route.ts`
**Interfaces — Produces:**
```ts
type ScreenConfig = {
  menuCode: string; title: string; resource: string;
  notice?: string;                 // 목록 위 안내문(파란 배경 박스)
  filters: FilterField[];          // { key, label, type: 'text'|'select'|'dateRange', options? }
  columns: ColumnDef[];            // { key, header, width?, sortable?, format?: 'date'|'money'|'percent' }
  actions: ('delete'|'add'|'template'|'excel'|'setNoWork'|'write')[];
  checkable: boolean; formFields?: FormField[];
};
```

원본 목록 화면 공통 패턴(부록 A-4)을 하나의 컴포넌트로 만든다: 회색 라벨/흰 입력 2열 검색 패널 → `초기화`(회색)/`검색`(파랑) → 흰 카드 안에 "제목(건수)" + 우측 버튼 → 체크박스·정렬 가능 그리드 → 하단 페이지네이션(≪ ‹ 1 › ≫)과 페이지 크기 10/20/30/40/50.

- [ ] **Step 1: 실패 테스트** `tests/unit/listpage.test.tsx`
  - 결과 0건 → "검색결과가 없습니다." 표시, 제목 옆 `(0)`.
  - dateRange 시작>종료 → 안내 문구, API 호출 없음.
  - 컬럼 헤더 클릭 → 오름/내림 정렬 토글.
  - 페이지 크기 20 선택 → 20행 표시.
  - `초기화` → 모든 필터 기본값, 기간 필터 기본값 = 오늘-1일 ~ 오늘+1일(원본 동작).
- [ ] **Step 2:** `ListPage`, `FilterPanel`, `DataGrid`(TanStack Table), `Pagination` 구현. 검색 조건은 URL 쿼리스트링에 반영(원본처럼 새로고침·뒤로가기 시 유지).
- [ ] **Step 3:** 공통 API `GET /api/[resource]?filters&page&size&sort` / `POST` / `PATCH /:id` / `DELETE`(체크된 id 배열). 서버에서 resource 이름을 화이트리스트로 검사.
- [ ] **Step 4:** `FormPage` — 필수 항목 빨간 `*`, 하단 `취소 / 임시저장 / 작성완료` 버튼, 파일 업로드(jpg·png·pdf, 로컬 `uploads/` 폴더 저장).
- [ ] **Step 5:** 테스트 PASS, 커밋.

### Task 3: 프로젝트관리 + 현장관리(4개 화면)

**Files:** Create `src/config/screens/project.ts`, `site.ts`, `workManager.ts`, `processCode.ts`, `ocr.ts`, `src/app/(main)/work/code/list/W06S02/page.tsx`(공정분류는 전용 화면)
**Interfaces — Consumes:** `ScreenConfig`, `CODES`

- [ ] **Step 1: 실패 E2E** `tests/e2e/project.spec.ts` — 프로젝트관리에서 진행상태 `수주/수행` + BM `무선` 검색 → 결과 행이 모두 조건 일치, `엑셀 다운로드` 클릭 시 .xlsx 다운로드.
- [ ] **Step 2:** 부록 A-2의 W02S01, W06S04, W06S01, W06S03 설정 파일 작성.
- [ ] **Step 3:** 공정분류설정(W06S02)은 좌측 공정대분류/우측 공정중분류 2단 편집 화면: 프로젝트 선택 → 대분류 `추가`/`삭제` → 중분류 편집 → `선택항목 저장`/`취소`/`초기화`.
- [ ] **Step 4:** PASS, 커밋.

### Task 4: 위험성평가 4종

**Files:** Create `src/config/screens/riskFirst.ts`, `riskMoment.ts`, `riskRegular.ts`, `riskMeeting.ts`

- [ ] **Step 1: 실패 테스트** — 최초위험성평가 목록에 `등록여부` 필터(전체/등록/미등록)가 동작하고, 프로젝트 착공일로부터 7일이 지났는데 미등록인 행은 빨간 글씨로 표시된다.
- [ ] **Step 2:** 각 화면 상단 안내문을 원문 그대로 넣는다(부록 A-2 notice).
- [ ] **Step 3:** 수시·정기 평가표는 `검토상태`(요청/승인/반려) 워크플로(Task 5 모듈) 사용, 회의는 `작성구분`(임시저장/작성완료).
- [ ] **Step 4:** 정기위험성평가표(W07S06)는 원본 미확인 → 수시와 같은 컬럼으로 만들고 코드에 `// TODO: 원본 확인 필요` 주석.
- [ ] **Step 5:** PASS, 커밋.

### Task 5: 승인 워크플로 + 일일안전활동보고·교육일지·작업허가서

**Files:** Create `src/lib/workflow.ts`, `src/config/screens/dailySafety.ts`, `safetyEducation.ts`, `workPermit.ts`
**Interfaces — Produces:**
```ts
type WriteStatus = '임시저장' | '작성완료';
type ApprovalStatus = '요청' | '승인' | '반려';
function canTransition(from: ApprovalStatus | null, to: ApprovalStatus, role: Role): boolean;
function canDelete(doc: { approvalStatus: ApprovalStatus | null }): boolean;
```

- [ ] **Step 1: 실패 테스트** `tests/unit/workflow.test.ts`
  - `canTransition(null,'요청',PARTNER)` → true
  - `canTransition('요청','승인',PM)` → true, `PARTNER`면 false
  - `canTransition('승인','요청',any)` → false
  - `canTransition('반려','요청',PARTNER)` → true
  - `canDelete({approvalStatus:'승인'})` → false
- [ ] **Step 2:** `workflow.ts` 구현, 목록 화면의 `삭제` 버튼과 상세 화면 버튼 노출에 적용.
- [ ] **Step 3:** 일일안전활동보고(W07S08): `작업없음으로 변경` 버튼(체크된 행의 작업유무를 "작업없음"으로), `PM승인여부` 컬럼. 안전보건교육일지(W07S16) 등록 폼은 부록 A-5 필드를 그대로 구현(교육시간 입력 시 "(N 분)" 자동 계산, 교육종류=특별안전교육 선택 시 세부 작업 select 활성화).
- [ ] **Step 4:** 작업허가서(W07S18): 작업내용 7종 필터, 상태+승인상태.
- [ ] **Step 5:** PASS, 커밋.

### Task 6: 게시판형 화면(공통 게시판 1개로 처리)

**Files:** Create `src/config/screens/boards.ts`
대상: 안전보건관리 수행계획서(W07S20), 작업계획서(W07S21), 협의체 회의록(W07S23), 사업장 합동안전점검(W07S24), 안전점검의 날 행사(W07S22), 산업안전보건관리비(W07S25), 아차사고(W07S27), MSDS(W07S26), 교육자료(W12S01), 안전관리 공지사항(W10S13), 공지사항(W09S01), 프로젝트 게시판(W09S02), 질문 게시판(W09S03).

- [ ] **Step 1: 실패 E2E** — 수행계획서 게시판 `글쓰기` → 제목·본문·첨부 저장 → 목록 최상단에 No 1로 표시 → 상세에서 첨부 다운로드.
- [ ] **Step 2:** `BoardPost.boardCode`로 구분하는 설정 13개 작성. 안전보건 게시판 컬럼: No/본부/프로젝트코드/프로젝트명/제목/등록자/팀명·파트너사명/등록일. 일반 게시판은 프로젝트 컬럼 제외. 본문 편집은 간단한 리치텍스트(Tiptap 또는 textarea).
- [ ] **Step 3:** 질문 게시판은 답변 달기 기능(관리자 역할만).
- [ ] **Step 4:** PASS, 커밋.

### Task 7: 현장지원점검

**Files:** Create `src/config/screens/workSupport.ts`
- [ ] **Step 1: 실패 테스트** — 고위험 프로젝트 행에 "고위험" 뱃지(빨강), 점검자1·2 / 점검일자 / 확인일자 / 상태 / 확인상태 컬럼 표시.
- [ ] **Step 2:** 설정 작성, `등록` 폼(프로젝트 선택 시 본부·수행팀·BM·착공/준공일·금액·PM 자동 채움).
- [ ] **Step 3:** PASS, 커밋.

### Task 8: 안전신문고(관리 화면 + 모바일 신고 화면)

**Files:** Create `src/config/screens/safetyVoice.ts`, `src/app/sinmungo_m/page.tsx`
- [ ] **Step 1: 실패 E2E** — 로그인 없이 `/sinmungo_m`(모바일 폭 390px)에서 사업장·제목·내용·사진·작업중지 여부를 입력해 신고 → 관리 화면(W07S19)에 상태구분 `신고`, 조치상태 빈 값으로 나타남 → 관리자가 `접수` 처리 → PM이 `조치중`→`조치완료` → 관리자가 `확인`.
- [ ] **Step 2:** 관리 목록 상단에 "※ 안전신문고 신고 URL : http://localhost:3000/sinmungo_m" 표시. `작업중지여부`=Y인 행은 제목 옆에 "작업중지" 빨간 뱃지.
- [ ] **Step 3:** PASS, 커밋.

### Task 9: 수행품질평가 + 지도

**Files:** Create `src/config/screens/qualitySubject.ts`, `qualityHistory.ts`, `src/app/(main)/map/page.tsx`
- [ ] **Step 1: 실패 테스트** — 품질평가 상태가 `임시저장 → 등록완료 → 수검자검수 → 확인자검수` 순서로만 진행된다. 지도 화면에서 BM `무선` + 사업장 상태 `공사중` 선택 시 해당 마커만 남는다.
- [ ] **Step 2:** 품질평가/이력(W05S10)에 `수행품질평가 시행`(등록), `수행품질평가 삭제` 버튼. 품질평가대상 조회(W05S06)는 조회 전용.
- [ ] **Step 3:** 지도: Leaflet 전체 화면, 좌상단에 `BM 전체` / `조직 전체` / `사업장 상태(공사전·공사중·공사후)` select 3개와 레이어 버튼. 마커 클릭 시 팝업(프로젝트명, 사업장명, 주소, PM, 상태).
- [ ] **Step 4:** PASS, 커밋.

### Task 10: 대시보드 (To-Do List)

**Files:** Create `src/lib/dashboard.ts`, `src/app/(main)/dashboard/pml/page.tsx`, `src/components/dashboard/*`
**Interfaces — Produces:** `getTodo(userId: string, today: Date): TodoSummary`, `rate(done: number, total: number): number` (0~100 정수)

- [ ] **Step 1: 실패 테스트** `tests/unit/dashboard.test.ts`
  - `rate(0,0)` → 0, `rate(1,3)` → 33, `rate(3,3)` → 100
  - 오늘 작업 사업장 = 오늘 날짜 일일안전보고 대상 사업장 수, 완료 = 작성완료 건수
  - 내일 사업장 작업있음/작업없음 = 내일 날짜 보고의 작업유무 집계
  - 신규 프로젝트: 사업장 미배치 수, 고위험 프로젝트 미선정 수, 최초 위험성평가 완료/미완료
- [ ] **Step 2:** 부록 A-6 레이아웃대로 구현: 제목 "○○○님 To-Do List" + 날짜(`2026년 12월 10일 목`) → 카드 3개(오늘의 할 일 / 신규 프로젝트에서 해야할 일 / MY 프로젝트에서 해야할 일: 수행품질평가·수시위험성평가 회의·정기위험성평가표) → 바로가기 타일 7개 → 프로젝트 현황 표.
- [ ] **Step 3:** 달성율 도넛은 Recharts, 가운데에 "달성율 N%". 각 숫자 클릭 시 해당 목록 화면으로 필터를 걸고 이동.
- [ ] **Step 4:** PASS, 커밋.

### Task 11: 엑셀·양식 다운로드 + 최종 검증

**Files:** Create `src/lib/excel.ts`, `public/templates/*.xlsx`
- [ ] **Step 1: 실패 테스트** — 1,200행 엑셀 생성 시 첫 행이 화면 컬럼 헤더(한글)와 같고 행 수 1,201. 파일명 `{화면명}_{YYYYMMDD}.xlsx`.
- [ ] **Step 2:** `엑셀 다운로드`는 현재 검색 조건 전체 결과(페이지 무관), `양식 다운로드`는 `public/templates`의 빈 양식(직접 만든 가상 양식).
- [ ] **Step 3:** 전체 E2E 실행 `npx playwright test` → 모두 PASS.
- [ ] **Step 4:** 수동 점검: 사이드바 모든 메뉴 클릭 시 404 없음, 모든 화면 상단에 TEST 띠 표시, 원본 인명·프로젝트명이 코드·시드에 없는지 `grep` 확인.
- [ ] **Step 5:** README에 실행 방법과 "원본과 다른 점"(지도·차트·그리드 라이브러리 대체, 정기위험성평가 추정 구현) 정리 후 커밋.

---

## 부록 A. 원본 사이트 탐색 결과 (스펙)

### A-1. 메뉴 구조 (사이드바)

| 1단계 | 2단계 (메뉴코드, 원본 경로) |
|---|---|
| ○○○님 | 사용자 정보 |
| PiMS | 외부 시스템 새 창 링크 → 테스트에선 비활성 링크 |
| 지도 | `/map` |
| 프로젝트관리 | W02S01 `/project/list/W02S01` |
| 현장관리 | 현장정보 W06S04 `/site/list` · 현장관리 W06S01 `/work/manager/list` · 공정분류설정 W06S02 `/work/code/list` · OCR데이터관리 W06S03 `/work/ocr/list` |
| 안전보건관리 | 안전보건관리 수행계획서 W07S20 · 최초 위험성평가표 관리 W07S04 · 수시 위험성평가표 관리 W07S05 · 정기 위험성평가표 관리 W07S06 · 위험성평가표 회의 관리 W07S12 · 일일안전 활동보고 관리 W07S08 · 안전보건교육 일지 관리 W07S16 · 작업허가서 관리 W07S18 · 작업계획서 W07S21 · 협의체 회의록 W07S23 · 사업장 합동안전점검 W07S24 · 안전점검의 날 행사 W07S22 · 산업안전보건관리비 W07S25 · 현장지원점검 관리 W07S09 |
| 교육자료 | W12S01 `/danger/board/list` |
| 안전관리 게시판 | 안전관리 공지사항 W10S13 · 안전신문고 관리 W07S19 · 아차사고 W07S27 · MSDS W07S26 · ((구) 메뉴 4개는 제외) |
| 수행품질평가 | 품질평가대상조회 W05S06 · 품질평가/이력 관리 W05S10 |
| 게시판 | 공지사항 W09S01 · 프로젝트 게시판 W09S02 · 질문 게시판 W09S03 |

### A-2. 화면별 검색조건 · 그리드 컬럼 · 안내문

| 화면 | 검색조건 | 그리드 컬럼 | 버튼 / 안내문 |
|---|---|---|---|
| 프로젝트관리 W02S01 | 프로젝트코드, 진행상태, 프로젝트명, 사업장배치(O/X), 사업분류(BM), 사업영역, 수행품질평가대상(Y/N), 위험성평가표 적용대상(Y/N), 고위험 여부(Y/N), 수행PM, 영업대표 | 프로젝트코드, 진행상태, 프로젝트명, 사업장배치, 사업영역, 고위험작업, 작업인력, 수행품질 평가대상, 위험평가표 적용대상, 착공일, 준공일, 수행부서, 수행PM, PiMS실적율, BM, 수주(예상)금액, 수주부서(영업부서), 영업대표, 등록일, 등록자, 수정일, 수정자 | 삭제, 엑셀 다운로드 |
| 현장정보 W06S04 | BM, 사업영역, 프로젝트명, 사업장명, 등록일(기간), 수행부서, 수행PM | 등록일, 프로젝트코드, 프로젝트명, 수행부서, 수행PM, BM, 사업영역, 사업장명, 사업장주소, 계약기간 | 엑셀 다운로드 |
| 현장관리 W06S01 | BM, 사업영역, 프로젝트명, 사업장, 업무(국소명), 현장대리인, 공사인원, 등록일(기간) | 등록일, 등록자, BM, 사업영역, 프로젝트명, 사업장, 업무(국소명), 공통작업, 현장대리인, 공사인원, 계약기간, 참여파트너사 | 엑셀 다운로드 |
| 공정분류설정 W06S02 | 프로젝트명, 프로젝트코드, BM, 사업영역 | 좌: 선택/공정대분류/공정중분류, 우: 공정대분류/공정중분류/삭제 | 추가, 초기화, 선택항목 저장, 취소 |
| OCR데이터관리 W06S03 | 업무(국소명), BM, 사업영역, 프로젝트명, 사업장, 등록자, 분류(장비/SN/바코드/회선번호/기타), 등록일 | 업무(국소명), 등록일, 등록자, BM, 사업영역, 프로젝트명, 사업장, 분류, OCR 데이터 | 엑셀 다운로드 |
| 최초 위험성평가 W07S04 | 본부, 프로젝트코드, 프로젝트명, 등록일자, 등록자, 등록여부(등록/미등록) | 본부, 프로젝트코드, 프로젝트명, 등록여부, 등록자, 등록일자, 작성구분 | 삭제, 양식 다운로드, 엑셀 / "프로젝트 착공일로부터 7일 이내 최초위험성평가를 등록하시길 바랍니다." |
| 수시 위험성평가 W07S05 | 본부, 프로젝트코드, 프로젝트명, 등록일자, 등록자, 검토상태(요청/승인/반려) | 본부, 프로젝트코드, 프로젝트명, 파트너사명, 차수, 등록자, 등록일자, 작성구분, 검토상태 | 삭제, 양식, 엑셀 / "최초 위험성평가 실시 후 매월마다(30일 이내) 수시 위험성평가표를 등록하시기 바랍니다." |
| 정기 위험성평가 W07S06 | (미확인 — 수시와 동일 가정) | | |
| 위험성평가 회의 W07S12 | 본부, 프로젝트코드, 프로젝트명, 작성기간, 작성자, 작성구분(임시저장/작성완료) | 본부, 프로젝트코드, 프로젝트명, 차수, 작성자, 작성일자, 작성구분 | 삭제, 샘플 다운로드, 엑셀 / "위험성평가 회의는 매월 1회 실시후 등록하시기 바랍니다." |
| 일일안전활동보고 W07S08 | 사업본부, 프로젝트코드, 프로젝트명, 파트너사명, 사업장명, 공사일(기간) | 파트너사명, 사업장, 사업본부, 프로젝트코드, 프로젝트명, 작성자(소속), 공사일, 작업유무, 작성, 작성완료상태, PM승인여부 | 작업없음으로 변경, 삭제, 양식, 엑셀 / "명일 작업이 없는 경우 매일 17시마다 필히 "작업없음" 으로 체크하고, PM 승인하시기 바랍니다." |
| 안전보건교육일지 W07S16 | 본부, 프로젝트코드, 프로젝트명, 사업장명, 파트너사명, 교육구분, 작성상태, 승인상태, 교육일자 | 본부, 프로젝트코드, 프로젝트명, 파트너사명, 사업장명, 교육구분, 교육일자, 작성상태, 승인상태 | 삭제, 등록, 양식, 엑셀 |
| 작업허가서 W07S18 | 본부, 프로젝트코드, 프로젝트명, 작업내용, 작업장소, 작업일자, 파트너사명, 상태, 승인상태 | 본부, 프로젝트명, 파트너사명, 작업내용, 작업일자, 작업장소, 상태, 승인상태 | 삭제, 양식, 엑셀 |
| 안전보건 게시판류 (W07S20 등) | 본부, 프로젝트코드, 프로젝트명, 제목, 팀명/파트너사명, 등록자, 등록일 | No, 본부, 프로젝트코드, 프로젝트명, 제목, 등록자, 팀명/파트너사명, 등록일 | 글쓰기 |
| 현장지원점검 W07S09 | 본부, 프로젝트코드, 프로젝트명, 점검자, 확인자, 점검일자 | 고위험, 프로젝트코드, 프로젝트명, 본부, 수행팀, BM, 사업영역, 착공일, 준공일, 수주(예상)금액, 수행PM, 점검자1, 점검자2, 점검일자, 확인일자, 상태, 확인상태 | 등록, 엑셀 |
| 안전신문고 W07S19 | 본부, 프로젝트 or 사업장 주소, 제목, 작업중지여부(Y/N), 신고일자, 신고자, 상태구분(신고/접수), PM명, 조치상태(조치중/조치완료/확인) | 본부, 프로젝트 or 사업장 주소, 제목, 작업중지여부, 신고일시, 신고자, 상태구분, PM명, 조치상태 | 삭제, 엑셀 / 신고 URL 안내 |
| 품질평가대상 W05S06 | 프로젝트코드, 프로젝트명, 파트너사명, 계약번호, 계약명, 사업자등록번호 | 프로젝트코드, 프로젝트명, 파트너사명, 사업자등록번호, 계약번호, 계약명 | 엑셀 |
| 품질평가/이력 W05S10 | 파트너사명, 프로젝트코드, 프로젝트명, 점검자, 수검자, 확인자, 상태, 점검일시 | 파트너사명, 프로젝트코드, 프로젝트명, 평가분야, 점검자, 점검일시, 수검자, 수검자 확인일시, 확인자, 확인자 확인일시, 상태 | 수행품질평가 시행, 수행품질평가 삭제, 엑셀 |

### A-3. 공통 코드

- **사업분류(BM):** 무선, 유선, OSP, 전원, KT협력, 구내구축, 미디어, 에너지, 공간, 환경
- **본부:** 네트워크사업본부, B2B사업본부, MEP사업본부, 경영기획총괄, 안전보건실, 감사실
- **프로젝트 진행상태:** WBS 마감, 수주 전, 수주/수행, 완료/하자보수
- **교육구분:** 신규채용자교육(일용직1h 제외8h), 정기안전보건교육(분기6h 분할가능), 관리감독자교육(연간16h), MSDS교육, 작업내용 변경 시, 특별안전교육(일용직2h 일용직제외16h)
- **작업허가 작업내용:** 가설구조물작업, 고소작업(렌탈), 고소작업(스카이), 밀폐공간작업, 전기취급작업, 중량물취급작업, 화기작업
- **OCR 분류:** 장비, SN, 바코드, 회선번호, 기타
- **사업장 상태(지도):** 공사전, 공사중, 공사후
- **상태값:** 작성 = 임시저장/작성완료 · 승인 = 요청/승인/반려 · 품질평가 = 임시저장/등록완료/수검자검수/확인자검수 · 신문고 = 신고/접수 + 조치중/조치완료/확인

### A-4. 목록 화면 공통 UI 패턴

1. 페이지 제목(좌상단, 굵게)
2. 검색 패널: 회색 라벨 칸 + 흰 입력 칸이 2열 그리드로 배치, 아래 오른쪽에 `초기화`(회색) `검색`(파랑)
3. (선택) 파란 배경 안내문 한 줄
4. 흰 카드: "제목(건수 파랑)" + 오른쪽 버튼(삭제·등록·양식 다운로드·엑셀 다운로드)
5. 그리드: 첫 열 체크박스, 헤더 정렬 아이콘 ⇅, 컬럼이 많으면 가로 스크롤
6. 하단 페이지네이션 + 페이지 크기 선택(10~50)

### A-5. 안전보건교육일지 등록 폼

프로젝트명*, 사업장명*, 교육일자*, 교육시간*(시작~종료, "(N 분)" 자동 표시), 교육자*, 교육대상* N명, 교육참석자* N명, 교육종류*(라디오 6개, 특별안전교육 선택 시 세부 작업 select: 용접작업, 밀폐공간 작업, 크레인 작업, 활선 작업, 굴착 작업, 비계 조립·해체, 화재위험작업 등 산업안전보건법 시행규칙 별표 기준 항목), 주요교육내용, 추가교육내용*, 기타건의사항, 교육사진*(최소 1장, jpg·png·pdf), 참석자명단*(파일) → 취소 / 임시저장 / 작성완료

### A-6. 대시보드 레이아웃 (`/dashboard/pml`)

- 제목: "{이름}님 To-Do List" + 회색 날짜
- 카드1 **오늘의 할 일:** 달성율 도넛 / 오늘 작업 사업장 N건(완료·미완료) / 내일 사업장(작업있음·작업없음) / 미결함 N건
- 카드2 **신규 프로젝트에서 해야할 일:** 사업장 미배치 N개, 고위험 프로젝트 미선정 N개, 최초 위험성 평가 달성율(완료·미완료)
- 카드3 **MY 프로젝트에서 해야할 일:** 수행품질평가 / 수시위험성평가 회의 / 정기위험성평가표 — 각각 달성율 도넛 + TOTAL N건 + 완료·미완료
- 바로가기 타일 7개: My 프로젝트 안전관리 필수서류(초록 강조), 안전보건관리 수행계획서, 안전보건 교육일지, 안전점검의 날 행사, 협의체 회의록, 사업장 합동 안전점검, 산업안전 보건관리비
- **프로젝트 현황** 표: 구분, 프로젝트코드, 프로젝트명, PM, 수주금액, 사업장 수, PiMS실적(공정률 %), 고위험 프로젝트, 위험성평가(최초·수시·정기), 일일안전 활동보고, 수행품질평가, 준공일(시공·안전·준공)

### A-7. 원본 기술 스택 (참고)

jQuery 3.3.1 기반 서버 렌더링, RealGrid 2.5(그리드), TOAST UI(에디터·달력·페이지네이션·파일업로더), Highcharts(차트), moment.js, Naver Maps, Font Awesome. 복제본은 위 Tech Stack으로 같은 화면을 다시 구현한다(원본 코드·라이선스 파일은 가져오지 않는다).

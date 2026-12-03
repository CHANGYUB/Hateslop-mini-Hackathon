# 홍철톤 통합 미션 기획서 (`plan.md`)

## 1. 프로젝트 기본 정보
- **프로젝트명**: AI 운영 대타
- **팀 저장소**: `https://github.com/not-hateslop-inc/Changyub.git`
- **팀원**: 장창엽 (`@CHANGYUB`)

---

## 2. 해결할 문제
학회나 조직에서 워크숍·세미나 같은 행사를 운영할 때 일정이나 진행 방식 하나만 바뀌어도 **세 부서의 기록을 동시에 대조하고 후속 조치를 챙겨야 하는 부담**이 발생합니다.
- **운영·기획부**: 기존 행사 일정의 시작·종료 시각, 장소, 현재 진행 상태를 확인하고 일정 사본을 수정해야 합니다.
- **교육·지식관리부**: 오프라인 행사를 온라인으로 전환할 때, Notion·GitHub에 쌓인 실습 자료 중 **집에서 개인 환경으로 실행 가능한 실습(`remoteReady: true`)**을 찾아 참가자 공지에 연결해야 합니다. (예: `OPS-024` 회고처럼 사내 공용 실습 API 키나 현장 환경에 의존하는 `EDU-2026-H1-12` 대신 원격 독립 실행이 가능한 `EDU-2026-H2-05` 실습 선택)
- **재무·회계부**: 행사에 연결된 장소 대관 예약금 지출 내역(`PAY-2026-H2-002` / `TXN-2026-H2-004` 등)을 확인하고, 환불 가능 여부가 아직 확인되지 않았다면(`refundStatus: "unknown"`) 놓치지 않고 **‘장소 예약금 환불 조건 확인’** 할 일을 만들어 추적해야 합니다.

운영진이 매번 세 부서 시트와 문서를 오가며 확인하고 공지문을 수작업으로 쓰는 과정에서 시간 지연과 누락(환불 위약금 확인 누락, 현장 전용 실습 오배정 등)이 일어나는 문제를 해결합니다.

---

## 3. 대표 사용 흐름과 데이터

### 대표 사용 흐름
1. 운영진이 화면에서 **RAG 워크숍(`5기 Context Engineering과 RAG 실전 워크숍 (EDU-2026-H2-05)`)**을 선택하고, 작은 2D 캐릭터(다람)에게 **“이 워크숍을 온라인으로 바꿔줘. 시간은 그대로.”**라고 입력합니다.
2. 서비스가 세 부서 기록(`data/records.json`)에서 해당 행사와 관련 실습 후보, 연결된 지출 내역을 검색합니다.
3. 캐릭터가 **`행사 기록과 실습 자료 확인 중`** 상태를 표시하며 OpenAI GPT(`gpt-6.1-luna`) 판단 및 검증 루프를 수행합니다.
4. 검증이 통과되면:
   - 행사 **작업 사본**의 진행 방식을 `오프라인` → `온라인`으로 바꾸고, 기존 시작·종료 시각(`2026년 9월 9일 (수) 14:00 ~ 16:00 (서울 시간)`)을 원본에서 그대로 복사해 유지합니다.
   - 집에서 실행 가능한 실습 자료(`EDU-2026-H2-05 · Context Engineering과 RAG 실습 (edu-2026h2-context-rag)`)를 반영한 참가자 공지 초안을 생성하며, 접속 링크가 없으므로 초안에 **`접속 링크 추후 안내`**를 명시합니다.
   - 재무 기록(`PAY-2026-H2-002` / `TXN-2026-H2-004`, 외부 세미나실 장소 대관 예약금 100,000원)에서 환불 여부가 미확인(`unknown`)이므로 **`장소 예약금 환불 조건 확인`** 할 일을 자동 생성합니다.
   - 캐릭터 상태가 **`일정과 공지 초안 저장 완료`**로 바뀌며, 변경 결과는 브라우저 `localStorage`에 저장되어 새로고침 후에도 유지됩니다.
5. 운영진은 화면에서 **일정 변경 전후**, **저장한 공지**, **확인할 할 일**, **판단에 쓴 출처** 탭을 각각 열어 결과를 확인합니다.

### 사용 데이터 및 출처 (실제 제공 자료 연결 완료)
- **공통 원본 원칙**: 공통 원본은 읽기 전용으로 유지하며, 모든 변경은 앱 내부의 행사 작업 사본·공지 초안·할 일(`localStorage`)에만 반영합니다.
- **적용된 데이터 파일**:
  - 실제 제공 데이터: `data/records.json` (화면 상단에 **‘실제 제공 데이터 · 원본 파일: data/records.json (읽기 전용)’**으로 표시)
  - 샘플 폴백 데이터: `data/sample-records.json`
- **연결된 세 부서 실제 문서 및 시트 링크**:
  1. **운영·기획부 및 공통 일정**:
     - 운영·기획부 Notion 포털 (`행사 및 프로그램 DB`, `운영 문서·회고 DB`): https://royal-voice-d1c.notion.site/p/bf7e2be5abd18381afcf8125f0ab5547
     - 공통 일정 Google Calendar (`헤이트슬롭 사내 일정`): https://calendar.google.com/calendar/embed?src=d8f7f014139209acc9ed34555c676340231dc96aa8491f1c2c62078b8cbe3f18%40group.calendar.google.com&ctz=Asia%2FSeoul
     - 채용관리 데이터 Google Sheets: https://docs.google.com/spreadsheets/d/1SvY1T8lI2o0y9kKcX9pIl3CHLfHVvpg9/edit?usp=drive_link
  2. **교육·지식관리부**:
     - 교육·지식관리부 Notion (`정기 교육 세션 DB` & `교육·지식 문서 DB`): https://royal-voice-d1c.notion.site/84d75c7c556282498ed30197762ede99
     - GitHub Organization (`not-hateslop-inc`): https://github.com/not-hateslop-inc
       - `EDU-2026-H2-05`: https://github.com/not-hateslop-inc/edu-2026h2-context-rag (`remoteReady: true`)
       - `EDU-2026-H1-07`: https://github.com/not-hateslop-inc/edu-2026h1-rag-pipeline (`remoteReady: true`)
       - `EDU-2026-H2-03`: https://github.com/not-hateslop-inc/edu-2026h2-agent-loop (`remoteReady: true`)
       - `EDU-2026-H1-12`: https://github.com/not-hateslop-inc/edu-2026h1-mcp-docker (`remoteReady: false`, `OPS-024` 공용 키 한도 이슈)
  3. **재무·회계부**:
     - 재무·회계부 문제 상황 Google Docs: https://docs.google.com/document/d/13Hv-Rv2ownQALG-Ghic29ueuAlj4OV8oTm_fFSMbzSY/edit?usp=sharing
     - 재무·회계부 회계 데이터 Google Sheets: https://docs.google.com/spreadsheets/d/1Adfyu2guK1JCacHwyz3zZoWtpF5fx_lFcVGc3zjfkOw/edit?usp=sharing
       - `정산·지급예정` 시트 17행 (`PAY-2026-H2-002`) 및 `거래내역` 시트 13행 (`TXN-2026-H2-004`): 대관 예약금 100,000원 (`refundStatus: "unknown"`)
       - `정산·지급예정` 시트 18행 (`PAY-2026-H2-003`): 대관 잔금 300,000원 (`refundStatus: "unknown"`)
       - `정산·지급예정` 시트 10행 (`CLM-2026-H2-001`) 및 `거래내역` 시트 12행 (`TXN-2026-H2-003`): 교육 교재 인쇄 60,000원
       - `정산·지급예정` 시트 9행 (`CLM-2026-H1-004`) 및 `거래내역` 시트 7행 (`TXN-2026-H1-007`): 사내 워크숍 행사장 대관 및 진행 물품 500,000원

---

## 4. AI 적용 지점 및 5기 학회 세션 주제 활용

### ① 5기 세션 적용 1: 검색 증강 생성 (RAG) & 컨텍스트 최소화 (Context Pruning)
- **적용 기능**: `src/shared/opsLogic.ts`의 `retrieveContextForRequest`
- **동작 방식 ("AI에게 너무 많은 컨텍스트를 던져주지 않는 설계")**:
  - 전체 데이터를 LLM에 통째로 넘기지 않고, 사용자가 선택한 행사 ID 필터와 요청 문장 키워드 점수화를 통해 **대상 행사 1건 + 상위 관련 실습 후보(최대 3건) + 해당 행사에 연결된 재무 지출만 선별(Pruning)**하여 프롬프트에 주입합니다.
  - 취소된 일정(`status: "cancelled"`)과 중복 ID는 전처리 단계(`normalizeDataset`)에서 미리 격리하며, 조건에 맞는 행사 후보가 여러 개면 임의로 바꾸지 않고 사용자에게 후보 선택 UI를 먼저 제시합니다.

### ② 5기 세션 적용 2: Harness · Loop Engineering
- **적용 기능**: `server.ts` 및 `src/shared/opsLogic.ts`의 `validateGeminiDecision`
- **동작 방식**: 전체 파이프라인을 **1. 검색 (RAG) → 2. OpenAI GPT 판단 (`gpt-6.1-luna`) → 3. 검증 (Harness) → 4. 작업 사본 저장** 4단계로 엄격히 분리합니다.
  - **OpenAI GPT 구조화 판단**: OpenAI Chat Completions API(`gpt-6.1-luna`, `OPENAI_API_KEY`)의 구조화 JSON 출력을 사용해 `requestType`, `targetEventId`, `recommendedMaterialId`, `evidenceIds`, `announcementDraft`, `characterReply`, `onlineLinkProvided`를 JSON으로 반환받습니다.
  - **서버 Harness 검증**:
    1. 대상 행사 ID 일치 여부 및 취소 일정 여부 확인
    2. 결과 스키마 및 모든 `evidenceIds`가 실제 검색된 레코드에 존재하는지 대조(환각 ID 차단)
    3. 온라인 전환 시 `recommendedMaterialId`의 `remoteReady === true`(온라인 실습 적합 근거) 확인
    4. 접속 링크 미제공 시 공지 초안 내 **`접속 링크 추후 안내`** 포함 여부 확인
    5. 시작·종료 시각은 모델 생성값에 의존하지 않고 원본 레코드에서 그대로 복사
    6. 할 일(`장소 예약금 환불 조건 확인`)과 비용·환불 판단은 연결된 회계 기록(`refundStatus: "unknown"`)으로 결정
  - **재시도 루프 (Max 1회)**: 모델 출력 검증이 실패하면 구체적인 검증 실패 사유를 프롬프트에 포함해 **1회만 재요청**합니다. 재검증까지 실패하거나 검증 가능한 실습 자료가 없으면 상태를 저장하지 않고 이유와 다음 행동을 안내합니다.

---

## 5. MVP 범위와 완료 기준

### 구현 범위
- 한국어 대화형 2D 캐릭터(다람) 상태·표정 연동 (`행사 기록과 실습 자료 확인 중` → `일정과 공지 초안 저장 완료` / 오류 및 후보 선택 안내)
- 예시 명령 버튼 클릭 시 입력란 자동 채움 및 자유 문장 서버 호출
- 세 부서 통합 JSON 레코드 정규화 (서울 시간 표시, 미확인 필드 처리, 취소 일정 분리, 중복 ID 격리)
- `localStorage` 기반 작업 사본 저장, 새로고침 후 유지, **데모 초기화** 버튼

### 완료 기준 (대표 시연 예시 1개)
- **시연 입력**: `5기 Context Engineering과 RAG 실전 워크숍 (EDU-2026-H2-05)` 선택 후 **“이 워크숍을 온라인으로 바꿔줘. 시간은 그대로.”** 실행
- **확인 기준**:
  1. **일정 변경 전후**: 진행 방식이 `오프라인` → `온라인`으로 변경되고, 일시는 `2026년 9월 9일 (수) 14:00 ~ 16:00 (서울 시간)`으로 기존 시각이 그대로 유지됨
  2. **저장한 공지**: `remoteReady: true`인 `Context Engineering과 RAG 실습 (edu-2026h2-context-rag)`이 반영되고 **`접속 링크 추후 안내`** 문구가 포함된 참가자 공지 초안이 저장됨
  3. **확인할 할 일**: 재무 기록(`PAY-2026-H2-002`, 대관 예약금 100,000원, 환불 미확인)에 근거해 **`장소 예약금 환불 조건 확인`** 할 일이 생성됨
  4. **판단에 쓴 출처**: 운영·기획, 교육·지식관리, 재무·회계 세 부서 실제 출처와 4단계 Harness Loop 검증 로그가 표시되며, 브라우저 새로고침 후에도 모든 사본 상태가 유지됨

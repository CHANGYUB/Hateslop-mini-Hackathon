<div align="center">

# 🐿️ AI 운영 대타 (AI Ops Daeta)
**홍철톤 세 부서 통합 미션 MVP · 부서 간 행사 변동사항 AI 최신화 및 동기화 워크스페이스**

[![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js_Express-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![OpenAI](https://img.shields.io/badge/OpenAI_API-gpt--6.1--luna-412991?style=flat-square&logo=openai&logoColor=white)](https://platform.openai.com/)
[![5기 세션](https://img.shields.io/badge/5기_학회_세션-RAG_%26_Harness_Loop-0F172A?style=flat-square)](#-4-ai와-5기-학회-세션-주제를-적용한-부분)
[![Author](https://img.shields.io/badge/Developer-장창엽_(@CHANGYUB)-2563EB?style=flat-square)](https://github.com/CHANGYUB)
[![License: MIT](https://img.shields.io/badge/License-MIT-16A34A?style=flat-square)](https://opensource.org/licenses/MIT)

<p align="center">
  <em>“이 워크숍을 온라인으로 바꿔줘. 시간은 그대로.”</em><br/>
  한 부서에서 행사 변동사항을 입력하거나 데이터를 업로드하면,<br/>
  2D 운영 대타 캐릭터 <strong>다람</strong>이 <strong>운영·기획 · 교육·지식관리 · 재무·회계</strong> 세 부서의 실제 기록을 검색(RAG)·검증(Harness·Loop)하여<br/>
  <strong>서로 영향이 있는 실습 자료·공지 초안·예약금 환불 정산 할 일을 자동 최신화하고 타 부서에 어디가 어떻게 바뀌었는지 동기화 브리핑</strong>해 주는 AI 운영 자동화 서비스입니다.
</p>

[해결한 문제](#-1-해결한-문제-problem--departmental-integration) · [전체 UX 흐름도](#️-2-전체-ux-흐름도-user-experience--부서-간-동기화-흐름) · [화면 및 버튼별 기능 가이드](#️-3-화면-구성-및-각-버튼별-기능-상세-가이드) · [5기 세션 적용 구조](#-4-ai와-5기-학회-세션-주제를-적용한-부분) · [1분 시연 순서](#-7-1분-실시간-시연-순서)

</div>

---

## 👤 프로젝트 기본 정보
- **프로젝트명**: AI 운영 대타 (AI Ops Daeta)
- **개발자 (팀원)**: **장창엽** (GitHub: [@CHANGYUB](https://github.com/CHANGYUB))
- **팀 저장소**: [`https://github.com/not-hateslop-inc/Changyub.git`](https://github.com/not-hateslop-inc/Changyub.git)

---

## 📌 1. 해결한 문제 (Problem & Departmental Integration)

학회나 기업에서 워크숍·세미나를 운영할 때 한 부서에서 일정이나 진행 방식 하나만 바꿔도 **세 부서의 파편화된 문서를 동시에 대조하고 최신화해야 하는 병목과 누락 위험**이 발생합니다.

<table>
  <thead>
    <tr>
      <th width="18%">부서 및 담당자</th>
      <th width="41%">기존 수작업 운영의 어려움</th>
      <th width="41%">AI 운영 대타의 해결 방식</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>🏢 운영·기획부</strong><br/>(박헤슬 · <code>OPS-101</code>)</td>
      <td>공통 일정(<code>헤이트슬롭 사내 일정</code> Google Calendar)과 Notion 행사 DB에서 기존 시각·장소·취소 여부를 일일이 확인하고 타 부서에 변경 사항을 구두로 전달해야 함</td>
      <td>공통 원본은 <strong>읽기 전용</strong>으로 보호하고, <strong>기존 시각(서울 시간)을 원본에서 그대로 복사</strong>해 작업 사본의 진행 방식만 안전하게 온라인으로 전환 후 타 부서 동기화 발신</td>
    </tr>
    <tr>
      <td><strong>🌐 교육·지식관리부</strong><br/>(김헤슬 · <code>EDU-204</code>)</td>
      <td>Notion 정기 교육 세션 DB와 GitHub(<code>not-hateslop-inc</code>) 실습 저장소 중 사내 공용 키/현장 의존 실습(<code>OPS-024</code>)과 <strong>집에서 실행 가능한 실습</strong>을 일일이 구분해 공지를 다시 써야 함</td>
      <td><code>remoteReady: true</code> 조건과 행사 주제를 대조해 <strong>집에서 수행 가능한 최적 실습 자료 1개(예: <code>edu-2026h2-context-rag</code>)</strong>를 골라 참가자 공지 초안에 자동 반영</td>
    </tr>
    <tr>
      <td><strong>💰 재무·회계부</strong><br/>(이헤슬 · <code>FIN-309</code>)</td>
      <td>회계 데이터 시트(<code>정산·지급예정</code> / <code>거래내역</code>)의 장소 대관 예약금(<code>PAY-2026-H2-002</code> 등)과 환불 규정을 제때 챙기지 못해 위약금이나 정산 누락이 발생하며, 회계 정보 접근 권한 구분이 필요함</td>
      <td>연결된 지출 기록에 예약금이 있고 환불 여부가 미확인(<code>unknown</code>)이면 <strong>‘장소 예약금 환불 조건 확인’</strong> 할 일을 자동 생성하고, <strong>재무·회계부 권한(RBAC)</strong>에서 정산 확인 완료를 승인</td>
    </tr>
  </tbody>
</table>

---

## 🗺️ 2. 전체 UX 흐름도 (User Experience & 부서 간 동기화 흐름)

<p align="center">
  <img src="./docs/ux-flow.svg" alt="AI 운영 대타 세 부서 변동사항 최신화 및 동기화 UX 흐름도" width="100%" />
</p>

```mermaid
sequenceDiagram
    autonumber
    actor Ops as 🏢 운영·기획부 (박헤슬)
    participant UI as 🐿️ AI 운영 대타 (다람 UI)
    participant AI as 🧠 5기 RAG + Harness 검증 서버
    actor Edu as 🌐 교육·지식관리부 (김헤슬)
    actor Fin as 💰 재무·회계부 (이헤슬)

    Ops->>UI: 1. 권한 선택(OPS-101) & 대상 행사 선택 (EDU-2026-H2-05)<br/>“이 워크숍을 온라인으로 바꿔줘. 시간은 그대로.”
    UI->>UI: 캐릭터 상태 전환 ➔ [행사 기록과 실습 자료 확인 중]
    UI->>AI: 2. 변경 요청 전송 (/api/agent/execute)
    AI->>AI: 3. [5기 RAG] 취소·중복 제외 후 대상 행사 1건 + 실습 후보 3건 + 연결 지출 2건 추출
    AI->>AI: 4. [OpenAI GPT] gpt-6.1-luna 구조화 응답 생성
    AI->>AI: 5. [5기 Harness] 원본 시각(14:00~16:00) 복사 · remoteReady: true 검증 · 환불 미확인 할 일 도출
    AI-->>UI: 6. 검증 완료된 패치 반환 (실패 시 1회 자동 재요청)
    UI->>UI: 캐릭터 상태 전환 ➔ [일정과 공지 초안 저장 완료] & localStorage 사본 저장
    Ops->>UI: 7. [타 부서 최신 동기화 실행] 클릭
    UI-->>Edu: 8. [교육·지식관리 동기화 Diff] 현장 실습 제외 ➔ EDU-2026-H2-05 원격 실습 & 공지 초안 최신화
    UI-->>Fin: 9. [재무·회계 동기화 Diff] PAY-2026-H2-002(대관 예약금 100,000원) ➔ '장소 예약금 환불 조건 확인' 할 일 생성
    Fin->>UI: 10. 재무·회계부(FIN-309) 권한 전환 후 환불 조건 확인 완료 승인
```

---

## 🎛️ 3. 화면 구성 및 각 버튼별 기능 상세 가이드

서비스 화면은 위에서부터 **① 상단 헤더 및 부서 권한(RBAC) 바 → ② 대상 행사 선택 및 2D 캐릭터 명령 영역 → ③ 부서 간 동기화 브리핑 및 4대 결과 열람 탭 → ④ 세 부서 원본 기록 및 데이터 교체 영역**으로 구성되어 있습니다. 각 버튼이 수행하는 역할은 다음과 같습니다.

### ① 상단 헤더 & 부서별 담당자 권한 검증 (RBAC) 버튼
<table>
  <thead>
    <tr>
      <th width="28%">버튼 이름</th>
      <th width="22%">위치</th>
      <th width="50%">클릭 시 동작 및 역할</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><kbd>데모 초기화</kbd></td>
      <td>우측 상단 헤더</td>
      <td>브라우저 <code>localStorage</code>에 저장된 모든 행사 작업 사본, 공지 초안, 할 일, 부서 동기화 상태를 삭제하고 <strong>초기 공통 원본 상태로 즉시 되돌립니다.</strong></td>
    </tr>
    <tr>
      <td><kbd>운영·기획부 · 박헤슬 (OPS-101)</kbd></td>
      <td>부서 권한 검증 바</td>
      <td><strong>행사 변동사항 입력·업로드 및 타 부서 동기화 발신 권한</strong>으로 전환합니다. (회계 탭에서는 타 부서 열람 모드로 표시되어 민감 계약 정산 최종 승인이 제한됩니다.)</td>
    </tr>
    <tr>
      <td><kbd>교육·지식관리부 · 김헤슬 (EDU-204)</kbd></td>
      <td>부서 권한 검증 바</td>
      <td><strong>실습 저장소(<code>remoteReady</code>) 매핑 검수 및 참가자 공지 초안 다듬기 권한</strong>으로 전환합니다.</td>
    </tr>
    <tr>
      <td><kbd>재무·회계부 · 이헤슬 (FIN-309)</kbd></td>
      <td>부서 권한 검증 바</td>
      <td><strong>회계 계약 증빙(<code>DOC-PAY-2026-H2-002</code> 등) 열람 및 장소 예약금 환불 조건 확인 최종 승인 권한</strong>을 활성화합니다.</td>
    </tr>
  </tbody>
</table>

### ② 대상 행사 선택 & 운영 대타(다람) 명령 입력 버튼
<table>
  <thead>
    <tr>
      <th width="28%">버튼 이름</th>
      <th width="22%">위치</th>
      <th width="50%">클릭 시 동작 및 역할</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><kbd>행사 카드 버튼 (4종)</kbd><br/>(<code>evt-rag-workshop</code>, <code>evt-agent-workshop</code>, <code>EVT-016</code>, <code>EVT-017</code>)</td>
      <td>좌측 대상 행사 선택 패널</td>
      <td>변경하거나 조회할 대상 행사를 선택합니다. 이미 AI를 통해 수정된 행사는 카드 상단에 <strong><code>온라인 · 사본 수정됨</code></strong>으로 실시간 표시됩니다. (취소된 일정 <code>OPS-024-CANCELLED</code>는 수정 후보에서 자동 제외됩니다.)</td>
    </tr>
    <tr>
      <td><kbd>후보 자동 검색</kbd> / <kbd>전체 후보 검색 켜짐</kbd></td>
      <td>좌측 패널 하단</td>
      <td>특정 행사를 미리 고정하지 않고 질문할 때 사용합니다. 켜둔 상태에서 <em>“워크숍을 온라인으로 바꿔줘”</em>처럼 여러 행사가 매칭되는 명령을 실행하면, AI가 임의로 수정하지 않고 캐릭터 대화창에 <strong>적용할 행사 후보 선택 버튼들</strong>을 먼저 띄워줍니다.</td>
    </tr>
    <tr>
      <td><kbd>“이 워크숍을 온라인으로 바꿔줘. 시간은 그대로.” (RAG 워크숍 대표 시연)</kbd></td>
      <td>명령 입력창 상단 (예시 버튼 1)</td>
      <td><strong>[대표 시연용]</strong> 대상 행사를 <code>5기 Context Engineering과 RAG 실전 워크숍 (EDU-2026-H2-05)</code>으로 맞추고 명령 입력란을 자동으로 채웁니다.</td>
    </tr>
    <tr>
      <td><kbd>“워크숍을 온라인으로 바꿔줘. 시간은 그대로.” (다중 행사 후보 선택)</kbd></td>
      <td>명령 입력창 상단 (예시 버튼 2)</td>
      <td><strong>[다중 후보 분기 시연용]</strong> 전체 후보 검색 모드를 켜고 명령란을 채웁니다. 실행 시 캐릭터가 RAG 워크숍과 Agent Loop 워크숍 중 어느 행사를 바꿀지 선택 버튼을 제시합니다.</td>
    </tr>
    <tr>
      <td><kbd>“이 워크숍을 온라인으로 바꿔줘. 시간은 그대로 유지해줘.” (에이전트 워크숍)</kbd></td>
      <td>명령 입력창 상단 (예시 버튼 3)</td>
      <td><strong>[두 번째 행사 시연용]</strong> 대상 행사를 <code>Harness·Loop Engineering과 최소 Agent Loop 워크숍 (EDU-2026-H2-03)</code>으로 선택하고 입력란을 채웁니다.</td>
    </tr>
    <tr>
      <td><kbd>운영 대타 실행</kbd></td>
      <td>명령 입력창 우측</td>
      <td>입력란의 요청을 서버(<code>/api/agent/execute</code>)로 보내 <strong>1. 5기 RAG 검색 → 2. OpenAI GPT(<code>gpt-6.1-luna</code>) 판단 → 3. 5기 Harness 검증(실패 시 1회 재요청) → 4. 작업 사본 저장</strong>을 실행합니다. 실행 중 캐릭터가 <kbd>행사 기록과 실습 자료 확인 중</kbd>에서 완료 시 <kbd>일정과 공지 초안 저장 완료</kbd>로 바뀝니다.</td>
    </tr>
  </tbody>
</table>

### ③ 부서 간 최신 동기화 & 4대 작업 결과 열람 탭 버튼
<table>
  <thead>
    <tr>
      <th width="28%">버튼 이름</th>
      <th width="22%">위치</th>
      <th width="50%">클릭 시 동작 및 역할</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><kbd>타 부서 최신 동기화 실행</kbd></td>
      <td>작업 결과 패널 상단 브리핑 카드</td>
      <td>한 부서의 변경 사항으로 인해 연쇄 최신화된 <strong>1. 운영·기획부(방식·장소 변경, 시간 유지) → 2. 교육·지식관리부(원격 가능 실습 자동 연결·공지 반영) → 3. 재무·회계부(예약금 환불 조건 확인 할 일 생성)</strong> 세 부서의 변경 내역(Diff)을 확정하고 <kbd>세 부서 최신 동기화 완료됨</kbd> 상태로 전환합니다.</td>
    </tr>
    <tr>
      <td><kbd>일정 변경 전후</kbd> 탭</td>
      <td>결과 패널 탭 1</td>
      <td><strong>변경 전(공통 원본 · 읽기 전용)</strong>과 <strong>변경 후(행사 작업 사본)</strong>을 좌우로 나란히 비교하여, 진행 방식이 <code>오프라인</code> → <code>온라인</code>으로 바뀌고 일시(서울 시간)는 원본 그대로 유지되었음을 보여줍니다.</td>
    </tr>
    <tr>
      <td><kbd>저장한 공지</kbd> 탭<br/>(<kbd>초안 직접 다듬기</kbd> / <kbd>공지 초안 복사</kbd>)</td>
      <td>결과 패널 탭 2</td>
      <td>집에서 실행 가능한 추천 실습(<code>EDU-2026-H2-05</code>)과 <strong><code>접속 링크 추후 안내</code></strong>가 포함된 참가자 공지 초안을 열람합니다. <kbd>공지 초안 복사</kbd>로 클립보드에 즉시 복사하거나 <kbd>초안 직접 다듬기</kbd>로 문구를 수정해 사본에 저장할 수 있습니다.</td>
    </tr>
    <tr>
      <td><kbd>확인할 할 일 (1)</kbd> 탭<br/>(<kbd>환불 조건 확인 완료 표시</kbd>)</td>
      <td>결과 패널 탭 3</td>
      <td>회계 데이터 시트 17행(<code>PAY-2026-H2-002</code>, 예약금 100,000원, 환불 미확인)에 근거해 자동 생성된 <strong><code>장소 예약금 환불 조건 확인</code></strong> 할 일을 보여줍니다. 우측 버튼을 눌러 확인 완료/미확인 상태를 토글할 수 있습니다.</td>
    </tr>
    <tr>
      <td><kbd>판단에 쓴 출처</kbd> 탭</td>
      <td>결과 패널 탭 4</td>
      <td>AI가 참조한 세 부서 레코드의 <strong>실제 문서명(<code>sourceTitle</code>), Notion·GitHub·Google Calendar 링크 및 회계 시트 행 번호(<code>sourceRef</code>)</strong>와 <strong>4단계 Harness · Loop Engineering 검증 로그(재시도 횟수 포함)</strong>를 투명하게 보여줍니다.</td>
    </tr>
  </tbody>
</table>

### ④ 세 부서 통합 원본 기록 & 데이터 교체 탭 버튼 (화면 하단)
<table>
  <thead>
    <tr>
      <th width="28%">버튼 이름</th>
      <th width="22%">위치</th>
      <th width="50%">클릭 시 동작 및 역할</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><kbd>운영·기획 일정 (5)</kbd><br/><kbd>교육·지식관리 실습 (5)</kbd><br/><kbd>재무·회계 지출 (4)</kbd></td>
      <td>하단 원본 기록 패널</td>
      <td>현재 로드된 <code>data/records.json</code>의 세 부서 읽기 전용 원본 테이블과 실제 출처 링크를 부서별로 전환하며 열람합니다.</td>
    </tr>
    <tr>
      <td><kbd>취소·중복·미확인 처리</kbd></td>
      <td>하단 원본 기록 패널</td>
      <td>데이터 전처리(<code>normalizeDataset</code>)가 자동 방어한 <strong>① 중복 ID 격리(1건), ② 취소된 일정 분리(<code>OPS-024-CANCELLED</code> 1건), ③ 미확인 필드 정규화(<code>EVT-017</code> 장소 미확인, <code>EDU-2026-H2-14</code> 실습 URL 미확인 등)</strong> 내역을 보여줍니다.</td>
    </tr>
    <tr>
      <td><kbd>데이터 교체</kbd><br/>(<kbd>입력한 JSON으로 데이터 교체</kbd> / <kbd>기본 데이터셋으로 복원</kbd>)</td>
      <td>하단 원본 기록 패널</td>
      <td>부서에서 새로운 행사·실습·지출 JSON 데이터를 업로드(붙여넣기)하여 브라우저에서 즉시 데이터셋을 교체·검증하거나 기본 <code>data/records.json</code>으로 복원합니다.</td>
    </tr>
  </tbody>
</table>

---

## 🧠 4. AI와 5기 학회 세션 주제를 적용한 부분

단순 프롬프트 호출이 아니라 5기 학회 핵심 주제인 **RAG(검색 증강 생성)**와 **Harness · Loop Engineering(검증 및 재시도 루프)**을 결합해 환각(Hallucination)과 데이터 오염을 차단했습니다.

```mermaid
flowchart LR
    U["운영진 요청 입력\n(예시 버튼 / 자유 문장)"] --> R["1. 검색 (5기 RAG)\n행사 ID 필터 + 키워드 검색\n운영·교육·재무 레코드 추출"]
    R --> G["2. AI 구조화 판단\nOpenAI API (gpt-6.1-luna)\nJSON Schema 응답 생성"]
    G --> H{"3. 검증 (5기 Harness)\n• 대상 행사 ID 일치\n• remoteReady: true 적합성\n• 근거 ID 실재 여부\n• '접속 링크 추후 안내' 포함"}
    H -- "검증 실패 (최대 1회)" --> Retry["오류 사유 피드백 주입 후\n1회 자동 재요청"]
    Retry --> G
    H -- "검증 통과" --> S["4. 작업 사본 저장\n시간은 원본에서 복사\n회계 기록으로 할 일 결정\n브라우저 localStorage 저장"]
    H -- "재검증 실패 / 자료 없음" --> E["상태 미저장 & 보호\n이유 및 다음 행동 안내"]
```

### ① 5기 RAG & 컨텍스트 최소화 (Context Pruning)
- **구현 위치**: `src/shared/opsLogic.ts` (`retrieveContextForRequest`), `server.ts`
- **적용 상세 ("AI에게 너무 많은 컨텍스트를 던져주지 않는 방법")**:
  - 세 부서 전체 원본을 통째로 프롬프트에 넣지 않고, 전처리 단계에서 **취소된 일정(`cancelled`)과 중복 ID(`duplicateIds`)를 먼저 제거**합니다.
  - 이어서 **행사 ID 필터 + 키워드 점수화**를 통해 대상 행사 **딱 1건**, 해당 행사에 연결된 재무 지출 레코드, 그리고 관련도가 높은 상위 실습 후보(최대 3건)만 선별(Pruning)하여 최소한의 참고 데이터만 LLM에 주입합니다.

### ② 5기 Harness · Loop Engineering
- **구현 위치**: `server.ts` (`/api/agent/execute`), `src/shared/opsLogic.ts` (`validateGeminiDecision`, `deriveTodosFromExpenses`)
- **적용 상세**:
  - **결정론적 서버 검증**:
    1. 대상 행사 실재 여부 및 취소된 일정(`cancelled`) 차단
    2. 모든 `evidenceIds`와 `recommendedMaterialId`가 실제 데이터셋에 존재하는지 검증
    3. 온라인 전환 시 선택된 실습이 **`remoteReady === true`(집에서 실행 가능)**인지 확인
    4. 접속 링크가 없을 때 공지 초안에 **`접속 링크 추후 안내`** 문구가 포함되었는지 확인
    5. **시작·종료 시각은 원본 레코드에서 그대로 복사**하고, **할 일 생성과 환불 판단은 연결된 회계 기록(`refundStatus: "unknown"`)으로 결정**
  - **1회 재시도 루프**: 검증 실패 시 구체적인 실패 사유를 프롬프트에 덧붙여 **딱 한 번만 재요청**하며, 최종 실패하거나 검증 가능한 자료가 없으면 상태를 저장하지 않습니다.

---

## 🚀 5. 실행 명령 및 환경 변수

### 환경 변수 설정 (`.env.example`)
| 변수 이름 | 필수 여부 | 기본값 | 설명 |
| :--- | :---: | :---: | :--- |
| `OPENAI_API_KEY` | **필수** | - | 서버에서 OpenAI API를 호출하기 위한 API 키 |
| `OPENAI_MODEL` | 선택 | `gpt-6.1-luna` | 사용할 OpenAI GPT 모델명 |
| `OPENAI_BASE_URL` | 선택 | `https://api.openai.com/v1` | OpenAI 호환 엔드포인트 주소 (미입력 시 공식 API 자동 사용) |
| `APP_URL` | 선택 | - | 배포 환경 호스팅 URL |

### 로컬 실행 및 단위 테스트 명령
```bash
# 1. 패키지 설치
npm install

# 2. 핵심 로직(RAG 검색 · 데이터 정규화 · Harness 검증) 단위 테스트 실행
npm test

# 3. 개발 서버 실행 (Express + Vite 풀스택, http://localhost:3000)
npm run dev

# 4. 프로덕션 빌드 및 TypeScript 타입 검사
npm run build
npm run lint
```

---

## 📂 6. 실제 연결된 세 부서 데이터 출처 (`data/records.json`)

- **🏢 운영·기획부 & 공통 일정**:
  - [운영·기획부 Notion (`행사 및 프로그램 DB` · `운영 문서·회고 DB`)](https://royal-voice-d1c.notion.site/p/bf7e2be5abd18381afcf8125f0ab5547) (`EVT-016`, `EVT-017`, `OPS-024`)
  - [공통 일정 Google Calendar (`헤이트슬롭 사내 일정`)](https://calendar.google.com/calendar/embed?src=d8f7f014139209acc9ed34555c676340231dc96aa8491f1c2c62078b8cbe3f18%40group.calendar.google.com&ctz=Asia%2FSeoul)
  - [채용관리 데이터 Google Sheets](https://docs.google.com/spreadsheets/d/1SvY1T8lI2o0y9kKcX9pIl3CHLfHVvpg9/edit?usp=drive_link)
- **🌐 교육·지식관리부**:
  - [교육·지식관리부 Notion (`정기 교육 세션 DB` · `교육·지식 문서 DB`)](https://royal-voice-d1c.notion.site/84d75c7c556282498ed30197762ede99) (`EDU-2026-H2-05`, `EDU-2026-H1-07`, `EDU-2026-H2-03`, `EDU-2026-H1-12`, `EDU-2026-H2-14`)
  - [GitHub Organization (`not-hateslop-inc`)](https://github.com/not-hateslop-inc) ([`edu-2026h2-context-rag`](https://github.com/not-hateslop-inc/edu-2026h2-context-rag), [`edu-2026h1-rag-pipeline`](https://github.com/not-hateslop-inc/edu-2026h1-rag-pipeline), [`edu-2026h2-agent-loop`](https://github.com/not-hateslop-inc/edu-2026h2-agent-loop), [`edu-2026h1-mcp-docker`](https://github.com/not-hateslop-inc/edu-2026h1-mcp-docker))
- **💰 재무·회계부**:
  - [재무·회계부 문제 상황 Google Docs](https://docs.google.com/document/d/13Hv-Rv2ownQALG-Ghic29ueuAlj4OV8oTm_fFSMbzSY/edit?usp=sharing)
  - [재무·회계부 회계 데이터 Google Sheets](https://docs.google.com/spreadsheets/d/1Adfyu2guK1JCacHwyz3zZoWtpF5fx_lFcVGc3zjfkOw/edit?usp=sharing) (`정산·지급예정` 17행 `PAY-2026-H2-002` / `거래내역` 13행 `TXN-2026-H2-004` 대관 예약금 100,000원, 18행 `PAY-2026-H2-003` 대관 잔금 300,000원, 10행 `CLM-2026-H2-001` 교재 인쇄 60,000원, 9행 `CLM-2026-H1-004` 워크숍 대관·물품 500,000원)

---

## 🎬 7. 1분 실시간 시연 순서

1. **권한 및 대상 행사 확인**: 상단 권한 바에서 **`운영·기획부 · 박헤슬 (OPS-101)`** 권한과 **`실제 제공 데이터 (data/records.json)`** 표시를 확인하고, **`5기 Context Engineering과 RAG 실전 워크숍 (EDU-2026-H2-05)`**이 선택되어 있음을 확인합니다.
2. **예시 명령 버튼 클릭 및 실행**: **`“이 워크숍을 온라인으로 바꿔줘. 시간은 그대로.”`** 예시 버튼을 눌러 입력란을 채운 뒤 **`운영 대타 실행`** 버튼을 클릭합니다.
3. **캐릭터 상태 전환 & 타 부서 동기화 브리핑**: 캐릭터가 **`행사 기록과 실습 자료 확인 중`** → **`일정과 공지 초안 저장 완료`**로 바뀌면, 하단 브리핑 카드의 **`타 부서 최신 동기화 실행`** 버튼을 눌러 세 부서에서 각각 어디가 어떻게 최신화되었는지(3열 Diff 카드) 보여줍니다.
4. **4대 결과 탭 및 재무 권한 전환**:
   - **일정 변경 전후**: 진행 방식이 `오프라인` → `온라인`으로 바뀌고, 시각(`2026년 9월 9일 수 14:00 ~ 16:00, 서울 시간`)은 원본 그대로 유지됨을 확인합니다.
   - **저장한 공지**: 원격 실습(`edu-2026h2-context-rag`)과 **`접속 링크 추후 안내`**가 포함된 참가자 공지 초안을 확인합니다.
   - **확인할 할 일**: 상단 권한 바에서 **`재무·회계부 · 이헤슬 (FIN-309)`** 버튼을 눌러 회계 승인 권한을 활성화한 뒤, 예약금 100,000원(`PAY-2026-H2-002`)에 대한 **`장소 예약금 환불 조건 확인`**을 완료 처리합니다.
   - **판단에 쓴 출처**: 세 부서 실제 출처 링크와 4단계 Harness 검증 로그를 확인합니다.

---

## 🤝 8. 오픈소스 후속 활용 및 기여 안내 (PR Welcome)

- 본 저장소(`https://github.com/not-hateslop-inc/Changyub.git`)는 홍철톤 행사 이후에도 학회 운영 자동화 도구로 후속 활용 및 발전될 수 있도록 공개(Public) 및 오픈소스 라이선스(MIT)로 운영됩니다.
- 기능 개선 제안이나 데이터 연동 확장을 위한 **Pull Request(PR)와 Issue를 언제나 환영합니다!**
- **PR 검토 담당자**: 장창엽 ([@CHANGYUB](https://github.com/CHANGYUB))

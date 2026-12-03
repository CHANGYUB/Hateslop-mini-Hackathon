import React, { useEffect, useState, useCallback } from 'react';
import {
  normalizeDataset,
  formatSeoulTimeRange,
  formatModeLabel,
  type NormalizedDataset,
  type RawDataset,
  type EventRecord,
  type VerifiedOperationPatch,
  type ActionTodoItem,
} from './shared/opsLogic';
import { CharacterStage, type CharacterPhase } from './components/CharacterStage';
import {
  WorkspaceResultPanel,
  DEPARTMENT_USERS,
  type DepartmentRole,
} from './components/WorkspaceResultPanel';
import { DatasetInspector } from './components/DatasetInspector';

const STORAGE_KEY = 'ai_ops_daeta_working_state_v1';
const CUSTOM_DATASET_STORAGE_KEY = 'ai_ops_daeta_custom_dataset_v1';

interface PersistedWorkspaceState {
  patchesByEventId: Record<string, VerifiedOperationPatch>;
  todos: ActionTodoItem[];
  selectedEventId: string | null;
  lastCharacterSpeech?: string;
  lastStatusHeadline?: string;
  lastPhase?: CharacterPhase;
  syncedDepts?: Record<string, boolean>;
}

const DEFAULT_SPEECH =
  '안녕하세요! 운영진님 대신 행사 기록과 실습·회계 자료를 챙기는 대타 캐릭터 다람이에요. 아래 예시 명령을 눌러 입력란을 채우거나 원하는 변경 사항을 말씀해 주세요!';

export default function App() {
  const [dataset, setDataset] = useState<NormalizedDataset | null>(null);
  const [isSampleData, setIsSampleData] = useState<boolean>(true);
  const [dataSourceFile, setDataSourceFile] = useState<string>('data/sample-records.json');
  const [modelName, setModelName] = useState<string>('gpt-6.1-luna');
  const [customRawDataset, setCustomRawDataset] = useState<RawDataset | null>(null);

  const [selectedEventId, setSelectedEventId] = useState<string | null>('evt-rag-workshop');
  const [searchAllCandidatesMode, setSearchAllCandidatesMode] = useState<boolean>(false);
  const [promptInput, setPromptInput] = useState<string>('');

  const [phase, setPhase] = useState<CharacterPhase>('idle');
  const [statusHeadline, setStatusHeadline] = useState<string>('대기 중 · 명령 입력 가능');
  const [speechText, setSpeechText] = useState<string>(DEFAULT_SPEECH);
  const [nextActionText, setNextActionText] = useState<string | null>(null);
  const [candidateEvents, setCandidateEvents] = useState<EventRecord[]>([]);

  const [patchesByEventId, setPatchesByEventId] = useState<Record<string, VerifiedOperationPatch>>({});
  const [todos, setTodos] = useState<ActionTodoItem[]>([]);
  const [currentRole, setCurrentRole] = useState<DepartmentRole>('ops');
  const [syncedDepts, setSyncedDepts] = useState<Record<string, boolean>>({});

  // Load dataset from server + persisted state from localStorage
  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        const savedCustomRaw = localStorage.getItem(CUSTOM_DATASET_STORAGE_KEY);
        let customParsed: RawDataset | null = null;
        if (savedCustomRaw) {
          try {
            customParsed = JSON.parse(savedCustomRaw) as RawDataset;
          } catch {
            customParsed = null;
          }
        }

        const res = await fetch('/api/dataset');
        const data = await res.json();
        if (!mounted) return;

        if (customParsed) {
          setCustomRawDataset(customParsed);
          setDataset(normalizeDataset(customParsed));
        } else if (data.dataset) {
          setDataset(data.dataset as NormalizedDataset);
        }

        setIsSampleData(Boolean(data.isSampleData));
        setDataSourceFile(data.dataSourceFile || 'data/sample-records.json');
        if (data.model) setModelName(data.model);

        const savedRaw = localStorage.getItem(STORAGE_KEY);
        if (savedRaw) {
          const parsed = JSON.parse(savedRaw) as PersistedWorkspaceState;
          if (parsed.patchesByEventId) setPatchesByEventId(parsed.patchesByEventId);
          if (Array.isArray(parsed.todos)) setTodos(parsed.todos);
          if (parsed.selectedEventId) setSelectedEventId(parsed.selectedEventId);
          if (parsed.syncedDepts) setSyncedDepts(parsed.syncedDepts);
          if (parsed.lastPhase === 'saved') {
            setPhase('saved');
            setStatusHeadline(parsed.lastStatusHeadline || '일정과 공지 초안 저장 완료');
            setSpeechText(
              parsed.lastCharacterSpeech ||
                '이전에 저장한 일정 사본과 공지 초안, 할 일을 브라우저에서 불러왔어요!'
            );
          }
        }
      } catch (err) {
        if (!mounted) return;
        setPhase('error');
        setStatusHeadline('데이터 로드 오류');
        setSpeechText(
          err instanceof Error ? err.message : '초기 행사 데이터를 불러오지 못했습니다.'
        );
      }
    }

    init();
    return () => {
      mounted = false;
    };
  }, []);

  const persistWorkspace = useCallback(
    (
      nextPatches: Record<string, VerifiedOperationPatch>,
      nextTodos: ActionTodoItem[],
      nextSelectedId: string | null,
      nextSpeech?: string,
      nextSyncedDepts?: Record<string, boolean>
    ) => {
      const payload: PersistedWorkspaceState = {
        patchesByEventId: nextPatches,
        todos: nextTodos,
        selectedEventId: nextSelectedId,
        lastCharacterSpeech: nextSpeech,
        lastStatusHeadline: '일정과 공지 초안 저장 완료',
        lastPhase: 'saved',
        syncedDepts: nextSyncedDepts,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    },
    []
  );

  const executeAgentRequest = async (overrideEventId?: string | null) => {
    const trimmed = promptInput.trim();
    if (!trimmed) {
      setPhase('error');
      setStatusHeadline('입력 확인 필요');
      setSpeechText('변경할 내용을 먼저 입력해 주세요!');
      setNextActionText('아래 예시 명령 버튼을 눌러 입력란을 채운 뒤 실행해 보세요.');
      return;
    }

    const targetIdToSend =
      overrideEventId !== undefined
        ? overrideEventId
        : searchAllCandidatesMode
          ? null
          : selectedEventId;

    // Set character phase to required loading message: '행사 기록과 실습 자료 확인 중'
    setPhase('loading');
    setStatusHeadline('행사 기록과 실습 자료 확인 중');
    setSpeechText('운영·기획 일정, 교육·지식관리 실습 자료, 재무·회계 지출 내역을 읽고 검증하고 있어요...');
    setNextActionText(null);
    setCandidateEvents([]);

    try {
      const response = await fetch('/api/agent/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          selectedEventId: targetIdToSend,
          customDataset: customRawDataset ?? undefined,
        }),
      });

      const result = await response.json();

      if (result.status === 'needs_disambiguation') {
        setPhase('disambiguation');
        setStatusHeadline('대상 행사 확인이 필요해요');
        setSpeechText(
          result.message || '조건에 맞는 행사 후보가 여러 개 있어요. 어떤 행사에 적용할지 선택해 주세요!'
        );
        setCandidateEvents(result.candidateEvents || []);
        setNextActionText('아래 행사 후보 버튼 중 하나를 클릭하면 해당 행사 사본에 변경 사항을 적용합니다.');
        return;
      }

      if (!response.ok || result.status !== 'verified' || !result.patch) {
        setPhase('error');
        setStatusHeadline('검증 실패 또는 확인 필요');
        setSpeechText(result.error || '요청을 처리하는 중 문제가 발생해 상태를 저장하지 않았어요.');
        setNextActionText(
          result.nextAction || '대상 행사나 요청 문장을 확인한 뒤 다시 실행해 주세요.'
        );
        return;
      }

      const verifiedPatch = result.patch as VerifiedOperationPatch;
      const eventId = verifiedPatch.targetEventId;

      // Update working copy state and persist to localStorage
      const nextPatches = {
        ...patchesByEventId,
        [eventId]: verifiedPatch,
      };

      // Replace existing todos for this eventId and keep others
      const otherEventTodos = todos.filter((t) => t.eventId !== eventId);
      const nextTodos = [...otherEventTodos, ...verifiedPatch.todos];

      setPatchesByEventId(nextPatches);
      setTodos(nextTodos);
      setSelectedEventId(eventId);
      setSearchAllCandidatesMode(false);
      setCandidateEvents([]);

      persistWorkspace(nextPatches, nextTodos, eventId, verifiedPatch.characterReply);

      // Required completion status message: '일정과 공지 초안 저장 완료'
      setPhase('saved');
      setStatusHeadline('일정과 공지 초안 저장 완료');
      setSpeechText(verifiedPatch.characterReply);
      setNextActionText(
        '아래 탭에서 일정 변경 전후, 저장한 공지, 확인할 할 일, 판단에 쓴 출처를 각각 열어 확인해 보세요.'
      );
    } catch (err) {
      setPhase('error');
      setStatusHeadline('서버 통신 오류');
      setSpeechText(
        err instanceof Error
          ? `요청 처리 중 네트워크 오류가 발생했어요: ${err.message}`
          : '서버와 통신하지 못해 변경 사항을 저장하지 않았어요.'
      );
      setNextActionText('잠시 후 다시 시도해 주세요.');
    }
  };

  const handleResetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    setPatchesByEventId({});
    setTodos([]);
    setSyncedDepts({});
    setSelectedEventId('evt-rag-workshop');
    setSearchAllCandidatesMode(false);
    setCandidateEvents([]);
    setPhase('idle');
    setStatusHeadline('사본 초기화 완료 · 대기 중');
    setSpeechText('모든 행사 작업 사본과 공지 초안, 할 일을 초기 원본 상태로 되돌렸어요!');
    setNextActionText(null);
  };

  const handleSyncDepartments = (eventId: string) => {
    const nextSynced = {
      ...syncedDepts,
      [eventId]: true,
    };
    setSyncedDepts(nextSynced);
    const syncedSpeech =
      '운영·기획부 변경 사항을 기준으로 교육·지식관리부(원격 실습 및 공지 초안)와 재무·회계부(장소 예약금 환불 조건 확인 할 일)까지 세 부서 최신 동기화를 완료했어요!';
    setSpeechText(syncedSpeech);
    persistWorkspace(patchesByEventId, todos, selectedEventId, syncedSpeech, nextSynced);
  };

  const handleToggleTodo = (todoId: string) => {
    const nextTodos = todos.map((t) =>
      t.id === todoId
        ? { ...t, status: (t.status === 'completed' ? 'pending' : 'completed') as 'pending' | 'completed' }
        : t
    );
    setTodos(nextTodos);
    persistWorkspace(patchesByEventId, nextTodos, selectedEventId, speechText);
  };

  const handleUpdateAnnouncementDraft = (newDraft: string) => {
    if (!selectedEventId || !patchesByEventId[selectedEventId]) return;
    const updatedPatch: VerifiedOperationPatch = {
      ...patchesByEventId[selectedEventId],
      announcementDraft: newDraft,
    };
    const nextPatches = {
      ...patchesByEventId,
      [selectedEventId]: updatedPatch,
    };
    setPatchesByEventId(nextPatches);
    persistWorkspace(nextPatches, todos, selectedEventId, speechText);
  };

  const handleFillExampleCommand = (commandText: string, targetEventId: string | null, searchAll = false) => {
    setPromptInput(commandText);
    if (searchAll) {
      setSearchAllCandidatesMode(true);
    } else {
      setSearchAllCandidatesMode(false);
      if (targetEventId) setSelectedEventId(targetEventId);
    }
  };

  const handleReplaceCustomDataset = (raw: RawDataset) => {
    localStorage.setItem(CUSTOM_DATASET_STORAGE_KEY, JSON.stringify(raw));
    setCustomRawDataset(raw);
    const normalized = normalizeDataset(raw);
    setDataset(normalized);
    if (normalized.activeEvents.length > 0) {
      setSelectedEventId(normalized.activeEvents[0].id);
    }
    handleResetDemo();
  };

  const handleRestoreDiskDataset = async () => {
    localStorage.removeItem(CUSTOM_DATASET_STORAGE_KEY);
    setCustomRawDataset(null);
    const res = await fetch('/api/dataset');
    const data = await res.json();
    if (data.dataset) {
      setDataset(data.dataset as NormalizedDataset);
    }
    handleResetDemo();
  };

  const selectedOriginalEvent =
    dataset?.events.find((e) => e.id === selectedEventId) ??
    dataset?.activeEvents[0] ??
    null;

  const activePatch =
    selectedOriginalEvent ? patchesByEventId[selectedOriginalEvent.id] ?? null : null;

  const workingEvent = activePatch
    ? activePatch.afterEvent
    : selectedOriginalEvent;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="flex items-center justify-between gap-8 px-6 py-4 bg-white border-b border-slate-200">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#workspace-top"
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          AI 운영 대타
        </a>

        {/* Zone 2: 4 concise single-line text navigation links */}
        <nav
          aria-label="주요 화면 이동"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <a
            href="#workspace-top"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            운영 작업장
          </a>
          <a
            href="#section-results"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            변경 결과 열람
          </a>
          <a
            href="#section-records"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            세 부서 원본 기록
          </a>
          <a
            href="#section-records"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            데이터 교체
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleResetDemo}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            데모 초기화
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main
        id="workspace-top"
        className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-8"
      >
        {/* Top Metadata Strip (Zero-Pill clean unboxed metadata) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-2">
            <span
              data-testid="dataset-mode-indicator"
              className="font-semibold text-slate-900"
            >
              {customRawDataset
                ? '사용자 교체 데이터'
                : isSampleData
                  ? '샘플 데이터'
                  : '실제 제공 데이터'}
            </span>
            <span aria-hidden="true">·</span>
            <span>원본 파일: {dataSourceFile} (읽기 전용)</span>
            <span aria-hidden="true">·</span>
            <span>작업 사본: 브라우저 localStorage 저장</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span>5기 RAG + Harness·Loop Engineering</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">모델: {modelName}</span>
          </div>
        </div>

        {/* Department Role Verification & Switcher Bar */}
        <section
          aria-label="부서별 담당자 권한 검증 및 전환"
          className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-900">
                부서별 담당자 권한 검증 (RBAC)
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-600">
                현재 접속: <strong className="text-slate-900">{DEPARTMENT_USERS[currentRole].deptName} {DEPARTMENT_USERS[currentRole].userName} ({DEPARTMENT_USERS[currentRole].empId})</strong>
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {DEPARTMENT_USERS[currentRole].permissionSummary}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(DEPARTMENT_USERS) as DepartmentRole[]).map((roleKey) => {
              const u = DEPARTMENT_USERS[roleKey];
              const active = currentRole === roleKey;
              return (
                <button
                  key={roleKey}
                  type="button"
                  data-testid={`role-switch-${roleKey}`}
                  onClick={() => setCurrentRole(roleKey)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {u.deptName} · {u.userName} ({u.empId})
                </button>
              );
            })}
          </div>
        </section>

        {/* Section 1: 2D Character + Command Input + Event Selector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column (4 cols): Event Selector List */}
          <div className="lg:col-span-4 space-y-4">
            <section
              aria-label="선택된 행사 및 일정 목록"
              className="bg-white border border-slate-200 rounded-xl p-5"
            >
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-bold text-slate-900">
                  대상 행사 선택
                </h2>
                <span className="text-xs text-slate-500">
                  활성 {dataset?.activeEvents.length ?? 0}건 · 취소 {dataset?.cancelledEvents.length ?? 0}건
                </span>
              </div>

              <div className="space-y-2.5" role="listbox" aria-label="행사 목록">
                {dataset?.activeEvents.map((evt) => {
                  const isSelected = !searchAllCandidatesMode && selectedEventId === evt.id;
                  const patch = patchesByEventId[evt.id];
                  const effectiveMode = patch ? patch.afterEvent.mode : evt.mode;

                  return (
                    <button
                      key={evt.id}
                      type="button"
                      onClick={() => {
                        setSelectedEventId(evt.id);
                        setSearchAllCandidatesMode(false);
                      }}
                      data-testid={`event-select-${evt.id}`}
                      className={`w-full text-left p-3.5 rounded-lg border transition-colors ${
                        isSelected
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-900 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs mb-1">
                        <span className={isSelected ? 'text-slate-300' : 'text-slate-500'}>
                          {formatModeLabel(effectiveMode)}
                          {patch ? ' · 사본 수정됨' : ' · 원본'}
                        </span>
                        <span className={`font-mono-num ${isSelected ? 'text-slate-300' : 'text-slate-400'}`}>
                          {evt.id}
                        </span>
                      </div>
                      <p className="text-sm font-bold">{evt.title}</p>
                      <p
                        className={`text-xs mt-1 tabular-nums ${
                          isSelected ? 'text-slate-200' : 'text-slate-600'
                        }`}
                      >
                        {formatSeoulTimeRange(evt.startsAt, evt.endsAt)}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Multi-candidate search toggle */}
              <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between">
                <span className="text-xs text-slate-600">
                  특정 행사를 고정하지 않고 질문하기
                </span>
                <button
                  type="button"
                  onClick={() => setSearchAllCandidatesMode((prev) => !prev)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    searchAllCandidatesMode
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {searchAllCandidatesMode ? '전체 후보 검색 켜짐' : '후보 자동 검색'}
                </button>
              </div>
            </section>
          </div>

          {/* Right Column (8 cols): 2D Character Stage & Command Input */}
          <div className="lg:col-span-8 space-y-6">
            <CharacterStage
              phase={phase}
              statusHeadline={statusHeadline}
              speechText={speechText}
              nextActionText={nextActionText}
              candidateEvents={candidateEvents}
              onSelectCandidate={(candidateId) => {
                setSelectedEventId(candidateId);
                setSearchAllCandidatesMode(false);
                void executeAgentRequest(candidateId);
              }}
            />

            {/* Command Input Box & Example Prompt Buttons */}
            <section
              aria-label="운영 대타 명령 입력"
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="agent-command-input"
                  className="text-sm font-bold text-slate-900"
                >
                  운영 대타에게 업무 맡기기
                </label>
                <span className="text-xs text-slate-500">
                  현재 대상:{' '}
                  <strong className="text-slate-900">
                    {searchAllCandidatesMode
                      ? '전체 행사에서 후보 탐색'
                      : selectedOriginalEvent?.title ?? '미선택'}
                  </strong>
                </span>
              </div>

              {/* Example Command Buttons - fills input field as specified */}
              <div className="space-y-1.5">
                <p className="text-xs text-slate-500">
                  예시 명령 버튼 (클릭하면 아래 입력란을 채웁니다):
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    data-testid="example-cmd-rag-online"
                    onClick={() =>
                      handleFillExampleCommand(
                        '이 워크숍을 온라인으로 바꿔줘. 시간은 그대로.',
                        'evt-rag-workshop',
                        false
                      )
                    }
                    className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors text-left"
                  >
                    “이 워크숍을 온라인으로 바꿔줘. 시간은 그대로.” (RAG 워크숍 대표 시연)
                  </button>
                  <button
                    type="button"
                    data-testid="example-cmd-multi-candidate"
                    onClick={() =>
                      handleFillExampleCommand(
                        '워크숍을 온라인으로 바꿔줘. 시간은 그대로.',
                        null,
                        true
                      )
                    }
                    className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors text-left"
                  >
                    “워크숍을 온라인으로 바꿔줘. 시간은 그대로.” (다중 행사 후보 선택)
                  </button>
                  <button
                    type="button"
                    data-testid="example-cmd-agent-online"
                    onClick={() =>
                      handleFillExampleCommand(
                        '이 워크숍을 온라인으로 바꿔줘. 시간은 그대로 유지해줘.',
                        'evt-agent-workshop',
                        false
                      )
                    }
                    className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors text-left"
                  >
                    “이 워크숍을 온라인으로 바꿔줘. 시간은 그대로 유지해줘.” (에이전트 워크숍)
                  </button>
                </div>
              </div>

              {/* Form Input + Submit */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void executeAgentRequest();
                }}
                className="flex flex-col sm:flex-row gap-3"
              >
                <input
                  id="agent-command-input"
                  data-testid="agent-command-input"
                  type="text"
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  placeholder="예: 이 워크숍을 온라인으로 바꿔줘. 시간은 그대로."
                  disabled={phase === 'loading'}
                  className="flex-1 px-4 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 disabled:bg-slate-100"
                />
                <button
                  type="submit"
                  data-testid="agent-submit-button"
                  disabled={phase === 'loading'}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  {phase === 'loading' ? '확인 및 검증 중...' : '운영 대타 실행'}
                </button>
              </form>
            </section>
          </div>
        </div>

        {/* Section 2: 4-Tab Result Inspection Panel */}
        <div id="section-results">
          <WorkspaceResultPanel
            selectedOriginalEvent={selectedOriginalEvent}
            workingEvent={workingEvent}
            activePatch={activePatch}
            todos={todos}
            onToggleTodo={handleToggleTodo}
            onUpdateAnnouncementDraft={handleUpdateAnnouncementDraft}
            currentRole={currentRole}
            syncedDepts={syncedDepts}
            onSyncDepartments={handleSyncDepartments}
          />
        </div>

        {/* Section 3: 3-Department Read-Only Records & Data Health / Replacement */}
        {dataset && (
          <DatasetInspector
            dataset={dataset}
            isSampleData={isSampleData}
            dataSourceFile={dataSourceFile}
            onReplaceCustomDataset={handleReplaceCustomDataset}
            onRestoreDiskDataset={handleRestoreDiskDataset}
            usingCustomInBrowserDataset={Boolean(customRawDataset)}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white px-6 py-4 mt-12">
        <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>AI 운영 대타 · 홍철톤 세 부서 통합 미션 MVP</span>
          <span>공통 원본 읽기 전용 · 작업 사본 localStorage 저장</span>
        </div>
      </footer>
    </div>
  );
}

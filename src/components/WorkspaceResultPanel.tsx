import React, { useState } from 'react';
import {
  type EventRecord,
  type VerifiedOperationPatch,
  type ActionTodoItem,
  formatSeoulTimeRange,
  formatModeLabel,
  formatStatusLabel,
  formatRefundStatusLabel,
  UNCONFIRMED_LABEL,
} from '../shared/opsLogic';

export type ResultTabKey = 'schedule' | 'announcement' | 'todos' | 'sources';
export type DepartmentRole = 'ops' | 'edu' | 'fin';

export interface DepartmentUser {
  role: DepartmentRole;
  deptName: string;
  userName: string;
  empId: string;
  permissionSummary: string;
}

export const DEPARTMENT_USERS: Record<DepartmentRole, DepartmentUser> = {
  ops: {
    role: 'ops',
    deptName: '운영·기획부',
    userName: '박헤슬',
    empId: 'OPS-101',
    permissionSummary: '행사 변동사항 입력·업로드 및 타 부서 동기화 발신 권한 (회계 정산 최종 확정 제한)',
  },
  edu: {
    role: 'edu',
    deptName: '교육·지식관리부',
    userName: '김헤슬',
    empId: 'EDU-204',
    permissionSummary: '실습 자료(remoteReady) 매핑 검수 및 참가자 공지 초안 편집 권한',
  },
  fin: {
    role: 'fin',
    deptName: '재무·회계부',
    userName: '이헤슬',
    empId: 'FIN-309',
    permissionSummary: '회계 계약 증빙 원문 열람 및 장소 예약금 환불·정산 할 일 최종 확정 권한',
  },
};

interface WorkspaceResultPanelProps {
  selectedOriginalEvent: EventRecord | null;
  workingEvent: EventRecord | null;
  activePatch: VerifiedOperationPatch | null;
  todos: ActionTodoItem[];
  onToggleTodo: (todoId: string) => void;
  onUpdateAnnouncementDraft: (newDraft: string) => void;
  currentRole?: DepartmentRole;
  syncedDepts?: Record<string, boolean>;
  onSyncDepartments?: (eventId: string) => void;
}

export const WorkspaceResultPanel: React.FC<WorkspaceResultPanelProps> = ({
  selectedOriginalEvent,
  workingEvent,
  activePatch,
  todos,
  onToggleTodo,
  onUpdateAnnouncementDraft,
  currentRole = 'ops',
  syncedDepts = {},
  onSyncDepartments,
}) => {
  const [activeTab, setActiveTab] = useState<ResultTabKey>('schedule');
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [isEditingAnnouncement, setIsEditingAnnouncement] = useState(false);
  const [draftInput, setDraftInput] = useState('');

  if (!selectedOriginalEvent || !workingEvent) {
    return (
      <section
        aria-label="작업 결과 확인"
        className="bg-white border border-slate-200 rounded-xl p-6"
      >
        <p className="text-sm text-slate-600">
          왼쪽 목록에서 행사를 선택하면 일정 변경 전후, 저장한 공지, 확인할 할 일, 판단에 쓴 출처를 열람할 수 있습니다.
        </p>
      </section>
    );
  }

  const hasModification = Boolean(activePatch);
  const eventTodos = todos.filter((t) => t.eventId === selectedOriginalEvent.id);
  const isEventSynced = Boolean(syncedDepts[selectedOriginalEvent.id]);
  const activeUser = DEPARTMENT_USERS[currentRole];

  const handleCopyAnnouncement = async () => {
    if (!activePatch?.announcementDraft) return;
    try {
      await navigator.clipboard.writeText(activePatch.announcementDraft);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2000);
    } catch {
      setCopiedNotice(false);
    }
  };

  const handleStartEditDraft = () => {
    if (!activePatch) return;
    setDraftInput(activePatch.announcementDraft);
    setIsEditingAnnouncement(true);
  };

  const handleSaveEditDraft = () => {
    if (draftInput.trim().length > 0) {
      onUpdateAnnouncementDraft(draftInput.trim());
    }
    setIsEditingAnnouncement(false);
  };

  return (
    <section
      aria-label="선택된 행사 작업 결과"
      className="bg-white border border-slate-200 rounded-xl p-6"
    >
      {/* Cross-Department Sync Briefing Card when an AI modification exists */}
      {activePatch && (
        <div
          data-testid="cross-dept-sync-panel"
          className="mb-6 p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold text-slate-900">
                  부서 간 변동사항 AI 최신화 및 동기화 브리핑
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    isEventSynced
                      ? 'text-emerald-700 font-semibold'
                      : 'text-amber-700 font-semibold'
                  }
                >
                  {isEventSynced
                    ? '세 부서 최신 동기화 완료 (운영·기획 ↔ 교육·지식관리 ↔ 재무·회계)'
                    : 'AI 영향 분석 완료 · 타 부서 동기화 대기 중'}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                한 부서에서 행사 변동사항을 입력·업로드하면 AI가 연관된 실습 자료와 회계 정산 데이터를 최신화하고 각 부서별 변경 내역(Diff)을 브리핑합니다.
              </p>
            </div>
            <button
              type="button"
              data-testid="btn-sync-departments"
              onClick={() => onSyncDepartments?.(selectedOriginalEvent.id)}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                isEventSynced
                  ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {isEventSynced ? '세 부서 최신 동기화 완료됨' : '타 부서 최신 동기화 실행'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 rounded-lg bg-white border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">1. 운영·기획부 (박헤슬)</span>
                <span className="text-emerald-700 font-semibold">변동 발신 완료</span>
              </div>
              <p className="text-slate-700">
                진행 방식: <strong>{formatModeLabel(selectedOriginalEvent.mode)}</strong> →{' '}
                <strong className="text-emerald-700">{formatModeLabel(workingEvent.mode)}</strong>
              </p>
              <p className="text-slate-600">
                장소: {selectedOriginalEvent.venue} → {workingEvent.venue} (일시 원본 유지)
              </p>
            </div>

            <div className="p-3.5 rounded-lg bg-white border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">2. 교육·지식관리부 (김헤슬)</span>
                <span className={isEventSynced ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                  {isEventSynced ? '동기화 반영됨' : '변경점 감지됨'}
                </span>
              </div>
              <p className="text-slate-700">
                원격 가능 실습 자동 연결: <strong className="text-emerald-700">{activePatch.recommendedMaterial.id}</strong> ({activePatch.recommendedMaterial.title})
              </p>
              <p className="text-slate-600">
                현장 의존 실습 제외 후 참가자 공지 초안 최신화 완료
              </p>
            </div>

            <div className="p-3.5 rounded-lg bg-white border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">3. 재무·회계부 (이헤슬)</span>
                <span className={isEventSynced ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                  {isEventSynced ? '동기화 반영됨' : '변경점 감지됨'}
                </span>
              </div>
              <p className="text-slate-700">
                정산 할 일 최신화:{' '}
                <strong className="text-amber-700">
                  {eventTodos.length > 0 ? `${eventTodos[0].title} (${eventTodos[0].expenseId})` : '추가 정산 없음'}
                </strong>
              </p>
              <p className="text-slate-600">
                {eventTodos.length > 0 && eventTodos[0].amountKrw
                  ? `대관 예약금 ${eventTodos[0].amountKrw.toLocaleString('ko-KR')}원 환불 조건 확인 요청 생성`
                  : '연결된 미확인 예약금 없음'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Header & Interactive Result Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>작업 결과 열람</span>
            <span aria-hidden="true">·</span>
            <span>{selectedOriginalEvent.title}</span>
            <span aria-hidden="true">·</span>
            <span className={hasModification ? 'text-emerald-700 font-semibold' : 'text-slate-600'}>
              {hasModification ? '작업 사본 반영됨 (localStorage)' : '원본 대기 상태'}
            </span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-1">
            행사 작업 사본 및 검증 결과
          </h2>
        </div>

        {/* 4 Required Inspection Tabs */}
        <div
          role="tablist"
          aria-label="작업 결과 항목 탭"
          className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
        >
          <button
            role="tab"
            type="button"
            data-testid="tab-schedule"
            aria-selected={activeTab === 'schedule'}
            onClick={() => setActiveTab('schedule')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'schedule'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            일정 변경 전후
          </button>
          <button
            role="tab"
            type="button"
            data-testid="tab-announcement"
            aria-selected={activeTab === 'announcement'}
            onClick={() => setActiveTab('announcement')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'announcement'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            저장한 공지
          </button>
          <button
            role="tab"
            type="button"
            data-testid="tab-todos"
            aria-selected={activeTab === 'todos'}
            onClick={() => setActiveTab('todos')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'todos'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            확인할 할 일 ({eventTodos.length})
          </button>
          <button
            role="tab"
            type="button"
            data-testid="tab-sources"
            aria-selected={activeTab === 'sources'}
            onClick={() => setActiveTab('sources')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'sources'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            판단에 쓴 출처
          </button>
        </div>
      </div>

      {/* Tab 1: 일정 변경 전후 */}
      {activeTab === 'schedule' && (
        <div className="pt-5" data-testid="panel-schedule-diff">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Before: Read-only Original */}
            <div className="p-5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                <span className="font-semibold text-slate-700">변경 전 (공통 원본 · 읽기 전용)</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{selectedOriginalEvent.id}</span>
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-4">
                {selectedOriginalEvent.title}
              </h3>
              <dl className="space-y-2.5 text-sm">
                <div className="flex justify-between gap-4 py-1.5 border-b border-slate-200/70">
                  <dt className="text-slate-500">진행 방식</dt>
                  <dd className="font-medium text-slate-900" data-testid="before-mode">
                    {formatModeLabel(selectedOriginalEvent.mode)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1.5 border-b border-slate-200/70">
                  <dt className="text-slate-500">일시 (서울 시간)</dt>
                  <dd className="font-medium text-slate-900 tabular-nums text-right" data-testid="before-time">
                    {formatSeoulTimeRange(selectedOriginalEvent.startsAt, selectedOriginalEvent.endsAt)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1.5 border-b border-slate-200/70">
                  <dt className="text-slate-500">장소</dt>
                  <dd className="font-medium text-slate-900 text-right">
                    {selectedOriginalEvent.venue}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1.5">
                  <dt className="text-slate-500">일정 상태</dt>
                  <dd className="font-medium text-slate-900">
                    {formatStatusLabel(selectedOriginalEvent.status)}
                  </dd>
                </div>
              </dl>
            </div>

            {/* After: Working Copy */}
            <div className="p-5 rounded-lg bg-white border border-slate-300">
              <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                <span className="font-semibold text-slate-900">
                  변경 후 (행사 작업 사본)
                </span>
                <span aria-hidden="true">·</span>
                <span className={hasModification ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                  {hasModification ? '변경 적용됨' : '변경 전과 동일'}
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-4">
                {workingEvent.title}
              </h3>
              <dl className="space-y-2.5 text-sm">
                <div className="flex justify-between gap-4 py-1.5 border-b border-slate-200/70">
                  <dt className="text-slate-500">진행 방식</dt>
                  <dd
                    data-testid="after-mode"
                    className={`font-semibold ${
                      workingEvent.mode !== selectedOriginalEvent.mode
                        ? 'text-emerald-700'
                        : 'text-slate-900'
                    }`}
                  >
                    {formatModeLabel(workingEvent.mode)}
                    {workingEvent.mode !== selectedOriginalEvent.mode &&
                      ` (기존 ${formatModeLabel(selectedOriginalEvent.mode)}에서 전환)`}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1.5 border-b border-slate-200/70">
                  <dt className="text-slate-500">일시 (서울 시간)</dt>
                  <dd className="font-medium text-slate-900 tabular-nums text-right" data-testid="after-time">
                    {formatSeoulTimeRange(workingEvent.startsAt, workingEvent.endsAt)}
                    {hasModification && (
                      <span className="block text-xs text-emerald-700 font-normal mt-0.5">
                        기존 시작·종료 시각 원본 그대로 유지됨
                      </span>
                    )}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1.5 border-b border-slate-200/70">
                  <dt className="text-slate-500">장소 / 접속 안내</dt>
                  <dd className="font-medium text-slate-900 text-right" data-testid="after-venue">
                    {workingEvent.venue}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1.5">
                  <dt className="text-slate-500">추천 실습 자료</dt>
                  <dd className="font-medium text-slate-900 text-right">
                    {activePatch
                      ? `${activePatch.recommendedMaterial.title} (집에서 실습 가능)`
                      : '아직 배정된 실습 변경 없음'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: 저장한 공지 */}
      {activeTab === 'announcement' && (
        <div className="pt-5" data-testid="panel-announcement">
          {!activePatch ? (
            <div className="p-6 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-600">
              아직 이 행사에 저장된 참가자 공지 초안이 없습니다. 상단 입력창에서 운영 대타에게 작업(예: “이 워크숍을 온라인으로 바꿔줘. 시간은 그대로.”)을 요청하면 공지 초안이 자동 생성·저장됩니다.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span className="font-semibold text-slate-900">참가자 공지 초안</span>
                  <span aria-hidden="true">·</span>
                  <span>추천 실습: {activePatch.recommendedMaterial.title}</span>
                  <span aria-hidden="true">·</span>
                  <span>실습 경로: {activePatch.recommendedMaterial.url}</span>
                </div>
                <div className="flex items-center gap-2">
                  {!isEditingAnnouncement ? (
                    <>
                      <button
                        type="button"
                        onClick={handleStartEditDraft}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        초안 직접 다듬기
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyAnnouncement}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        {copiedNotice ? '복사 완료' : '공지 초안 복사'}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setIsEditingAnnouncement(false)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        취소
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveEditDraft}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        초안 사본 저장
                      </button>
                    </>
                  )}
                </div>
              </div>

              {isEditingAnnouncement ? (
                <div>
                  <label htmlFor="announcement-draft-editor" className="sr-only">
                    참가자 공지 초안 편집
                  </label>
                  <textarea
                    id="announcement-draft-editor"
                    rows={6}
                    value={draftInput}
                    onChange={(e) => setDraftInput(e.target.value)}
                    className="w-full p-4 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 leading-relaxed"
                  />
                </div>
              ) : (
                <div
                  data-testid="saved-announcement-text"
                  className="p-5 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-900 whitespace-pre-wrap leading-relaxed"
                >
                  {activePatch.announcementDraft}
                </div>
              )}

              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
                <p className="font-semibold text-slate-900">
                  반영된 교육·지식관리 실습 자료 요약
                </p>
                <p>
                  {activePatch.recommendedMaterial.title} — {activePatch.recommendedMaterial.summary}
                </p>
                <p className="text-slate-500">
                  원격 실습 가능 여부(remoteReady): {activePatch.recommendedMaterial.remoteReady ? '예 (집에서 실행 가능)' : '아니오'} · 자료 위치: {activePatch.recommendedMaterial.url}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: 확인할 할 일 */}
      {activeTab === 'todos' && (
        <div className="pt-5 space-y-3" data-testid="panel-todos">
          <div className="p-3.5 rounded-lg bg-slate-100 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
            <div>
              <span className="font-semibold text-slate-900">
                현재 접속 권한: {activeUser.deptName} · {activeUser.userName} ({activeUser.empId})
              </span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{activeUser.permissionSummary}</span>
            </div>
            <span
              className={`font-semibold ${
                currentRole === 'fin' ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {currentRole === 'fin'
                ? '회계 계약서·정산 최종 승인 권한 활성화됨'
                : '타 부서 열람 모드 (재무·회계부 전환 시 정산 계약 원문 열람)'}
            </span>
          </div>

          {eventTodos.length === 0 ? (
            <div className="p-6 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-600">
              현재 이 행사와 관련해 추가로 확인이 필요한 재무·운영 할 일이 없습니다.
            </div>
          ) : (
            <div className="space-y-3">
              {eventTodos.map((todo) => (
                <div
                  key={todo.id}
                  data-testid="todo-item"
                  className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span
                        className={`font-semibold ${
                          todo.status === 'completed' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {todo.status === 'completed' ? '확인 완료' : '미확인 · 확인 필요'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">연결 지출 ID: {todo.expenseId}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        예약금 금액:{' '}
                        {todo.amountKrw !== null
                          ? `${todo.amountKrw.toLocaleString('ko-KR')}원`
                          : UNCONFIRMED_LABEL}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>환불 상태: {formatRefundStatusLabel(todo.refundStatus)}</span>
                    </div>
                    <h3
                      data-testid="todo-title"
                      className={`text-base font-bold ${
                        todo.status === 'completed'
                          ? 'line-through text-slate-500'
                          : 'text-slate-900'
                      }`}
                    >
                      {todo.title}
                    </h3>
                    <p className="text-sm text-slate-700">{todo.reason}</p>
                    <p className="text-xs text-slate-500">
                      재무 근거 출처: {todo.sourceTitle} ({todo.sourceRef})
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleTodo(todo.id)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      todo.status === 'completed'
                        ? 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {todo.status === 'completed' ? '미확인으로 되돌리기' : '환불 조건 확인 완료 표시'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: 판단에 쓴 출처 & Harness Loop 검증 단계 */}
      {activeTab === 'sources' && (
        <div className="pt-5 space-y-6" data-testid="panel-sources">
          {!activePatch ? (
            <div className="p-6 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-600">
              아직 실행된 AI 판단 기록이 없습니다. 요청을 실행하면 운영·기획, 교육·지식관리, 재무·회계에서 검색(RAG)한 레코드 출처와 Harness 검증 단계가 이곳에 표시됩니다.
            </div>
          ) : (
            <>
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  5기 RAG 검색으로 참조한 세 부서 근거 자료 ({activePatch.citations.length}건)
                </h3>
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                  {activePatch.citations.map((cit) => (
                    <div key={cit.id} className="p-4 bg-white">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                        <span className="font-semibold text-slate-900">{cit.department}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">ID: {cit.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>문서명: {cit.sourceTitle}</span>
                        <span aria-hidden="true">·</span>
                        <span>위치: {cit.sourceRef}</span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900">{cit.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{cit.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-slate-900">
                    5기 Harness · Loop Engineering 검증 로그 (검색 → OpenAI GPT 판단 → 검증 → 저장)
                  </h3>
                  <span className="text-xs text-slate-500 tabular-nums">
                    재시도 횟수: {activePatch.retryCount}회 (최대 1회)
                  </span>
                </div>
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                  {activePatch.loopLogs.map((log, idx) => (
                    <div key={`${log.stage}-${idx}`} className="p-3.5 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-semibold text-slate-900">{log.label}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              log.status === 'passed'
                                ? 'text-emerald-700 font-semibold'
                                : log.status === 'retried'
                                  ? 'text-amber-700 font-semibold'
                                  : 'text-red-700 font-semibold'
                            }
                          >
                            {log.status === 'passed'
                              ? '검증 통과'
                              : log.status === 'retried'
                                ? '재요청 후 통과'
                                : '검증 실패'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{log.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
};

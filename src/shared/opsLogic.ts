export type EventMode = 'offline' | 'online' | 'hybrid' | 'unknown';
export type EventStatus = 'scheduled' | 'cancelled' | 'completed' | 'unknown';
export type RefundStatus = 'refundable' | 'non_refundable' | 'unknown';

export interface BaseRecord {
  id: string;
  sourceTitle: string;
  sourceRef: string;
}

export interface EventRecord extends BaseRecord {
  title: string;
  startsAt: string;
  endsAt: string;
  mode: EventMode;
  venue: string;
  status: EventStatus;
}

export interface LearningMaterialRecord extends BaseRecord {
  title: string;
  summary: string;
  url: string;
  remoteReady: boolean;
}

export interface ExpenseRecord extends BaseRecord {
  eventId: string;
  description: string;
  amountKrw: number | null;
  refundStatus: RefundStatus;
}

export interface RawDataset {
  events?: Array<Partial<EventRecord>>;
  learningMaterials?: Array<Partial<LearningMaterialRecord>>;
  expenses?: Array<Partial<ExpenseRecord>>;
}

export interface DuplicateIdNotice {
  collection: 'events' | 'learningMaterials' | 'expenses';
  id: string;
  ignoredSourceRef: string;
  ignoredTitleOrDesc: string;
}

export interface DataHealthSummary {
  duplicateIds: DuplicateIdNotice[];
  cancelledEventIds: string[];
  unconfirmedFieldCount: number;
}

export interface NormalizedDataset {
  events: EventRecord[];
  activeEvents: EventRecord[];
  cancelledEvents: EventRecord[];
  learningMaterials: LearningMaterialRecord[];
  expenses: ExpenseRecord[];
  dataHealth: DataHealthSummary;
}

export interface ActionTodoItem {
  id: string;
  eventId: string;
  title: string;
  status: 'pending' | 'completed';
  reason: string;
  expenseId: string;
  amountKrw: number | null;
  refundStatus: RefundStatus;
  sourceTitle: string;
  sourceRef: string;
}

export interface SourceCitation {
  id: string;
  department: '운영·기획' | '교육·지식관리' | '재무·회계';
  title: string;
  detail: string;
  sourceTitle: string;
  sourceRef: string;
}

export interface GeminiStructuredDecision {
  requestType: 'SWITCH_TO_ONLINE' | 'SWITCH_TO_OFFLINE' | 'UPDATE_ANNOUNCEMENT' | 'UNSUPPORTED';
  targetEventId: string;
  recommendedMaterialId: string;
  evidenceIds: string[];
  announcementDraft: string;
  characterReply: string;
  onlineLinkProvided: boolean;
}

export interface LoopStageLog {
  stage: 'RAG_SEARCH' | 'GEMINI_JUDGMENT' | 'HARNESS_VERIFY' | 'READY_TO_SAVE';
  label: string;
  status: 'passed' | 'retried' | 'failed';
  detail: string;
}

export interface VerifiedOperationPatch {
  requestType: GeminiStructuredDecision['requestType'];
  targetEventId: string;
  beforeEvent: EventRecord;
  afterEvent: EventRecord;
  recommendedMaterial: LearningMaterialRecord;
  announcementDraft: string;
  todos: ActionTodoItem[];
  citations: SourceCitation[];
  evidenceIds: string[];
  characterReply: string;
  loopLogs: LoopStageLog[];
  retryCount: number;
}

export interface RagRetrievalResult {
  requiresDisambiguation: boolean;
  candidateEvents: EventRecord[];
  targetEvent: EventRecord | null;
  cancelledMatch: EventRecord | null;
  relevantMaterials: LearningMaterialRecord[];
  linkedExpenses: ExpenseRecord[];
  searchKeywords: string[];
}

export interface ValidationOutcome {
  valid: boolean;
  errors: string[];
  noVerifiableMaterial?: boolean;
  patch?: Omit<VerifiedOperationPatch, 'loopLogs' | 'retryCount'>;
}

export const UNCONFIRMED_LABEL = '미확인';

function cleanStr(val: unknown): string {
  if (typeof val !== 'string') return UNCONFIRMED_LABEL;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : UNCONFIRMED_LABEL;
}

function normalizeMode(val: unknown): EventMode {
  if (val === 'offline' || val === 'online' || val === 'hybrid') return val;
  if (val === '오프라인') return 'offline';
  if (val === '온라인') return 'online';
  if (val === '하이브리드') return 'hybrid';
  return 'unknown';
}

function normalizeStatus(val: unknown): EventStatus {
  if (val === 'scheduled' || val === 'cancelled' || val === 'completed') return val;
  if (val === '예정' || val === '진행예정') return 'scheduled';
  if (val === '취소' || val === '취소됨') return 'cancelled';
  return 'unknown';
}

function normalizeRefundStatus(val: unknown): RefundStatus {
  if (val === 'refundable' || val === 'non_refundable' || val === 'unknown') return val;
  if (val === '환불가능' || val === '환불완료') return 'refundable';
  if (val === '환불불가') return 'non_refundable';
  return 'unknown';
}

/**
 * Normalizes raw JSON records, isolating duplicate IDs, separating cancelled events,
 * and marking missing fields as '미확인' / 'unknown'.
 */
export function normalizeDataset(raw: RawDataset): NormalizedDataset {
  const duplicateIds: DuplicateIdNotice[] = [];
  let unconfirmedFieldCount = 0;

  const seenEventIds = new Set<string>();
  const events: EventRecord[] = [];

  for (const item of raw.events ?? []) {
    const id = cleanStr(item.id);
    if (id === UNCONFIRMED_LABEL) continue;

    if (seenEventIds.has(id)) {
      duplicateIds.push({
        collection: 'events',
        id,
        ignoredSourceRef: cleanStr(item.sourceRef),
        ignoredTitleOrDesc: cleanStr(item.title),
      });
      continue;
    }
    seenEventIds.add(id);

    const venue = cleanStr(item.venue);
    const mode = normalizeMode(item.mode);
    const status = normalizeStatus(item.status);
    const sourceTitle = cleanStr(item.sourceTitle);
    const sourceRef = cleanStr(item.sourceRef);

    if (venue === UNCONFIRMED_LABEL) unconfirmedFieldCount++;
    if (mode === 'unknown') unconfirmedFieldCount++;
    if (status === 'unknown') unconfirmedFieldCount++;

    events.push({
      id,
      title: cleanStr(item.title),
      startsAt: cleanStr(item.startsAt),
      endsAt: cleanStr(item.endsAt),
      mode,
      venue,
      status,
      sourceTitle,
      sourceRef,
    });
  }

  const seenMaterialIds = new Set<string>();
  const learningMaterials: LearningMaterialRecord[] = [];

  for (const item of raw.learningMaterials ?? []) {
    const id = cleanStr(item.id);
    if (id === UNCONFIRMED_LABEL) continue;

    if (seenMaterialIds.has(id)) {
      duplicateIds.push({
        collection: 'learningMaterials',
        id,
        ignoredSourceRef: cleanStr(item.sourceRef),
        ignoredTitleOrDesc: cleanStr(item.title),
      });
      continue;
    }
    seenMaterialIds.add(id);

    const url = cleanStr(item.url);
    if (url === UNCONFIRMED_LABEL) unconfirmedFieldCount++;

    learningMaterials.push({
      id,
      title: cleanStr(item.title),
      summary: cleanStr(item.summary),
      url,
      remoteReady: Boolean(item.remoteReady === true),
      sourceTitle: cleanStr(item.sourceTitle),
      sourceRef: cleanStr(item.sourceRef),
    });
  }

  const seenExpenseIds = new Set<string>();
  const expenses: ExpenseRecord[] = [];

  for (const item of raw.expenses ?? []) {
    const id = cleanStr(item.id);
    if (id === UNCONFIRMED_LABEL) continue;

    if (seenExpenseIds.has(id)) {
      duplicateIds.push({
        collection: 'expenses',
        id,
        ignoredSourceRef: cleanStr(item.sourceRef),
        ignoredTitleOrDesc: cleanStr(item.description),
      });
      continue;
    }
    seenExpenseIds.add(id);

    const refundStatus = normalizeRefundStatus(item.refundStatus);
    const amountKrw = typeof item.amountKrw === 'number' && !Number.isNaN(item.amountKrw) ? item.amountKrw : null;
    if (refundStatus === 'unknown') unconfirmedFieldCount++;
    if (amountKrw === null) unconfirmedFieldCount++;

    expenses.push({
      id,
      eventId: cleanStr(item.eventId),
      description: cleanStr(item.description),
      amountKrw,
      refundStatus,
      sourceTitle: cleanStr(item.sourceTitle),
      sourceRef: cleanStr(item.sourceRef),
    });
  }

  const activeEvents = events.filter((e) => e.status !== 'cancelled');
  const cancelledEvents = events.filter((e) => e.status === 'cancelled');

  return {
    events,
    activeEvents,
    cancelledEvents,
    learningMaterials,
    expenses,
    dataHealth: {
      duplicateIds,
      cancelledEventIds: cancelledEvents.map((e) => e.id),
      unconfirmedFieldCount,
    },
  };
}

/**
 * Formats ISO date strings with timezone into Asia/Seoul (KST) human-readable string.
 */
export function formatSeoulDateTime(isoString: string): string {
  if (!isoString || isoString === UNCONFIRMED_LABEL) return UNCONFIRMED_LABEL;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return UNCONFIRMED_LABEL;

  const formatter = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return formatter.format(date);
}

export function formatSeoulTimeRange(startsAt: string, endsAt: string): string {
  if (!startsAt || startsAt === UNCONFIRMED_LABEL) return UNCONFIRMED_LABEL;
  const startDate = new Date(startsAt);
  const endDate = new Date(endsAt);
  if (Number.isNaN(startDate.getTime())) return UNCONFIRMED_LABEL;

  const datePart = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
  }).format(startDate);

  const timeFormatter = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const startStr = timeFormatter.format(startDate);
  const endStr = Number.isNaN(endDate.getTime()) ? UNCONFIRMED_LABEL : timeFormatter.format(endDate);

  return `${datePart} ${startStr} ~ ${endStr} (서울 시간)`;
}

export function formatModeLabel(mode: EventMode): string {
  switch (mode) {
    case 'online':
      return '온라인';
    case 'offline':
      return '오프라인';
    case 'hybrid':
      return '하이브리드';
    default:
      return UNCONFIRMED_LABEL;
  }
}

export function formatStatusLabel(status: EventStatus): string {
  switch (status) {
    case 'scheduled':
      return '진행 예정';
    case 'cancelled':
      return '취소됨';
    case 'completed':
      return '완료';
    default:
      return UNCONFIRMED_LABEL;
  }
}

export function formatRefundStatusLabel(status: RefundStatus): string {
  switch (status) {
    case 'refundable':
      return '환불 가능 확인됨';
    case 'non_refundable':
      return '환불 불가';
    default:
      return '환불 조건 미확인';
  }
}

export function extractKeywords(text: string): string[] {
  const stopWords = new Set([
    '이', '그', '저', '것', '수', '등', '및', '바꿔줘', '바꿔', '변경해줘', '변경',
    '시간은', '시간', '그대로', '유지', '으로', '로', '을', '를', '은', '는', '이', '가', '해줘'
  ]);
  const tokens = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !stopWords.has(t));

  return Array.from(new Set(tokens));
}

export function hasExplicitUrlInPrompt(prompt: string): boolean {
  return /https?:\/\/[^\s]+|zoom\.us\/[^\s]+|meet\.google\.com\/[^\s]+/i.test(prompt);
}

/**
 * 5기 RAG Retrieval Step:
 * Searches operational events, learning materials, and expenses based on selectedEventId and user prompt.
 */
export function retrieveContextForRequest(
  dataset: NormalizedDataset,
  userPrompt: string,
  selectedEventId?: string | null
): RagRetrievalResult {
  const keywords = extractKeywords(userPrompt);
  const promptLower = userPrompt.toLowerCase();

  // Check if user specifically named a cancelled event
  const cancelledMatch =
    dataset.cancelledEvents.find(
      (evt) =>
        (selectedEventId && evt.id === selectedEventId) ||
        promptLower.includes(evt.title.toLowerCase()) ||
        (promptLower.includes('세미나') && evt.title.includes('세미나'))
    ) ?? null;

  if (selectedEventId && cancelledMatch && cancelledMatch.id === selectedEventId) {
    return {
      requiresDisambiguation: false,
      candidateEvents: [],
      targetEvent: null,
      cancelledMatch,
      relevantMaterials: [],
      linkedExpenses: [],
      searchKeywords: keywords,
    };
  }

  // Score active events by title match against prompt
  const matchingActiveEvents = dataset.activeEvents.filter((evt) => {
    const titleLower = evt.title.toLowerCase();
    if (promptLower.includes('rag') && titleLower.includes('rag')) return true;
    if (promptLower.includes('에이전트') && titleLower.includes('에이전트')) return true;
    if (promptLower.includes('루프') && titleLower.includes('루프')) return true;
    if (promptLower.includes('커리큘럼') && titleLower.includes('커리큘럼')) return true;
    if (promptLower.includes('워크숍') && titleLower.includes('워크숍')) return true;
    if (promptLower.includes('회의') && titleLower.includes('회의')) return true;
    return keywords.some((kw) => kw !== '온라인' && kw !== '오프라인' && titleLower.includes(kw));
  });

  let targetEvent: EventRecord | null = null;
  let candidateEvents: EventRecord[] = [];
  let requiresDisambiguation = false;

  if (selectedEventId) {
    targetEvent = dataset.activeEvents.find((e) => e.id === selectedEventId) ?? null;
  } else if (matchingActiveEvents.length === 1) {
    targetEvent = matchingActiveEvents[0];
  } else if (matchingActiveEvents.length > 1) {
    requiresDisambiguation = true;
    candidateEvents = matchingActiveEvents;
  } else if (dataset.activeEvents.length > 1) {
    requiresDisambiguation = true;
    candidateEvents = dataset.activeEvents;
  } else if (dataset.activeEvents.length === 1) {
    targetEvent = dataset.activeEvents[0];
  }

  if (!targetEvent) {
    return {
      requiresDisambiguation,
      candidateEvents,
      targetEvent: null,
      cancelledMatch,
      relevantMaterials: [],
      linkedExpenses: [],
      searchKeywords: keywords,
    };
  }

  // Retrieve learning materials scored by relevance to targetEvent title + userPrompt
  const eventTokens = extractKeywords(targetEvent.title);
  const allSearchTokens = Array.from(new Set([...eventTokens, ...keywords]));

  const scoredMaterials = dataset.learningMaterials.map((mat) => {
    const text = `${mat.title} ${mat.summary}`.toLowerCase();
    let score = 0;
    for (const token of allSearchTokens) {
      if (text.includes(token)) score += 3;
    }
    if (mat.remoteReady) score += 2;
    return { mat, score };
  });

  scoredMaterials.sort((a, b) => b.score - a.score);
  const relevantMaterials = scoredMaterials.map((item) => item.mat);

  // Retrieve expenses linked by eventId
  const linkedExpenses = dataset.expenses.filter((exp) => exp.eventId === targetEvent!.id);

  return {
    requiresDisambiguation: false,
    candidateEvents: [targetEvent],
    targetEvent,
    cancelledMatch: null,
    relevantMaterials,
    linkedExpenses,
    searchKeywords: allSearchTokens,
  };
}

/**
 * Deterministically derives financial todos from linked expense records.
 * "예약금 기록은 있고 환불 여부를 모르면 ‘장소 예약금 환불 조건 확인’ 할 일을 만든다."
 * "할 일의 상태와 비용·환불 판단은 연결된 회계 기록으로 결정한다."
 */
export function deriveTodosFromExpenses(
  targetEvent: EventRecord,
  newMode: EventMode,
  linkedExpenses: ExpenseRecord[]
): ActionTodoItem[] {
  const todos: ActionTodoItem[] = [];

  for (const exp of linkedExpenses) {
    const isVenueOrDeposit =
      exp.description.includes('장소') ||
      exp.description.includes('대관') ||
      exp.description.includes('예약금') ||
      exp.description.includes('세미나실') ||
      exp.description.includes('회의실');

    if (newMode === 'online' && isVenueOrDeposit && exp.refundStatus === 'unknown') {
      const amountFormatted =
        exp.amountKrw !== null ? `${exp.amountKrw.toLocaleString('ko-KR')}원` : UNCONFIRMED_LABEL;
      todos.push({
        id: `todo-refund-${exp.id}`,
        eventId: targetEvent.id,
        title: '장소 예약금 환불 조건 확인',
        status: 'pending',
        reason: `온라인 전환에 따라 연결된 지출 기록(${exp.description} · ${amountFormatted})의 예약금 환불 조건 및 위약금 여부를 확인해야 합니다.`,
        expenseId: exp.id,
        amountKrw: exp.amountKrw,
        refundStatus: exp.refundStatus,
        sourceTitle: exp.sourceTitle,
        sourceRef: exp.sourceRef,
      });
    } else if (newMode === 'online' && exp.refundStatus === 'unknown') {
      const amountFormatted =
        exp.amountKrw !== null ? `${exp.amountKrw.toLocaleString('ko-KR')}원` : UNCONFIRMED_LABEL;
      todos.push({
        id: `todo-refund-${exp.id}`,
        eventId: targetEvent.id,
        title: `${exp.description} 환불 조건 확인`,
        status: 'pending',
        reason: `연결된 재무 기록(${exp.description} · ${amountFormatted})의 환불 가능 여부가 미확인 상태입니다.`,
        expenseId: exp.id,
        amountKrw: exp.amountKrw,
        refundStatus: exp.refundStatus,
        sourceTitle: exp.sourceTitle,
        sourceRef: exp.sourceRef,
      });
    }
  }

  return todos;
}

/**
 * 5기 Harness·Loop Engineering Verification Step:
 * Verifies the structured output from Gemini against retrieved ground-truth records.
 */
export function validateGeminiDecision(
  decision: Partial<GeminiStructuredDecision> | null | undefined,
  retrieval: RagRetrievalResult,
  userPrompt: string
): ValidationOutcome {
  const errors: string[] = [];

  if (!retrieval.targetEvent) {
    return {
      valid: false,
      errors: ['검증할 대상 행사 레코드가 없습니다.'],
    };
  }

  const targetEvent = retrieval.targetEvent;
  if (targetEvent.status === 'cancelled') {
    return {
      valid: false,
      errors: [`선택한 행사(${targetEvent.title})는 취소된 일정이므로 변경할 수 없습니다.`],
    };
  }

  // Check if any remoteReady material exists when switching to online
  const remoteReadyMaterials = retrieval.relevantMaterials.filter((m) => m.remoteReady === true);
  const wantsOnline =
    userPrompt.includes('온라인') ||
    userPrompt.toLowerCase().includes('online') ||
    decision?.requestType === 'SWITCH_TO_ONLINE';

  if (wantsOnline && remoteReadyMaterials.length === 0) {
    return {
      valid: false,
      noVerifiableMaterial: true,
      errors: ['교육·지식관리 자료 중 집에서 실행 가능한(remoteReady: true) 온라인 실습 자료가 없어 검증할 수 없습니다.'],
    };
  }

  if (!decision || typeof decision !== 'object') {
    return {
      valid: false,
      errors: ['모델 출력이 유효한 JSON 객체 형식이 아닙니다.'],
    };
  }

  if (!decision.requestType || decision.requestType === 'UNSUPPORTED') {
    errors.push('요청 유형(requestType)을 지원 가능한 운영 작업으로 판단하지 못했습니다.');
  }

  if (decision.targetEventId !== targetEvent.id) {
    errors.push(
      `대상 행사 ID 불일치: 모델이 반환한 targetEventId(${decision.targetEventId ?? '없음'})가 선택된 행사 ID(${targetEvent.id})와 다릅니다.`
    );
  }

  const chosenMaterial = retrieval.relevantMaterials.find(
    (m) => m.id === decision.recommendedMaterialId
  );

  if (!chosenMaterial) {
    errors.push(
      `추천 실습 ID 오류: 모델이 반환한 recommendedMaterialId(${decision.recommendedMaterialId ?? '없음'})가 제공된 교육·지식관리 자료에 존재하지 않습니다.`
    );
  } else if (decision.requestType === 'SWITCH_TO_ONLINE' && !chosenMaterial.remoteReady) {
    errors.push(
      `온라인 실습 부적합: 선택한 실습(${chosenMaterial.id}: ${chosenMaterial.title})은 remoteReady가 false이므로 집에서 실행할 수 없습니다.`
    );
  }

  if (!Array.isArray(decision.evidenceIds) || decision.evidenceIds.length === 0) {
    errors.push('근거 ID 목록(evidenceIds)이 비어 있습니다.');
  } else {
    const validIds = new Set<string>([
      targetEvent.id,
      ...retrieval.relevantMaterials.map((m) => m.id),
      ...retrieval.linkedExpenses.map((e) => e.id),
    ]);

    for (const eid of decision.evidenceIds) {
      if (!validIds.has(eid)) {
        errors.push(`존재하지 않는 근거 ID(${eid})가 포함되어 있습니다.`);
      }
    }

    if (!decision.evidenceIds.includes(targetEvent.id)) {
      errors.push(`근거 ID 목록에 대상 행사 ID(${targetEvent.id})가 누락되었습니다.`);
    }
    if (chosenMaterial && !decision.evidenceIds.includes(chosenMaterial.id)) {
      errors.push(`근거 ID 목록에 추천 실습 ID(${chosenMaterial.id})가 누락되었습니다.`);
    }
  }

  if (typeof decision.announcementDraft !== 'string' || decision.announcementDraft.trim().length < 15) {
    errors.push('참가자 공지 초안(announcementDraft)이 비어 있거나 너무 짧습니다.');
  }

  const linkInPrompt = hasExplicitUrlInPrompt(userPrompt);
  const newMode: EventMode =
    decision.requestType === 'SWITCH_TO_ONLINE'
      ? 'online'
      : decision.requestType === 'SWITCH_TO_OFFLINE'
        ? 'offline'
        : targetEvent.mode;

  if (newMode === 'online' && !linkInPrompt) {
    if (
      typeof decision.announcementDraft === 'string' &&
      !decision.announcementDraft.includes('접속 링크 추후 안내')
    ) {
      errors.push("온라인 전환 시 접속 링크가 제공되지 않았으므로 공지 초안에 반드시 '접속 링크 추후 안내' 문구가 포함되어야 합니다.");
    }
  }

  if (errors.length > 0 || !chosenMaterial) {
    return {
      valid: false,
      errors,
    };
  }

  // Construct verified patch:
  // "시작·종료 시각은 원본에서 복사하고, 할 일의 상태와 비용·환불 판단은 연결된 회계 기록으로 결정한다."
  const afterEvent: EventRecord = {
    ...targetEvent,
    mode: newMode,
    startsAt: targetEvent.startsAt,
    endsAt: targetEvent.endsAt,
    venue: newMode === 'online' ? '온라인 진행 (접속 링크 추후 안내)' : targetEvent.venue,
  };

  const todos = deriveTodosFromExpenses(targetEvent, newMode, retrieval.linkedExpenses);

  // Build structured source citations across all 3 departments
  const citations: SourceCitation[] = [
    {
      id: targetEvent.id,
      department: '운영·기획',
      title: targetEvent.title,
      detail: `기존 방식: ${formatModeLabel(targetEvent.mode)} · 장소: ${targetEvent.venue} · 시간: ${formatSeoulTimeRange(targetEvent.startsAt, targetEvent.endsAt)}`,
      sourceTitle: targetEvent.sourceTitle,
      sourceRef: targetEvent.sourceRef,
    },
    {
      id: chosenMaterial.id,
      department: '교육·지식관리',
      title: chosenMaterial.title,
      detail: `원격 실습 가능(remoteReady: ${chosenMaterial.remoteReady ? '예' : '아니오'}) · ${chosenMaterial.summary}`,
      sourceTitle: chosenMaterial.sourceTitle,
      sourceRef: chosenMaterial.sourceRef,
    },
    ...retrieval.linkedExpenses.map((exp) => ({
      id: exp.id,
      department: '재무·회계' as const,
      title: exp.description,
      detail: `금액: ${exp.amountKrw !== null ? `${exp.amountKrw.toLocaleString('ko-KR')}원` : UNCONFIRMED_LABEL} · 상태: ${formatRefundStatusLabel(exp.refundStatus)}`,
      sourceTitle: exp.sourceTitle,
      sourceRef: exp.sourceRef,
    })),
  ];

  const finalEvidenceIds = Array.from(
    new Set([
      ...decision.evidenceIds!,
      ...retrieval.linkedExpenses.map((e) => e.id),
    ])
  );

  return {
    valid: true,
    errors: [],
    patch: {
      requestType: decision.requestType!,
      targetEventId: targetEvent.id,
      beforeEvent: targetEvent,
      afterEvent,
      recommendedMaterial: chosenMaterial,
      announcementDraft: decision.announcementDraft!.trim(),
      todos,
      citations,
      evidenceIds: finalEvidenceIds,
      characterReply:
        typeof decision.characterReply === 'string' && decision.characterReply.trim().length > 0
          ? decision.characterReply.trim()
          : `${targetEvent.title} 일정을 온라인으로 전환하고, 집에서 실습 가능한 자료와 환불 확인 할 일을 정리해 저장했어요!`,
    },
  };
}

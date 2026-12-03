import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  normalizeDataset,
  formatSeoulTimeRange,
  retrieveContextForRequest,
  validateGeminiDecision,
  deriveTodosFromExpenses,
  UNCONFIRMED_LABEL,
  type RawDataset,
} from './opsLogic';

const samplePath = path.resolve(process.cwd(), 'data/sample-records.json');
const rawSample = JSON.parse(fs.readFileSync(samplePath, 'utf-8')) as RawDataset;

test('normalizeDataset separates cancelled events, isolates duplicate IDs, and marks unconfirmed fields', () => {
  const dataset = normalizeDataset(rawSample);

  // Duplicate event ID 'evt-rag-workshop' should be caught and isolated
  assert.equal(dataset.dataHealth.duplicateIds.length, 1);
  assert.equal(dataset.dataHealth.duplicateIds[0].id, 'evt-rag-workshop');

  // Cancelled event should be separated from activeEvents
  assert.equal(dataset.cancelledEvents.length, 1);
  assert.equal(dataset.cancelledEvents[0].id, 'evt-cancelled-seminar');
  assert.equal(dataset.activeEvents.some((e) => e.id === 'evt-cancelled-seminar'), false);

  // Unconfirmed fields normalized to '미확인'
  const legacyMat = dataset.learningMaterials.find((m) => m.id === 'mat-legacy-archive');
  assert.ok(legacyMat);
  assert.equal(legacyMat.url, UNCONFIRMED_LABEL);
});

test('sample-records.json contains no real-looking URLs or fake sheet row numbers', () => {
  const rawText = fs.readFileSync(samplePath, 'utf-8');
  assert.equal(/https?:\/\//i.test(rawText), false, 'Sample records must not contain http/https URLs');
  assert.equal(/\d+행|row\s*\d+/i.test(rawText), false, 'Sample records must not contain fake sheet row numbers');
});

test('formatSeoulTimeRange displays timestamp in Seoul time (Asia/Seoul)', () => {
  const formatted = formatSeoulTimeRange('2026-12-05T14:00:00+09:00', '2026-12-05T17:00:00+09:00');
  assert.ok(formatted.includes('14:00 ~ 17:00 (서울 시간)'));
});

test('retrieveContextForRequest disambiguates when multiple workshops match without selectedEventId', () => {
  const dataset = normalizeDataset(rawSample);
  const res = retrieveContextForRequest(dataset, '워크숍을 온라인으로 바꿔줘. 시간은 그대로.', null);
  assert.equal(res.requiresDisambiguation, true);
  assert.ok(res.candidateEvents.length >= 2);
});

test('retrieveContextForRequest resolves target event, remote materials, and expenses for RAG workshop', () => {
  const dataset = normalizeDataset(rawSample);
  const res = retrieveContextForRequest(
    dataset,
    '이 워크숍을 온라인으로 바꿔줘. 시간은 그대로.',
    'evt-rag-workshop'
  );
  assert.equal(res.requiresDisambiguation, false);
  assert.ok(res.targetEvent);
  assert.equal(res.targetEvent.id, 'evt-rag-workshop');
  assert.equal(res.relevantMaterials[0].id, 'mat-rag-home-lab');
  assert.equal(res.relevantMaterials[0].remoteReady, true);
  assert.equal(res.linkedExpenses.length, 2);
});

test('deriveTodosFromExpenses creates 장소 예약금 환불 조건 확인 when deposit refundStatus is unknown', () => {
  const dataset = normalizeDataset(rawSample);
  const retrieval = retrieveContextForRequest(
    dataset,
    '이 워크숍을 온라인으로 바꿔줘. 시간은 그대로.',
    'evt-rag-workshop'
  );
  assert.ok(retrieval.targetEvent);
  const todos = deriveTodosFromExpenses(retrieval.targetEvent, 'online', retrieval.linkedExpenses);
  assert.equal(todos.length, 1);
  assert.equal(todos[0].title, '장소 예약금 환불 조건 확인');
  assert.equal(todos[0].expenseId, 'exp-rag-venue-deposit');
  assert.equal(todos[0].refundStatus, 'unknown');
});

test('validateGeminiDecision verifies valid online transition and preserves original start/end times', () => {
  const dataset = normalizeDataset(rawSample);
  const retrieval = retrieveContextForRequest(
    dataset,
    '이 워크숍을 온라인으로 바꿔줘. 시간은 그대로.',
    'evt-rag-workshop'
  );

  const outcome = validateGeminiDecision(
    {
      requestType: 'SWITCH_TO_ONLINE',
      targetEventId: 'evt-rag-workshop',
      recommendedMaterialId: 'mat-rag-home-lab',
      evidenceIds: ['evt-rag-workshop', 'mat-rag-home-lab', 'exp-rag-venue-deposit'],
      announcementDraft:
        '[공지] 5기 RAG 실전 워크숍은 기존 시간(14:00~17:00) 그대로 온라인으로 전환되어 진행됩니다. 집에서 실행하는 RAG 파이프라인 & 검색 증강 실습 자료를 활용하며, 접속 링크 추후 안내 예정입니다.',
      characterReply: 'RAG 워크숍을 온라인으로 바꾸고 공지와 할 일을 저장했어요!',
      onlineLinkProvided: false,
    },
    retrieval,
    '이 워크숍을 온라인으로 바꿔줘. 시간은 그대로.'
  );

  assert.equal(outcome.valid, true);
  assert.ok(outcome.patch);
  assert.equal(outcome.patch.afterEvent.mode, 'online');
  assert.equal(outcome.patch.afterEvent.startsAt, outcome.patch.beforeEvent.startsAt);
  assert.equal(outcome.patch.afterEvent.endsAt, outcome.patch.beforeEvent.endsAt);
  assert.equal(outcome.patch.todos[0].title, '장소 예약금 환불 조건 확인');
  assert.ok(outcome.patch.announcementDraft.includes('접속 링크 추후 안내'));
});

test('validateGeminiDecision rejects offline-only learning material or missing 접속 링크 추후 안내', () => {
  const dataset = normalizeDataset(rawSample);
  const retrieval = retrieveContextForRequest(
    dataset,
    '이 워크숍을 온라인으로 바꿔줘. 시간은 그대로.',
    'evt-rag-workshop'
  );

  const badOutcome = validateGeminiDecision(
    {
      requestType: 'SWITCH_TO_ONLINE',
      targetEventId: 'evt-rag-workshop',
      recommendedMaterialId: 'mat-rag-onsite-cluster', // remoteReady: false
      evidenceIds: ['evt-rag-workshop', 'mat-rag-onsite-cluster'],
      announcementDraft: '5기 RAG 실전 워크숍을 온라인으로 진행합니다. 많은 참여 바랍니다.',
      characterReply: '변경했습니다.',
      onlineLinkProvided: false,
    },
    retrieval,
    '이 워크숍을 온라인으로 바꿔줘. 시간은 그대로.'
  );

  assert.equal(badOutcome.valid, false);
  assert.ok(badOutcome.errors.some((e) => e.includes('remoteReady')));
  assert.ok(badOutcome.errors.some((e) => e.includes('접속 링크 추후 안내')));
});

test('real data/records.json normalizes real department records and resolves EDU-2026-H2-05 + PAY-2026-H2-002', () => {
  const realPath = path.resolve(process.cwd(), 'data/records.json');
  const rawReal = JSON.parse(fs.readFileSync(realPath, 'utf-8')) as RawDataset;
  const dataset = normalizeDataset(rawReal);

  assert.equal(dataset.dataHealth.duplicateIds.length, 1);
  assert.equal(dataset.cancelledEvents.length, 1);
  assert.equal(dataset.cancelledEvents[0].id, 'OPS-024-CANCELLED');

  const unconfirmedEvent = dataset.activeEvents.find((e) => e.id === 'EVT-017');
  assert.ok(unconfirmedEvent);
  assert.equal(unconfirmedEvent.venue, UNCONFIRMED_LABEL);

  const unconfirmedMat = dataset.learningMaterials.find((m) => m.id === 'EDU-2026-H2-14');
  assert.ok(unconfirmedMat);
  assert.equal(unconfirmedMat.url, UNCONFIRMED_LABEL);

  const retrieval = retrieveContextForRequest(
    dataset,
    '이 워크숍을 온라인으로 바꿔줘. 시간은 그대로.',
    'evt-rag-workshop'
  );
  assert.equal(retrieval.requiresDisambiguation, false);
  assert.ok(retrieval.targetEvent);
  assert.equal(retrieval.relevantMaterials[0].id, 'EDU-2026-H2-05');
  assert.equal(retrieval.relevantMaterials[0].remoteReady, true);

  const todos = deriveTodosFromExpenses(retrieval.targetEvent, 'online', retrieval.linkedExpenses);
  assert.equal(todos.length, 1);
  assert.equal(todos[0].title, '장소 예약금 환불 조건 확인');
  assert.equal(todos[0].expenseId, 'PAY-2026-H2-002');
});


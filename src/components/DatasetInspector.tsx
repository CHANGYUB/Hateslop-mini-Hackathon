import React, { useState } from 'react';
import {
  type NormalizedDataset,
  type RawDataset,
  formatSeoulTimeRange,
  formatModeLabel,
  formatStatusLabel,
  formatRefundStatusLabel,
  UNCONFIRMED_LABEL,
} from '../shared/opsLogic';

interface DatasetInspectorProps {
  dataset: NormalizedDataset;
  isSampleData: boolean;
  dataSourceFile: string;
  onReplaceCustomDataset: (raw: RawDataset) => void;
  onRestoreDiskDataset: () => void;
  usingCustomInBrowserDataset: boolean;
}

export const DatasetInspector: React.FC<DatasetInspectorProps> = ({
  dataset,
  isSampleData,
  dataSourceFile,
  onReplaceCustomDataset,
  onRestoreDiskDataset,
  usingCustomInBrowserDataset,
}) => {
  const [activeDept, setActiveDept] = useState<'events' | 'materials' | 'expenses' | 'health' | 'replace'>('events');
  const [jsonInput, setJsonInput] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);

  const handleApplyJson = () => {
    setJsonError(null);
    try {
      const parsed = JSON.parse(jsonInput) as RawDataset;
      if (!Array.isArray(parsed.events) || !Array.isArray(parsed.learningMaterials) || !Array.isArray(parsed.expenses)) {
        setJsonError('JSON에는 events, learningMaterials, expenses 세 배열이 모두 포함되어야 합니다.');
        return;
      }
      onReplaceCustomDataset(parsed);
      setActiveDept('events');
    } catch (e) {
      setJsonError(e instanceof Error ? e.message : '유효한 JSON 형식이 아닙니다.');
    }
  };

  return (
    <section
      id="section-records"
      aria-label="세 부서 공통 원본 데이터 및 상태 처리"
      className="bg-white border border-slate-200 rounded-xl p-6"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-900">
              {usingCustomInBrowserDataset
                ? '사용자 교체 데이터 (브라우저 적용됨)'
                : isSampleData
                  ? '샘플 데이터'
                  : '제공 데이터 (data/records.json)'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{dataSourceFile}</span>
            <span aria-hidden="true">·</span>
            <span>공통 원본 읽기 전용</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-1">
            세 부서 통합 원본 기록 및 데이터 상태 처리
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setActiveDept('events')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeDept === 'events'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            운영·기획 일정 ({dataset.events.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveDept('materials')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeDept === 'materials'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            교육·지식관리 실습 ({dataset.learningMaterials.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveDept('expenses')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeDept === 'expenses'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            재무·회계 지출 ({dataset.expenses.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveDept('health')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeDept === 'health'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            취소·중복·미확인 처리
          </button>
          <button
            type="button"
            onClick={() => setActiveDept('replace')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeDept === 'replace'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            데이터 교체
          </button>
        </div>
      </div>

      {activeDept === 'events' && (
        <div className="pt-5 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-4 font-semibold">ID</th>
                <th className="py-2.5 pr-4 font-semibold">행사명</th>
                <th className="py-2.5 pr-4 font-semibold">일시 (서울 시간)</th>
                <th className="py-2.5 pr-4 font-semibold">방식 / 장소</th>
                <th className="py-2.5 pr-4 font-semibold">상태</th>
                <th className="py-2.5 font-semibold">출처 (sourceTitle · sourceRef)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {dataset.events.map((evt) => (
                <tr key={evt.id} className="hover:bg-slate-50/80">
                  <td className="py-3 pr-4 font-mono-num text-xs text-slate-600 whitespace-nowrap">
                    {evt.id}
                  </td>
                  <td className="py-3 pr-4 font-semibold text-slate-900">
                    {evt.title}
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-700 tabular-nums whitespace-nowrap">
                    {formatSeoulTimeRange(evt.startsAt, evt.endsAt)}
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-700">
                    {formatModeLabel(evt.mode)} · {evt.venue}
                  </td>
                  <td className="py-3 pr-4 text-xs whitespace-nowrap">
                    <span
                      className={
                        evt.status === 'cancelled'
                          ? 'text-red-700 font-semibold'
                          : 'text-slate-700'
                      }
                    >
                      {formatStatusLabel(evt.status)}
                    </span>
                  </td>
                  <td className="py-3 text-xs text-slate-500">
                    {evt.sourceTitle} · {evt.sourceRef}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeDept === 'materials' && (
        <div className="pt-5 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-4 font-semibold">ID</th>
                <th className="py-2.5 pr-4 font-semibold">실습 제목</th>
                <th className="py-2.5 pr-4 font-semibold">원격 적합 (remoteReady)</th>
                <th className="py-2.5 pr-4 font-semibold">요약 및 경로</th>
                <th className="py-2.5 font-semibold">출처</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {dataset.learningMaterials.map((mat) => (
                <tr key={mat.id} className="hover:bg-slate-50/80">
                  <td className="py-3 pr-4 font-mono-num text-xs text-slate-600 whitespace-nowrap">
                    {mat.id}
                  </td>
                  <td className="py-3 pr-4 font-semibold text-slate-900">
                    {mat.title}
                  </td>
                  <td className="py-3 pr-4 text-xs whitespace-nowrap">
                    <span className={mat.remoteReady ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                      {mat.remoteReady ? '집에서 실행 가능 (true)' : '현장 전용 / 미확인 (false)'}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-700">
                    <p>{mat.summary}</p>
                    <p className="text-slate-500 mt-0.5">경로: {mat.url}</p>
                  </td>
                  <td className="py-3 text-xs text-slate-500">
                    {mat.sourceTitle} · {mat.sourceRef}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeDept === 'expenses' && (
        <div className="pt-5 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-4 font-semibold">ID</th>
                <th className="py-2.5 pr-4 font-semibold">연결 행사 ID</th>
                <th className="py-2.5 pr-4 font-semibold">지출 내역</th>
                <th className="py-2.5 pr-4 font-semibold text-right">금액 (KRW)</th>
                <th className="py-2.5 pr-4 font-semibold">환불 가능 여부</th>
                <th className="py-2.5 font-semibold">출처</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {dataset.expenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-50/80">
                  <td className="py-3 pr-4 font-mono-num text-xs text-slate-600 whitespace-nowrap">
                    {exp.id}
                  </td>
                  <td className="py-3 pr-4 font-mono-num text-xs text-slate-600 whitespace-nowrap">
                    {exp.eventId}
                  </td>
                  <td className="py-3 pr-4 font-semibold text-slate-900">
                    {exp.description}
                  </td>
                  <td className="py-3 pr-4 text-xs font-mono-num text-right text-slate-900 whitespace-nowrap">
                    {exp.amountKrw !== null
                      ? `${exp.amountKrw.toLocaleString('ko-KR')}원`
                      : UNCONFIRMED_LABEL}
                  </td>
                  <td className="py-3 pr-4 text-xs whitespace-nowrap">
                    <span
                      className={
                        exp.refundStatus === 'unknown'
                          ? 'text-amber-700 font-semibold'
                          : 'text-slate-700'
                      }
                    >
                      {formatRefundStatusLabel(exp.refundStatus)}
                    </span>
                  </td>
                  <td className="py-3 text-xs text-slate-500">
                    {exp.sourceTitle} · {exp.sourceRef}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeDept === 'health' && (
        <div className="pt-5 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <h3 className="font-bold text-slate-900 mb-1">
              1. 중복 ID 격리 처리 ({dataset.dataHealth.duplicateIds.length}건)
            </h3>
            <p className="text-xs text-slate-600 mb-3">
              동일한 ID를 가진 중복 레코드는 첫 번째 원본만 유지하고 중복 항목을 자동 분리하여 상태 덮어쓰기를 방지합니다.
            </p>
            {dataset.dataHealth.duplicateIds.map((dup, i) => (
              <div key={`${dup.id}-${i}`} className="text-xs text-slate-700 py-1 border-t border-slate-200">
                <span className="font-mono-num font-semibold">{dup.id}</span> ({dup.collection}) — 제외된 항목: {dup.ignoredTitleOrDesc} ({dup.ignoredSourceRef})
              </div>
            ))}
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <h3 className="font-bold text-slate-900 mb-1">
              2. 취소된 일정 분리 ({dataset.cancelledEvents.length}건)
            </h3>
            <p className="text-xs text-slate-600 mb-3">
              status가 cancelled인 일정은 활성 작업 후보에서 분리되며, 변경 요청 시 취소된 일정임을 안내합니다.
            </p>
            {dataset.cancelledEvents.map((ce) => (
              <div key={ce.id} className="text-xs text-slate-700 py-1 border-t border-slate-200">
                <span className="font-mono-num font-semibold">{ce.id}</span> — {ce.title} (취소됨)
              </div>
            ))}
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <h3 className="font-bold text-slate-900 mb-1">
              3. 미확인 필드 정규화 ({dataset.dataHealth.unconfirmedFieldCount}건)
            </h3>
            <p className="text-xs text-slate-600">
              비어 있거나 확인되지 않은 장소(venue), 실습 링크(url), 환불 가능 여부(refundStatus)는 임의 추정하지 않고 ‘미확인’ 상태로 명시하여 확인 할 일 생성 근거로 활용합니다.
            </p>
          </div>
        </div>
      )}

      {activeDept === 'replace' && (
        <div className="pt-5 space-y-4 text-sm" id="section-replace-guide">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1.5">
            <p className="font-bold text-slate-900">
              제공 자료(data/records.json) 교체 방법
            </p>
            <p>
              1. 프로젝트의 <code className="font-mono-num">data/records.json</code> 파일에 <code className="font-mono-num">events</code>, <code className="font-mono-num">learningMaterials</code>, <code className="font-mono-num">expenses</code> 세 배열을 저장하면 서버가 샘플 데이터 대신 실제 제공 자료를 자동으로 우선 로드합니다.
            </p>
            <p>
              2. 또는 아래 입력란에 동일한 스키마의 JSON을 붙여넣어 브라우저에서 즉시 교체·검증할 수도 있습니다.
            </p>
          </div>

          <div>
            <label htmlFor="custom-dataset-json" className="block text-xs font-semibold text-slate-700 mb-1.5">
              교체할 JSON 데이터 입력 (events, learningMaterials, expenses)
            </label>
            <textarea
              id="custom-dataset-json"
              rows={5}
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder='{"events": [...], "learningMaterials": [...], "expenses": [...]}'
              className="w-full p-3 text-xs font-mono-num bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
            {jsonError && (
              <p className="text-xs text-red-700 mt-1.5">{jsonError}</p>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleApplyJson}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              입력한 JSON으로 데이터 교체
            </button>
            {usingCustomInBrowserDataset && (
              <button
                type="button"
                onClick={onRestoreDiskDataset}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                기본 데이터셋으로 복원
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

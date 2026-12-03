import React from 'react';
import {
  type EventRecord,
  formatSeoulTimeRange,
  formatModeLabel,
} from '../shared/opsLogic';

export type CharacterPhase =
  | 'idle'
  | 'loading'
  | 'disambiguation'
  | 'saved'
  | 'error';

interface CharacterStageProps {
  phase: CharacterPhase;
  statusHeadline: string;
  speechText: string;
  nextActionText?: string | null;
  candidateEvents?: EventRecord[];
  onSelectCandidate?: (eventId: string) => void;
}

export const CharacterStage: React.FC<CharacterStageProps> = ({
  phase,
  statusHeadline,
  speechText,
  nextActionText,
  candidateEvents = [],
  onSelectCandidate,
}) => {
  return (
    <section
      aria-label="AI 운영 대타 캐릭터 상태 및 대화"
      className="bg-white border border-slate-200 rounded-xl p-6"
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
        {/* Custom 2D Character SVG */}
        <div
          className="relative w-24 h-24 shrink-0 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden"
          data-testid="character-avatar"
          data-phase={phase}
        >
          <svg
            viewBox="0 0 120 120"
            className="w-20 h-20"
            role="img"
            aria-label={`운영 대타 캐릭터 표정: ${statusHeadline}`}
          >
            {/* Headset band */}
            <path
              d="M 24 58 A 36 36 0 0 1 96 58"
              fill="none"
              stroke="#1E293B"
              strokeWidth="5"
              strokeLinecap="round"
            />
            {/* Ears / Headset cups */}
            <rect x="16" y="50" width="10" height="22" rx="5" fill="#0F172A" />
            <rect x="94" y="50" width="10" height="22" rx="5" fill="#0F172A" />

            {/* Character body / shoulders */}
            <path
              d="M 30 112 C 30 92 90 92 90 112 Z"
              fill="#0F172A"
            />
            {/* Collar badge */}
            <rect x="52" y="96" width="16" height="10" rx="2" fill="#F8FAFC" />

            {/* Head */}
            <rect
              x="26"
              y="30"
              width="68"
              height="60"
              rx="26"
              fill="#FFFBEB"
              stroke="#0F172A"
              strokeWidth="3.5"
            />

            {/* Hair / Bangs */}
            <path
              d="M 32 42 Q 46 26 62 36 Q 76 26 88 42"
              fill="none"
              stroke="#0F172A"
              strokeWidth="4"
              strokeLinecap="round"
            />

            {/* Cheeks */}
            <ellipse
              cx="38"
              cy="67"
              rx="5"
              ry="3"
              fill={phase === 'error' ? '#FCA5A5' : '#FDE68A'}
            />
            <ellipse
              cx="82"
              cy="67"
              rx="5"
              ry="3"
              fill={phase === 'error' ? '#FCA5A5' : '#FDE68A'}
            />

            {/* Dynamic Eyes by Phase */}
            {phase === 'loading' && (
              <>
                {/* Reading Glasses & Focused Eyes */}
                <circle
                  cx="46"
                  cy="56"
                  r="10"
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth="2.5"
                />
                <circle
                  cx="74"
                  cy="56"
                  r="10"
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth="2.5"
                />
                <line
                  x1="56"
                  y1="56"
                  x2="64"
                  y2="56"
                  stroke="#0284C7"
                  strokeWidth="2.5"
                />
                <circle cx="48" cy="56" r="3.5" fill="#0F172A" />
                <circle cx="76" cy="56" r="3.5" fill="#0F172A" />
              </>
            )}

            {phase === 'saved' && (
              <>
                {/* Happy curved eyes ^ ^ */}
                <path
                  d="M 40 57 Q 46 49 52 57"
                  fill="none"
                  stroke="#15803D"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <path
                  d="M 68 57 Q 74 49 80 57"
                  fill="none"
                  stroke="#15803D"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </>
            )}

            {phase === 'error' && (
              <>
                {/* Worried eyes > < */}
                <path
                  d="M 41 52 L 50 56 L 41 60"
                  fill="none"
                  stroke="#B91C1C"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M 79 52 L 70 56 L 79 60"
                  fill="none"
                  stroke="#B91C1C"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Sweat drop */}
                <path
                  d="M 88 38 C 88 38 93 45 93 48 A 3 3 0 0 1 87 48 C 87 45 88 38 88 38 Z"
                  fill="#38BDF8"
                />
              </>
            )}

            {phase === 'disambiguation' && (
              <>
                {/* Curious questioning eyes */}
                <circle cx="46" cy="56" r="4" fill="#0F172A" />
                <circle cx="74" cy="56" r="4" fill="#0F172A" />
                <path
                  d="M 40 46 Q 46 42 52 46"
                  fill="none"
                  stroke="#0F172A"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <path
                  d="M 68 44 Q 74 40 80 45"
                  fill="none"
                  stroke="#0F172A"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </>
            )}

            {phase === 'idle' && (
              <>
                <circle cx="46" cy="56" r="4" fill="#0F172A" />
                <circle cx="74" cy="56" r="4" fill="#0F172A" />
                <circle cx="44.5" cy="54.5" r="1.3" fill="#FFFFFF" />
                <circle cx="72.5" cy="54.5" r="1.3" fill="#FFFFFF" />
              </>
            )}

            {/* Dynamic Mouth by Phase */}
            {phase === 'loading' && (
              <circle cx="60" cy="72" r="3.5" fill="#0F172A" />
            )}
            {phase === 'saved' && (
              <path
                d="M 50 70 Q 60 80 70 70"
                fill="none"
                stroke="#15803D"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            )}
            {phase === 'error' && (
              <path
                d="M 52 75 Q 60 68 68 75"
                fill="none"
                stroke="#B91C1C"
                strokeWidth="3"
                strokeLinecap="round"
              />
            )}
            {(phase === 'idle' || phase === 'disambiguation') && (
              <path
                d="M 53 71 Q 60 77 67 71"
                fill="none"
                stroke="#0F172A"
                strokeWidth="3"
                strokeLinecap="round"
              />
            )}

            {/* Headset Mic boom */}
            <path
              d="M 22 68 Q 30 78 45 76"
              fill="none"
              stroke="#0F172A"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="46" cy="76" r="3" fill="#0F172A" />
          </svg>
        </div>

        {/* Character Status & Speech */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
            <span className="font-semibold text-slate-900">운영 대타 캐릭터 · 다람</span>
            <span aria-hidden="true">·</span>
            <span
              data-testid="character-status-text"
              className={`font-semibold ${
                phase === 'saved'
                  ? 'text-emerald-700'
                  : phase === 'error'
                    ? 'text-red-700'
                    : phase === 'loading'
                      ? 'text-sky-700'
                      : phase === 'disambiguation'
                        ? 'text-amber-700'
                        : 'text-slate-700'
              }`}
            >
              {statusHeadline}
            </span>
          </div>

          <p
            data-testid="character-speech"
            className="text-base font-medium text-slate-900 leading-relaxed"
          >
            “{speechText}”
          </p>

          {nextActionText && (
            <p
              data-testid="character-next-action"
              className="mt-2 text-xs text-slate-600"
            >
              다음 행동 안내: {nextActionText}
            </p>
          )}

          {/* Disambiguation Candidate Picker when multiple events match */}
          {phase === 'disambiguation' && candidateEvents.length > 0 && (
            <div className="mt-4 pt-3 border-t border-slate-200">
              <p className="text-xs font-medium text-slate-700 mb-2">
                적용할 행사를 선택하면 바로 변경 작업을 실행합니다:
              </p>
              <div className="flex flex-wrap gap-2">
                {candidateEvents.map((evt) => (
                  <button
                    key={evt.id}
                    type="button"
                    onClick={() => onSelectCandidate?.(evt.id)}
                    className="px-3.5 py-2 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-slate-900 hover:text-white rounded-lg transition-colors text-left"
                  >
                    <span className="font-semibold">{evt.title}</span>
                    <span className="mx-1.5 opacity-60">·</span>
                    <span className="opacity-80">
                      {formatModeLabel(evt.mode)} / {formatSeoulTimeRange(evt.startsAt, evt.endsAt)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

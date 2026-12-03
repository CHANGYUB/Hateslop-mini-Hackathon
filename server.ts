import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  normalizeDataset,
  retrieveContextForRequest,
  validateGeminiDecision,
  formatSeoulTimeRange,
  hasExplicitUrlInPrompt,
  type RawDataset,
  type GeminiStructuredDecision,
  type LoopStageLog,
} from './src/shared/opsLogic';

const PORT = 3000;
const DEFAULT_OPENAI_MODEL = 'gpt-6.1-luna';

function loadDiskDataset(): {
  raw: RawDataset;
  isSampleData: boolean;
  dataSourceFile: string;
} {
  const realRecordsPath = path.resolve(process.cwd(), 'data/records.json');
  const sampleRecordsPath = path.resolve(process.cwd(), 'data/sample-records.json');

  if (fs.existsSync(realRecordsPath)) {
    try {
      const content = fs.readFileSync(realRecordsPath, 'utf-8').trim();
      if (content.length > 2) {
        const parsed = JSON.parse(content) as RawDataset;
        if (Array.isArray(parsed.events) && parsed.events.length > 0) {
          return {
            raw: parsed,
            isSampleData: false,
            dataSourceFile: 'data/records.json',
          };
        }
      }
    } catch (err) {
      console.error('Failed to parse data/records.json, falling back to sample-records.json:', err);
    }
  }

  const sampleContent = fs.readFileSync(sampleRecordsPath, 'utf-8');
  return {
    raw: JSON.parse(sampleContent) as RawDataset,
    isSampleData: true,
    dataSourceFile: 'data/sample-records.json',
  };
}

function getOpenAiApiKey(): string {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_OPENAI_API_KEY') {
    throw new Error(
      '서버 환경 변수 OPENAI_API_KEY가 설정되어 있지 않습니다. AI Studio의 Settings > Secrets 패널(또는 .env)에 OPENAI_API_KEY를 등록해 주세요.'
    );
  }
  return apiKey;
}

function getModelName(): string {
  const envModel = process.env.OPENAI_MODEL?.trim();
  return envModel && envModel.length > 0 ? envModel : DEFAULT_OPENAI_MODEL;
}

function getOpenAiBaseUrl(): string {
  const envBase = process.env.OPENAI_BASE_URL?.trim();
  const base = envBase && envBase.length > 0 ? envBase : 'https://api.openai.com/v1';
  return base.replace(/\/+$/, '');
}

const DECISION_JSON_SCHEMA = {
  name: 'ops_agent_decision',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    properties: {
      requestType: {
        type: 'string',
        description: 'SWITCH_TO_ONLINE, SWITCH_TO_OFFLINE, UPDATE_ANNOUNCEMENT, 또는 UNSUPPORTED 중 하나',
      },
      targetEventId: {
        type: 'string',
        description: '대상 행사 레코드의 정확한 id',
      },
      recommendedMaterialId: {
        type: 'string',
        description: '추천 실습 자료 레코드의 정확한 id (온라인 전환 시 remoteReady: true 필수)',
      },
      evidenceIds: {
        type: 'array',
        items: { type: 'string' },
        description: '판단에 사용한 행사 id, 실습 자료 id, 재무 지출 id 목록',
      },
      announcementDraft: {
        type: 'string',
        description: '참가자에게 전달할 한국어 공지 초안 (접속 링크가 없으면 반드시 "접속 링크 추후 안내" 포함)',
      },
      characterReply: {
        type: 'string',
        description: '캐릭터가 운영진에게 건네는 짧고 자연스러운 한국어 응답 (1~2문장)',
      },
      onlineLinkProvided: {
        type: 'boolean',
        description: '사용자 요청에 온라인 접속 URL이 포함되었는지 여부',
      },
    },
    required: [
      'requestType',
      'targetEventId',
      'recommendedMaterialId',
      'evidenceIds',
      'announcementDraft',
      'characterReply',
      'onlineLinkProvided',
    ],
  },
};

async function callOpenAiStructuredJudgment(params: {
  prompt: string;
  targetEventJson: string;
  materialsJson: string;
  expensesJson: string;
  onlineLinkProvided: boolean;
  validationFeedback?: string[];
}): Promise<GeminiStructuredDecision> {
  const apiKey = getOpenAiApiKey();
  const model = getModelName();
  const baseUrl = getOpenAiBaseUrl();

  const systemInstruction = [
    '당신은 학회 운영진을 돕는 한국어 행사 운영 에이전트 "AI 운영 대타"입니다.',
    '제공된 [운영·기획 행사 레코드], [교육·지식관리 실습 자료 레코드], [재무·회계 지출 레코드] 본문만을 참고 데이터로 사용하여 판단하고 반드시 JSON 객체로만 응답하세요.',
    '응답 JSON 필수 키: requestType, targetEventId, recommendedMaterialId, evidenceIds, announcementDraft, characterReply, onlineLinkProvided',
    '규칙:',
    '1. 사용자가 워크숍이나 행사를 온라인으로 전환해 달라고 요청하면 requestType을 "SWITCH_TO_ONLINE"으로 설정하세요.',
    '2. targetEventId는 반드시 제공된 대상 행사 레코드의 id를 그대로 사용하세요.',
    '3. 온라인 전환("SWITCH_TO_ONLINE") 시 recommendedMaterialId는 반드시 제공된 교육·지식관리 자료 중 remoteReady가 true(집에서 실행 가능)인 실습 후보 중 가장 적합한 하나의 id를 고르세요.',
    '4. evidenceIds에는 판단에 실제로 사용한 대상 행사 id, 선택한 실습 자료 id, 그리고 연결된 재무 지출 id들을 배열로 빠짐없이 포함하세요. 제공되지 않은 임의의 ID를 절대 만들지 마세요.',
    '5. announcementDraft(참가자 공지 초안)에는 행사명, 기존 시작·종료 시각(서울 시간 기준 그대로 유지), 온라인 진행 방식 전환 안내, 선택된 실습 자료 제목을 자연스러운 한국어 공지문으로 작성하세요.',
    '6. 요청에 온라인 접속 링크가 없으면(onlineLinkProvided가 false이면) announcementDraft 본문에 반드시 "접속 링크 추후 안내"라는 정확한 문구를 포함하세요.',
    '7. characterReply에는 작은 2D 캐릭터가 운영진에게 건네는 친근하고 짧은 한국어 완료 한마디(1~2문장)를 작성하세요.',
  ].join('\n');

  const feedbackBlock =
    params.validationFeedback && params.validationFeedback.length > 0
      ? `\n\n[이전 출력 검증 실패 사유 - 반드시 수정하여 다시 생성하세요]\n${params.validationFeedback.map((e, i) => `${i + 1}. ${e}`).join('\n')}`
      : '';

  const userContents = [
    `[운영진 요청]\n${params.prompt}`,
    `[접속 링크 포함 여부]\nonlineLinkProvided: ${params.onlineLinkProvided}`,
    `[운영·기획 대상 행사 레코드 (참고 데이터)]\n${params.targetEventJson}`,
    `[교육·지식관리 실습 자료 후보 (참고 데이터)]\n${params.materialsJson}`,
    `[재무·회계 연결 지출 레코드 (참고 데이터)]\n${params.expensesJson}`,
    feedbackBlock,
  ].join('\n\n');

  const primaryModel = getModelName();
  const candidateModels = Array.from(
    new Set([primaryModel, 'gpt-4.1', 'gpt-4o', 'gpt-4o-mini'])
  );

  const responseFormats = [
    { type: 'json_schema', json_schema: DECISION_JSON_SCHEMA },
    { type: 'json_object' },
  ];

  let lastError: Error | null = null;

  for (const candidateModel of candidateModels) {
    let moveToNextModel = false;

    for (const responseFormat of responseFormats) {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: candidateModel,
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: userContents },
          ],
          response_format: responseFormat,
        }),
      });

      if (!response.ok) {
        const errBody = await response.text();
        lastError = new Error(`OpenAI API 오류 (${response.status}): ${errBody}`);

        // If model_not_found (404) or model access error, try the next candidate OpenAI model
        if (response.status === 404 || errBody.includes('model_not_found') || errBody.includes('does not exist')) {
          moveToNextModel = true;
          break;
        }

        // If strict json_schema is unsupported by the target model/endpoint, fall back to json_object
        if (response.status === 400 && responseFormat.type === 'json_schema') {
          continue;
        }
        throw lastError;
      }

      const data = (await response.json()) as {
        choices?: Array<{
          message?: {
            content?: string | null;
          };
        }>;
      };

      const rawText = (data.choices?.[0]?.message?.content ?? '').trim();
      if (!rawText) {
        throw new Error(`OpenAI 모델(${candidateModel})이 빈 응답을 반환했습니다.`);
      }

      const cleanedJson = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/, '')
        .trim();

      return JSON.parse(cleanedJson) as GeminiStructuredDecision;
    }

    if (moveToNextModel) {
      continue;
    }
  }

  throw lastError ?? new Error(`OpenAI 모델(${primaryModel}) 호출에 실패했습니다.`);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // GET /api/dataset - returns normalized dataset and whether it's sample data
  app.get('/api/dataset', (_req, res) => {
    try {
      const { raw, isSampleData, dataSourceFile } = loadDiskDataset();
      const dataset = normalizeDataset(raw);
      res.json({
        dataset,
        isSampleData,
        dataSourceFile,
        model: getModelName(),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : '데이터셋을 불러오지 못했습니다.';
      res.status(500).json({ error: message });
    }
  });

  // POST /api/agent/execute - 5기 RAG + OpenAI GPT (gpt-6.1-luna) Judgment + Harness·Loop Engineering (with max 1 retry)
  app.post('/api/agent/execute', async (req, res) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const selectedEventId =
      typeof req.body?.selectedEventId === 'string' && req.body.selectedEventId.trim().length > 0
        ? req.body.selectedEventId.trim()
        : null;
    const customRawDataset = req.body?.customDataset as RawDataset | undefined;

    if (!prompt) {
      res.status(400).json({
        status: 'validation_failed',
        error: '요청 문장을 입력해 주세요.',
        nextAction: '예시 명령 버튼을 누르거나 변경할 내용을 한국어로 입력해 주세요.',
      });
      return;
    }

    const diskData = loadDiskDataset();
    const dataset = normalizeDataset(customRawDataset ?? diskData.raw);
    const loopLogs: LoopStageLog[] = [];

    // Stage 1: 5기 RAG Retrieval
    const retrieval = retrieveContextForRequest(dataset, prompt, selectedEventId);

    if (retrieval.cancelledMatch) {
      loopLogs.push({
        stage: 'RAG_SEARCH',
        label: '1. 검색 (RAG)',
        status: 'failed',
        detail: `요청한 일정(${retrieval.cancelledMatch.title})은 취소됨(cancelled) 상태의 레코드로 분류되어 수정 대상에서 제외되었습니다.`,
      });
      res.status(422).json({
        status: 'validation_failed',
        error: `'${retrieval.cancelledMatch.title}' 행사는 이미 취소된 일정입니다.`,
        nextAction: '진행 예정 상태의 다른 행사를 선택한 뒤 다시 요청해 주세요.',
        loopLogs,
      });
      return;
    }

    if (retrieval.requiresDisambiguation) {
      loopLogs.push({
        stage: 'RAG_SEARCH',
        label: '1. 검색 (RAG)',
        status: 'passed',
        detail: `요청과 일치하는 행사 후보가 ${retrieval.candidateEvents.length}건 검색되어 사용자 선택을 요청합니다.`,
      });
      res.json({
        status: 'needs_disambiguation',
        message: '적용할 행사 후보가 여러 개 있어요. 어떤 행사를 변경할지 골라 주세요!',
        candidateEvents: retrieval.candidateEvents,
        loopLogs,
      });
      return;
    }

    if (!retrieval.targetEvent) {
      loopLogs.push({
        stage: 'RAG_SEARCH',
        label: '1. 검색 (RAG)',
        status: 'failed',
        detail: '요청과 일치하는 진행 예정 행사를 찾지 못했습니다.',
      });
      res.status(404).json({
        status: 'no_verifiable_data',
        error: '요청과 연결할 수 있는 행사 기록이 없습니다.',
        nextAction: '행사 목록에서 대상 행사를 선택한 뒤 다시 시도해 주세요.',
        loopLogs,
      });
      return;
    }

    const targetEvent = retrieval.targetEvent;

    // Pre-check if any verifiable remote material exists when online conversion is requested
    const wantsOnline = prompt.includes('온라인') || prompt.toLowerCase().includes('online');
    const remoteMaterials = retrieval.relevantMaterials.filter((m) => m.remoteReady);
    if (wantsOnline && remoteMaterials.length === 0) {
      loopLogs.push({
        stage: 'RAG_SEARCH',
        label: '1. 검색 (RAG)',
        status: 'failed',
        detail: `운영 행사(${targetEvent.id})는 찾았으나 교육·지식관리 자료 중 집에서 실행 가능한(remoteReady: true) 실습 자료가 0건입니다.`,
      });
      res.status(422).json({
        status: 'no_verifiable_data',
        error: '검증할 수 있는 온라인 실습 자료(remoteReady: true)가 교육·지식관리 기록에 없습니다.',
        nextAction: '교육·지식관리 자료에 원격 실습 가능한 자료를 추가하거나 다른 작업을 요청해 주세요.',
        loopLogs,
      });
      return;
    }

    const totalDatasetRecords =
      dataset.events.length +
      dataset.cancelledEvents.length +
      dataset.learningMaterials.length +
      dataset.expenses.length +
      dataset.dataHealth.duplicateIds.length;
    const prunedMaterials = retrieval.relevantMaterials.slice(0, 3);
    const injectedRecordCount = 1 + prunedMaterials.length + retrieval.linkedExpenses.length;

    loopLogs.push({
      stage: 'RAG_SEARCH',
      label: '1. 검색 및 컨텍스트 최소화 (RAG)',
      status: 'passed',
      detail: `전체 원본 ${totalDatasetRecords}건 중 불필요한 컨텍스트(타 행사·취소 일정·중복 ID)를 제외하고, 대상 일정 1건(${targetEvent.id}) + 상위 실습 후보 ${prunedMaterials.length}건 + 연결 지출 ${retrieval.linkedExpenses.length}건(총 ${injectedRecordCount}건)만 선별해 AI에 전달했습니다.`,
    });

    const onlineLinkProvided = hasExplicitUrlInPrompt(prompt);
    const targetEventJson = JSON.stringify(
      {
        ...targetEvent,
        seoulTimeDisplay: formatSeoulTimeRange(targetEvent.startsAt, targetEvent.endsAt),
      },
      null,
      2
    );
    const materialsJson = JSON.stringify(prunedMaterials, null, 2);
    const expensesJson = JSON.stringify(retrieval.linkedExpenses, null, 2);

    // Stage 2 & 3: OpenAI GPT (gpt-6.1-luna) Judgment + Harness Loop Verification (Max 1 Retry)
    let retryCount = 0;
    let lastValidationErrors: string[] = [];
    let finalDecision: GeminiStructuredDecision | null = null;

    for (let attempt = 0; attempt <= 1; attempt++) {
      try {
        const decision = await callOpenAiStructuredJudgment({
          prompt,
          targetEventJson,
          materialsJson,
          expensesJson,
          onlineLinkProvided,
          validationFeedback: attempt > 0 ? lastValidationErrors : undefined,
        });

        finalDecision = decision;

        loopLogs.push({
          stage: 'GEMINI_JUDGMENT',
          label: attempt === 0 ? `2. OpenAI GPT 판단 (${getModelName()})` : `2-R. OpenAI GPT 재판단 (재요청 1회)`,
          status: attempt === 0 ? 'passed' : 'retried',
          detail: `모델(${getModelName()}) 구조화 응답 수신 · 요청유형: ${decision.requestType}, 추천실습: ${decision.recommendedMaterialId}, 근거 ID: [${(decision.evidenceIds ?? []).join(', ')}]`,
        });

        const validation = validateGeminiDecision(decision, retrieval, prompt);
        if (validation.valid && validation.patch) {
          loopLogs.push({
            stage: 'HARNESS_VERIFY',
            label: '3. 검증 (Harness)',
            status: retryCount > 0 ? 'retried' : 'passed',
            detail: `대상 행사(${targetEvent.id}), 온라인 실습 적합성(remoteReady: true), 근거 ID 실재 여부, 시간 유지 및 회계 환불 할 일(${validation.patch.todos.length}건) 검증 통과`,
          });

          loopLogs.push({
            stage: 'READY_TO_SAVE',
            label: '4. 작업 사본 저장',
            status: 'passed',
            detail: '검증 완료된 일정 사본, 공지 초안, 할 일을 브라우저 localStorage에 반영합니다.',
          });

          res.json({
            status: 'verified',
            patch: {
              ...validation.patch,
              loopLogs,
              retryCount,
            },
          });
          return;
        }

        // Validation failed
        lastValidationErrors = validation.errors;
        loopLogs.push({
          stage: 'HARNESS_VERIFY',
          label: attempt === 0 ? '3. 검증 (1차 실패 → 재요청)' : '3-R. 재검증 실패',
          status: 'failed',
          detail: `검증 오류: ${validation.errors.join(' / ')}`,
        });

        if (attempt === 0) {
          retryCount = 1;
        }
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : 'OpenAI API 호출 중 알 수 없는 오류가 발생했습니다.';
        loopLogs.push({
          stage: 'GEMINI_JUDGMENT',
          label: '2. OpenAI GPT 판단 오류',
          status: 'failed',
          detail: errMsg,
        });
        res.status(502).json({
          status: 'gemini_error',
          error: `OpenAI 호출 실패: ${errMsg}`,
          nextAction: 'AI Studio의 Settings > Secrets 패널(또는 .env)에 OPENAI_API_KEY와 OPENAI_MODEL(gpt-6.1-luna)이 올바르게 설정되어 있는지 확인해 주세요.',
          loopLogs,
        });
        return;
      }
    }

    // If we exhausted the 1 retry and validation still failed, do not save state
    res.status(422).json({
      status: 'validation_failed',
      error: `모델 출력 검증에 실패하여 변경 사항을 저장하지 않았습니다: ${lastValidationErrors.join(' ')}`,
      nextAction: '요청 문장을 더 구체적으로 적거나 대상 행사와 실습 자료 기록을 확인한 뒤 다시 시도해 주세요.',
      loopLogs,
      lastDecision: finalDecision,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI 운영 대타 server listening on http://localhost:${PORT} (Model: ${getModelName()})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

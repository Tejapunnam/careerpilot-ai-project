import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PRIMARY_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';

interface CacheEntry {
  value: unknown;
  expiresAt: number;
}

const RESPONSE_CACHE = new Map<string, CacheEntry>();
const IN_FLIGHT_REQUESTS = new Map<string, Promise<unknown>>();
const CACHE_TTL_MS = 20 * 60 * 1000;
const MAX_CACHE_ENTRIES = 120;

function getCachedValue<T>(key: string): T | null {
  const entry = RESPONSE_CACHE.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    RESPONSE_CACHE.delete(key);
    return null;
  }
  return entry.value as T;
}

function setCachedValue(key: string, value: unknown): void {
  if (RESPONSE_CACHE.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = RESPONSE_CACHE.keys().next().value;
    if (oldestKey) RESPONSE_CACHE.delete(oldestKey);
  }
  RESPONSE_CACHE.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Please set GEMINI_API_KEY in Settings > Secrets.'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractReadableErrorMessage(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as { error?: { message?: string }; message?: string };
      const nested = parsed?.error?.message || parsed?.message;
      if (typeof nested === 'string' && nested.trim()) {
        return nested.trim();
      }
    } catch {
      // Fall through to raw message
    }
  }
  return trimmed;
}

interface ParsedGeminiError {
  statusCode: number;
  readable: string;
  isRateLimit: boolean;
  isUnavailable: boolean;
  isDailyQuota: boolean;
  isAuthError: boolean;
  isNotFound: boolean;
  retryAfterSeconds?: number;
}

function parseGeminiError(error: unknown): ParsedGeminiError {
  const raw = error instanceof Error ? error.message : String(error ?? 'Unexpected server error.');
  const readable = extractReadableErrorMessage(raw);
  const explicitStatus =
    (error as { statusCode?: number; status?: number })?.statusCode ??
    (error as { status?: number })?.status;

  const isAuthError =
    explicitStatus === 401 ||
    explicitStatus === 403 ||
    raw.includes('API_KEY_INVALID') ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('ACCESS_TOKEN_SCOPE_INSUFFICIENT');
  const isRateLimit = explicitStatus === 429 || raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429');
  const isUnavailable = explicitStatus === 503 || raw.includes('UNAVAILABLE') || raw.includes('fetch failed');
  const isNotFound = explicitStatus === 404 || raw.includes('NOT_FOUND');
  const isDailyQuota =
    raw.includes('PerDay') ||
    raw.includes('GenerateRequestsPerDay') ||
    raw.includes('limit: 0');

  let retryAfterSeconds: number | undefined;
  const retryMatch = raw.match(/retry in\s+(\d+(?:\.\d+)?)s/i) || raw.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
  if (retryMatch) {
    retryAfterSeconds = Math.ceil(Number(retryMatch[1]));
  }

  let statusCode = 500;
  if (raw.includes('GEMINI_API_KEY is not configured')) statusCode = 503;
  else if (isRateLimit) statusCode = 429;
  else if (isUnavailable) statusCode = 503;
  else if (isAuthError) statusCode = 403;
  else if (isNotFound) statusCode = 404;
  else if (typeof explicitStatus === 'number' && explicitStatus >= 400 && explicitStatus < 600) {
    statusCode = explicitStatus;
  }

  return {
    statusCode,
    readable,
    isRateLimit,
    isUnavailable,
    isDailyQuota,
    isAuthError,
    isNotFound,
    retryAfterSeconds,
  };
}

function formatGeminiError(error: unknown): {
  status: number;
  message: string;
  code: string;
  isRateLimit: boolean;
  retryAfterSeconds?: number;
} {
  const info = parseGeminiError(error);

  if (info.readable.includes('GEMINI_API_KEY is not configured')) {
    return { status: 503, message: info.readable, code: 'KEY_MISSING', isRateLimit: false };
  }
  if (info.isAuthError) {
    return {
      status: 403,
      message:
        'Gemini API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
      code: 'AUTH_ERROR',
      isRateLimit: false,
    };
  }
  if (info.isRateLimit) {
    const waitHint = info.retryAfterSeconds
      ? ` Please wait ~${info.retryAfterSeconds}s and try again, or explore Demo Mode.`
      : ' Please wait a moment and try again, or switch to Demo Mode to explore sample data.';
    const detail = info.isDailyQuota
      ? 'Gemini API daily or free-tier quota has been reached.'
      : 'Gemini API request quota limit reached temporarily.';
    return {
      status: 429,
      message: `${detail}${waitHint}`,
      code: 'RATE_LIMIT',
      isRateLimit: true,
      retryAfterSeconds: info.retryAfterSeconds,
    };
  }
  if (info.isUnavailable) {
    return {
      status: 503,
      message:
        'The Gemini AI service is temporarily busy. Please wait a moment and try again, or explore Demo Mode.',
      code: 'SERVICE_UNAVAILABLE',
      isRateLimit: false,
    };
  }
  if (info.isNotFound) {
    return {
      status: 502,
      message: `Requested Gemini model (${PRIMARY_MODEL}) was unavailable. Please verify model access.`,
      code: 'MODEL_NOT_FOUND',
      isRateLimit: false,
    };
  }
  return {
    status: info.statusCode,
    message: info.readable.length > 260 ? `${info.readable.slice(0, 260)}...` : info.readable,
    code: 'SERVER_ERROR',
    isRateLimit: false,
  };
}

async function callGeminiWithQuotaOptimization(
  ai: GoogleGenAI,
  options: {
    contents: unknown;
    config?: Record<string, unknown>;
  }
): Promise<string | undefined> {
  const invoke = async (model: string, includeThinking: boolean) => {
    const config = options.config ? { ...options.config } : undefined;
    if (config && !includeThinking && 'thinkingConfig' in config) {
      delete config.thinkingConfig;
    }
    const response = await ai.models.generateContent({
      model,
      contents: options.contents as Parameters<typeof ai.models.generateContent>[0]['contents'],
      config: config as Parameters<typeof ai.models.generateContent>[0]['config'],
    });
    return response.text;
  };

  try {
    return await invoke(PRIMARY_MODEL, true);
  } catch (primaryErr: unknown) {
    const info = parseGeminiError(primaryErr);
    console.warn('[Gemini API]', {
      model: PRIMARY_MODEL,
      statusCode: info.statusCode,
      isRateLimit: info.isRateLimit,
      isDailyQuota: info.isDailyQuota,
      retryAfterSeconds: info.retryAfterSeconds,
      reason: info.readable.slice(0, 180),
    });

    const canRetryTransient =
      (info.isUnavailable || (info.isRateLimit && !info.isDailyQuota)) &&
      (!info.retryAfterSeconds || info.retryAfterSeconds <= 6);

    if (canRetryTransient) {
      const backoffMs = Math.min(4500, Math.max(1200, (info.retryAfterSeconds ?? 1.5) * 1000));
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
      try {
        return await invoke(PRIMARY_MODEL, true);
      } catch (retryErr: unknown) {
        const retryInfo = parseGeminiError(retryErr);
        console.warn('[Gemini API Retry Failed]', {
          model: PRIMARY_MODEL,
          statusCode: retryInfo.statusCode,
          reason: retryInfo.readable.slice(0, 180),
        });
        if (!retryInfo.isRateLimit && !retryInfo.isUnavailable && !retryInfo.isNotFound) {
          throw retryErr;
        }
      }
    }

    // Fallback once to lighter high-quota free-tier model on rate limit / unavailability / not-found
    if (
      FALLBACK_MODEL !== PRIMARY_MODEL &&
      (info.isRateLimit || info.isUnavailable || info.isNotFound)
    ) {
      try {
        return await invoke(FALLBACK_MODEL, false);
      } catch (fallbackErr: unknown) {
        const fbInfo = parseGeminiError(fallbackErr);
        console.warn('[Gemini API Fallback Failed]', {
          model: FALLBACK_MODEL,
          statusCode: fbInfo.statusCode,
          reason: fbInfo.readable.slice(0, 180),
        });
        throw fallbackErr;
      }
    }

    throw primaryErr;
  }
}

async function runCachedDeduplicated<T>(
  cacheKey: string | null,
  bypassCache: boolean,
  producer: () => Promise<T>
): Promise<T> {
  if (cacheKey && !bypassCache) {
    const cached = getCachedValue<T>(cacheKey);
    if (cached) return cached;
  }

  const inFlightKey = cacheKey || `adhoc:${Date.now()}:${Math.random()}`;
  if (cacheKey && IN_FLIGHT_REQUESTS.has(cacheKey)) {
    return (await IN_FLIGHT_REQUESTS.get(cacheKey)) as T;
  }

  const promise = producer()
    .then((result) => {
      if (cacheKey) setCachedValue(cacheKey, result);
      return result;
    })
    .finally(() => {
      if (cacheKey) IN_FLIGHT_REQUESTS.delete(inFlightKey);
    });

  if (cacheKey) {
    IN_FLIGHT_REQUESTS.set(inFlightKey, promise);
  }
  return promise;
}

interface ValidatedProfile {
  name: string;
  branch: string;
  academicYear: string;
  existingSkills: string[];
  targetRole: string;
  dailyStudyMinutes: number;
  experienceLevel: string;
}

function validateProfile(input: unknown): ValidatedProfile {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Student profile is required.'), { statusCode: 400 });
  }
  const p = input as Record<string, unknown>;
  const branch = typeof p.branch === 'string' ? p.branch.trim().slice(0, 100) : '';
  const academicYear = typeof p.academicYear === 'string' ? p.academicYear.trim().slice(0, 60) : '';
  const targetRole = typeof p.targetRole === 'string' ? p.targetRole.trim().slice(0, 120) : '';
  const experienceLevel =
    typeof p.experienceLevel === 'string' ? p.experienceLevel.trim().slice(0, 80) : '';
  const name = typeof p.name === 'string' ? p.name.trim().slice(0, 80) : 'Student';
  const dailyStudyMinutes = Number(p.dailyStudyMinutes);
  const existingSkills = Array.isArray(p.existingSkills)
    ? p.existingSkills
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 50))
        .slice(0, 40)
    : [];

  if (!branch || !academicYear || !targetRole || !experienceLevel) {
    throw Object.assign(
      new Error('Branch, academic year, target role, and experience level are required.'),
      { statusCode: 400 }
    );
  }
  if (!Number.isFinite(dailyStudyMinutes) || dailyStudyMinutes < 15 || dailyStudyMinutes > 720) {
    throw Object.assign(new Error('Daily study time must be between 15 and 720 minutes.'), {
      statusCode: 400,
    });
  }

  return {
    name: name || 'Student',
    branch,
    academicYear,
    existingSkills,
    targetRole,
    dailyStudyMinutes: Math.round(dailyStudyMinutes),
    experienceLevel,
  };
}

function sanitizePromptText(value: unknown, maxLen = 500): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function buildProfilePromptBlock(profile: ValidatedProfile): string {
  return [
    `Student Name: ${profile.name}`,
    `Engineering Branch: ${profile.branch}`,
    `Academic Year: ${profile.academicYear}`,
    `Current Experience Level: ${profile.experienceLevel}`,
    `Target Career Role: ${profile.targetRole}`,
    `Daily Available Study Time: ${profile.dailyStudyMinutes} minutes/day`,
    `Existing Technical Skills: ${
      profile.existingSkills.length > 0 ? profile.existingSkills.join(', ') : 'None yet'
    }`,
  ].join('\n');
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'careerpilot-ai' });
});

function safeParseGeminiJson<T>(rawText: string | undefined): T {
  const cleaned = (rawText ?? '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) {
    throw new Error('Gemini AI returned an empty JSON response.');
  }
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new Error('Gemini AI returned malformed JSON. Please retry.');
  }
}

// 1. AI Career Roadmap Generator
app.post('/api/ai/roadmap', async (req, res) => {
  try {
    const profile = validateProfile(req.body?.profile);
    const focusPreference = sanitizePromptText(req.body?.focusPreference, 200);
    const forceRefresh = Boolean(req.body?.forceRefresh);
    const ai = getGeminiClient();

    const cacheKey = `roadmap:${JSON.stringify({
      branch: profile.branch,
      academicYear: profile.academicYear,
      targetRole: profile.targetRole.toLowerCase(),
      dailyStudyMinutes: profile.dailyStudyMinutes,
      experienceLevel: profile.experienceLevel,
      existingSkills: profile.existingSkills.slice().sort(),
      focusPreference: focusPreference.toLowerCase(),
    })}`;

    const result = await runCachedDeduplicated(cacheKey, forceRefresh, async () => {
      const weeklyHours = Math.max(3, Math.round((profile.dailyStudyMinutes * 6) / 60));

      const prompt = `Create a realistic, structured 6-week personalized career roadmap for this engineering student.

${buildProfilePromptBlock(profile)}
${focusPreference ? `Extra Focus Preference: ${focusPreference}` : ''}

Requirements:
- Tailor week depth and pacing strictly to ~${weeklyHours} hours/week (${profile.dailyStudyMinutes} mins/day, 6 study days/week).
- Respect their academic year (${profile.academicYear}) and existing skills so they do not waste weeks re-learning basics they already know, while closing critical placement & engineering gaps.
- Divide into 6 sequential weekly milestones.
- Every week must contain concrete topics, measurable learning objectives, and specific hands-on practical exercises (coding problems, mini-builds, labs, or system design drills).`;

      const rawText = await callGeminiWithQuotaOptimization(ai, {
        contents: prompt,
        config: {
          systemInstruction:
            'You are an experienced principal engineer and university placement mentor. Output precise, industry-accurate, practical engineering roadmaps without generic fluff.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: 'Concise 2-sentence overview of the roadmap strategy for this student.',
              },
              weeks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    weekNumber: { type: Type.INTEGER },
                    title: { type: Type.STRING },
                    focusSummary: { type: Type.STRING },
                    estimatedHours: { type: Type.NUMBER },
                    topics: { type: Type.ARRAY, items: { type: Type.STRING } },
                    learningObjectives: { type: Type.ARRAY, items: { type: Type.STRING } },
                    practicalExercises: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: [
                    'weekNumber',
                    'title',
                    'focusSummary',
                    'estimatedHours',
                    'topics',
                    'learningObjectives',
                    'practicalExercises',
                  ],
                },
              },
            },
            required: ['summary', 'weeks'],
          },
        },
      });

      const parsed = safeParseGeminiJson<{
        summary?: string;
        weeks?: Array<{
          weekNumber: number;
          title: string;
          focusSummary: string;
          estimatedHours: number;
          topics: string[];
          learningObjectives: string[];
          practicalExercises: string[];
        }>;
      }>(rawText);

      const weeks = (Array.isArray(parsed.weeks) ? parsed.weeks : []).map((w, idx) => ({
        weekNumber: Number(w.weekNumber) || idx + 1,
        title: w.title || `Week ${idx + 1}`,
        focusSummary: w.focusSummary || '',
        estimatedHours: Number(w.estimatedHours) || weeklyHours,
        topics: Array.isArray(w.topics) ? w.topics : [],
        learningObjectives: Array.isArray(w.learningObjectives) ? w.learningObjectives : [],
        practicalExercises: Array.isArray(w.practicalExercises) ? w.practicalExercises : [],
        completed: false,
      }));

      if (weeks.length === 0) {
        throw new Error('Gemini AI did not return any weekly milestones. Please try again.');
      }

      return {
        targetRole: profile.targetRole,
        summary: parsed.summary || `6-week tailored roadmap for ${profile.targetRole}.`,
        totalWeeks: weeks.length,
        generatedAt: new Date().toISOString(),
        weeks,
      };
    });

    res.json(result);
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({
      error: formatted.message,
      code: formatted.code,
      isRateLimit: formatted.isRateLimit,
      retryAfterSeconds: formatted.retryAfterSeconds,
    });
  }
});

// 2. Skill Gap Analyzer
app.post('/api/ai/skill-gap', async (req, res) => {
  try {
    const profile = validateProfile(req.body?.profile);
    const forceRefresh = Boolean(req.body?.forceRefresh);
    const ai = getGeminiClient();

    const cacheKey = `skill-gap:${JSON.stringify({
      branch: profile.branch,
      targetRole: profile.targetRole.toLowerCase(),
      experienceLevel: profile.experienceLevel,
      existingSkills: profile.existingSkills.slice().sort(),
    })}`;

    const result = await runCachedDeduplicated(cacheKey, forceRefresh, async () => {
      const prompt = `Perform an honest, industry-accurate Skill Gap Analysis comparing this engineering student's existing skills against hiring & internship requirements for "${profile.targetRole}".

${buildProfilePromptBlock(profile)}

Instructions:
- Identify 8 to 10 essential skills required for ${profile.targetRole} (spanning Core CS/Engineering Fundamentals, Frameworks/Tools, Systems/Architecture, and Placement Readiness).
- For each skill, classify status strictly against the student's Existing Technical Skills and Experience Level:
  - "acquired": explicitly present in their existing skills or clearly mastered for their level
  - "partial": adjacent/foundational overlap exists but needs production or interview depth
  - "missing": not present in their skill list yet
- Classify priority as "critical", "important", or "nice-to-have".
- Provide an ordered list of top learning priorities (skill names) so the student knows what to tackle first.`;

      const rawText = await callGeminiWithQuotaOptimization(ai, {
        contents: prompt,
        config: {
          systemInstruction:
            'You are a technical hiring bar-raiser for engineering roles. Be rigorous, constructive, and accurate when comparing candidate skills to target role requirements.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              roleOverview: { type: Type.STRING },
              priorityOrder: { type: Type.ARRAY, items: { type: Type.STRING } },
              skills: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    category: { type: Type.STRING },
                    priority: {
                      type: Type.STRING,
                      description: 'Must be one of: critical, important, nice-to-have',
                    },
                    status: {
                      type: Type.STRING,
                      description: 'Must be one of: acquired, partial, missing',
                    },
                    reason: { type: Type.STRING },
                    recommendedAction: { type: Type.STRING },
                    estimatedHours: { type: Type.NUMBER },
                  },
                  required: [
                    'name',
                    'category',
                    'priority',
                    'status',
                    'reason',
                    'recommendedAction',
                    'estimatedHours',
                  ],
                },
              },
            },
            required: ['roleOverview', 'priorityOrder', 'skills'],
          },
        },
      });

      const parsed = safeParseGeminiJson<{
        roleOverview?: string;
        priorityOrder?: string[];
        skills?: Array<{
          name: string;
          category: string;
          priority: string;
          status: string;
          reason: string;
          recommendedAction: string;
          estimatedHours: number;
        }>;
      }>(rawText);

      const normalizePriority = (val: string): 'critical' | 'important' | 'nice-to-have' => {
        const low = val.toLowerCase();
        if (low.includes('critical')) return 'critical';
        if (low.includes('nice')) return 'nice-to-have';
        return 'important';
      };

      const normalizeStatus = (val: string): 'acquired' | 'partial' | 'missing' => {
        const low = val.toLowerCase();
        if (low.includes('acquired')) return 'acquired';
        if (low.includes('partial')) return 'partial';
        return 'missing';
      };

      const skills = (parsed.skills ?? []).map((s) => ({
        name: s.name,
        category: s.category || 'Technical',
        priority: normalizePriority(s.priority || 'important'),
        status: normalizeStatus(s.status || 'missing'),
        reason: s.reason || '',
        recommendedAction: s.recommendedAction || '',
        estimatedHours: Number(s.estimatedHours) || 10,
      }));

      return {
        targetRole: profile.targetRole,
        roleOverview:
          parsed.roleOverview || `Core competency breakdown for ${profile.targetRole}.`,
        generatedAt: new Date().toISOString(),
        skills,
        priorityOrder: Array.isArray(parsed.priorityOrder) ? parsed.priorityOrder : [],
      };
    });

    res.json(result);
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({
      error: formatted.message,
      code: formatted.code,
      isRateLimit: formatted.isRateLimit,
      retryAfterSeconds: formatted.retryAfterSeconds,
    });
  }
});

// 3. Daily Study Planner
app.post('/api/ai/daily-plan', async (req, res) => {
  try {
    const profile = validateProfile(req.body?.profile);
    const forceRefresh = Boolean(req.body?.forceRefresh);
    const currentWeekTitle = sanitizePromptText(req.body?.currentWeekTitle, 140);
    const currentWeekTopics = Array.isArray(req.body?.currentWeekTopics)
      ? req.body.currentWeekTopics
          .filter((t: unknown): t is string => typeof t === 'string')
          .slice(0, 10)
      : [];
    const missingSkills = Array.isArray(req.body?.missingSkills)
      ? req.body.missingSkills
          .filter((t: unknown): t is string => typeof t === 'string')
          .slice(0, 10)
      : [];

    const ai = getGeminiClient();

    const cacheKey = `daily-plan:${JSON.stringify({
      targetRole: profile.targetRole.toLowerCase(),
      dailyStudyMinutes: profile.dailyStudyMinutes,
      currentWeekTitle,
      currentWeekTopics,
      missingSkills: missingSkills.slice(0, 5),
    })}`;

    const result = await runCachedDeduplicated(cacheKey, forceRefresh, async () => {
      const prompt = `Generate today's achievable study session plan for this engineering student.

${buildProfilePromptBlock(profile)}
${currentWeekTitle ? `Active Roadmap Milestone: ${currentWeekTitle}` : ''}
${currentWeekTopics.length ? `Active Topics: ${currentWeekTopics.join(', ')}` : ''}
${missingSkills.length ? `Priority Skill Gaps: ${missingSkills.join(', ')}` : ''}

Strict Constraint:
- The sum of durationMinutes across all tasks MUST NOT EXCEED ${profile.dailyStudyMinutes} minutes (aim for ${Math.max(15, profile.dailyStudyMinutes - 5)} to ${profile.dailyStudyMinutes} minutes total).
- Create 2 to 4 focused, concrete tasks (mixing concept study, hands-on practice, and deliverable verification).
- Every task must specify a tangible deliverable the student produces before checking it off.`;

      const rawText = await callGeminiWithQuotaOptimization(ai, {
        contents: prompt,
        config: {
          systemInstruction:
            'You are a pragmatic engineering study coach. Never overload a student beyond their daily time budget.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              tasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    durationMinutes: { type: Type.INTEGER },
                    category: {
                      type: Type.STRING,
                      description: 'Must be one of: concept, practice, project, revision',
                    },
                    deliverable: { type: Type.STRING },
                  },
                  required: ['title', 'description', 'durationMinutes', 'category', 'deliverable'],
                },
              },
            },
            required: ['tasks'],
          },
        },
      });

      const parsed = safeParseGeminiJson<{
        tasks?: Array<{
          title: string;
          description: string;
          durationMinutes: number;
          category: string;
          deliverable: string;
        }>;
      }>(rawText);

      const todayStr = new Date().toISOString().slice(0, 10);
      const normalizeCategory = (val: string): 'concept' | 'practice' | 'project' | 'revision' => {
        const low = val.toLowerCase();
        if (low === 'practice') return 'practice';
        if (low === 'project') return 'project';
        if (low === 'revision') return 'revision';
        return 'concept';
      };

      let runningMinutes = 0;
      const tasks = (parsed.tasks ?? [])
        .map((t, index) => {
          const dur = Math.max(
            10,
            Math.min(profile.dailyStudyMinutes, Number(t.durationMinutes) || 30)
          );
          return {
            id: `task-${Date.now()}-${index}`,
            title: t.title,
            description: t.description,
            durationMinutes: dur,
            category: normalizeCategory(t.category || 'concept'),
            deliverable: t.deliverable,
            completed: false,
            missed: false,
            scheduledDay: todayStr,
          };
        })
        .filter((t) => {
          if (runningMinutes + t.durationMinutes <= profile.dailyStudyMinutes + 5) {
            runningMinutes += t.durationMinutes;
            return true;
          }
          return false;
        });

      return { tasks };
    });

    res.json(result);
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({
      error: formatted.message,
      code: formatted.code,
      isRateLimit: formatted.isRateLimit,
      retryAfterSeconds: formatted.retryAfterSeconds,
    });
  }
});

// 4. Project Recommendation Hub
app.post('/api/ai/projects', async (req, res) => {
  try {
    const profile = validateProfile(req.body?.profile);
    const forceRefresh = Boolean(req.body?.forceRefresh);
    const missingSkills = Array.isArray(req.body?.missingSkills)
      ? req.body.missingSkills
          .filter((t: unknown): t is string => typeof t === 'string')
          .slice(0, 10)
      : [];

    const ai = getGeminiClient();

    const cacheKey = `projects:${JSON.stringify({
      branch: profile.branch,
      targetRole: profile.targetRole.toLowerCase(),
      experienceLevel: profile.experienceLevel,
      missingSkills: missingSkills.slice(0, 5),
    })}`;

    const result = await runCachedDeduplicated(cacheKey, forceRefresh, async () => {
      const prompt = `Recommend 6 portfolio-grade engineering projects (exactly 2 beginner, 2 intermediate, and 2 advanced) tailored to this student.

${buildProfilePromptBlock(profile)}
${missingSkills.length ? `Target Skill Gaps to Strengthen: ${missingSkills.join(', ')}` : ''}

Requirements:
- Beginner tier (2 projects): MUST be approachable for students who only have foundational programming knowledge (variables, loops, functions, basic data structures, elementary scripting/web basics). Keep scope focused on a single cohesive CLI tool, data analyzer, algorithm/system visualizer, or simple single-service web utility (~8-15 estimated hours) with minimal cloud/DevOps boilerplate, while still avoiding cliché toy tutorials (no basic to-do lists, calculators, or static weather clones).
- Intermediate tier (2 projects): Multi-component builds integrating APIs, persistence, testing, or core domain tooling (~16-28 hours).
- Advanced tier (2 projects): Production-style architecture with concurrency, ML/systems depth, observability, or scalable deployment (~30-45 hours).
- Make every project realistic for an engineering student's resume & technical interviews for ${profile.targetRole}.
- Each project must include concrete technologies and 4 sequential implementation milestones.`;

      const rawText = await callGeminiWithQuotaOptimization(ai, {
        contents: prompt,
        config: {
          systemInstruction:
            'You are a senior engineering manager reviewing student portfolios. Recommend original, technically substantive projects with clear implementation milestones.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              projects: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    tier: {
                      type: Type.STRING,
                      description: 'Must be one of: beginner, intermediate, advanced',
                    },
                    description: { type: Type.STRING },
                    placementValue: { type: Type.STRING },
                    technologies: { type: Type.ARRAY, items: { type: Type.STRING } },
                    estimatedHours: { type: Type.NUMBER },
                    milestones: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: [
                    'title',
                    'tier',
                    'description',
                    'placementValue',
                    'technologies',
                    'estimatedHours',
                    'milestones',
                  ],
                },
              },
            },
            required: ['projects'],
          },
        },
      });

      const parsed = safeParseGeminiJson<{
        projects?: Array<{
          title: string;
          tier: string;
          description: string;
          placementValue: string;
          technologies: string[];
          estimatedHours: number;
          milestones: string[];
        }>;
      }>(rawText);

      const normalizeTier = (val: string): 'beginner' | 'intermediate' | 'advanced' => {
        const low = val.toLowerCase();
        if (low.includes('advanced')) return 'advanced';
        if (low.includes('intermediate')) return 'intermediate';
        return 'beginner';
      };

      const projects = (parsed.projects ?? []).map((p, idx) => ({
        id: `proj-${Date.now()}-${idx}`,
        title: p.title,
        tier: normalizeTier(p.tier || 'beginner'),
        description: p.description,
        placementValue: p.placementValue,
        technologies: Array.isArray(p.technologies) ? p.technologies : [],
        estimatedHours: Number(p.estimatedHours) || 15,
        milestones: (Array.isArray(p.milestones) ? p.milestones : []).map((m, mIdx) => ({
          id: `pm-${Date.now()}-${idx}-${mIdx}`,
          title: m,
          completed: false,
        })),
      }));

      return { projects };
    });

    res.json(result);
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({
      error: formatted.message,
      code: formatted.code,
      isRateLimit: formatted.isRateLimit,
      retryAfterSeconds: formatted.retryAfterSeconds,
    });
  }
});

// 5. Adaptive Career Planner
app.post('/api/ai/adapt-plan', async (req, res) => {
  try {
    const profile = validateProfile(req.body?.profile);
    const reason = sanitizePromptText(req.body?.reason, 300) || 'Schedule disruption';
    const recoveryDays = Math.max(2, Math.min(7, Number(req.body?.recoveryDays) || 4));
    const missedTasks = Array.isArray(req.body?.missedTasks) ? req.body.missedTasks.slice(0, 15) : [];
    const pendingTasks = Array.isArray(req.body?.pendingTasks) ? req.body.pendingTasks.slice(0, 15) : [];

    const completedTasks = Array.isArray(req.body?.completedTasks)
      ? req.body.completedTasks.slice(0, 20)
      : [];

    const normalizeTitle = (val: unknown) =>
      sanitizePromptText(val, 120).toLowerCase().replace(/\s+/g, ' ');

    const completedTitleSet = new Set<string>(
      completedTasks
        .map((item: unknown) =>
          item && typeof item === 'object'
            ? normalizeTitle((item as Record<string, unknown>).title)
            : normalizeTitle(item)
        )
        .filter(Boolean)
    );

    const seenInputTitles = new Set<string>();
    const dedupeTaskInputs = (list: unknown[]) =>
      list.filter((item) => {
        if (!item || typeof item !== 'object') return false;
        const norm = normalizeTitle((item as Record<string, unknown>).title);
        if (!norm || completedTitleSet.has(norm) || seenInputTitles.has(norm)) return false;
        seenInputTitles.add(norm);
        return true;
      });

    const uniqueMissed = dedupeTaskInputs(missedTasks);
    const uniquePending = dedupeTaskInputs(pendingTasks);

    if (uniqueMissed.length === 0 && uniquePending.length === 0) {
      res.status(400).json({
        error: 'Please select or enter at least one uncompleted missed or pending task to reorganize.',
      });
      return;
    }

    const ai = getGeminiClient();

    const formatTaskList = (list: unknown[]) =>
      list
        .map((item) => {
          if (!item || typeof item !== 'object') return '';
          const t = item as Record<string, unknown>;
          return `- ${sanitizePromptText(t.title, 120)} (${Number(t.durationMinutes) || 30}m, ${sanitizePromptText(t.category, 30)})`;
        })
        .filter(Boolean)
        .join('\n');

    const completedListText =
      completedTitleSet.size > 0
        ? Array.from(completedTitleSet)
            .slice(0, 10)
            .map((t) => `- ${t}`)
            .join('\n')
        : 'None';

    const prompt = `A student fell behind on their study schedule and needs an adaptive recovery plan that prevents burnout.

${buildProfilePromptBlock(profile)}
Reason for missed tasks: ${reason}
Recovery Window: Next ${recoveryDays} days
STRICT DAILY LIMIT: Never schedule more than ${profile.dailyStudyMinutes} minutes on any single day.

Already Completed Tasks (DO NOT re-schedule or duplicate these):
${completedListText}

Missed Tasks to Reintegrate:
${formatTaskList(uniqueMissed) || 'None'}

Existing Pending Tasks:
${formatTaskList(uniquePending) || 'None'}

Instructions:
- Reorganize, split, or reprioritize ONLY the missed + pending work across ${recoveryDays} days ("Day 1", "Day 2", ...).
- NEVER include duplicates of the same task or any already completed task.
- Keep every single day's totalMinutes <= ${profile.dailyStudyMinutes}.
- If all missed work cannot fit safely, explain how low-priority items were trimmed or deferred in overloadPreventedNote.`;

    const rawText = await callGeminiWithQuotaOptimization(ai, {
      contents: prompt,
      config: {
        systemInstruction:
          'You are an empathetic, data-driven academic pacing strategist. Your top priority is sustainable consistency without cramming or burnout.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            strategySummary: { type: Type.STRING },
            overloadPreventedNote: { type: Type.STRING },
            days: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  dayLabel: { type: Type.STRING },
                  totalMinutes: { type: Type.INTEGER },
                  tasks: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        description: { type: Type.STRING },
                        durationMinutes: { type: Type.INTEGER },
                        category: {
                          type: Type.STRING,
                          description: 'Must be one of: concept, practice, project, revision',
                        },
                        deliverable: { type: Type.STRING },
                      },
                      required: [
                        'title',
                        'description',
                        'durationMinutes',
                        'category',
                        'deliverable',
                      ],
                    },
                  },
                },
                required: ['dayLabel', 'totalMinutes', 'tasks'],
              },
            },
          },
          required: ['strategySummary', 'overloadPreventedNote', 'days'],
        },
      },
    });

    const parsed = safeParseGeminiJson<{
      strategySummary?: string;
      overloadPreventedNote?: string;
      days?: Array<{
        dayLabel: string;
        totalMinutes: number;
        tasks: Array<{
          title: string;
          description: string;
          durationMinutes: number;
          category: string;
          deliverable: string;
        }>;
      }>;
    }>(rawText);

    const normalizeCategory = (val: string): 'concept' | 'practice' | 'project' | 'revision' => {
      const low = val.toLowerCase();
      if (low === 'practice') return 'practice';
      if (low === 'project') return 'project';
      if (low === 'revision') return 'revision';
      return 'concept';
    };

    const scheduledTitles = new Set<string>(completedTitleSet);
    const days = (parsed.days ?? [])
      .map((day, dIdx) => {
        let sum = 0;
        const clampedTasks = (day.tasks ?? [])
          .map((t) => ({
            title: sanitizePromptText(t.title, 140) || 'Recovery Study Task',
            description: sanitizePromptText(t.description, 400),
            durationMinutes: Math.max(
              10,
              Math.min(profile.dailyStudyMinutes, Number(t.durationMinutes) || 30)
            ),
            category: normalizeCategory(t.category || 'revision'),
            deliverable: sanitizePromptText(t.deliverable, 240) || 'Completed notes or code',
          }))
          .filter((t) => {
            const norm = t.title.toLowerCase().replace(/\s+/g, ' ');
            if (!norm || scheduledTitles.has(norm)) {
              return false;
            }
            if (sum + t.durationMinutes <= profile.dailyStudyMinutes) {
              scheduledTitles.add(norm);
              sum += t.durationMinutes;
              return true;
            }
            return false;
          });

        return {
          dayLabel: day.dayLabel || `Day ${dIdx + 1}`,
          totalMinutes: sum,
          tasks: clampedTasks,
        };
      })
      .filter((day) => day.tasks.length > 0);

    res.json({
      strategySummary: parsed.strategySummary || 'Balanced recovery schedule generated.',
      overloadPreventedNote:
        parsed.overloadPreventedNote ||
        `All days capped strictly at ${profile.dailyStudyMinutes} minutes/day.`,
      generatedAt: new Date().toISOString(),
      days,
    });
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({
      error: formatted.message,
      code: formatted.code,
      isRateLimit: formatted.isRateLimit,
      retryAfterSeconds: formatted.retryAfterSeconds,
    });
  }
});

// 6. AI Career Mentor
app.post('/api/ai/mentor', async (req, res) => {
  try {
    const profile = validateProfile(req.body?.profile);
    const progressSummary = sanitizePromptText(req.body?.progressSummary, 6000);
    const message = sanitizePromptText(req.body?.message, 1500);

    if (!message) {
      res.status(400).json({ error: 'Please enter a message for your career mentor.' });
      return;
    }

    const rawHistory: unknown[] = Array.isArray(req.body?.history)
      ? req.body.history.slice(-12)
      : [];
    const historyContents = rawHistory
      .filter(
        (h: unknown): h is { role: 'user' | 'assistant'; content: string } =>
          !!h &&
          typeof h === 'object' &&
          ((h as { role?: string }).role === 'user' ||
            (h as { role?: string }).role === 'assistant') &&
          typeof (h as { content?: string }).content === 'string'
      )
      .map((h) => ({
        role: h.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: h.content.slice(0, 1500) }],
      }));

    const ai = getGeminiClient();

    const systemInstruction = `You are CareerPilot Mentor, a senior engineering career advisor and staff software/hardware mentor guiding an engineering student.

Live Student Context:
${buildProfilePromptBlock(profile)}

Current Progress Snapshot:
${progressSummary || 'Student just completed onboarding.'}

Guidelines:
- Ground every recommendation specifically in the student's branch (${profile.branch}), academic year (${profile.academicYear}), target role (${profile.targetRole}), daily study budget (${profile.dailyStudyMinutes} mins/day), and live roadmap, skill gap, task, and project progress above.
- Frame readiness scores, study hour estimates, and hiring benchmarks clearly as estimates rather than guaranteed outcomes.
- Format your advice using clean Markdown: use headings (## / ###), bullet or numbered lists, Markdown comparison/schedule tables when helpful, and fenced code blocks (\`\`\`lang) for code or command examples.
- Be direct, practical, structured, and encouraging without generic buzzwords.`;

    const rawText = await callGeminiWithQuotaOptimization(ai, {
      contents: [...historyContents, { role: 'user', parts: [{ text: message }] }],
      config: {
        systemInstruction,
      },
    });

    const reply = (rawText ?? '').trim();
    if (!reply) {
      throw new Error('The AI mentor returned an empty response. Please try asking again.');
    }

    res.json({ reply });
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({
      error: formatted.message,
      code: formatted.code,
      isRateLimit: formatted.isRateLimit,
      retryAfterSeconds: formatted.retryAfterSeconds,
    });
  }
});

app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`CareerPilot AI server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CareerPilot AI server:', err);
  process.exit(1);
});

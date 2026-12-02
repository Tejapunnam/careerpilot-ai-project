import {
  normalizeAdaptivePlan,
  normalizeDailyTasks,
  normalizeProjects,
  normalizeRoadmap,
  normalizeSkillGap,
} from './storage';
import type {
  AdaptivePlanResult,
  CareerRoadmap,
  DailyTask,
  MentorMessage,
  RecommendedProject,
  SkillGapReport,
  StudentProfile,
} from './types';

export class ApiRequestError extends Error {
  status: number;
  code: string;
  isRateLimit: boolean;
  retryAfterSeconds?: number;

  constructor(
    message: string,
    opts?: {
      status?: number;
      code?: string;
      isRateLimit?: boolean;
      retryAfterSeconds?: number;
    }
  ) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = opts?.status ?? 500;
    this.code = opts?.code ?? 'SERVER_ERROR';
    this.isRateLimit = Boolean(opts?.isRateLimit || this.status === 429);
    this.retryAfterSeconds = opts?.retryAfterSeconds;
  }
}

const IN_FLIGHT_CLIENT_REQUESTS = new Map<string, Promise<unknown>>();

async function postJson<T>(
  url: string,
  body: unknown,
  options?: { timeoutMs?: number; deduplicate?: boolean }
): Promise<T> {
  const timeoutMs = options?.timeoutMs ?? 50000;
  const deduplicate = options?.deduplicate ?? true;
  const dedupeKey = deduplicate ? `${url}:${JSON.stringify(body)}` : '';

  if (deduplicate && IN_FLIGHT_CLIENT_REQUESTS.has(dedupeKey)) {
    return (await IN_FLIGHT_CLIENT_REQUESTS.get(dedupeKey)) as T;
  }

  const execute = async (): Promise<T> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        isRateLimit?: boolean;
        retryAfterSeconds?: number;
      };

      if (!response.ok) {
        const message =
          typeof payload?.error === 'string' && payload.error.trim().length > 0
            ? payload.error
            : `Request failed with status ${response.status}`;
        throw new ApiRequestError(message, {
          status: response.status,
          code: typeof payload?.code === 'string' ? payload.code : 'SERVER_ERROR',
          isRateLimit: Boolean(payload?.isRateLimit || response.status === 429),
          retryAfterSeconds:
            typeof payload?.retryAfterSeconds === 'number' ? payload.retryAfterSeconds : undefined,
        });
      }
      return payload as T;
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new ApiRequestError('The AI request timed out. Please click Try Again.', {
          status: 504,
          code: 'TIMEOUT',
        });
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  };

  if (!deduplicate) {
    return execute();
  }

  const promise = execute().finally(() => {
    IN_FLIGHT_CLIENT_REQUESTS.delete(dedupeKey);
  });
  IN_FLIGHT_CLIENT_REQUESTS.set(dedupeKey, promise);
  return promise;
}

export async function generateCareerRoadmap(
  profile: StudentProfile,
  focusPreference?: string,
  forceRefresh = false
): Promise<CareerRoadmap> {
  const raw = await postJson<unknown>('/api/ai/roadmap', {
    profile,
    focusPreference,
    forceRefresh,
  });
  const validated = normalizeRoadmap(raw);
  if (!validated || validated.weeks.length === 0) {
    throw new ApiRequestError(
      'Received an incomplete roadmap from Gemini AI. Please click Try Again to regenerate.'
    );
  }
  return { ...validated, source: 'live' };
}

export async function analyzeSkillGaps(
  profile: StudentProfile,
  forceRefresh = false
): Promise<SkillGapReport> {
  const raw = await postJson<unknown>('/api/ai/skill-gap', { profile, forceRefresh });
  const validated = normalizeSkillGap(raw);
  if (!validated || validated.skills.length === 0) {
    throw new ApiRequestError(
      'Received an incomplete skill gap report from Gemini AI. Please click Try Again.'
    );
  }
  return { ...validated, source: 'live' };
}

export async function generateDailyPlan(params: {
  profile: StudentProfile;
  currentWeekTitle?: string;
  currentWeekTopics?: string[];
  missingSkills?: string[];
  forceRefresh?: boolean;
}): Promise<DailyTask[]> {
  const data = await postJson<{ tasks?: unknown }>('/api/ai/daily-plan', params);
  const validated = normalizeDailyTasks(data?.tasks);
  if (validated.length === 0) {
    throw new ApiRequestError('Daily plan response did not include any tasks. Please try again.');
  }
  return validated.map((t) => ({ ...t, source: 'live' }));
}

export async function generateProjectRecommendations(
  profile: StudentProfile,
  missingSkills?: string[],
  forceRefresh = false
): Promise<RecommendedProject[]> {
  const data = await postJson<{ projects?: unknown }>('/api/ai/projects', {
    profile,
    missingSkills,
    forceRefresh,
  });
  const validated = normalizeProjects(data?.projects);
  if (validated.length === 0) {
    throw new ApiRequestError('Project recommendations response was empty. Please try again.');
  }
  return validated.map((p) => ({ ...p, source: 'live' }));
}

export async function adaptStudyPlan(params: {
  profile: StudentProfile;
  missedTasks: { title: string; durationMinutes: number; category: string }[];
  pendingTasks: { title: string; durationMinutes: number; category: string }[];
  completedTasks?: { title: string; durationMinutes: number }[];
  reason: string;
  recoveryDays: number;
}): Promise<AdaptivePlanResult> {
  const raw = await postJson<unknown>('/api/ai/adapt-plan', params, { deduplicate: false });
  const validated = normalizeAdaptivePlan(raw);
  if (!validated || validated.days.length === 0) {
    throw new ApiRequestError('Adaptive schedule response was incomplete. Please try again.');
  }
  return { ...validated, source: 'live' };
}

export async function sendMentorMessage(params: {
  profile: StudentProfile;
  progressSummary: string;
  history: Pick<MentorMessage, 'role' | 'content'>[];
  message: string;
}): Promise<string> {
  const data = await postJson<{ reply?: string }>('/api/ai/mentor', params, { deduplicate: false });
  if (!data || typeof data.reply !== 'string' || !data.reply.trim()) {
    throw new ApiRequestError('AI Career Mentor returned an empty response. Please try again.');
  }
  return data.reply;
}

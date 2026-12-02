import type {
  AdaptivePlanResult,
  CareerPilotState,
  CareerRoadmap,
  DailyTask,
  MentorMessage,
  RecommendedProject,
  RoadmapWeek,
  SkillGapReport,
  StudentProfile,
} from './types';

const STORAGE_KEY = 'careerpilot_ai_state_v1';

export const DEFAULT_STATE: CareerPilotState = {
  isDemoMode: false,
  profile: null,
  roadmap: null,
  skillGap: null,
  dailyTasks: [],
  projects: [],
  adaptivePlan: null,
  mentorMessages: [],
};

function sanitizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

export function normalizeProfile(raw: unknown): StudentProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<StudentProfile>;
  if (typeof p.targetRole !== 'string' && typeof p.branch !== 'string') return null;
  return {
    name: typeof p.name === 'string' && p.name.trim() ? p.name : 'Engineering Student',
    branch: typeof p.branch === 'string' && p.branch.trim() ? p.branch : 'Computer Science & Engineering (CSE)',
    academicYear: p.academicYear || '3rd Year',
    existingSkills: sanitizeStringArray(p.existingSkills),
    targetRole: typeof p.targetRole === 'string' && p.targetRole.trim() ? p.targetRole : 'Software Engineer',
    dailyStudyMinutes:
      typeof p.dailyStudyMinutes === 'number' && Number.isFinite(p.dailyStudyMinutes)
        ? p.dailyStudyMinutes
        : 90,
    experienceLevel: p.experienceLevel || 'Foundational (Academic Only)',
    updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : new Date().toISOString(),
  };
}

export function normalizeRoadmap(raw: unknown): CareerRoadmap | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.weeks) || r.weeks.length === 0) return null;

  const weeks: RoadmapWeek[] = (r.weeks as unknown[])
    .filter((w): w is Partial<RoadmapWeek> => !!w && typeof w === 'object')
    .map((w, idx) => ({
      weekNumber:
        typeof w.weekNumber === 'number' && Number.isFinite(w.weekNumber)
          ? w.weekNumber
          : idx + 1,
      title: typeof w.title === 'string' && w.title.trim() ? w.title : `Week ${idx + 1}`,
      focusSummary: typeof w.focusSummary === 'string' ? w.focusSummary : '',
      estimatedHours:
        typeof w.estimatedHours === 'number' && Number.isFinite(w.estimatedHours)
          ? w.estimatedHours
          : 6,
      topics: sanitizeStringArray(w.topics),
      learningObjectives: sanitizeStringArray(w.learningObjectives),
      practicalExercises: sanitizeStringArray(w.practicalExercises),
      completed: Boolean(w.completed),
    }));

  if (weeks.length === 0) return null;

  return {
    targetRole: typeof r.targetRole === 'string' ? r.targetRole : '',
    summary: typeof r.summary === 'string' ? r.summary : '',
    totalWeeks: weeks.length,
    generatedAt: typeof r.generatedAt === 'string' ? r.generatedAt : new Date().toISOString(),
    weeks,
    source: r.source === 'demo' || r.source === 'live' ? r.source : undefined,
  };
}

export function normalizeSkillGap(raw: unknown): SkillGapReport | null {
  if (!raw || typeof raw !== 'object') return null;
  const g = raw as Partial<SkillGapReport>;
  if (!Array.isArray(g.skills)) return null;

  const skills = g.skills
    .filter((s) => !!s && typeof s === 'object' && typeof s.name === 'string')
    .map((s) => ({
      name: s.name,
      category: typeof s.category === 'string' ? s.category : 'Technical',
      priority:
        s.priority === 'critical' || s.priority === 'important' || s.priority === 'nice-to-have'
          ? s.priority
          : ('important' as const),
      status:
        s.status === 'acquired' || s.status === 'partial' || s.status === 'missing'
          ? s.status
          : ('missing' as const),
      reason: typeof s.reason === 'string' ? s.reason : '',
      recommendedAction: typeof s.recommendedAction === 'string' ? s.recommendedAction : '',
      estimatedHours:
        typeof s.estimatedHours === 'number' && Number.isFinite(s.estimatedHours)
          ? s.estimatedHours
          : 10,
    }));

  return {
    targetRole: typeof g.targetRole === 'string' ? g.targetRole : '',
    roleOverview: typeof g.roleOverview === 'string' ? g.roleOverview : '',
    generatedAt: typeof g.generatedAt === 'string' ? g.generatedAt : new Date().toISOString(),
    skills,
    priorityOrder: sanitizeStringArray(g.priorityOrder),
    source: g.source === 'demo' || g.source === 'live' ? g.source : undefined,
  };
}

export function normalizeDailyTasks(raw: unknown): DailyTask[] {
  if (!Array.isArray(raw)) return [];
  return (raw as unknown[])
    .filter((t): t is Partial<DailyTask> => !!t && typeof t === 'object' && typeof (t as Partial<DailyTask>).title === 'string')
    .map((t, idx) => ({
      id: typeof t.id === 'string' ? t.id : `task-${idx}`,
      title: t.title || 'Study Task',
      description: typeof t.description === 'string' ? t.description : '',
      durationMinutes:
        typeof t.durationMinutes === 'number' && Number.isFinite(t.durationMinutes)
          ? t.durationMinutes
          : 30,
      category:
        t.category === 'concept' ||
        t.category === 'practice' ||
        t.category === 'project' ||
        t.category === 'revision'
          ? t.category
          : 'concept',
      deliverable: typeof t.deliverable === 'string' ? t.deliverable : '',
      completed: Boolean(t.completed),
      missed: Boolean(t.missed),
      scheduledDay: typeof t.scheduledDay === 'string' ? t.scheduledDay : '',
      source: t.source === 'demo' || t.source === 'live' ? t.source : undefined,
    }));
}

export function normalizeProjects(raw: unknown): RecommendedProject[] {
  if (!Array.isArray(raw)) return [];
  return (raw as unknown[])
    .filter(
      (p): p is Partial<RecommendedProject> =>
        !!p && typeof p === 'object' && typeof (p as Partial<RecommendedProject>).title === 'string'
    )
    .map((p, idx) => ({
      id: typeof p.id === 'string' ? p.id : `proj-${idx}`,
      title: p.title || 'Engineering Project',
      tier:
        p.tier === 'beginner' || p.tier === 'intermediate' || p.tier === 'advanced'
          ? p.tier
          : 'beginner',
      description: typeof p.description === 'string' ? p.description : '',
      placementValue: typeof p.placementValue === 'string' ? p.placementValue : '',
      technologies: sanitizeStringArray(p.technologies),
      estimatedHours:
        typeof p.estimatedHours === 'number' && Number.isFinite(p.estimatedHours)
          ? p.estimatedHours
          : 15,
      milestones: Array.isArray(p.milestones)
        ? p.milestones
            .filter((m) => !!m && typeof m === 'object' && typeof m.title === 'string')
            .map((m, mIdx) => ({
              id: typeof m.id === 'string' ? m.id : `pm-${idx}-${mIdx}`,
              title: m.title,
              completed: Boolean(m.completed),
            }))
        : [],
      source: p.source === 'demo' || p.source === 'live' ? p.source : undefined,
    }));
}

export function normalizeAdaptivePlan(raw: unknown): AdaptivePlanResult | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Partial<AdaptivePlanResult>;
  if (!Array.isArray(a.days)) return null;
  return {
    strategySummary: typeof a.strategySummary === 'string' ? a.strategySummary : '',
    overloadPreventedNote:
      typeof a.overloadPreventedNote === 'string' ? a.overloadPreventedNote : '',
    generatedAt: typeof a.generatedAt === 'string' ? a.generatedAt : new Date().toISOString(),
    source: a.source === 'demo' || a.source === 'live' ? a.source : undefined,
    days: a.days
      .filter((d) => !!d && typeof d === 'object')
      .map((d, idx) => ({
        dayLabel: typeof d.dayLabel === 'string' ? d.dayLabel : `Day ${idx + 1}`,
        totalMinutes:
          typeof d.totalMinutes === 'number' && Number.isFinite(d.totalMinutes)
            ? d.totalMinutes
            : 0,
        tasks: Array.isArray(d.tasks)
          ? d.tasks
              .filter((t) => !!t && typeof t === 'object' && typeof t.title === 'string')
              .map((t) => ({
                title: t.title,
                description: typeof t.description === 'string' ? t.description : '',
                durationMinutes:
                  typeof t.durationMinutes === 'number' && Number.isFinite(t.durationMinutes)
                    ? t.durationMinutes
                    : 30,
                category:
                  t.category === 'concept' ||
                  t.category === 'practice' ||
                  t.category === 'project' ||
                  t.category === 'revision'
                    ? t.category
                    : 'revision',
                deliverable: typeof t.deliverable === 'string' ? t.deliverable : '',
              }))
          : [],
      })),
  };
}

function normalizeMentorMessages(raw: unknown): MentorMessage[] {
  if (!Array.isArray(raw)) return [];
  return (raw as unknown[])
    .filter(
      (m): m is Partial<MentorMessage> =>
        !!m &&
        typeof m === 'object' &&
        ((m as Partial<MentorMessage>).role === 'user' ||
          (m as Partial<MentorMessage>).role === 'assistant') &&
        typeof (m as Partial<MentorMessage>).content === 'string'
    )
    .map((m, idx) => ({
      id: typeof m.id === 'string' ? m.id : `msg-${idx}`,
      role: m.role as 'user' | 'assistant',
      content: m.content || '',
      timestamp: typeof m.timestamp === 'string' ? m.timestamp : new Date().toISOString(),
      source: m.source === 'demo' || m.source === 'live' ? m.source : undefined,
    }));
}

export function loadState(): CareerPilotState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<CareerPilotState>;
    return {
      profile: normalizeProfile(parsed.profile),
      roadmap: normalizeRoadmap(parsed.roadmap),
      skillGap: normalizeSkillGap(parsed.skillGap),
      dailyTasks: normalizeDailyTasks(parsed.dailyTasks),
      projects: normalizeProjects(parsed.projects),
      adaptivePlan: normalizeAdaptivePlan(
        parsed.adaptivePlan
          ? {
              ...parsed.adaptivePlan,
            }
          : null
      ),
      mentorMessages: normalizeMentorMessages(parsed.mentorMessages),
      isDemoMode: Boolean(parsed.isDemoMode),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveState(state: CareerPilotState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors gracefully
  }
}

export interface ReadinessBreakdown {
  overallPercent: number;
  roadmapPercent: number;
  skillsPercent: number;
  tasksPercent: number;
  projectsPercent: number;
  completedWeeks: number;
  totalWeeks: number;
  acquiredSkillsCount: number;
  totalRequiredSkills: number;
  completedTasksCount: number;
  totalTasksCount: number;
  completedProjectMilestones: number;
  totalProjectMilestones: number;
}

export function computeReadiness(state: CareerPilotState): ReadinessBreakdown {
  const weeks = Array.isArray(state.roadmap?.weeks) ? state.roadmap.weeks : [];
  const totalWeeks = weeks.length;
  const completedWeeks = weeks.filter((w) => w.completed).length;
  const roadmapPercent = totalWeeks > 0 ? Math.round((completedWeeks / totalWeeks) * 100) : 0;

  const reqSkills = Array.isArray(state.skillGap?.skills) ? state.skillGap.skills : [];
  const totalRequiredSkills = reqSkills.length;
  const acquiredWeight = reqSkills.reduce((acc, s) => {
    if (s.status === 'acquired') return acc + 1;
    if (s.status === 'partial') return acc + 0.5;
    return acc;
  }, 0);
  const acquiredSkillsCount = reqSkills.filter((s) => s.status === 'acquired').length;
  const skillsPercent =
    totalRequiredSkills > 0 ? Math.round((acquiredWeight / totalRequiredSkills) * 100) : 0;

  const tasks = Array.isArray(state.dailyTasks) ? state.dailyTasks : [];
  const totalTasksCount = tasks.length;
  const completedTasksCount = tasks.filter((t) => t.completed).length;
  const tasksPercent =
    totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0;

  const projects = Array.isArray(state.projects) ? state.projects : [];
  const allMilestones = projects.flatMap((p) => (Array.isArray(p.milestones) ? p.milestones : []));
  const totalProjectMilestones = allMilestones.length;
  const completedProjectMilestones = allMilestones.filter((m) => m.completed).length;
  const projectsPercent =
    totalProjectMilestones > 0
      ? Math.round((completedProjectMilestones / totalProjectMilestones) * 100)
      : 0;

  // Weighted composite strictly derived from active modules
  const weights: { score: number; weight: number }[] = [];
  if (totalWeeks > 0) weights.push({ score: roadmapPercent, weight: 0.35 });
  if (totalRequiredSkills > 0) weights.push({ score: skillsPercent, weight: 0.3 });
  if (totalTasksCount > 0) weights.push({ score: tasksPercent, weight: 0.15 });
  if (totalProjectMilestones > 0) weights.push({ score: projectsPercent, weight: 0.2 });

  const clampPct = (val: number) => Math.max(0, Math.min(100, Math.round(val)));

  const totalActiveWeight = weights.reduce((sum, item) => sum + item.weight, 0);
  const overallPercent =
    totalActiveWeight > 0
      ? clampPct(
          weights.reduce((sum, item) => sum + item.score * item.weight, 0) / totalActiveWeight
        )
      : 0;

  return {
    overallPercent,
    roadmapPercent: clampPct(roadmapPercent),
    skillsPercent: clampPct(skillsPercent),
    tasksPercent: clampPct(tasksPercent),
    projectsPercent: clampPct(projectsPercent),
    completedWeeks,
    totalWeeks,
    acquiredSkillsCount,
    totalRequiredSkills,
    completedTasksCount,
    totalTasksCount,
    completedProjectMilestones,
    totalProjectMilestones,
  };
}

export function buildProgressSummary(
  profile: StudentProfile,
  state: CareerPilotState
): string {
  const r = computeReadiness(state);
  const weeks = Array.isArray(state.roadmap?.weeks) ? state.roadmap.weeks : [];
  const reqSkills = Array.isArray(state.skillGap?.skills) ? state.skillGap.skills : [];
  const tasks = Array.isArray(state.dailyTasks) ? state.dailyTasks : [];
  const projects = Array.isArray(state.projects) ? state.projects : [];
  const existingSkills = Array.isArray(profile.existingSkills) ? profile.existingSkills : [];

  const roadmapLines =
    weeks.length > 0
      ? weeks
          .map((w) => {
            const topics = Array.isArray(w.topics) ? w.topics.slice(0, 4).join(', ') : '';
            return `  - [${w.completed ? 'Done' : 'Pending'}] Week ${w.weekNumber}: ${w.title} (~${w.estimatedHours}h)${topics ? ` | Topics: ${topics}` : ''}`;
          })
          .join('\n')
      : '  - No roadmap generated yet.';

  const acquiredSkills = reqSkills.filter((s) => s.status === 'acquired').map((s) => s.name);
  const partialSkills = reqSkills
    .filter((s) => s.status === 'partial')
    .map((s) => `${s.name} (${s.priority})`);
  const missingSkills = reqSkills
    .filter((s) => s.status === 'missing')
    .map((s) => `${s.name} (${s.priority})`);

  const completedTasks = tasks.filter((t) => t.completed);
  const missedTasks = tasks.filter((t) => t.missed && !t.completed);
  const pendingTasks = tasks.filter((t) => !t.completed && !t.missed);
  const plannedMinutes = tasks.reduce((sum, t) => sum + (Number(t.durationMinutes) || 0), 0);

  const projectLines =
    projects.length > 0
      ? projects
          .map((p) => {
            const ms = Array.isArray(p.milestones) ? p.milestones : [];
            const doneMs = ms.filter((m) => m.completed).length;
            const msSummary = ms
              .map((m) => `${m.completed ? '[x]' : '[ ]'} ${m.title}`)
              .join('; ');
            return `  - [${p.tier}] ${p.title} (${doneMs}/${ms.length} milestones, Tech: ${(p.technologies ?? []).join(', ')}) -> ${msSummary}`;
          })
          .join('\n')
      : '  - No projects generated yet.';

  const adaptiveLine = state.adaptivePlan
    ? `Adaptive Recovery Plan: ${state.adaptivePlan.strategySummary} (${(state.adaptivePlan.days ?? []).length} recovery days planned)`
    : 'Adaptive Recovery Plan: None active.';

  return [
    `Student: ${profile.name || 'Engineering Student'}, ${profile.academicYear} in ${profile.branch}`,
    `Target Role: ${profile.targetRole}`,
    `Experience Level: ${profile.experienceLevel}`,
    `Daily Study Budget: ${profile.dailyStudyMinutes} minutes/day`,
    `Existing Skills: ${existingSkills.join(', ') || 'None listed yet'}`,
    `Estimated Overall Readiness: ${r.overallPercent}% (Roadmap ${r.roadmapPercent}%, Skills ${r.skillsPercent}%, Tasks ${r.tasksPercent}%, Projects ${r.projectsPercent}%)`,
    '',
    `Roadmap Milestones (${r.completedWeeks}/${r.totalWeeks} completed):`,
    roadmapLines,
    '',
    `Skill Gap Audit (${r.acquiredSkillsCount}/${r.totalRequiredSkills} acquired):`,
    `  - Acquired: ${acquiredSkills.join(', ') || 'None yet'}`,
    `  - Needs Depth (Partial): ${partialSkills.join(', ') || 'None'}`,
    `  - Missing: ${missingSkills.join(', ') || (reqSkills.length === 0 ? 'Not analyzed yet' : 'None')}`,
    '',
    `Daily Study Planner (${r.completedTasksCount}/${r.totalTasksCount} tasks completed, ${plannedMinutes}m scheduled vs ${profile.dailyStudyMinutes}m budget):`,
    `  - Completed: ${completedTasks.map((t) => `${t.title} (${t.durationMinutes}m)`).join(', ') || 'None'}`,
    `  - Pending: ${pendingTasks.map((t) => `${t.title} (${t.durationMinutes}m)`).join(', ') || 'None'}`,
    `  - Missed: ${missedTasks.map((t) => `${t.title} (${t.durationMinutes}m)`).join(', ') || 'None'}`,
    '',
    `Project Hub (${r.completedProjectMilestones}/${r.totalProjectMilestones} milestones completed across ${projects.length} projects):`,
    projectLines,
    '',
    adaptiveLine,
  ].join('\n');
}

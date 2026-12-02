import { useEffect, useState } from 'react';
import { FlaskConical, Menu, UserCog } from 'lucide-react';
import { motion } from 'motion/react';
import {
  adaptStudyPlan,
  analyzeSkillGaps,
  ApiRequestError,
  generateCareerRoadmap,
  generateDailyPlan,
  generateProjectRecommendations,
  sendMentorMessage,
} from './api';
import { createDemoState } from './demoData';
import {
  buildProgressSummary,
  clearState,
  DEFAULT_STATE,
  loadState,
  saveState,
} from './storage';
import type {
  AppSection,
  CareerPilotState,
  DailyTask,
  RoadmapWeek,
  SkillStatus,
  StudentProfile,
} from './types';
import { LandingPage } from './components/LandingPage';
import { Sidebar } from './components/Sidebar';
import { OnboardingView, type ProfileSaveMode } from './components/OnboardingView';
import { DashboardView } from './components/DashboardView';
import { RoadmapView } from './components/RoadmapView';
import { SkillGapView } from './components/SkillGapView';
import { PlannerView } from './components/PlannerView';
import { ProjectsView } from './components/ProjectsView';
import { AdaptivePlannerView } from './components/AdaptivePlannerView';
import { MentorView } from './components/MentorView';
import { ErrorBanner } from './components/ErrorBanner';
import { ErrorBoundary } from './components/ErrorBoundary';

interface ModuleError {
  message: string;
  isRateLimit: boolean;
}

function toModuleError(err: unknown, fallback: string): ModuleError {
  const message = err instanceof Error && err.message.trim() ? err.message : fallback;
  const isRateLimit =
    err instanceof ApiRequestError
      ? err.isRateLimit
      : /rate limit|quota|429/i.test(message);
  return { message, isRateLimit };
}

const SECTION_TITLES: Record<AppSection, string> = {
  landing: 'Overview',
  onboarding: 'Student Onboarding',
  dashboard: 'Dashboard',
  roadmap: 'AI Career Roadmap',
  'skill-gap': 'Skill Gap Analyzer',
  planner: 'Daily Study Planner',
  projects: 'Project Recommendation Hub',
  adaptive: 'Adaptive Career Planner',
  mentor: 'AI Career Mentor',
};

export default function App() {
  const [state, setState] = useState<CareerPilotState>(() => loadState());
  const [section, setSection] = useState<AppSection>(() =>
    loadState().profile ? 'dashboard' : 'landing'
  );
  const [presetRole, setPresetRole] = useState<string | undefined>(undefined);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Per-module async states
  const [bootstrapping, setBootstrapping] = useState(false);
  const [bootstrapError, setBootstrapError] = useState<ModuleError | null>(null);

  const [roadmapLoading, setRoadmapLoading] = useState(false);
  const [roadmapError, setRoadmapError] = useState<ModuleError | null>(null);

  const [skillGapLoading, setSkillGapLoading] = useState(false);
  const [skillGapError, setSkillGapError] = useState<ModuleError | null>(null);

  const [plannerLoading, setPlannerLoading] = useState(false);
  const [plannerError, setPlannerError] = useState<ModuleError | null>(null);

  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectsError, setProjectsError] = useState<ModuleError | null>(null);

  const [adaptiveLoading, setAdaptiveLoading] = useState(false);
  const [adaptiveError, setAdaptiveError] = useState<ModuleError | null>(null);

  const [mentorLoading, setMentorLoading] = useState(false);
  const [mentorError, setMentorError] = useState<ModuleError | null>(null);
  const [lastMentorPrompt, setLastMentorPrompt] = useState<string | null>(null);

  const isAnyAiBusy =
    bootstrapping ||
    roadmapLoading ||
    skillGapLoading ||
    plannerLoading ||
    projectsLoading ||
    adaptiveLoading ||
    mentorLoading;

  useEffect(() => {
    saveState(state);
  }, [state]);

  const clearAllErrors = () => {
    setBootstrapError(null);
    setRoadmapError(null);
    setSkillGapError(null);
    setPlannerError(null);
    setProjectsError(null);
    setAdaptiveError(null);
    setMentorError(null);
  };

  const handleStartOnboarding = (role?: string) => {
    setPresetRole(role);
    setSection('onboarding');
  };

  const handleActivateDemoMode = () => {
    clearAllErrors();
    setLastMentorPrompt(null);
    setPresetRole(undefined);
    setState(createDemoState());
    setSection('dashboard');
  };

  const handleExitDemoToCleanProfile = () => {
    clearAllErrors();
    setLastMentorPrompt(null);
    clearState();
    setState(DEFAULT_STATE);
    setSection('onboarding');
  };

  const handleSaveProfile = async (profile: StudentProfile, mode: ProfileSaveMode) => {
    const transitioningFromDemo = Boolean(state.isDemoMode);

    // Never wipe a real student's existing plans when editing their profile.
    // Only filter out demo-labeled sample artifacts if transitioning away from Demo Mode.
    setState((prev) => ({
      ...prev,
      isDemoMode: false,
      profile,
      roadmap:
        transitioningFromDemo && prev.roadmap?.source === 'demo' ? null : prev.roadmap,
      skillGap:
        transitioningFromDemo && prev.skillGap?.source === 'demo' ? null : prev.skillGap,
      projects: transitioningFromDemo
        ? (prev.projects ?? []).filter((p) => p.source !== 'demo')
        : prev.projects,
      dailyTasks: transitioningFromDemo
        ? (prev.dailyTasks ?? []).filter((t) => t.source !== 'demo')
        : prev.dailyTasks,
      adaptivePlan:
        transitioningFromDemo && prev.adaptivePlan?.source === 'demo'
          ? null
          : prev.adaptivePlan,
      mentorMessages: transitioningFromDemo
        ? (prev.mentorMessages ?? []).filter((m) => m.source !== 'demo')
        : prev.mentorMessages,
    }));

    setPresetRole(undefined);
    setSection('dashboard');

    if (mode === 'regenerate-roadmap') {
      setRoadmapLoading(true);
      setRoadmapError(null);
      setBootstrapError(null);
      try {
        const roadmap = await generateCareerRoadmap(profile, undefined, Boolean(state.roadmap));
        setState((prev) => ({ ...prev, roadmap }));
      } catch (err) {
        const formatted = toModuleError(err, 'Roadmap generation failed.');
        setRoadmapError(formatted);
        setBootstrapError(formatted);
      } finally {
        setRoadmapLoading(false);
      }
    }
  };

  // Sequential quota-safe bootstrapper: generates ONLY missing modules one at a time
  // and stops immediately if a rate limit is hit instead of hammering quota in parallel.
  const handleQuickGenerateAll = async () => {
    if (!state.profile || isAnyAiBusy) return;
    const activeProfile = state.profile;
    setBootstrapping(true);
    setBootstrapError(null);

    let workingRoadmap = state.roadmap;
    let workingSkillGap = state.skillGap;
    const errors: ModuleError[] = [];

    const pauseBrief = () => new Promise((resolve) => setTimeout(resolve, 400));

    try {
      if (!workingRoadmap) {
        try {
          const generated = await generateCareerRoadmap(activeProfile);
          workingRoadmap = generated;
          setState((prev) => ({ ...prev, roadmap: generated }));
        } catch (err) {
          const formatted = toModuleError(err, 'Roadmap generation failed.');
          errors.push(formatted);
          if (formatted.isRateLimit) {
            setBootstrapError(formatted);
            return;
          }
        }
        await pauseBrief();
      }

      if (!workingSkillGap) {
        try {
          const generated = await analyzeSkillGaps(activeProfile);
          workingSkillGap = generated;
          setState((prev) => ({ ...prev, skillGap: generated }));
        } catch (err) {
          const formatted = toModuleError(err, 'Skill gap analysis failed.');
          errors.push(formatted);
          if (formatted.isRateLimit) {
            setBootstrapError(formatted);
            return;
          }
        }
        await pauseBrief();
      }

      const missingSkills = (
        Array.isArray(workingSkillGap?.skills) ? workingSkillGap.skills : []
      )
        .filter((s) => s.status !== 'acquired')
        .map((s) => s.name);

      if ((state.projects ?? []).length === 0) {
        try {
          const generated = await generateProjectRecommendations(activeProfile, missingSkills);
          setState((prev) => ({ ...prev, projects: generated }));
        } catch (err) {
          const formatted = toModuleError(err, 'Project recommendations failed.');
          errors.push(formatted);
          if (formatted.isRateLimit) {
            setBootstrapError(formatted);
            return;
          }
        }
        await pauseBrief();
      }

      if ((state.dailyTasks ?? []).length === 0) {
        const firstWeek = Array.isArray(workingRoadmap?.weeks)
          ? workingRoadmap.weeks[0]
          : undefined;
        try {
          const generated = await generateDailyPlan({
            profile: activeProfile,
            currentWeekTitle: firstWeek?.title,
            currentWeekTopics: firstWeek?.topics,
            missingSkills,
          });
          setState((prev) => ({ ...prev, dailyTasks: generated }));
        } catch (err) {
          const formatted = toModuleError(err, 'Daily tasks could not be generated.');
          errors.push(formatted);
        }
      }

      if (errors.length > 0) {
        setBootstrapError(errors[0]);
      }
    } finally {
      setBootstrapping(false);
    }
  };

  const handleResetAll = () => {
    clearAllErrors();
    setLastMentorPrompt(null);
    clearState();
    setState(DEFAULT_STATE);
    setSection(state.isDemoMode ? 'onboarding' : 'landing');
  };

  const handleGenerateRoadmap = async (focusPreference?: string, forceRefresh = false) => {
    if (!state.profile || isAnyAiBusy) return;
    setRoadmapLoading(true);
    setRoadmapError(null);
    try {
      const roadmap = await generateCareerRoadmap(
        state.profile,
        focusPreference,
        forceRefresh
      );
      setState((prev) => ({ ...prev, roadmap }));
    } catch (err) {
      setRoadmapError(toModuleError(err, 'Failed to generate roadmap.'));
    } finally {
      setRoadmapLoading(false);
    }
  };

  const handleToggleWeekComplete = (weekNumber: number) => {
    setState((prev) => {
      if (!prev.roadmap || !Array.isArray(prev.roadmap.weeks)) return prev;
      return {
        ...prev,
        roadmap: {
          ...prev.roadmap,
          weeks: prev.roadmap.weeks.map((w) =>
            w.weekNumber === weekNumber ? { ...w, completed: !w.completed } : w
          ),
        },
      };
    });
  };

  const handleAnalyzeSkillGap = async (forceRefresh = false) => {
    if (!state.profile || isAnyAiBusy) return;
    setSkillGapLoading(true);
    setSkillGapError(null);
    try {
      const skillGap = await analyzeSkillGaps(state.profile, forceRefresh);
      setState((prev) => ({ ...prev, skillGap }));
    } catch (err) {
      setSkillGapError(toModuleError(err, 'Failed to analyze skill gaps.'));
    } finally {
      setSkillGapLoading(false);
    }
  };

  const handleUpdateSkillStatus = (skillName: string, newStatus: SkillStatus) => {
    setState((prev) => {
      if (!prev.skillGap || !Array.isArray(prev.skillGap.skills) || !prev.profile) return prev;
      const updatedSkills = prev.skillGap.skills.map((s) =>
        s.name === skillName ? { ...s, status: newStatus } : s
      );

      let updatedProfileSkills = Array.isArray(prev.profile.existingSkills)
        ? prev.profile.existingSkills
        : [];
      if (
        newStatus === 'acquired' &&
        !updatedProfileSkills.some((s) => s.toLowerCase() === skillName.toLowerCase())
      ) {
        updatedProfileSkills = [...updatedProfileSkills, skillName];
      }

      return {
        ...prev,
        profile: { ...prev.profile, existingSkills: updatedProfileSkills },
        skillGap: { ...prev.skillGap, skills: updatedSkills },
      };
    });
  };

  const handleGenerateDailyPlan = async (
    weekOverride?: RoadmapWeek,
    forceRefresh = false
  ) => {
    if (!state.profile || isAnyAiBusy) return;
    setPlannerLoading(true);
    setPlannerError(null);
    try {
      const weeks = Array.isArray(state.roadmap?.weeks) ? state.roadmap.weeks : [];
      const activeWeek = weekOverride ?? weeks.find((w) => !w.completed);
      const reqSkills = Array.isArray(state.skillGap?.skills) ? state.skillGap.skills : [];
      const missingSkills = reqSkills
        .filter((s) => s.status !== 'acquired')
        .map((s) => s.name);
      const tasks = await generateDailyPlan({
        profile: state.profile,
        currentWeekTitle: activeWeek?.title,
        currentWeekTopics: Array.isArray(activeWeek?.topics) ? activeWeek.topics : [],
        missingSkills,
        forceRefresh,
      });
      setState((prev) => ({ ...prev, dailyTasks: tasks }));
    } catch (err) {
      setPlannerError(toModuleError(err, 'Failed to generate daily plan.'));
    } finally {
      setPlannerLoading(false);
    }
  };

  const handlePlanFromWeek = (week: RoadmapWeek) => {
    setSection('planner');
    void handleGenerateDailyPlan(week, false);
  };

  const handleToggleTask = (taskId: string) => {
    setState((prev) => ({
      ...prev,
      dailyTasks: prev.dailyTasks.map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed, missed: false } : t
      ),
    }));
  };

  const handleMarkMissed = (taskId: string) => {
    setState((prev) => ({
      ...prev,
      dailyTasks: prev.dailyTasks.map((t) =>
        t.id === taskId ? { ...t, missed: !t.missed } : t
      ),
    }));
  };

  const handleDeleteTask = (taskId: string) => {
    setState((prev) => ({
      ...prev,
      dailyTasks: prev.dailyTasks.filter((t) => t.id !== taskId),
    }));
  };

  const handleAddCustomTask = (
    task: Omit<DailyTask, 'id' | 'completed' | 'missed' | 'scheduledDay'>
  ) => {
    const newTask: DailyTask = {
      ...task,
      id: `custom-${Date.now()}`,
      completed: false,
      missed: false,
      scheduledDay: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({ ...prev, dailyTasks: [newTask, ...prev.dailyTasks] }));
  };

  const handleGenerateProjects = async (forceRefresh = false) => {
    if (!state.profile || isAnyAiBusy) return;
    setProjectsLoading(true);
    setProjectsError(null);
    try {
      const reqSkills = Array.isArray(state.skillGap?.skills) ? state.skillGap.skills : [];
      const missingSkills = reqSkills
        .filter((s) => s.status !== 'acquired')
        .map((s) => s.name);
      const projects = await generateProjectRecommendations(
        state.profile,
        missingSkills,
        forceRefresh
      );
      setState((prev) => ({ ...prev, projects }));
    } catch (err) {
      setProjectsError(toModuleError(err, 'Failed to generate project recommendations.'));
    } finally {
      setProjectsLoading(false);
    }
  };

  const handleToggleProjectMilestone = (projectId: string, milestoneId: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              milestones: (Array.isArray(p.milestones) ? p.milestones : []).map((m) =>
                m.id === milestoneId ? { ...m, completed: !m.completed } : m
              ),
            }
          : p
      ),
    }));
  };

  const handleAdaptPlan = async (params: {
    missedTasks: { title: string; durationMinutes: number; category: string }[];
    pendingTasks: { title: string; durationMinutes: number; category: string }[];
    completedTasks?: { title: string; durationMinutes: number }[];
    reason: string;
    recoveryDays: number;
  }) => {
    if (!state.profile || isAnyAiBusy) return;
    setAdaptiveLoading(true);
    setAdaptiveError(null);
    try {
      const result = await adaptStudyPlan({
        profile: state.profile,
        ...params,
      });
      setState((prev) => ({ ...prev, adaptivePlan: result }));
    } catch (err) {
      setAdaptiveError(toModuleError(err, 'Failed to reorganize study plan.'));
    } finally {
      setAdaptiveLoading(false);
    }
  };

  const handleApplyAdaptedDay = (dayIndex: number) => {
    setAdaptiveError(null);
    const days = Array.isArray(state.adaptivePlan?.days) ? state.adaptivePlan.days : [];
    const day = days[dayIndex];
    if (!day || !Array.isArray(day.tasks) || !state.profile) return;

    const todayStr = new Date().toISOString().slice(0, 10);
    const existingTasks = Array.isArray(state.dailyTasks) ? state.dailyTasks : [];
    const completedTasks = existingTasks.filter((t) => t.completed);
    const completedMinutes = completedTasks.reduce(
      (sum, t) => sum + (Number(t.durationMinutes) || 0),
      0
    );
    const remainingBudget = Math.max(0, state.profile.dailyStudyMinutes - completedMinutes);

    const seenTitles = new Set<string>(
      completedTasks.map((t) => t.title.trim().toLowerCase().replace(/\s+/g, ' '))
    );

    let addedMinutes = 0;
    const adaptedTasks: DailyTask[] = [];
    for (let idx = 0; idx < day.tasks.length; idx++) {
      const t = day.tasks[idx];
      const normTitle = (t.title || '').trim().toLowerCase().replace(/\s+/g, ' ');
      if (!normTitle || seenTitles.has(normTitle)) continue;
      const dur = Math.max(10, Number(t.durationMinutes) || 30);
      if (addedMinutes + dur <= remainingBudget) {
        seenTitles.add(normTitle);
        addedMinutes += dur;
        adaptedTasks.push({
          id: `adapted-${Date.now()}-${idx}`,
          title: t.title,
          description: t.description,
          durationMinutes: dur,
          category: t.category,
          deliverable: t.deliverable,
          completed: false,
          missed: false,
          scheduledDay: todayStr,
          source: state.adaptivePlan?.source,
        });
      }
    }

    if (adaptedTasks.length === 0 && remainingBudget < 10) {
      setAdaptiveError({
        message: `Today's ${state.profile.dailyStudyMinutes}-minute study budget is already filled by your completed tasks. Your completed tasks were preserved without overloading today.`,
        isRateLimit: false,
      });
      return;
    }

    setState((prev) => {
      const prevCompleted = (Array.isArray(prev.dailyTasks) ? prev.dailyTasks : []).filter(
        (t) => t.completed
      );
      return {
        ...prev,
        dailyTasks: [...prevCompleted, ...adaptedTasks],
      };
    });
  };

  const handleSendMentorMessage = async (message: string, isRetry = false) => {
    if (!state.profile || isAnyAiBusy) return;
    const trimmed = message.trim();
    if (!trimmed) return;

    const currentMessages = Array.isArray(state.mentorMessages) ? state.mentorMessages : [];
    const lastMsg = currentMessages[currentMessages.length - 1];
    const alreadyHasPendingUserMsg =
      isRetry && lastMsg?.role === 'user' && lastMsg.content.trim() === trimmed;

    const priorHistory = (
      alreadyHasPendingUserMsg ? currentMessages.slice(0, -1) : currentMessages
    ).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setLastMentorPrompt(trimmed);

    if (!alreadyHasPendingUserMsg) {
      const userMsg = {
        id: `msg-u-${Date.now()}`,
        role: 'user' as const,
        content: trimmed,
        timestamp: new Date().toISOString(),
        source: 'live' as const,
      };
      setState((prev) => ({
        ...prev,
        mentorMessages: [
          ...(Array.isArray(prev.mentorMessages) ? prev.mentorMessages : []),
          userMsg,
        ],
      }));
    }

    setMentorLoading(true);
    setMentorError(null);
    try {
      const progressSummary = buildProgressSummary(state.profile, state);
      const reply = await sendMentorMessage({
        profile: state.profile,
        progressSummary,
        history: priorHistory,
        message: trimmed,
      });

      const assistantMsg = {
        id: `msg-a-${Date.now()}`,
        role: 'assistant' as const,
        content: reply,
        timestamp: new Date().toISOString(),
        source: 'live' as const,
      };
      setState((prev) => ({
        ...prev,
        mentorMessages: [
          ...(Array.isArray(prev.mentorMessages) ? prev.mentorMessages : []),
          assistantMsg,
        ],
      }));
      setLastMentorPrompt(null);
    } catch (err) {
      setMentorError(toModuleError(err, 'Unable to reach AI Career Mentor.'));
    } finally {
      setMentorLoading(false);
    }
  };

  const handleRetryMentor = () => {
    if (!lastMentorPrompt || isAnyAiBusy) return;
    void handleSendMentorMessage(lastMentorPrompt, true);
  };

  const handleClearMentorChat = () => {
    setLastMentorPrompt(null);
    setMentorError(null);
    setState((prev) => ({ ...prev, mentorMessages: [] }));
  };

  const hasGeneratedData = Boolean(
    state.roadmap ||
      state.skillGap ||
      (state.dailyTasks ?? []).length > 0 ||
      (state.projects ?? []).length > 0 ||
      state.adaptivePlan
  );

  if (section === 'landing') {
    return (
      <LandingPage
        existingProfile={state.profile}
        onStartOnboarding={handleStartOnboarding}
        onOpenDashboard={() => setSection(state.profile ? 'dashboard' : 'onboarding')}
        onStartDemo={handleActivateDemoMode}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#060A14] text-slate-100 flex">
      <Sidebar
        activeSection={section}
        onNavigate={(next) => {
          if (!state.profile && next !== 'landing') {
            setSection('onboarding');
          } else {
            setSection(next);
          }
        }}
        profile={state.profile}
        isDemoMode={Boolean(state.isDemoMode)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Workspace Top Bar */}
        <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#060A14]/90 backdrop-blur-md px-5 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg border border-slate-800 bg-[#0B1120] p-2 text-slate-300 hover:text-white cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-400 truncate">
              <span className="text-slate-500 hidden sm:inline">Workspace</span>
              <span className="text-slate-600 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-white truncate">{SECTION_TITLES[section]}</span>
            </div>
          </div>

          {state.profile && (
            <button
              type="button"
              onClick={() => setSection('onboarding')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0B1120] px-3.5 py-2 text-xs font-medium text-slate-300 hover:border-blue-500/40 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserCog className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
              <span className="hidden sm:inline">Edit Profile</span>
              <span className="sm:hidden">Profile</span>
            </button>
          )}
        </header>

        {/* Demo Mode Transparency Banner */}
        {state.isDemoMode && (
          <div className="border-b border-amber-500/25 bg-amber-950/25 px-5 sm:px-8 py-2.5">
            <div className="mx-auto max-w-6xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-100">
              <div className="flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
                <span>
                  <strong>Demo Mode Active</strong> · Exploring fictional sample data for Alex
                  Rivera (offline preview, not live Gemini AI).
                </span>
              </div>
              <button
                type="button"
                onClick={handleExitDemoToCleanProfile}
                className="text-left sm:text-right font-semibold text-amber-300 hover:text-amber-100 underline underline-offset-4 cursor-pointer shrink-0"
              >
                Exit Demo &amp; Start Own Profile
              </button>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 mx-auto w-full max-w-6xl px-5 sm:px-8 py-8">
          {bootstrapError && (
            <div className="mb-6">
              <ErrorBanner
                message={bootstrapError.message}
                isRateLimit={bootstrapError.isRateLimit}
                onRetry={state.profile && !isAnyAiBusy ? handleQuickGenerateAll : undefined}
                onOpenDemoMode={!state.isDemoMode ? handleActivateDemoMode : undefined}
                onDismiss={() => setBootstrapError(null)}
              />
            </div>
          )}

          <ErrorBoundary
            resetKey={section}
            fallbackTitle={`Could not display ${SECTION_TITLES[section]}`}
            onReset={() => setSection(state.profile ? 'dashboard' : 'onboarding')}
          >
            <motion.div
              key={section}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            >
              {(section === 'onboarding' || !state.profile) && (
                <OnboardingView
                  key={`${state.profile?.updatedAt ?? 'empty'}-${state.isDemoMode ? 'demo' : 'live'}`}
                  existingProfile={state.profile}
                  hasGeneratedData={hasGeneratedData}
                  isDemoMode={Boolean(state.isDemoMode)}
                  isAiBusy={isAnyAiBusy}
                  presetRole={presetRole}
                  onSaveProfile={handleSaveProfile}
                  onResetAll={handleResetAll}
                  onActivateDemoMode={!state.isDemoMode ? handleActivateDemoMode : undefined}
                />
              )}

              {section === 'dashboard' && state.profile && (
                <DashboardView
                  state={state}
                  onNavigate={setSection}
                  onToggleTask={handleToggleTask}
                  onQuickGenerateAll={handleQuickGenerateAll}
                  isBootstrapping={bootstrapping}
                  isAnyAiBusy={isAnyAiBusy}
                />
              )}

              {section === 'roadmap' && state.profile && (
                <RoadmapView
                  profile={state.profile}
                  roadmap={state.roadmap}
                  loading={roadmapLoading}
                  isAnyAiBusy={isAnyAiBusy}
                  error={roadmapError?.message ?? null}
                  errorIsRateLimit={roadmapError?.isRateLimit}
                  onGenerateRoadmap={handleGenerateRoadmap}
                  onToggleWeekComplete={handleToggleWeekComplete}
                  onPlanFromWeek={handlePlanFromWeek}
                  onOpenDemoMode={!state.isDemoMode ? handleActivateDemoMode : undefined}
                  onDismissError={() => setRoadmapError(null)}
                />
              )}

              {section === 'skill-gap' && state.profile && (
                <SkillGapView
                  profile={state.profile}
                  skillGap={state.skillGap}
                  loading={skillGapLoading}
                  isAnyAiBusy={isAnyAiBusy}
                  error={skillGapError?.message ?? null}
                  errorIsRateLimit={skillGapError?.isRateLimit}
                  onAnalyze={handleAnalyzeSkillGap}
                  onUpdateSkillStatus={handleUpdateSkillStatus}
                  onOpenDemoMode={!state.isDemoMode ? handleActivateDemoMode : undefined}
                  onDismissError={() => setSkillGapError(null)}
                />
              )}

              {section === 'planner' && state.profile && (
                <PlannerView
                  profile={state.profile}
                  tasks={state.dailyTasks}
                  loading={plannerLoading}
                  isAnyAiBusy={isAnyAiBusy}
                  error={plannerError?.message ?? null}
                  errorIsRateLimit={plannerError?.isRateLimit}
                  onGeneratePlan={(force) => handleGenerateDailyPlan(undefined, force)}
                  onToggleTask={handleToggleTask}
                  onMarkMissed={handleMarkMissed}
                  onDeleteTask={handleDeleteTask}
                  onAddCustomTask={handleAddCustomTask}
                  onOpenAdaptivePlanner={() => setSection('adaptive')}
                  onOpenDemoMode={!state.isDemoMode ? handleActivateDemoMode : undefined}
                  onDismissError={() => setPlannerError(null)}
                />
              )}

              {section === 'projects' && state.profile && (
                <ProjectsView
                  profile={state.profile}
                  projects={state.projects}
                  loading={projectsLoading}
                  isAnyAiBusy={isAnyAiBusy}
                  error={projectsError?.message ?? null}
                  errorIsRateLimit={projectsError?.isRateLimit}
                  onGenerateProjects={handleGenerateProjects}
                  onToggleMilestone={handleToggleProjectMilestone}
                  onOpenDemoMode={!state.isDemoMode ? handleActivateDemoMode : undefined}
                  onDismissError={() => setProjectsError(null)}
                />
              )}

              {section === 'adaptive' && state.profile && (
                <AdaptivePlannerView
                  profile={state.profile}
                  tasks={state.dailyTasks}
                  adaptivePlan={state.adaptivePlan}
                  loading={adaptiveLoading}
                  isAnyAiBusy={isAnyAiBusy}
                  error={adaptiveError?.message ?? null}
                  errorIsRateLimit={adaptiveError?.isRateLimit}
                  onAdaptPlan={handleAdaptPlan}
                  onApplyDayToPlanner={handleApplyAdaptedDay}
                  onOpenDemoMode={!state.isDemoMode ? handleActivateDemoMode : undefined}
                  onDismissError={() => setAdaptiveError(null)}
                />
              )}

              {section === 'mentor' && state.profile && (
                <MentorView
                  profile={state.profile}
                  messages={state.mentorMessages}
                  loading={mentorLoading}
                  isAnyAiBusy={isAnyAiBusy}
                  error={mentorError?.message ?? null}
                  errorIsRateLimit={mentorError?.isRateLimit}
                  onSendMessage={(msg) => handleSendMentorMessage(msg, false)}
                  onRetryLast={lastMentorPrompt ? handleRetryMentor : undefined}
                  onClearChat={handleClearMentorChat}
                  onOpenDemoMode={!state.isDemoMode ? handleActivateDemoMode : undefined}
                  onDismissError={() => setMentorError(null)}
                />
              )}
            </motion.div>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}

import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Loader2,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { computeReadiness } from '../storage';
import type { AppSection, CareerPilotState } from '../types';

interface DashboardViewProps {
  state: CareerPilotState;
  onNavigate: (section: AppSection) => void;
  onToggleTask: (taskId: string) => void;
  onQuickGenerateAll: () => Promise<void>;
  isBootstrapping: boolean;
  isAnyAiBusy?: boolean;
}

export function DashboardView({
  state,
  onNavigate,
  onToggleTask,
  onQuickGenerateAll,
  isBootstrapping,
  isAnyAiBusy = false,
}: DashboardViewProps) {
  const profile = state.profile;
  if (!profile) return null;

  const readiness = computeReadiness(state);
  const safeTasks = Array.isArray(state.dailyTasks) ? state.dailyTasks : [];
  const safeProjects = Array.isArray(state.projects) ? state.projects : [];
  const upcomingWeeks = (Array.isArray(state.roadmap?.weeks) ? state.roadmap.weeks : [])
    .filter((w) => !w.completed)
    .slice(0, 3);
  const missedTasks = safeTasks.filter((t) => t.missed && !t.completed);
  const pendingTasks = safeTasks.filter((t) => !t.completed);

  // Determine dynamic recommended next action strictly from actual user state
  let nextActionTitle = 'Complete today’s top study task';
  let nextActionDesc =
    pendingTasks[0]
      ? `Next up: "${pendingTasks[0].title}" (${pendingTasks[0].durationMinutes} min).`
      : 'Keep momentum going by reviewing your upcoming milestone.';
  let nextActionTarget: AppSection = 'planner';
  let nextActionCta = 'Open Study Planner';

  if (!state.roadmap || !state.skillGap) {
    nextActionTitle = 'Generate your AI Roadmap & Skill Gap Baseline';
    nextActionDesc =
      'Let Gemini AI map out your 6-week milestone schedule and identify missing requirements for your target role.';
    nextActionTarget = !state.roadmap ? 'roadmap' : 'skill-gap';
    nextActionCta = !state.roadmap ? 'Go to Career Roadmap' : 'Analyze Skill Gaps';
  } else if (missedTasks.length > 0) {
    nextActionTitle = `Rebalance ${missedTasks.length} missed study task${missedTasks.length > 1 ? 's' : ''}`;
    nextActionDesc =
      'Use the Adaptive Career Planner to redistribute missed work across upcoming days without exceeding your daily study cap.';
    nextActionTarget = 'adaptive';
    nextActionCta = 'Rebalance Schedule';
  } else if (safeTasks.length === 0) {
    nextActionTitle = 'Generate today’s time-boxed study plan';
    nextActionDesc = `Create focused tasks calibrated to your ${profile.dailyStudyMinutes}-minute daily study budget.`;
    nextActionTarget = 'planner';
    nextActionCta = 'Plan Today’s Study';
  } else if (safeProjects.length === 0) {
    nextActionTitle = 'Pick a portfolio project to build';
    nextActionDesc =
      'Generate beginner, intermediate, and advanced projects aligned with your skill gaps.';
    nextActionTarget = 'projects';
    nextActionCta = 'Explore Project Hub';
  } else if (pendingTasks.length === 0 && upcomingWeeks.length > 0) {
    nextActionTitle = `Continue Week ${upcomingWeeks[0].weekNumber}: ${upcomingWeeks[0].title}`;
    nextActionDesc =
      'You finished today’s tasks! Review your active weekly exercises or check in with your AI Career Mentor.';
    nextActionTarget = 'roadmap';
    nextActionCta = 'View Active Milestone';
  }

  const needsInitialGeneration =
    !state.roadmap || !state.skillGap || safeProjects.length === 0 || safeTasks.length === 0;

  return (
    <div className="space-y-8">
      {/* Header Summary */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <p className="text-xs font-medium text-blue-400 mb-1.5">
            {profile.branch} · {profile.academicYear} · {profile.dailyStudyMinutes} min/day
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Welcome back, {profile.name}
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Target Role: <span className="text-slate-200 font-medium">{profile.targetRole}</span> ·{' '}
            {profile.experienceLevel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {needsInitialGeneration && (
            <button
              type="button"
              disabled={isBootstrapping || isAnyAiBusy}
              onClick={onQuickGenerateAll}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap"
            >
              {isBootstrapping ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Generating Sequentially...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Generate Missing Modules
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('mentor')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0D1424] px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-200 hover:border-blue-500/50 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            Ask AI Mentor
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Career Readiness Overview & Recommended Next Action */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Readiness Scoreboard computed strictly from real completions */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-800/90 bg-[#0B1120] p-6 sm:p-7 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Estimated Career Readiness
              </h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Calculated from your completed roadmap weeks, skill coverage, study tasks, and
                project milestones. Scores and benchmarks are estimates, not guaranteed outcomes.
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="font-mono text-3xl font-bold text-white tabular-nums">
                {readiness.overallPercent}%
              </p>
              <p className="text-xs text-slate-400">Readiness Estimate</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 pt-2">
            {/* Roadmap Progress */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium">Roadmap Milestones</span>
                <span className="font-mono text-slate-400 tabular-nums">
                  {readiness.completedWeeks}/{readiness.totalWeeks} weeks ({readiness.roadmapPercent}
                  %)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-blue-500 transition-all duration-300"
                  style={{ width: `${readiness.roadmapPercent}%` }}
                />
              </div>
            </div>

            {/* Skill Gap Progress */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium">Skill Coverage</span>
                <span className="font-mono text-slate-400 tabular-nums">
                  {readiness.acquiredSkillsCount}/{readiness.totalRequiredSkills} acquired (
                  {readiness.skillsPercent}%)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-violet-500 transition-all duration-300"
                  style={{ width: `${readiness.skillsPercent}%` }}
                />
              </div>
            </div>

            {/* Daily Tasks */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium">Daily Study Tasks</span>
                <span className="font-mono text-slate-400 tabular-nums">
                  {readiness.completedTasksCount}/{readiness.totalTasksCount} done (
                  {readiness.tasksPercent}%)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${readiness.tasksPercent}%` }}
                />
              </div>
            </div>

            {/* Project Milestones */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium">Project Implementation</span>
                <span className="font-mono text-slate-400 tabular-nums">
                  {readiness.completedProjectMilestones}/{readiness.totalProjectMilestones} steps (
                  {readiness.projectsPercent}%)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-sky-400 transition-all duration-300"
                  style={{ width: `${readiness.projectsPercent}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Recommended Next Action */}
        <section className="lg:col-span-5 rounded-2xl border border-blue-500/25 bg-gradient-to-br from-[#0D1424] to-[#131936] p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-blue-300">
              {missedTasks.length > 0 ? (
                <AlertCircle className="h-4 w-4 text-amber-400" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Recommended Next Action</span>
            </div>
            <h2 className="font-display text-xl font-bold text-white leading-snug">
              {nextActionTitle}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">{nextActionDesc}</p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate(nextActionTarget)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500 transition-colors cursor-pointer w-full sm:w-auto"
          >
            {nextActionCta}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </section>
      </div>

      {/* Bottom Grid: Daily Tasks + Upcoming Milestones + Skill Development */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Daily Learning Tasks */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-800/90 bg-[#0B1120] p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-white">
              Daily Learning Tasks
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="text-xs font-medium text-blue-400 hover:text-blue-300 cursor-pointer whitespace-nowrap"
            >
              Manage Planner
            </button>
          </div>

          {safeTasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center space-y-3">
              <p className="text-sm text-slate-400">
                No study tasks scheduled yet for your {profile.dailyStudyMinutes}-minute budget.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Generate Today’s Tasks
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-800/80">
              {safeTasks.slice(0, 5).map((task) => (
                <li key={task.id} className="py-3 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    className="w-full flex items-start gap-3 text-left group cursor-pointer"
                  >
                    {task.completed ? (
                      <CheckCircle2
                        className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="h-5 w-5 text-slate-500 group-hover:text-blue-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium ${
                          task.completed ? 'text-slate-500 line-through' : 'text-slate-100'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5 font-mono tabular-nums">
                        {task.durationMinutes} min · {task.category}
                        {task.missed && !task.completed ? ' · Marked Missed' : ''}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Upcoming Milestones */}
        <section className="lg:col-span-4 rounded-2xl border border-slate-800/90 bg-[#0B1120] p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-white">
              Upcoming Milestones
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="text-xs font-medium text-blue-400 hover:text-blue-300 cursor-pointer whitespace-nowrap"
            >
              Full Roadmap
            </button>
          </div>

          {!state.roadmap ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center space-y-3">
              <p className="text-sm text-slate-400">
                Generate your AI Career Roadmap to see weekly milestones here.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Create Roadmap
              </button>
            </div>
          ) : upcomingWeeks.length === 0 ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-5 text-sm text-emerald-200">
              All {state.roadmap.totalWeeks} weekly milestones in this roadmap are complete. You can
              generate an advanced next-phase roadmap anytime.
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {upcomingWeeks.map((week) => (
                <div key={week.weekNumber} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                  <p className="font-mono text-xs text-violet-400 tabular-nums">
                    Week {week.weekNumber} · ~{week.estimatedHours} hrs est.
                  </p>
                  <p className="text-sm font-semibold text-white">{week.title}</p>
                  <p className="text-xs text-slate-400 line-clamp-2">{week.focusSummary}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Skill Development Progress */}
        <section className="lg:col-span-3 rounded-2xl border border-slate-800/90 bg-[#0B1120] p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-white">Skill Gaps</h2>
            <button
              type="button"
              onClick={() => onNavigate('skill-gap')}
              className="text-xs font-medium text-blue-400 hover:text-blue-300 cursor-pointer whitespace-nowrap"
            >
              Inspect
            </button>
          </div>

          {!state.skillGap || !Array.isArray(state.skillGap.skills) ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center space-y-3">
              <p className="text-sm text-slate-400">
                Compare your skills against {profile.targetRole} requirements.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('skill-gap')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Run Analyzer
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-slate-300">
                  <span>Acquired</span>
                  <span className="font-mono tabular-nums text-emerald-400">
                    {state.skillGap.skills.filter((s) => s.status === 'acquired').length}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Needs Depth</span>
                  <span className="font-mono tabular-nums text-amber-400">
                    {state.skillGap.skills.filter((s) => s.status === 'partial').length}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Missing</span>
                  <span className="font-mono tabular-nums text-rose-400">
                    {state.skillGap.skills.filter((s) => s.status === 'missing').length}
                  </span>
                </div>
              </div>

              <div className="border-t border-slate-800/80 pt-3 space-y-2">
                <p className="text-xs font-medium text-slate-400">Top Priorities</p>
                <ul className="space-y-1.5">
                  {(Array.isArray(state.skillGap.priorityOrder)
                    ? state.skillGap.priorityOrder
                    : []
                  )
                    .slice(0, 4)
                    .map((skill, idx) => (
                      <li key={skill} className="text-xs text-slate-200 flex items-center gap-2">
                        <span className="font-mono text-blue-400 tabular-nums">0{idx + 1}.</span>
                        <span className="truncate">{skill}</span>
                      </li>
                    ))}
                </ul>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Loader2,
  Sparkles,
  CalendarPlus,
} from 'lucide-react';
import type { CareerRoadmap, RoadmapWeek, StudentProfile } from '../types';
import { ErrorBanner } from './ErrorBanner';

interface RoadmapViewProps {
  profile: StudentProfile;
  roadmap: CareerRoadmap | null;
  loading: boolean;
  isAnyAiBusy?: boolean;
  error: string | null;
  errorIsRateLimit?: boolean;
  onGenerateRoadmap: (focusPreference?: string, forceRefresh?: boolean) => Promise<void>;
  onToggleWeekComplete: (weekNumber: number) => void;
  onPlanFromWeek: (week: RoadmapWeek) => void;
  onOpenDemoMode?: () => void;
  onDismissError: () => void;
}

export function RoadmapView({
  profile,
  roadmap,
  loading,
  isAnyAiBusy = false,
  error,
  errorIsRateLimit = false,
  onGenerateRoadmap,
  onToggleWeekComplete,
  onPlanFromWeek,
  onOpenDemoMode,
  onDismissError,
}: RoadmapViewProps) {
  const [focusPreference, setFocusPreference] = useState('');
  const [expandedWeek, setExpandedWeek] = useState<number | null>(1);

  const weeks = Array.isArray(roadmap?.weeks) ? roadmap.weeks : [];
  const hasRoadmap = Boolean(roadmap && weeks.length > 0);
  const completedCount = weeks.filter((w) => Boolean(w?.completed)).length;
  const totalWeeks = weeks.length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <p className="text-xs font-medium text-blue-400 mb-1.5">
            Module 02 · AI Career Roadmap
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {profile?.targetRole || 'Engineering'} Roadmap
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Weekly milestones calibrated for {profile?.academicYear || 'your year'} (
            {profile?.branch || 'Engineering'}) at{' '}
            <span className="font-mono tabular-nums text-slate-200">
              {profile?.dailyStudyMinutes ?? 60} min/day
            </span>
            . Durations are AI-generated estimates.
          </p>
        </div>

        {hasRoadmap && (
          <div className="text-left lg:text-right shrink-0">
            <p className="font-mono text-2xl font-bold text-white tabular-nums">
              {completedCount}/{totalWeeks} Weeks
            </p>
            <p className="text-xs text-slate-400">
              {roadmap?.source === 'demo' ? 'Sample Demo Data · Offline Preview' : 'Milestones Completed'}
            </p>
          </div>
        )}
      </div>

      {error && (
        <ErrorBanner
          message={error}
          isRateLimit={errorIsRateLimit}
          onRetry={() => onGenerateRoadmap(focusPreference, hasRoadmap)}
          onOpenDemoMode={onOpenDemoMode}
          onDismiss={onDismissError}
        />
      )}

      {hasRoadmap &&
        roadmap?.targetRole &&
        profile?.targetRole &&
        roadmap.targetRole.trim().toLowerCase() !== profile.targetRole.trim().toLowerCase() && (
          <div className="rounded-xl border border-blue-500/30 bg-blue-950/20 px-4 py-3 text-xs text-blue-200 leading-relaxed">
            Currently preserving your roadmap for <strong>{roadmap.targetRole}</strong>. Click{' '}
            <strong>Regenerate Roadmap</strong> whenever you want a new plan for{' '}
            <strong>{profile.targetRole}</strong> — existing data stays safe until regeneration
            succeeds.
          </div>
        )}

      {/* Generator Controls */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0B1120] p-6 flex flex-col md:flex-row items-stretch md:items-center gap-4">
        <input
          type="text"
          value={focusPreference}
          onChange={(e) => setFocusPreference(e.target.value)}
          placeholder="Optional focus adjustment (e.g., Campus placement DSA + backend APIs)"
          className="flex-1 rounded-xl border border-slate-800 bg-[#060A14] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
        />
        <button
          type="button"
          disabled={loading || isAnyAiBusy}
          onClick={() => onGenerateRoadmap(focusPreference, hasRoadmap)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Building Weekly Roadmap...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {hasRoadmap ? 'Regenerate Roadmap' : 'Generate Personalized Roadmap'}
            </>
          )}
        </button>
      </section>

      {/* Loading Skeleton */}
      {loading && !hasRoadmap && (
        <div className="space-y-4" aria-busy="true">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 rounded-2xl border border-slate-800/80 bg-[#0B1120] animate-pulse p-6"
            />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !hasRoadmap && (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-[#0B1120]/60 p-10 text-center space-y-5">
          <div className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">
              No career roadmap generated yet
            </h2>
            <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
              Generate a personalized 6-week roadmap tailored to your branch, current skills, and
              daily study time with concrete topics, objectives, and practical exercises.
            </p>
          </div>
          <button
            type="button"
            disabled={loading || isAnyAiBusy}
            onClick={() => onGenerateRoadmap(focusPreference, false)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 transition-all cursor-pointer"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Generate Personalized Roadmap
          </button>
        </div>
      )}

      {/* Roadmap Content */}
      {hasRoadmap && roadmap && (
        <div className="space-y-5">
          {roadmap.summary && (
            <div className="rounded-2xl border border-slate-800/80 bg-[#0D1424] p-5 text-sm text-slate-300 leading-relaxed">
              {roadmap.summary}
            </div>
          )}

          <div className="space-y-4">
            {weeks.map((week, idx) => {
              const weekNum = week?.weekNumber ?? idx + 1;
              const isExpanded = expandedWeek === weekNum;
              const topics = Array.isArray(week?.topics) ? week.topics : [];
              const objectives = Array.isArray(week?.learningObjectives)
                ? week.learningObjectives
                : [];
              const exercises = Array.isArray(week?.practicalExercises)
                ? week.practicalExercises
                : [];

              return (
                <article
                  key={weekNum}
                  className={`rounded-2xl border transition-colors ${
                    week?.completed
                      ? 'border-emerald-500/30 bg-[#0B1120]/80'
                      : 'border-slate-800/90 bg-[#0B1120]'
                  }`}
                >
                  <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-4 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleWeekComplete(weekNum)}
                        aria-label={`Mark Week ${weekNum} as ${
                          week?.completed ? 'incomplete' : 'complete'
                        }`}
                        className="mt-0.5 shrink-0 cursor-pointer text-slate-400 hover:text-emerald-400 transition-colors"
                      >
                        {week?.completed ? (
                          <CheckCircle2 className="h-6 w-6 text-emerald-400" />
                        ) : (
                          <Circle className="h-6 w-6" />
                        )}
                      </button>

                      <div className="min-w-0 space-y-1">
                        <p className="font-mono text-xs text-blue-400 tabular-nums">
                          Week {weekNum} · ~{week?.estimatedHours ?? 6} hrs est. ·{' '}
                          {week?.completed ? 'Completed' : 'In Progress'}
                        </p>
                        <h3
                          className={`font-display text-lg font-semibold ${
                            week?.completed ? 'text-slate-400 line-through' : 'text-white'
                          }`}
                        >
                          {week?.title || `Week ${weekNum}`}
                        </h3>
                        {week?.focusSummary && (
                          <p className="text-sm text-slate-400">{week.focusSummary}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => onPlanFromWeek(week)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:border-blue-500/50 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <CalendarPlus className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
                        Plan Today
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedWeek(isExpanded ? null : weekNum)}
                        aria-expanded={isExpanded}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#060A14] px-3 py-2 text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {isExpanded ? 'Hide Details' : 'View Details'}
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-slate-800/80 px-5 sm:px-6 py-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div>
                        <h4 className="text-xs font-semibold text-blue-300 mb-3">Core Topics</h4>
                        {topics.length > 0 ? (
                          <ul className="space-y-2 text-sm text-slate-300">
                            {topics.map((topic, tIdx) => (
                              <li key={tIdx} className="leading-relaxed">
                                · {topic}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-slate-500">No topics listed for this week.</p>
                        )}
                      </div>

                      <div>
                        <h4 className="text-xs font-semibold text-violet-300 mb-3">
                          Learning Objectives
                        </h4>
                        {objectives.length > 0 ? (
                          <ul className="space-y-2 text-sm text-slate-300">
                            {objectives.map((obj, oIdx) => (
                              <li key={oIdx} className="leading-relaxed">
                                · {obj}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-slate-500">
                            No learning objectives listed for this week.
                          </p>
                        )}
                      </div>

                      <div>
                        <h4 className="text-xs font-semibold text-emerald-300 mb-3">
                          Practical Exercises
                        </h4>
                        {exercises.length > 0 ? (
                          <ul className="space-y-2 text-sm text-slate-300">
                            {exercises.map((ex, eIdx) => (
                              <li key={eIdx} className="leading-relaxed">
                                · {ex}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-slate-500">
                            No practical exercises listed for this week.
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

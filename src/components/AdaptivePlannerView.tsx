import { useState, type FormEvent } from 'react';
import { CalendarCheck, Check, Loader2, Plus, RefreshCcw, ShieldCheck, X } from 'lucide-react';
import type { AdaptivePlanResult, DailyTask, StudentProfile } from '../types';
import { ErrorBanner } from './ErrorBanner';

interface AdaptivePlannerViewProps {
  profile: StudentProfile;
  tasks: DailyTask[];
  adaptivePlan: AdaptivePlanResult | null;
  loading: boolean;
  isAnyAiBusy?: boolean;
  error: string | null;
  errorIsRateLimit?: boolean;
  onAdaptPlan: (params: {
    missedTasks: { title: string; durationMinutes: number; category: string }[];
    pendingTasks: { title: string; durationMinutes: number; category: string }[];
    completedTasks: { title: string; durationMinutes: number }[];
    reason: string;
    recoveryDays: number;
  }) => Promise<void>;
  onApplyDayToPlanner: (dayIndex: number) => void;
  onOpenDemoMode?: () => void;
  onDismissError: () => void;
}

const REASON_PRESETS = [
  'Mid-semester / university exams',
  'Heavy college lab & assignment submissions',
  'Illness or personal travel',
  'Topic took longer than estimated',
];

export function AdaptivePlannerView({
  profile,
  tasks,
  adaptivePlan,
  loading,
  isAnyAiBusy = false,
  error,
  errorIsRateLimit = false,
  onAdaptPlan,
  onApplyDayToPlanner,
  onOpenDemoMode,
  onDismissError,
}: AdaptivePlannerViewProps) {
  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const completedTasks = safeTasks.filter((t) => t.completed);
  const completedMinutes = completedTasks.reduce(
    (sum, t) => sum + (Number(t.durationMinutes) || 0),
    0
  );
  const flaggedMissed = safeTasks.filter((t) => t.missed && !t.completed);
  const pendingRemaining = safeTasks.filter((t) => !t.completed && !t.missed);

  const [extraMissed, setExtraMissed] = useState<
    { title: string; durationMinutes: number; category: string }[]
  >([]);
  const [customTopic, setCustomTopic] = useState('');
  const [customMinutes, setCustomMinutes] = useState(45);
  const [reason, setReason] = useState(REASON_PRESETS[0]);
  const [recoveryDays, setRecoveryDays] = useState(4);
  const [appliedDayIndex, setAppliedDayIndex] = useState<number | null>(null);

  const combinedMissed = [
    ...flaggedMissed.map((t) => ({
      title: t.title,
      durationMinutes: t.durationMinutes,
      category: t.category,
      isManual: false,
      manualIndex: -1,
    })),
    ...extraMissed.map((t, idx) => ({
      ...t,
      isManual: true,
      manualIndex: idx,
    })),
  ];

  const handleAddMissedTopic = () => {
    const trimmed = customTopic.trim();
    if (!trimmed) return;
    const norm = trimmed.toLowerCase();
    const alreadyExists =
      combinedMissed.some((item) => item.title.toLowerCase() === norm) ||
      completedTasks.some((item) => item.title.toLowerCase() === norm);
    if (alreadyExists) {
      setCustomTopic('');
      return;
    }
    setExtraMissed((prev) => [
      ...prev,
      {
        title: trimmed,
        durationMinutes: Math.max(15, Math.min(profile.dailyStudyMinutes, Number(customMinutes) || 45)),
        category: 'concept',
      },
    ]);
    setCustomTopic('');
  };

  const handleRemoveManualTopic = (manualIndex: number) => {
    setExtraMissed((prev) => prev.filter((_, idx) => idx !== manualIndex));
  };

  const triggerAdapt = async () => {
    if (combinedMissed.length === 0 && pendingRemaining.length === 0) return;
    setAppliedDayIndex(null);
    await onAdaptPlan({
      missedTasks: combinedMissed.map(({ title, durationMinutes, category }) => ({
        title,
        durationMinutes,
        category,
      })),
      pendingTasks: pendingRemaining.map((t) => ({
        title: t.title,
        durationMinutes: t.durationMinutes,
        category: t.category,
      })),
      completedTasks: completedTasks.map((t) => ({
        title: t.title,
        durationMinutes: t.durationMinutes,
      })),
      reason,
      recoveryDays,
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await triggerAdapt();
  };

  const adaptedDays = Array.isArray(adaptivePlan?.days) ? adaptivePlan.days : [];
  const remainingTodayBudget = Math.max(0, profile.dailyStudyMinutes - completedMinutes);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-slate-800/80 pb-6">
        <p className="text-xs font-medium text-blue-400 mb-1.5">
          Module 06 · Adaptive Career Planner
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Burnout-Free Schedule Recovery
        </h1>
        <p className="mt-1.5 text-sm text-slate-400 max-w-2xl leading-relaxed">
          Report missed sessions or exam disruptions. Gemini AI redistributes your unfinished
          topics across upcoming days without duplicating completed tasks or exceeding your{' '}
          <span className="font-mono tabular-nums text-slate-200">
            {profile.dailyStudyMinutes} min/day
          </span>{' '}
          cap. Recovery durations are estimates.
        </p>
      </div>

      {error && (
        <ErrorBanner
          message={error}
          isRateLimit={errorIsRateLimit}
          onRetry={combinedMissed.length > 0 || pendingRemaining.length > 0 ? triggerAdapt : undefined}
          onOpenDemoMode={onOpenDemoMode}
          onDismiss={onDismissError}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Form: Report Missed Work */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl border border-slate-800/90 bg-[#0B1120] p-6 space-y-6"
        >
          <div className="space-y-2">
            <h2 className="font-display text-base font-semibold text-white">
              Missed & Remaining Workload
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Includes {flaggedMissed.length} flagged missed task(s) and {pendingRemaining.length}{' '}
              pending task(s). {completedTasks.length} completed task(s) ({completedMinutes}m) will
              be preserved.
            </p>
          </div>

          {combinedMissed.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-amber-300">
                Missed Items ({combinedMissed.length})
              </p>
              <ul className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-[#060A14] px-3.5">
                {combinedMissed.map((item, idx) => (
                  <li
                    key={`${item.title}-${idx}`}
                    className="py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-slate-200 truncate flex-1">{item.title}</span>
                    <span className="font-mono text-slate-400 tabular-nums shrink-0">
                      {item.durationMinutes}m
                    </span>
                    {item.isManual && (
                      <button
                        type="button"
                        onClick={() => handleRemoveManualTopic(item.manualIndex)}
                        aria-label={`Remove ${item.title}`}
                        className="rounded p-1 text-slate-500 hover:text-rose-400 cursor-pointer shrink-0"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Add missed topic manually */}
          <div className="space-y-2.5 border-t border-slate-800/80 pt-4">
            <label className="block text-xs font-medium text-slate-300">
              Add Another Missed Topic or Session
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddMissedTopic();
                  }
                }}
                placeholder="e.g., Binary Trees & Recursion Lab"
                className="flex-1 min-w-0 rounded-xl border border-slate-800 bg-[#060A14] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
              <input
                type="number"
                min={15}
                max={profile.dailyStudyMinutes}
                value={customMinutes}
                onChange={(e) => setCustomMinutes(Number(e.target.value))}
                aria-label="Estimated minutes"
                className="w-16 rounded-xl border border-slate-800 bg-[#060A14] px-2.5 py-2 text-xs font-mono text-white text-center focus:border-blue-500 focus:outline-none shrink-0"
              />
              <button
                type="button"
                onClick={handleAddMissedTopic}
                aria-label="Add missed topic"
                className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 cursor-pointer shrink-0"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <label htmlFor="miss-reason" className="block text-xs font-medium text-slate-300">
              What caused the schedule slip?
            </label>
            <select
              id="miss-reason"
              value={REASON_PRESETS.includes(reason) ? reason : '__custom__'}
              onChange={(e) => {
                if (e.target.value !== '__custom__') setReason(e.target.value);
              }}
              className="w-full rounded-xl border border-slate-800 bg-[#060A14] px-3.5 py-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
            >
              {REASON_PRESETS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          {/* Recovery Days */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-300">
              Spread Recovery Over Next
            </span>
            <div className="grid grid-cols-4 gap-2">
              {[3, 4, 5, 7].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setRecoveryDays(days)}
                  className={`rounded-lg py-2 text-xs font-mono font-medium tabular-nums cursor-pointer transition-colors ${
                    recoveryDays === days
                      ? 'bg-violet-600 text-white'
                      : 'bg-[#060A14] border border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {days} days
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || isAnyAiBusy || (combinedMissed.length === 0 && pendingRemaining.length === 0)}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:opacity-50 transition-all cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Reorganizing Schedule...
              </>
            ) : (
              <>
                <RefreshCcw className="h-4 w-4" aria-hidden="true" />
                Rebalance Without Overload
              </>
            )}
          </button>
        </form>

        {/* Right Result: Rebalanced Schedule */}
        <section className="lg:col-span-7 space-y-5">
          {loading && !adaptivePlan ? (
            <div className="space-y-4" aria-busy="true">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-32 rounded-2xl border border-slate-800/80 bg-[#0B1120] animate-pulse"
                />
              ))}
            </div>
          ) : !adaptivePlan || adaptedDays.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-800 bg-[#0B1120]/60 p-10 text-center space-y-3">
              <h2 className="font-display text-lg font-semibold text-white">
                Your adapted recovery schedule appears here
              </h2>
              <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                Add any missed topics on the left (or flag tasks in the Daily Planner) and click
                “Rebalance Without Overload” to generate a calm recovery timeline.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="rounded-2xl border border-emerald-500/30 bg-[#0B1120] p-6 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Overload Protection Active · Max {profile.dailyStudyMinutes} min/day</span>
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {adaptivePlan.strategySummary}
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {adaptivePlan.overloadPreventedNote}
                </p>
                {completedMinutes > 0 && (
                  <p className="text-xs text-blue-300 pt-1">
                    Note: Applying a day to your Daily Planner keeps your {completedTasks.length}{' '}
                    completed task(s) ({completedMinutes}m) and adds tasks within your remaining{' '}
                    {remainingTodayBudget}m budget for today.
                  </p>
                )}
              </div>

              <div className="space-y-4">
                {adaptedDays.map((day, dIdx) => {
                  const dayTasks = Array.isArray(day.tasks) ? day.tasks : [];
                  return (
                    <div
                      key={(day.dayLabel || 'day') + dIdx}
                      className="rounded-2xl border border-slate-800/90 bg-[#0B1120] p-5 sm:p-6 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                        <div>
                          <h3 className="font-display text-base font-semibold text-white">
                            {day.dayLabel}
                          </h3>
                          <p className="font-mono text-xs text-blue-400 tabular-nums">
                            ~{day.totalMinutes} min est. · {dayTasks.length} tasks
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onApplyDayToPlanner(dIdx);
                            setAppliedDayIndex(dIdx);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-blue-500/50 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {appliedDayIndex === dIdx ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                              Applied (Completed Preserved)
                            </>
                          ) : (
                            <>
                              <CalendarCheck className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
                              Apply to Daily Planner
                            </>
                          )}
                        </button>
                      </div>

                      <ul className="divide-y divide-slate-800/60">
                        {dayTasks.map((task, tIdx) => (
                          <li key={tIdx} className="py-3 first:pt-0 last:pb-0 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-sm font-medium text-white">{task.title}</p>
                              <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                                {task.durationMinutes}m · {task.category}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400">{task.description}</p>
                            <p className="text-xs text-slate-300">Deliverable: {task.deliverable}</p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

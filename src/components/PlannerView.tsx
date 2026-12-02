import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Loader2,
  Plus,
  RefreshCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { DailyTask, StudentProfile, TaskCategory } from '../types';
import { ErrorBanner } from './ErrorBanner';

interface PlannerViewProps {
  profile: StudentProfile;
  tasks: DailyTask[];
  loading: boolean;
  isAnyAiBusy?: boolean;
  error: string | null;
  errorIsRateLimit?: boolean;
  onGeneratePlan: (forceRefresh?: boolean) => Promise<void>;
  onToggleTask: (taskId: string) => void;
  onMarkMissed: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onAddCustomTask: (task: Omit<DailyTask, 'id' | 'completed' | 'missed' | 'scheduledDay'>) => void;
  onOpenAdaptivePlanner: () => void;
  onOpenDemoMode?: () => void;
  onDismissError: () => void;
}

export function PlannerView({
  profile,
  tasks,
  loading,
  isAnyAiBusy = false,
  error,
  errorIsRateLimit = false,
  onGeneratePlan,
  onToggleTask,
  onMarkMissed,
  onDeleteTask,
  onAddCustomTask,
  onOpenAdaptivePlanner,
  onOpenDemoMode,
  onDismissError,
}: PlannerViewProps) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed' | 'missed'>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newMinutes, setNewMinutes] = useState(30);
  const [newCategory, setNewCategory] = useState<TaskCategory>('practice');
  const [newDeliverable, setNewDeliverable] = useState('');

  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const totalMinutes = safeTasks.reduce((sum, t) => sum + (Number(t.durationMinutes) || 0), 0);
  const completedMinutes = safeTasks
    .filter((t) => t.completed)
    .reduce((sum, t) => sum + (Number(t.durationMinutes) || 0), 0);
  const completedTaskCount = safeTasks.filter((t) => t.completed).length;
  const missedCount = safeTasks.filter((t) => t.missed && !t.completed).length;

  const progressPct =
    safeTasks.length > 0 ? Math.round((completedTaskCount / safeTasks.length) * 100) : 0;

  const filteredTasks = safeTasks.filter((t) => {
    if (filter === 'pending') return !t.completed && !t.missed;
    if (filter === 'completed') return t.completed;
    if (filter === 'missed') return t.missed && !t.completed;
    return true;
  });

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddCustomTask({
      title: newTitle.trim(),
      description: newDesc.trim() || 'Self-assigned study session',
      durationMinutes: Math.max(10, Math.min(240, Number(newMinutes) || 30)),
      category: newCategory,
      deliverable: newDeliverable.trim() || 'Completed practice notes or code commit',
    });
    setNewTitle('');
    setNewDesc('');
    setNewDeliverable('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <p className="text-xs font-medium text-blue-400 mb-1.5">
            Module 04 · Daily Study Planner
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Today’s Study Schedule
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Calibrated to your{' '}
            <span className="font-mono tabular-nums text-slate-200">
              {profile.dailyStudyMinutes} min/day
            </span>{' '}
            budget for {profile.targetRole}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0D1424] px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Custom Task
          </button>

          <button
            type="button"
            disabled={loading || isAnyAiBusy}
            onClick={() => onGeneratePlan(safeTasks.length > 0)}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Planning Tasks...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {safeTasks.length > 0 ? 'Regenerate AI Plan' : 'Generate Daily Tasks'}
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <ErrorBanner
          message={error}
          isRateLimit={errorIsRateLimit}
          onRetry={() => onGeneratePlan(safeTasks.length > 0)}
          onOpenDemoMode={onOpenDemoMode}
          onDismiss={onDismissError}
        />
      )}

      {/* Time Budget Bar */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0B1120] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Daily Time Allocation
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Completed{' '}
              <span className="font-mono tabular-nums text-slate-200">
                {completedTaskCount}/{safeTasks.length} tasks
              </span>{' '}
              (<span className="font-mono tabular-nums text-slate-200">{completedMinutes}</span> of{' '}
              <span className="font-mono tabular-nums text-slate-200">{totalMinutes} min</span>{' '}
              scheduled · Daily budget:{' '}
              <span className="font-mono tabular-nums">{profile.dailyStudyMinutes} min</span>)
            </p>
          </div>
          <span className="font-mono text-xl font-bold text-white tabular-nums">
            {progressPct}%
          </span>
        </div>

        <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {missedCount > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-800/80 pt-4 text-xs text-amber-200">
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
              You have {missedCount} missed task{missedCount > 1 ? 's' : ''}. Rebalance them safely
              without overloading tomorrow.
            </span>
            <button
              type="button"
              onClick={onOpenAdaptivePlanner}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 px-3 py-1.5 font-semibold text-amber-200 hover:bg-amber-500/25 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
            >
              <RefreshCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Rebalance in Adaptive Planner
            </button>
          </div>
        )}
      </section>

      {/* Add Custom Task Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="rounded-2xl border border-blue-500/30 bg-[#0D1424] p-6 space-y-4"
        >
          <h3 className="font-display text-base font-semibold text-white">Add Study Task</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-400 mb-1.5">Task Title</label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Solve 3 Sliding Window medium problems"
                className="w-full rounded-xl border border-slate-800 bg-[#060A14] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Duration (minutes)</label>
              <input
                type="number"
                min={10}
                max={240}
                value={newMinutes}
                onChange={(e) => setNewMinutes(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-800 bg-[#060A14] px-3.5 py-2 text-sm font-mono text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Category</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as TaskCategory)}
                className="w-full rounded-xl border border-slate-800 bg-[#060A14] px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                <option value="concept">Concept</option>
                <option value="practice">Practice</option>
                <option value="project">Project</option>
                <option value="revision">Revision</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-400 mb-1.5">Tangible Deliverable</label>
              <input
                type="text"
                value={newDeliverable}
                onChange={(e) => setNewDeliverable(e.target.value)}
                placeholder="e.g., 3 accepted solutions with time complexity notes"
                className="w-full rounded-xl border border-slate-800 bg-[#060A14] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Notes / Description</label>
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Optional study details"
              className="w-full rounded-xl border border-slate-800 bg-[#060A14] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg px-4 py-2 text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
            >
              Save Task
            </button>
          </div>
        </form>
      )}

      {/* Filter Tabs */}
      {safeTasks.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0B1120] border border-slate-800 w-fit max-w-full">
          {(['all', 'pending', 'completed', 'missed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      )}

      {/* Tasks List */}
      {loading && safeTasks.length === 0 ? (
        <div className="space-y-3" aria-busy="true">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-24 rounded-2xl border border-slate-800/80 bg-[#0B1120] animate-pulse"
            />
          ))}
        </div>
      ) : safeTasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-[#0B1120]/60 p-10 text-center space-y-5">
          <div className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">
              No daily tasks generated yet
            </h2>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Generate an achievable study plan strictly within your {profile.dailyStudyMinutes}
              -minute daily schedule, or add a custom task above.
            </p>
          </div>
          <button
            type="button"
            disabled={loading || isAnyAiBusy}
            onClick={() => onGeneratePlan(false)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 transition-all cursor-pointer"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Generate Daily Tasks
          </button>
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-8 text-center space-y-3">
          <p className="text-sm text-slate-400">No tasks in the &ldquo;{filter}&rdquo; filter.</p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="inline-flex items-center rounded-lg bg-slate-800 px-4 py-2 text-xs font-medium text-white hover:bg-slate-700 cursor-pointer"
          >
            Show All Tasks
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-800/90 bg-[#0B1120] divide-y divide-slate-800/80">
          {filteredTasks.map((task) => (
            <div
              key={task.id}
              className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="flex items-start gap-4 min-w-0">
                <button
                  type="button"
                  onClick={() => onToggleTask(task.id)}
                  aria-label={`Mark ${task.title} as ${
                    task.completed ? 'incomplete' : 'completed'
                  }`}
                  className="mt-0.5 shrink-0 cursor-pointer text-slate-400 hover:text-emerald-400 transition-colors"
                >
                  {task.completed ? (
                    <CheckCircle2 className="h-6 w-6 text-emerald-400" />
                  ) : (
                    <Circle className="h-6 w-6" />
                  )}
                </button>

                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="font-mono tabular-nums text-blue-400">
                      {task.durationMinutes} min
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{task.category}</span>
                    {task.missed && !task.completed && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-amber-400">Missed</span>
                      </>
                    )}
                  </div>

                  <h3
                    className={`font-display text-base font-semibold ${
                      task.completed ? 'text-slate-500 line-through' : 'text-white'
                    }`}
                  >
                    {task.title}
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{task.description}</p>
                  <p className="text-xs text-slate-300 pt-0.5">
                    Deliverable: <span className="text-slate-400">{task.deliverable}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-start">
                {!task.completed && (
                  <button
                    type="button"
                    onClick={() => onMarkMissed(task.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      task.missed
                        ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                        : 'border-slate-800 bg-[#060A14] text-slate-300 hover:border-amber-500/40 hover:text-amber-200'
                    }`}
                  >
                    {task.missed ? 'Flagged Missed' : 'Report Missed'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onDeleteTask(task.id)}
                  aria-label={`Delete ${task.title}`}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-800 hover:text-rose-400 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

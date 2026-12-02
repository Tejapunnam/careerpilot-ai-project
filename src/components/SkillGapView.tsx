import { useState } from 'react';
import { Check, Loader2, Search, Sparkles } from 'lucide-react';
import type { SkillGapReport, SkillStatus, StudentProfile } from '../types';
import { ErrorBanner } from './ErrorBanner';

interface SkillGapViewProps {
  profile: StudentProfile;
  skillGap: SkillGapReport | null;
  loading: boolean;
  isAnyAiBusy?: boolean;
  error: string | null;
  errorIsRateLimit?: boolean;
  onAnalyze: (forceRefresh?: boolean) => Promise<void>;
  onUpdateSkillStatus: (skillName: string, newStatus: SkillStatus) => void;
  onOpenDemoMode?: () => void;
  onDismissError: () => void;
}

export function SkillGapView({
  profile,
  skillGap,
  loading,
  isAnyAiBusy = false,
  error,
  errorIsRateLimit = false,
  onAnalyze,
  onUpdateSkillStatus,
  onOpenDemoMode,
  onDismissError,
}: SkillGapViewProps) {
  const [filter, setFilter] = useState<'all' | SkillStatus>('all');
  const [search, setSearch] = useState('');

  const existingSkills = Array.isArray(profile?.existingSkills) ? profile.existingSkills : [];
  const skills = Array.isArray(skillGap?.skills) ? skillGap.skills : [];
  const priorityOrder = Array.isArray(skillGap?.priorityOrder) ? skillGap.priorityOrder : [];
  const filteredSkills = skills.filter((s) => {
    const name = typeof s?.name === 'string' ? s.name : '';
    const category = typeof s?.category === 'string' ? s.category : '';
    const matchesStatus = filter === 'all' || s.status === filter;
    const matchesSearch =
      search.trim() === '' ||
      name.toLowerCase().includes(search.toLowerCase()) ||
      category.toLowerCase().includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const acquiredCount = skills.filter((s) => s.status === 'acquired').length;
  const partialCount = skills.filter((s) => s.status === 'partial').length;
  const missingCount = skills.filter((s) => s.status === 'missing').length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <p className="text-xs font-medium text-violet-400 mb-1.5">
            Module 03 · Skill Gap Analyzer
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {profile.targetRole} Competency Audit
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Comparing your {existingSkills.length} current skills against estimated role
            competency benchmarks.
          </p>
        </div>

        <button
          type="button"
          disabled={loading || isAnyAiBusy}
          onClick={() => onAnalyze(Boolean(skillGap))}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Analyzing Skill Gaps...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {skillGap ? 'Re-Run Skill Audit' : 'Analyze My Skill Gaps'}
            </>
          )}
        </button>
      </div>

      {error && (
        <ErrorBanner
          message={error}
          isRateLimit={errorIsRateLimit}
          onRetry={() => onAnalyze(Boolean(skillGap))}
          onOpenDemoMode={onOpenDemoMode}
          onDismiss={onDismissError}
        />
      )}

      {skillGap &&
        skillGap.targetRole &&
        profile.targetRole &&
        skillGap.targetRole.trim().toLowerCase() !== profile.targetRole.trim().toLowerCase() && (
          <div className="rounded-xl border border-blue-500/30 bg-blue-950/20 px-4 py-3 text-xs text-blue-200 leading-relaxed">
            Currently preserving your skill audit for <strong>{skillGap.targetRole}</strong>. Click{' '}
            <strong>Re-Run Skill Audit</strong> to compare against{' '}
            <strong>{profile.targetRole}</strong> — existing data stays preserved until the new
            analysis succeeds.
          </div>
        )}

      {loading && !skillGap && (
        <div className="space-y-3" aria-busy="true">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-20 rounded-2xl border border-slate-800/80 bg-[#0B1120] animate-pulse"
            />
          ))}
        </div>
      )}

      {!loading && (!skillGap || skills.length === 0) && (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-[#0B1120]/60 p-10 text-center space-y-5">
          <div className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">
              Run your role-specific Skill Gap Audit
            </h2>
            <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
              Gemini AI evaluates your listed technical skills ({existingSkills.join(', ') || 'None yet'}) against estimated requirements for {profile.targetRole}.
            </p>
          </div>
          <button
            type="button"
            disabled={loading || isAnyAiBusy}
            onClick={() => onAnalyze(false)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 transition-all cursor-pointer"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Analyze My Skill Gaps
          </button>
        </div>
      )}

      {skillGap && skills.length > 0 && (
        <div className="space-y-6">
          {/* Summary & Priority Order */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 rounded-2xl border border-slate-800/90 bg-[#0B1120] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-white">
                  Role Benchmark
                </h2>
                <span className="text-xs text-slate-400">
                  {skillGap.source === 'demo'
                    ? 'Sample Demo Data · Offline Estimate'
                    : 'AI-generated estimate'}
                </span>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">{skillGap.roleOverview}</p>
              <div className="grid grid-cols-3 gap-4 border-t border-slate-800/80 pt-4 text-sm">
                <div>
                  <p className="font-mono text-2xl font-bold text-emerald-400 tabular-nums">
                    {acquiredCount}
                  </p>
                  <p className="text-xs text-slate-400">Acquired</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-amber-400 tabular-nums">
                    {partialCount}
                  </p>
                  <p className="text-xs text-slate-400">Needs Depth</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-rose-400 tabular-nums">
                    {missingCount}
                  </p>
                  <p className="text-xs text-slate-400">Missing</p>
                </div>
              </div>
            </section>

            <section className="lg:col-span-5 rounded-2xl border border-slate-800/90 bg-[#0B1120] p-6 space-y-3">
              <h2 className="font-display text-base font-semibold text-white">
                Recommended Learning Priority
              </h2>
              <ol className="space-y-2 text-sm text-slate-300">
                {priorityOrder.slice(0, 6).map((item, idx) => (
                  <li key={item} className="flex items-center gap-3">
                    <span className="font-mono text-xs text-blue-400 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span className="truncate">{item}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          {/* Filter & Search Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0B1120] border border-slate-800 w-fit max-w-full">
              {(['all', 'missing', 'partial', 'acquired'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    filter === tab
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab === 'partial' ? 'Needs Depth' : tab}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter skills..."
                className="w-full rounded-xl border border-slate-800 bg-[#0B1120] pl-9 pr-4 py-2 text-xs text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Skills Table/List */}
          <div className="rounded-2xl border border-slate-800/90 bg-[#0B1120] divide-y divide-slate-800/80">
            {filteredSkills.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                No skills match your current filter.
              </div>
            ) : (
              filteredSkills.map((skill) => {
                const statusLabel =
                  skill.status === 'acquired'
                    ? 'Acquired'
                    : skill.status === 'partial'
                      ? 'Needs Depth'
                      : 'Missing';
                const statusClass =
                  skill.status === 'acquired'
                    ? 'text-emerald-400'
                    : skill.status === 'partial'
                      ? 'text-amber-400'
                      : 'text-rose-400';

                return (
                  <div
                    key={skill.name}
                    className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-900/30 transition-colors"
                  >
                    <div className="space-y-1.5 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span>{skill.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{skill.priority} priority</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">~{skill.estimatedHours} hrs est.</span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-semibold ${statusClass}`}>{statusLabel}</span>
                      </div>

                      <h3 className="font-display text-base font-semibold text-white">
                        {skill.name}
                      </h3>
                      <p className="text-sm text-slate-400 leading-relaxed">{skill.reason}</p>
                      {skill.status !== 'acquired' && (
                        <p className="text-xs text-blue-300 pt-0.5">
                          Next step: {skill.recommendedAction}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {skill.status !== 'acquired' ? (
                        <button
                          type="button"
                          onClick={() => onUpdateSkillStatus(skill.name, 'acquired')}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Mark Acquired
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onUpdateSkillStatus(skill.name, 'partial')}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Move to Review
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

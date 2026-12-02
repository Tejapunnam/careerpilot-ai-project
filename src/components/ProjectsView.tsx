import { useState } from 'react';
import { CheckCircle2, Circle, Loader2, Sparkles } from 'lucide-react';
import type { ProjectTier, RecommendedProject, StudentProfile } from '../types';
import { ErrorBanner } from './ErrorBanner';

interface ProjectsViewProps {
  profile: StudentProfile;
  projects: RecommendedProject[];
  loading: boolean;
  isAnyAiBusy?: boolean;
  error: string | null;
  errorIsRateLimit?: boolean;
  onGenerateProjects: (forceRefresh?: boolean) => Promise<void>;
  onToggleMilestone: (projectId: string, milestoneId: string) => void;
  onOpenDemoMode?: () => void;
  onDismissError: () => void;
}

export function ProjectsView({
  profile,
  projects,
  loading,
  isAnyAiBusy = false,
  error,
  errorIsRateLimit = false,
  onGenerateProjects,
  onToggleMilestone,
  onOpenDemoMode,
  onDismissError,
}: ProjectsViewProps) {
  const [tierFilter, setTierFilter] = useState<'all' | ProjectTier>('all');

  const safeProjects = Array.isArray(projects) ? projects : [];
  const filteredProjects = safeProjects.filter(
    (p) => tierFilter === 'all' || p.tier === tierFilter
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <p className="text-xs font-medium text-violet-400 mb-1.5">
            Module 05 · Project Recommendation Hub
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Portfolio Projects for {profile.targetRole}
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Beginner (foundational), intermediate, and advanced engineering builds with step-by-step
            milestones. Hours shown are AI-generated estimates.
          </p>
        </div>

        <button
          type="button"
          disabled={loading || isAnyAiBusy}
          onClick={() => onGenerateProjects(safeProjects.length > 0)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Curating Projects...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {safeProjects.length > 0 ? 'Refresh Project Ideas' : 'Recommend Projects'}
            </>
          )}
        </button>
      </div>

      {error && (
        <ErrorBanner
          message={error}
          isRateLimit={errorIsRateLimit}
          onRetry={() => onGenerateProjects(safeProjects.length > 0)}
          onOpenDemoMode={onOpenDemoMode}
          onDismiss={onDismissError}
        />
      )}

      {safeProjects.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0B1120] border border-slate-800 w-fit max-w-full">
          {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setTierFilter(tier)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                tierFilter === tier
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tier}
            </button>
          ))}
        </div>
      )}

      {loading && safeProjects.length === 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" aria-busy="true">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-64 rounded-2xl border border-slate-800/80 bg-[#0B1120] animate-pulse"
            />
          ))}
        </div>
      ) : safeProjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-[#0B1120]/60 p-10 text-center space-y-5">
          <div className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">
              No project recommendations yet
            </h2>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Generate beginner-friendly, intermediate, and advanced builds tailored to your branch (
              {profile.branch}) and skill gaps.
            </p>
          </div>
          <button
            type="button"
            disabled={loading || isAnyAiBusy}
            onClick={() => onGenerateProjects(false)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 transition-all cursor-pointer"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Recommend Projects
          </button>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-8 text-center space-y-3">
          <p className="text-sm text-slate-400">
            No recommended projects in the &ldquo;{tierFilter}&rdquo; tier.
          </p>
          <button
            type="button"
            onClick={() => setTierFilter('all')}
            className="inline-flex items-center rounded-lg bg-slate-800 px-4 py-2 text-xs font-medium text-white hover:bg-slate-700 cursor-pointer"
          >
            Show All Tiers
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredProjects.map((project) => {
            const milestones = Array.isArray(project.milestones) ? project.milestones : [];
            const technologies = Array.isArray(project.technologies) ? project.technologies : [];
            const doneCount = milestones.filter((m) => m.completed).length;
            const totalCount = milestones.length;
            const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
            const tierColor =
              project.tier === 'advanced'
                ? 'text-violet-400'
                : project.tier === 'intermediate'
                  ? 'text-blue-400'
                  : 'text-emerald-400';

            return (
              <article
                key={project.id}
                className="rounded-2xl border border-slate-800/90 bg-[#0B1120] p-6 sm:p-7 flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className={`font-semibold capitalize ${tierColor}`}>
                      {project.tier} tier{project.source === 'demo' ? ' · Demo' : ''}
                    </span>
                    <span className="font-mono text-slate-400 tabular-nums">
                      ~{project.estimatedHours} hrs est. · {doneCount}/{totalCount} milestones
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-xl font-bold text-white">{project.title}</h3>
                    <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                      {project.description}
                    </p>
                  </div>

                  <div className="space-y-1 text-xs">
                    <p className="text-slate-400">
                      <span className="font-semibold text-slate-200">Technologies:</span>{' '}
                      {technologies.join(' · ') || 'Standard Stack'}
                    </p>
                    <p className="text-blue-300 leading-relaxed pt-1">
                      Placement Impact: {project.placementValue}
                    </p>
                  </div>
                </div>

                <div className="space-y-3 border-t border-slate-800/80 pt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-300">Implementation Milestones</span>
                    <span className="font-mono text-slate-400 tabular-nums">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-500 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <ul className="space-y-2 pt-1">
                    {milestones.map((ms) => (
                      <li key={ms.id}>
                        <button
                          type="button"
                          onClick={() => onToggleMilestone(project.id, ms.id)}
                          className="w-full flex items-start gap-2.5 text-left text-xs sm:text-sm cursor-pointer group"
                        >
                          {ms.completed ? (
                            <CheckCircle2
                              className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                          ) : (
                            <Circle
                              className="h-4 w-4 text-slate-500 group-hover:text-blue-400 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                          )}
                          <span
                            className={
                              ms.completed ? 'text-slate-500 line-through' : 'text-slate-300'
                            }
                          >
                            {ms.title}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import {
  ArrowRight,
  Compass,
  Layers,
  Target,
  CalendarCheck,
  FolderGit2,
  RefreshCcw,
  MessageSquareText,
  FlaskConical,
} from 'lucide-react';
import type { StudentProfile } from '../types';

interface LandingPageProps {
  existingProfile: StudentProfile | null;
  onStartOnboarding: (presetRole?: string) => void;
  onOpenDashboard: () => void;
  onStartDemo: () => void;
}

const MODULES = [
  {
    num: '01',
    title: 'Student Profile Calibration',
    description:
      'Capture your engineering branch, academic year, current skills, target role, and realistic daily study budget.',
    icon: Compass,
    span: 'lg:col-span-2',
  },
  {
    num: '02',
    title: 'Weekly AI Career Roadmap',
    description:
      'Structured weekly milestones with specific topics, learning objectives, and practical engineering exercises.',
    icon: Layers,
    span: 'lg:col-span-1',
  },
  {
    num: '03',
    title: 'Skill Gap Analyzer',
    description:
      'Compare your existing technical skills directly against hiring expectations to uncover missing priorities.',
    icon: Target,
    span: 'lg:col-span-1',
  },
  {
    num: '04',
    title: 'Daily Study Planner',
    description:
      'Focused daily tasks calibrated strictly to your available minutes so every study session ends with a deliverable.',
    icon: CalendarCheck,
    span: 'lg:col-span-1',
  },
  {
    num: '05',
    title: 'Project Recommendation Hub',
    description:
      'Beginner, intermediate, and advanced portfolio projects complete with tech stacks and build milestones.',
    icon: FolderGit2,
    span: 'lg:col-span-1',
  },
  {
    num: '06',
    title: 'Adaptive Planner & AI Mentor',
    description:
      'Report missed days during exams or lab weeks to rebalance your remaining schedule without overload, backed by an AI career mentor.',
    icon: RefreshCcw,
    span: 'lg:col-span-3',
  },
];

const CAREER_TRACKS = [
  {
    role: 'Full-Stack Software Engineer',
    branches: 'CSE · IT · ECE',
    focus: 'TypeScript, React, REST APIs, Databases, System Design & DSA',
  },
  {
    role: 'Backend & Distributed Systems Engineer',
    branches: 'CSE · IT',
    focus: 'Node.js/Go/Java, PostgreSQL, Caching, Queues, Concurrency & Cloud',
  },
  {
    role: 'AI / Machine Learning Engineer',
    branches: 'CSE · AI & DS · ECE',
    focus: 'Python, PyTorch, Applied ML Pipelines, Model Evaluation & LLM Apps',
  },
  {
    role: 'Cloud & DevOps Engineer',
    branches: 'CSE · IT · EEE',
    focus: 'Linux, Docker, Kubernetes, CI/CD, Terraform & Cloud Run Architecture',
  },
  {
    role: 'Embedded Systems / VLSI Engineer',
    branches: 'ECE · EEE · Instrumentation',
    focus: 'Embedded C, RTOS, Microcontrollers, Verilog & Hardware Interfaces',
  },
  {
    role: 'Data Engineer & Analytics',
    branches: 'CSE · IT · Mechanical · Industrial',
    focus: 'SQL, Python ETL, Data Modeling, Warehousing & Pipeline Orchestration',
  },
];

export function LandingPage({
  existingProfile,
  onStartOnboarding,
  onOpenDashboard,
  onStartDemo,
}: LandingPageProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <div className="min-h-screen bg-[#060A14] text-slate-100 flex flex-col">
      {/* Top Bar: 3-zone contract */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#060A14]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            CareerPilot AI
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400">
            <a
              href="#modules"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Modules
            </a>
            <a
              href="#workflow"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#tracks"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Career Tracks
            </a>
            <a
              href="#mentor-preview"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              AI Mentor
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onStartDemo}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs sm:text-sm font-medium text-amber-200 hover:bg-amber-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              Demo Mode
            </button>
            <button
              type="button"
              onClick={existingProfile ? onOpenDashboard : () => onStartOnboarding()}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              {existingProfile ? 'Open Dashboard' : 'Start Career Plan'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split */}
        <section className="mx-auto max-w-7xl px-6 pt-14 pb-20 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-7">
              <p className="text-sm font-medium text-blue-400">
                Built for Engineering Students · Placement & Skill Architecture
              </p>

              <h1
                className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight text-white leading-[1.08]"
                style={{ textWrap: 'balance' }}
              >
                Turn Career Confusion Into Career Clarity.
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                Stop guessing which frameworks, DSA topics, or projects actually matter for your
                branch and graduation timeline. CareerPilot AI builds a week-by-week engineering
                roadmap, pinpoints your exact skill gaps, and adapts when college exams disrupt your
                schedule.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => onStartOnboarding()}
                  className="inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/40 hover:from-blue-500 hover:to-violet-500 transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                >
                  {existingProfile ? 'Recalibrate Profile' : 'Build My Career Roadmap'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                {existingProfile ? (
                  <button
                    type="button"
                    onClick={onOpenDashboard}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-5 py-3.5 text-sm font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Continue as {existingProfile.name}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onStartDemo}
                    className="inline-flex items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-5 py-3.5 text-sm font-medium text-amber-200 hover:bg-amber-500/20 hover:text-amber-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FlaskConical className="h-4 w-4" aria-hidden="true" />
                    Explore Demo Mode
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-6 border-t border-slate-800/80 pt-6 text-sm">
                <div>
                  <p className="font-mono text-lg font-semibold text-white tabular-nums">6 Weeks</p>
                  <p className="text-xs text-slate-400 mt-0.5">Structured milestones</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-semibold text-white tabular-nums">3 Tiers</p>
                  <p className="text-xs text-slate-400 mt-0.5">Portfolio project hub</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-semibold text-white tabular-nums">Adaptive</p>
                  <p className="text-xs text-slate-400 mt-0.5">Exam-safe rescheduling</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="relative w-full overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1120] min-h-[300px] lg:min-h-[440px]">
                {!imageError ? (
                  <img
                    src="/src/assets/images/hero_career_pilot_1796215395567.jpg"
                    alt="Engineering workstation displaying structured system architecture diagrams and milestone timelines"
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    className="h-full w-full object-cover object-center"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0B1120] via-[#0F172A] to-[#131C33] p-8 text-center">
                    <Compass className="h-12 w-12 text-blue-400 mb-3" aria-hidden="true" />
                    <p className="font-display text-lg font-semibold text-white">
                      CareerPilot AI Workspace
                    </p>
                    <p className="text-sm text-slate-400 mt-1 max-w-xs">
                      Structured engineering roadmaps, skill gap diagnostics, and adaptive planning.
                    </p>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060A14]/90 via-[#060A14]/20 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-slate-200">
                  <span>Powered by Gemini AI · Real-time Skill Diagnostics</span>
                  <span className="font-mono text-blue-300">Branch-Aware Planning</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Modules Bento */}
        <section id="modules" className="border-t border-slate-800/80 bg-[#080D1A] py-20">
          <div className="mx-auto max-w-7xl px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-medium text-violet-400 mb-2">
                Integrated Engineering Career Suite
              </p>
              <h2
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                Every step from branch confusion to placement readiness.
              </h2>
              <p className="text-slate-400 mt-3 text-base leading-relaxed">
                Each module reads from your student profile and updates your readiness metrics as
                you complete topics, projects, and daily tasks.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {MODULES.map((mod) => {
                const Icon = mod.icon;
                return (
                  <div
                    key={mod.num}
                    className={`rounded-2xl border border-slate-800/90 bg-[#0D1424] p-7 flex flex-col justify-between gap-6 hover:border-blue-500/40 transition-colors ${mod.span}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        {mod.num}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-semibold text-white">
                        {mod.title}
                      </h3>
                      <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                        {mod.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Workflow Mechanism */}
        <section id="workflow" className="border-t border-slate-800/80 py-20">
          <div className="mx-auto max-w-7xl px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-5">
                <p className="text-xs font-medium text-blue-400 mb-2">How It Works</p>
                <h2
                  className="font-display text-3xl font-bold tracking-tight text-white"
                  style={{ textWrap: 'balance' }}
                >
                  Built around real student constraints, not idealized schedules.
                </h2>
                <p className="mt-4 text-sm sm:text-base text-slate-400 leading-relaxed">
                  Generic roadmaps assume 8 hours of free time every day. CareerPilot AI respects
                  your semester workload, adapts when you miss days, and keeps daily study goals
                  strictly inside your time budget.
                </p>
              </div>

              <div className="lg:col-span-7 divide-y divide-slate-800/80 border-y border-slate-800/80">
                <div className="py-6 flex gap-6">
                  <span className="font-mono text-sm font-semibold text-blue-400 tabular-nums shrink-0 pt-0.5">
                    01.
                  </span>
                  <div>
                    <h3 className="font-display text-base font-semibold text-white">
                      Profile & Skill Baseline
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">
                      Enter your branch, academic year, skills you already know, and daily minutes
                      available. Nothing gets duplicated or over-scheduled.
                    </p>
                  </div>
                </div>
                <div className="py-6 flex gap-6">
                  <span className="font-mono text-sm font-semibold text-violet-400 tabular-nums shrink-0 pt-0.5">
                    02.
                  </span>
                  <div>
                    <h3 className="font-display text-base font-semibold text-white">
                      Gap Analysis & Portfolio Architecture
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">
                      See which critical skills you lack for your target role and build tiered
                      projects with step-by-step engineering milestones.
                    </p>
                  </div>
                </div>
                <div className="py-6 flex gap-6">
                  <span className="font-mono text-sm font-semibold text-blue-400 tabular-nums shrink-0 pt-0.5">
                    03.
                  </span>
                  <div>
                    <h3 className="font-display text-base font-semibold text-white">
                      Adaptive Re-Scheduling & Mentor Feedback
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">
                      Missed tasks during midterms? Report them to automatically spread missed
                      topics across upcoming days without exceeding your daily cap.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Engineering Tracks */}
        <section id="tracks" className="border-t border-slate-800/80 bg-[#080D1A] py-20">
          <div className="mx-auto max-w-7xl px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-medium text-violet-400 mb-2">Role Calibration</p>
                <h2 className="font-display text-3xl font-bold tracking-tight text-white">
                  Choose a target track to start immediately
                </h2>
              </div>
              <p className="text-sm text-slate-400 max-w-md">
                Click any engineering track below to pre-fill your target role in onboarding, or
                define a custom role inside the workspace.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {CAREER_TRACKS.map((track) => (
                <button
                  key={track.role}
                  type="button"
                  onClick={() => onStartOnboarding(track.role)}
                  className="group text-left rounded-xl border border-slate-800 bg-[#0D1424] p-6 hover:border-blue-500/50 hover:bg-[#111A2E] transition-all cursor-pointer flex flex-col justify-between gap-4"
                >
                  <div>
                    <p className="text-xs text-slate-400 mb-2">{track.branches}</p>
                    <h3 className="font-display text-base font-semibold text-white group-hover:text-blue-300 transition-colors">
                      {track.role}
                    </h3>
                    <p className="mt-2 text-sm text-slate-400 leading-relaxed">{track.focus}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 group-hover:text-blue-300">
                    Select this track
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* AI Mentor CTA Band */}
        <section id="mentor-preview" className="border-t border-slate-800/80 py-20">
          <div className="mx-auto max-w-5xl px-6">
            <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0D1424] via-[#0F172A] to-[#161332] p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
              <div className="space-y-3 max-w-xl">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-violet-300">
                  <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                  <span>Context-Aware AI Career Mentor</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  Ready to replace placement anxiety with a clear weekly execution plan?
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  Set up your engineering profile in under a minute and generate your first AI
                  roadmap and skill gap diagnostic.
                </p>
              </div>
              <button
                type="button"
                onClick={existingProfile ? onOpenDashboard : () => onStartOnboarding()}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {existingProfile ? 'Go to Workspace' : 'Start Onboarding'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 bg-[#060A14] py-8">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-6 text-xs text-slate-500">
          <p className="text-slate-400 font-medium">
            CareerPilot AI · Turn Career Confusion Into Career Clarity
          </p>
          <p>Engineering Career Guidance Prototype · Stored Locally in Browser</p>
        </div>
      </footer>
    </div>
  );
}

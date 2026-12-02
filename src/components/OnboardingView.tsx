import { useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  FlaskConical,
  Loader2,
  Plus,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AcademicYear, ExperienceLevel, StudentProfile } from '../types';

export type ProfileSaveMode = 'keep' | 'regenerate-roadmap';

interface OnboardingViewProps {
  existingProfile: StudentProfile | null;
  hasGeneratedData: boolean;
  isDemoMode?: boolean;
  isAiBusy?: boolean;
  presetRole?: string;
  onSaveProfile: (profile: StudentProfile, mode: ProfileSaveMode) => Promise<void>;
  onResetAll: () => void;
  onActivateDemoMode?: () => void;
}

const BRANCH_OPTIONS = [
  'Computer Science & Engineering (CSE)',
  'Information Technology (IT)',
  'Artificial Intelligence & Data Science',
  'Electronics & Communication (ECE)',
  'Electrical & Electronics (EEE)',
  'Mechanical Engineering',
  'Civil Engineering',
  'Aerospace / Mechatronics',
];

const ACADEMIC_YEARS: AcademicYear[] = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  'Final Year',
  'Recent Graduate',
];

const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  'Complete Beginner',
  'Foundational (Academic Only)',
  'Intermediate (Built Projects)',
  'Placement-Ready (Seeking Edge)',
];

const ROLE_PRESETS = [
  'Full-Stack Software Engineer',
  'Backend & Distributed Systems Engineer',
  'AI / Machine Learning Engineer',
  'Data Engineer & Analytics',
  'Cloud & DevOps Engineer',
  'Embedded Systems / VLSI Engineer',
  'Cybersecurity Analyst',
  'SDE Intern (Campus Placements)',
];

const COMMON_SKILLS = [
  'C',
  'C++',
  'Python',
  'Java',
  'JavaScript',
  'TypeScript',
  'HTML/CSS',
  'React',
  'Node.js',
  'SQL',
  'Git',
  'Data Structures & Algorithms',
  'Linux',
  'Docker',
  'MATLAB',
  'Verilog',
];

const STUDY_TIME_OPTIONS = [
  { minutes: 30, label: '30 min / day' },
  { minutes: 60, label: '1 hour / day' },
  { minutes: 90, label: '1.5 hours / day' },
  { minutes: 120, label: '2 hours / day' },
  { minutes: 180, label: '3 hours / day' },
  { minutes: 240, label: '4 hours / day' },
];

function normalizeRole(role: string): string {
  return role.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function OnboardingView({
  existingProfile,
  hasGeneratedData,
  isDemoMode = false,
  isAiBusy = false,
  presetRole,
  onSaveProfile,
  onResetAll,
  onActivateDemoMode,
}: OnboardingViewProps) {
  const initialIsCustomBranch = Boolean(
    existingProfile?.branch && !BRANCH_OPTIONS.includes(existingProfile.branch)
  );

  const [name, setName] = useState(
    existingProfile?.name && existingProfile.name !== 'Engineering Student'
      ? existingProfile.name
      : ''
  );
  const [branch, setBranch] = useState(
    existingProfile?.branch
      ? initialIsCustomBranch
        ? '__custom__'
        : existingProfile.branch
      : ''
  );
  const [customBranch, setCustomBranch] = useState(
    initialIsCustomBranch ? existingProfile?.branch ?? '' : ''
  );
  const [academicYear, setAcademicYear] = useState<AcademicYear | ''>(
    existingProfile?.academicYear ?? ''
  );
  const [existingSkills, setExistingSkills] = useState<string[]>(
    existingProfile?.existingSkills ?? []
  );
  const [skillInput, setSkillInput] = useState('');
  const [targetRole, setTargetRole] = useState(
    presetRole || existingProfile?.targetRole || ''
  );
  const [dailyStudyMinutes, setDailyStudyMinutes] = useState<number>(
    existingProfile?.dailyStudyMinutes ?? 60
  );
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel | ''>(
    existingProfile?.experienceLevel ?? ''
  );
  const [autoGenerateInitial, setAutoGenerateInitial] = useState(!existingProfile);
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [pendingRoleChangeProfile, setPendingRoleChangeProfile] =
    useState<StudentProfile | null>(null);

  const isCustomBranch = branch === '__custom__';

  const addSkill = (rawSkill: string) => {
    const trimmed = rawSkill.trim();
    if (!trimmed) return;
    if (existingSkills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setSkillInput('');
      return;
    }
    setExistingSkills((prev) => [...prev, trimmed]);
    setSkillInput('');
  };

  const togglePresetSkill = (skill: string) => {
    const exists = existingSkills.some((s) => s.toLowerCase() === skill.toLowerCase());
    if (exists) {
      setExistingSkills((prev) => prev.filter((s) => s.toLowerCase() !== skill.toLowerCase()));
    } else {
      setExistingSkills((prev) => [...prev, skill]);
    }
  };

  const handleSkillKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSkill(skillInput);
    }
  };

  const executeSave = async (profile: StudentProfile, mode: ProfileSaveMode) => {
    setSubmitting(true);
    try {
      await onSaveProfile(profile, mode);
      setPendingRoleChangeProfile(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setPendingRoleChangeProfile(null);

    const resolvedBranch = isCustomBranch ? customBranch.trim() : branch.trim();
    const resolvedRole = targetRole.trim();

    if (!academicYear) {
      setValidationError('Please select your current academic year.');
      return;
    }
    if (!resolvedBranch) {
      setValidationError('Please select or enter your engineering branch.');
      return;
    }
    if (!resolvedRole) {
      setValidationError('Please enter or select your target career role.');
      return;
    }
    if (!experienceLevel) {
      setValidationError('Please select your current experience level.');
      return;
    }

    const profile: StudentProfile = {
      name: name.trim() || 'Student',
      branch: resolvedBranch,
      academicYear,
      existingSkills,
      targetRole: resolvedRole,
      dailyStudyMinutes,
      experienceLevel,
      updatedAt: new Date().toISOString(),
    };

    const roleChangedSignificantly =
      Boolean(existingProfile) &&
      hasGeneratedData &&
      normalizeRole(existingProfile!.targetRole) !== normalizeRole(resolvedRole);

    if (roleChangedSignificantly) {
      setPendingRoleChangeProfile(profile);
      return;
    }

    const mode: ProfileSaveMode =
      !existingProfile && autoGenerateInitial ? 'regenerate-roadmap' : 'keep';

    await executeSave(profile, mode);
  };

  const busy = submitting || isAiBusy;

  return (
    <div className="max-w-4xl space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <p className="text-xs font-medium text-blue-400 mb-1.5">
            Module 01 · Student Calibration
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {existingProfile ? 'Update Your Engineering Profile' : 'Tell CareerPilot About Yourself'}
          </h1>
          <p className="mt-2 text-sm text-slate-400 max-w-2xl leading-relaxed">
            Every roadmap, skill gap check, daily study plan, and project suggestion adapts
            directly to these parameters.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!existingProfile && onActivateDemoMode && (
            <button
              type="button"
              disabled={busy}
              onClick={onActivateDemoMode}
              className="inline-flex items-center gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-amber-200 hover:bg-amber-500/20 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              Load Sample Demo Workspace
            </button>
          )}
          {existingProfile && (
            <button
              type="button"
              disabled={busy}
              onClick={onResetAll}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0D1424] px-3.5 py-2 text-xs font-medium text-slate-300 hover:border-rose-500/40 hover:text-rose-200 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {isDemoMode ? 'Exit Demo & Start Clean Profile' : 'Reset Workspace Data'}
            </button>
          )}
        </div>
      </div>

      {isDemoMode && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-100">
          <p className="leading-relaxed">
            You are currently viewing the fictional <strong>Demo Mode</strong> profile. Save your
            own details below to switch to a personal workspace, or click &ldquo;Exit Demo &amp;
            Start Clean Profile&rdquo; to begin empty.
          </p>
        </div>
      )}

      {validationError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-sm text-rose-200"
        >
          {validationError}
        </div>
      )}

      {/* Confirmation prompt when target career role changes significantly */}
      {pendingRoleChangeProfile && existingProfile && (
        <div
          role="dialog"
          aria-labelledby="role-change-heading"
          className="rounded-2xl border border-amber-500/40 bg-[#12182B] p-6 space-y-4 shadow-xl"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1.5">
              <h2 id="role-change-heading" className="font-display text-base font-semibold text-white">
                Confirm Target Career Change
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                You changed your target role from{' '}
                <span className="font-medium text-white">{existingProfile.targetRole}</span> to{' '}
                <span className="font-medium text-blue-300">
                  {pendingRoleChangeProfile.targetRole}
                </span>
                . Your existing roadmap, skill gaps, study tasks, and project milestones remain
                safely preserved until you choose to regenerate individual modules.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={() => executeSave(pendingRoleChangeProfile, 'keep')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              Keep Existing Plans &amp; Save Profile
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => executeSave(pendingRoleChangeProfile, 'regenerate-roadmap')}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:opacity-50 transition-all cursor-pointer"
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Regenerating Roadmap...
                </>
              ) : (
                <>
                  Save &amp; Regenerate Roadmap for New Role
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setPendingRoleChangeProfile(null)}
              className="rounded-xl px-3 py-2 text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Identity & Academic Context */}
        <section className="rounded-2xl border border-slate-800/90 bg-[#0B1120] p-6 sm:p-8 space-y-6">
          <h2 className="font-display text-base font-semibold text-white">
            Academic Background
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label htmlFor="student-name" className="block text-xs font-medium text-slate-300">
                Your Name
              </label>
              <input
                id="student-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className="w-full rounded-xl border border-slate-800 bg-[#060A14] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="academic-year" className="block text-xs font-medium text-slate-300">
                Current Academic Year
              </label>
              <select
                id="academic-year"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value as AcademicYear | '')}
                className="w-full rounded-xl border border-slate-800 bg-[#060A14] px-4 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                <option value="" disabled>
                  Select academic year...
                </option>
                {ACADEMIC_YEARS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="branch-select" className="block text-xs font-medium text-slate-300">
              Engineering Branch
            </label>
            <select
              id="branch-select"
              value={branch}
              onChange={(e) => {
                setBranch(e.target.value);
                if (e.target.value !== '__custom__') {
                  setCustomBranch('');
                }
              }}
              className="w-full rounded-xl border border-slate-800 bg-[#060A14] px-4 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="" disabled>
                Select engineering branch...
              </option>
              {BRANCH_OPTIONS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
              <option value="__custom__">Other Engineering Discipline</option>
            </select>

            {isCustomBranch && (
              <input
                type="text"
                value={customBranch}
                onChange={(e) => setCustomBranch(e.target.value)}
                placeholder="Enter your branch (e.g., Chemical Engineering, Robotics)"
                className="mt-2 w-full rounded-xl border border-slate-800 bg-[#060A14] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            )}
          </div>
        </section>

        {/* Target Role & Study Capacity */}
        <section className="rounded-2xl border border-slate-800/90 bg-[#0B1120] p-6 sm:p-8 space-y-6">
          <h2 className="font-display text-base font-semibold text-white">
            Target Role &amp; Weekly Capacity
          </h2>

          <div className="space-y-3">
            <label htmlFor="target-role" className="block text-xs font-medium text-slate-300">
              Target Career Role
            </label>
            <input
              id="target-role"
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g., Backend Engineer, AI/ML Engineer, Embedded Systems"
              className="w-full rounded-xl border border-slate-800 bg-[#060A14] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
            <div className="flex flex-wrap gap-2 pt-1">
              {ROLE_PRESETS.map((role) => {
                const selected = targetRole.toLowerCase() === role.toLowerCase();
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setTargetRole(role)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-blue-600 text-white'
                        : 'bg-[#060A14] border border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    {role}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div className="space-y-3">
              <span className="block text-xs font-medium text-slate-300">
                Daily Available Study Time
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {STUDY_TIME_OPTIONS.map((opt) => {
                  const selected = dailyStudyMinutes === opt.minutes;
                  return (
                    <button
                      key={opt.minutes}
                      type="button"
                      onClick={() => setDailyStudyMinutes(opt.minutes)}
                      className={`rounded-lg px-3 py-2.5 text-xs font-medium font-mono tabular-nums transition-colors cursor-pointer ${
                        selected
                          ? 'bg-violet-600 text-white border border-violet-400/50'
                          : 'bg-[#060A14] border border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <label
                htmlFor="experience-level"
                className="block text-xs font-medium text-slate-300"
              >
                Current Experience Level
              </label>
              <select
                id="experience-level"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel | '')}
                className="w-full rounded-xl border border-slate-800 bg-[#060A14] px-4 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                <option value="" disabled>
                  Select experience level...
                </option>
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Existing Technical Skills */}
        <section className="rounded-2xl border border-slate-800/90 bg-[#0B1120] p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Existing Technical Skills
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Add languages, frameworks, tools, or core subjects you already know so the Skill Gap
              Analyzer can calibrate accurately.
            </p>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={handleSkillKeyDown}
              placeholder="Type a skill and press Enter (e.g., PostgreSQL, PyTorch, ROS2)"
              className="flex-1 rounded-xl border border-slate-800 bg-[#060A14] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => addSkill(skillInput)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Skill
            </button>
          </div>

          {existingSkills.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-slate-400">
                Selected Skills ({existingSkills.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {existingSkills.map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => togglePresetSkill(skill)}
                    aria-label={`Remove ${skill}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-500/15 px-3 py-1.5 text-xs font-medium text-blue-200 hover:bg-rose-500/20 hover:border-rose-500/40 hover:text-rose-200 transition-colors cursor-pointer"
                  >
                    <span>{skill}</span>
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2 border-t border-slate-800/80 pt-4">
            <p className="text-xs text-slate-400">Quick-Toggle Common Engineering Skills</p>
            <div className="flex flex-wrap gap-2">
              {COMMON_SKILLS.map((skill) => {
                const active = existingSkills.some(
                  (s) => s.toLowerCase() === skill.toLowerCase()
                );
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => togglePresetSkill(skill)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-700 text-white'
                        : 'bg-[#060A14] border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    {active ? `✓ ${skill}` : `+ ${skill}`}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Submit */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-800/90 bg-[#0D1424] p-6">
          {!existingProfile ? (
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={autoGenerateInitial}
                onChange={(e) => setAutoGenerateInitial(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-700 bg-[#060A14] text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-slate-300">
                Automatically generate my initial AI Career Roadmap after saving
              </span>
            </label>
          ) : (
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Minor edits preserve all existing roadmaps, completed tasks, skill checks, and project
              milestones automatically.
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                {!existingProfile && autoGenerateInitial
                  ? 'Saving & Generating Roadmap...'
                  : 'Saving Profile...'}
              </>
            ) : (
              <>
                {!existingProfile && autoGenerateInitial
                  ? 'Save & Generate Roadmap'
                  : 'Save Profile'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

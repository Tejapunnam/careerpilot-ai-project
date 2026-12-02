import {
  LayoutDashboard,
  Map,
  Target,
  CalendarCheck,
  FolderGit2,
  RefreshCcw,
  MessageSquareText,
  UserCog,
  Home,
  X,
} from 'lucide-react';
import type { AppSection, StudentProfile } from '../types';

interface SidebarProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  profile: StudentProfile | null;
  isDemoMode?: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: AppSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'roadmap', label: 'AI Career Roadmap', icon: Map },
  { id: 'skill-gap', label: 'Skill Gap Analyzer', icon: Target },
  { id: 'planner', label: 'Daily Study Planner', icon: CalendarCheck },
  { id: 'projects', label: 'Project Hub', icon: FolderGit2 },
  { id: 'adaptive', label: 'Adaptive Planner', icon: RefreshCcw },
  { id: 'mentor', label: 'AI Career Mentor', icon: MessageSquareText },
  { id: 'onboarding', label: 'Student Profile', icon: UserCog },
];

export function Sidebar({
  activeSection,
  onNavigate,
  profile,
  isDemoMode = false,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (section: AppSection) => {
    onNavigate(section);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-[#080D1A] border-r border-slate-800/80 px-4 py-5">
      <div>
        <div className="flex items-center justify-between px-2 pb-5 border-b border-slate-800/80">
          <button
            type="button"
            onClick={() => handleSelect('landing')}
            className="text-left cursor-pointer group"
          >
            <span className="font-display text-lg font-bold tracking-tight text-white group-hover:text-blue-400 transition-colors">
              CareerPilot AI
            </span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-5 space-y-1" aria-label="Workspace navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            const isLocked = !profile && item.id !== 'onboarding';

            return (
              <button
                key={item.id}
                type="button"
                disabled={isLocked}
                title={isLocked ? 'Complete Student Profile first' : undefined}
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors text-left min-h-[42px] ${
                  isActive
                    ? 'bg-blue-600/15 text-blue-300 border border-blue-500/30 cursor-pointer'
                    : isLocked
                      ? 'text-slate-600 cursor-not-allowed'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100 border border-transparent cursor-pointer'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${isActive ? 'text-blue-400' : ''}`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-slate-800/80 pt-4">
        {profile && (
          <div className="px-2 space-y-1">
            <p className="text-xs font-semibold text-white truncate">{profile.name}</p>
            <p className="text-xs text-slate-400 truncate">
              {profile.branch} · {profile.academicYear}
            </p>
            <p className="text-xs text-blue-400 truncate">{profile.targetRole}</p>
            {isDemoMode && (
              <p className="text-[11px] font-medium text-amber-300 truncate">
                Demo Mode · Sample Data
              </p>
            )}
          </div>
        )}
        <button
          type="button"
          onClick={() => handleSelect('landing')}
          className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-400 hover:bg-slate-800/60 hover:text-white transition-colors cursor-pointer"
        >
          <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Back to Landing Page</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">{navContent}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[82vw] h-full">{navContent}</div>
        </div>
      )}
    </>
  );
}

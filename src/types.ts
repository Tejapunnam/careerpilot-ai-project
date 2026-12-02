export type AcademicYear =
  | '1st Year'
  | '2nd Year'
  | '3rd Year'
  | 'Final Year'
  | 'Recent Graduate';

export type ExperienceLevel =
  | 'Complete Beginner'
  | 'Foundational (Academic Only)'
  | 'Intermediate (Built Projects)'
  | 'Placement-Ready (Seeking Edge)';

export type AppSection =
  | 'landing'
  | 'onboarding'
  | 'dashboard'
  | 'roadmap'
  | 'skill-gap'
  | 'planner'
  | 'projects'
  | 'adaptive'
  | 'mentor';

export interface StudentProfile {
  name: string;
  branch: string;
  academicYear: AcademicYear;
  existingSkills: string[];
  targetRole: string;
  dailyStudyMinutes: number;
  experienceLevel: ExperienceLevel;
  updatedAt: string;
}

export interface RoadmapWeek {
  weekNumber: number;
  title: string;
  focusSummary: string;
  estimatedHours: number;
  topics: string[];
  learningObjectives: string[];
  practicalExercises: string[];
  completed: boolean;
}

export type DataSource = 'live' | 'demo';

export interface CareerRoadmap {
  targetRole: string;
  summary: string;
  totalWeeks: number;
  generatedAt: string;
  weeks: RoadmapWeek[];
  source?: DataSource;
}

export type SkillStatus = 'acquired' | 'partial' | 'missing';
export type SkillPriority = 'critical' | 'important' | 'nice-to-have';

export interface SkillRequirement {
  name: string;
  category: string;
  priority: SkillPriority;
  status: SkillStatus;
  reason: string;
  recommendedAction: string;
  estimatedHours: number;
}

export interface SkillGapReport {
  targetRole: string;
  roleOverview: string;
  generatedAt: string;
  skills: SkillRequirement[];
  priorityOrder: string[];
  source?: DataSource;
}

export type TaskCategory = 'concept' | 'practice' | 'project' | 'revision';

export interface DailyTask {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  category: TaskCategory;
  deliverable: string;
  completed: boolean;
  missed: boolean;
  scheduledDay: string;
  source?: DataSource;
}

export type ProjectTier = 'beginner' | 'intermediate' | 'advanced';

export interface ProjectMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface RecommendedProject {
  id: string;
  title: string;
  tier: ProjectTier;
  description: string;
  placementValue: string;
  technologies: string[];
  estimatedHours: number;
  milestones: ProjectMilestone[];
  source?: DataSource;
}

export interface AdaptiveDayPlan {
  dayLabel: string;
  totalMinutes: number;
  tasks: {
    title: string;
    description: string;
    durationMinutes: number;
    category: TaskCategory;
    deliverable: string;
  }[];
}

export interface AdaptivePlanResult {
  strategySummary: string;
  overloadPreventedNote: string;
  generatedAt: string;
  days: AdaptiveDayPlan[];
  source?: DataSource;
}

export interface MentorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  source?: DataSource;
}

export interface CareerPilotState {
  isDemoMode?: boolean;
  profile: StudentProfile | null;
  roadmap: CareerRoadmap | null;
  skillGap: SkillGapReport | null;
  dailyTasks: DailyTask[];
  projects: RecommendedProject[];
  adaptivePlan: AdaptivePlanResult | null;
  mentorMessages: MentorMessage[];
}

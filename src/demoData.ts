import type { CareerPilotState } from './types';

export function createDemoState(): CareerPilotState {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  return {
    isDemoMode: true,
    profile: {
      name: 'Alex Rivera (Demo)',
      branch: 'Computer Science & Engineering (CSE)',
      academicYear: '3rd Year',
      existingSkills: ['Python', 'JavaScript', 'HTML/CSS', 'Git', 'SQL'],
      targetRole: 'Full-Stack Software Engineer',
      dailyStudyMinutes: 90,
      experienceLevel: 'Intermediate (Built Projects)',
      updatedAt: now,
    },
    roadmap: {
      source: 'demo',
      targetRole: 'Full-Stack Software Engineer',
      summary:
        'Sample 6-week roadmap prioritizing TypeScript, backend REST APIs, relational data modeling, and placement DSA at ~9 hours/week.',
      totalWeeks: 6,
      generatedAt: now,
      weeks: [
        {
          weekNumber: 1,
          title: 'TypeScript Foundations & Core DSA Patterns',
          focusSummary: 'Bridge JavaScript to strict TypeScript while solidifying two-pointer and sliding-window patterns.',
          estimatedHours: 9,
          topics: ['Strict TypeScript Interfaces & Generics', 'Two Pointers & Sliding Window', 'Hash Maps'],
          learningObjectives: [
            'Eliminate implicit any types across modules',
            'Solve 8 medium array/string problems under 25 minutes each',
          ],
          practicalExercises: [
            'Refactor an existing JS script to strict TypeScript',
            'Implement an LRU-style frequency counter with O(1) lookup',
          ],
          completed: true,
        },
        {
          weekNumber: 2,
          title: 'Component Architecture & State Management in React',
          focusSummary: 'Build accessible, modular React interfaces with clean data flows and error boundaries.',
          estimatedHours: 9,
          topics: ['Custom Hooks & Derived State', 'Error Boundaries', 'Form Validation & Accessibility'],
          learningObjectives: [
            'Separate API client, storage state, and UI components cleanly',
            'Prevent blank-screen crashes using ErrorBoundary fallbacks',
          ],
          practicalExercises: [
            'Build a filterable task workspace with localStorage persistence',
            'Write unit checks for state normalization helpers',
          ],
          completed: true,
        },
        {
          weekNumber: 3,
          title: 'RESTful Backend APIs, Validation & PostgreSQL Joins',
          focusSummary: 'Design resilient Express APIs backed by indexed SQL schemas and structured error codes.',
          estimatedHours: 9,
          topics: ['Express Middleware & Input Validation', 'SQL Indexing & Foreign Keys', 'REST Status Codes'],
          learningObjectives: [
            'Design normalized 3NF tables with parameterized queries',
            'Handle 400/429/500 API errors predictably',
          ],
          practicalExercises: [
            'Create an Express API with Zod/manual validation and pagination',
            'Benchmark an indexed vs non-indexed SQL query',
          ],
          completed: false,
        },
        {
          weekNumber: 4,
          title: 'Authentication, Caching & Trees/Graphs DSA',
          focusSummary: 'Implement session/JWT security patterns alongside BFS/DFS traversal drills.',
          estimatedHours: 9,
          topics: ['JWT vs Session Cookies', 'Server-Side Caching & Rate Limiting', 'Trees & Graph BFS/DFS'],
          learningObjectives: [
            'Protect private API routes with server-side auth middleware',
            'Solve 6 tree and graph traversal interview problems',
          ],
          practicalExercises: [
            'Add per-route rate limiting and TTL response caching',
            'Implement shortest-path BFS on a dependency graph',
          ],
          completed: false,
        },
        {
          weekNumber: 5,
          title: 'Testing, Docker Containers & System Design Basics',
          focusSummary: 'Package full-stack services cleanly for Cloud Run and write integration smoke tests.',
          estimatedHours: 9,
          topics: ['Integration Testing', 'Multi-Stage Dockerfiles', 'Caching & Load Balancing'],
          learningObjectives: [
            'Containerize a Node + Vite full-stack app with <250MB image size',
            'Explain horizontal scaling and stateless API design in interviews',
          ],
          practicalExercises: [
            'Write a Dockerfile listening on process.env.PORT (0.0.0.0)',
            'Create an automated /api/health smoke check',
          ],
          completed: false,
        },
        {
          weekNumber: 6,
          title: 'Portfolio Polish & Mock Technical Interviews',
          focusSummary: 'Finalize capstone README architecture diagrams, quantify impact metrics, and rehearse system walkthroughs.',
          estimatedHours: 9,
          topics: ['STAR Behavioral Stories', 'Architecture Walkthroughs', 'Dynamic Programming Essentials'],
          learningObjectives: [
            'Present 2 projects with measurable latency/reliability trade-offs',
            'Complete 2 timed 45-minute mock coding + design rounds',
          ],
          practicalExercises: [
            'Draft architecture diagram and quantified resume bullets',
            'Run timed mock interview with AI Career Mentor',
          ],
          completed: false,
        },
      ],
    },
    skillGap: {
      source: 'demo',
      targetRole: 'Full-Stack Software Engineer',
      roleOverview:
        'Sample competency benchmark comparing foundational web + SQL skills against typical entry-level Full-Stack Software Engineer expectations.',
      generatedAt: now,
      priorityOrder: [
        'TypeScript',
        'REST API Design & Node/Express',
        'React Component Architecture',
        'Data Structures & Algorithms',
        'Automated Testing',
        'Docker & Cloud Deployment',
      ],
      skills: [
        {
          name: 'JavaScript & DOM Fundamentals',
          category: 'Language',
          priority: 'critical',
          status: 'acquired',
          reason: 'Listed in existing profile skills and core to frontend/Node workflows.',
          recommendedAction: 'Keep sharp with async/await edge-case drills.',
          estimatedHours: 4,
        },
        {
          name: 'Relational SQL & Schema Design',
          category: 'Databases',
          priority: 'critical',
          status: 'acquired',
          reason: 'Existing SQL knowledge covers CRUD; reinforce indexing and query plans.',
          recommendedAction: 'Practice multi-table joins and EXPLAIN ANALYZE.',
          estimatedHours: 6,
        },
        {
          name: 'TypeScript',
          category: 'Language',
          priority: 'critical',
          status: 'partial',
          reason: 'JavaScript foundation exists, but production teams expect strict TypeScript typing.',
          recommendedAction: 'Type API responses, discriminated unions, and React props.',
          estimatedHours: 12,
        },
        {
          name: 'React Component Architecture',
          category: 'Frontend',
          priority: 'critical',
          status: 'partial',
          reason: 'Needs deeper mastery of state synchronization, hooks, and error boundaries.',
          recommendedAction: 'Build a multi-view stateful dashboard with clean state separation.',
          estimatedHours: 16,
        },
        {
          name: 'REST API Design & Node/Express',
          category: 'Backend',
          priority: 'critical',
          status: 'missing',
          reason: 'Essential for owning end-to-end features, validation, and rate limiting.',
          recommendedAction: 'Build an Express API with structured error handling and TTL caching.',
          estimatedHours: 18,
        },
        {
          name: 'Data Structures & Algorithms',
          category: 'CS Fundamentals',
          priority: 'critical',
          status: 'partial',
          reason: 'Campus and entry-level interviews screen heavily on trees, graphs, and hash maps.',
          recommendedAction: 'Solve 3 pattern-focused problems 4 days/week.',
          estimatedHours: 24,
        },
        {
          name: 'Automated Testing (Unit & Integration)',
          category: 'Engineering Quality',
          priority: 'important',
          status: 'missing',
          reason: 'Demonstrates production maturity beyond toy student apps.',
          recommendedAction: 'Add smoke and API contract tests to your main project.',
          estimatedHours: 10,
        },
        {
          name: 'Docker & Cloud Deployment',
          category: 'Infrastructure',
          priority: 'nice-to-have',
          status: 'missing',
          reason: 'Deploying live services on Cloud Run differentiates student portfolios.',
          recommendedAction: 'Containerize your full-stack app and configure health checks.',
          estimatedHours: 8,
        },
      ],
    },
    dailyTasks: [
      {
        id: 'demo-task-1',
        title: 'Type Express request/response DTOs in TypeScript',
        description: 'Define strict interfaces for API payloads and verify zero tsc --noEmit errors.',
        durationMinutes: 30,
        category: 'concept',
        deliverable: 'Compiled types.ts with strict validation helper',
        completed: true,
        missed: false,
        scheduledDay: today,
        source: 'demo',
      },
      {
        id: 'demo-task-2',
        title: 'Solve 2 Hash Map + Sliding Window problems',
        description: 'Focus on clean O(n) solutions and write down time/space complexity.',
        durationMinutes: 30,
        category: 'practice',
        deliverable: '2 accepted solutions with complexity notes',
        completed: false,
        missed: false,
        scheduledDay: today,
        source: 'demo',
      },
      {
        id: 'demo-task-3',
        title: 'Add PostgreSQL pagination endpoint to project API',
        description: 'Implement limit/offset validation and test edge cases with curl.',
        durationMinutes: 30,
        category: 'project',
        deliverable: 'Working /api/items?page=1 endpoint verified locally',
        completed: false,
        missed: true,
        scheduledDay: today,
        source: 'demo',
      },
    ],
    projects: [
      {
        id: 'demo-proj-1',
        source: 'demo',
        tier: 'beginner',
        title: 'CLI Log & Error Analyzer',
        description:
          'A single-module Python or Node CLI tool that parses server logs, groups HTTP error spikes by endpoint, and exports a clean Markdown incident summary.',
        placementValue:
          'Shows foundational file I/O, parsing, hash-map aggregation, and clean CLI design without heavy infrastructure overhead.',
        technologies: ['Python', 'JSON/CSV Parsing', 'Unit Tests'],
        estimatedHours: 10,
        milestones: [
          { id: 'dm-1-1', title: 'Parse timestamped log lines via regex', completed: true },
          { id: 'dm-1-2', title: 'Aggregate 4xx/5xx error counts per route', completed: true },
          { id: 'dm-1-3', title: 'Generate Markdown latency & error summary report', completed: false },
          { id: 'dm-1-4', title: 'Add unit tests for malformed log lines', completed: false },
        ],
      },
      {
        id: 'demo-proj-2',
        source: 'demo',
        tier: 'beginner',
        title: 'Interactive Sorting & Pathfinding Visualizer',
        description:
          'A browser-based canvas visualizer stepping through BFS, DFS, and Merge Sort frame-by-frame with adjustable speed controls.',
        placementValue:
          'Turns foundational algorithm knowledge into an interactive visual portfolio piece.',
        technologies: ['JavaScript', 'HTML/CSS', 'Algorithm Visualization'],
        estimatedHours: 12,
        milestones: [
          { id: 'dm-2-1', title: 'Render grid/array state cleanly on screen', completed: true },
          { id: 'dm-2-2', title: 'Implement step-by-step BFS and DFS queue state', completed: false },
          { id: 'dm-2-3', title: 'Add play/pause/step speed controls', completed: false },
          { id: 'dm-2-4', title: 'Display live comparison & visited-node counters', completed: false },
        ],
      },
      {
        id: 'demo-proj-3',
        source: 'demo',
        tier: 'intermediate',
        title: 'Campus Placement Tracker & Mock Interview Log',
        description:
          'Full-stack React + Express + SQL tracker for logging coding rounds, company skill patterns, and study reminders.',
        placementValue:
          'Demonstrates REST API design, relational schema modeling, and stateful React workflows.',
        technologies: ['TypeScript', 'React', 'Express', 'SQL'],
        estimatedHours: 22,
        milestones: [
          { id: 'dm-3-1', title: 'Design normalized SQL tables for rounds and questions', completed: false },
          { id: 'dm-3-2', title: 'Build CRUD REST endpoints with validation', completed: false },
          { id: 'dm-3-3', title: 'Create filterable frontend dashboard', completed: false },
          { id: 'dm-3-4', title: 'Add CSV export and integration smoke tests', completed: false },
        ],
      },
      {
        id: 'demo-proj-4',
        source: 'demo',
        tier: 'intermediate',
        title: 'Rate-Limited URL Shortener with Analytics',
        description:
          'REST service generating collision-safe short codes with IP rate limiting and click-count aggregation.',
        placementValue:
          'Covers backend trade-offs, hashing/base62 encoding, and abuse protection frequently asked in interviews.',
        technologies: ['Node.js', 'TypeScript', 'SQL', 'REST API'],
        estimatedHours: 20,
        milestones: [
          { id: 'dm-4-1', title: 'Implement Base62 deterministic short-code generator', completed: false },
          { id: 'dm-4-2', title: 'Persist links and click events in SQL', completed: false },
          { id: 'dm-4-3', title: 'Enforce sliding-window rate limit middleware', completed: false },
          { id: 'dm-4-4', title: 'Build analytics summary endpoint & dashboard', completed: false },
        ],
      },
      {
        id: 'demo-proj-5',
        source: 'demo',
        tier: 'advanced',
        title: 'Distributed Task Queue & Webhook Worker',
        description:
          'Fault-tolerant background job runner with exponential backoff retries, dead-letter handling, and live status dashboard.',
        placementValue:
          'Strong system design talking point for backend and full-stack placement interviews.',
        technologies: ['TypeScript', 'Node.js', 'PostgreSQL', 'Docker'],
        estimatedHours: 36,
        milestones: [
          { id: 'dm-5-1', title: 'Design idempotent job schema and worker lease locking', completed: false },
          { id: 'dm-5-2', title: 'Implement exponential backoff and dead-letter queue', completed: false },
          { id: 'dm-5-3', title: 'Add health metrics endpoint and live React monitor', completed: false },
          { id: 'dm-5-4', title: 'Containerize API + worker for Cloud Run deployment', completed: false },
        ],
      },
      {
        id: 'demo-proj-6',
        source: 'demo',
        tier: 'advanced',
        title: 'Collaborative Markdown Spec Editor with Versioning',
        description:
          'Real-time synchronized engineering spec editor featuring diff snapshots, role access checks, and audit trails.',
        placementValue:
          'Showcases WebSocket state sync, conflict handling, and clean full-stack architecture.',
        technologies: ['React', 'TypeScript', 'WebSockets', 'PostgreSQL'],
        estimatedHours: 40,
        milestones: [
          { id: 'dm-6-1', title: 'Build Markdown previewer and snapshot diffing', completed: false },
          { id: 'dm-6-2', title: 'Implement WebSocket room broadcast and reconnect sync', completed: false },
          { id: 'dm-6-3', title: 'Persist version history and restore actions', completed: false },
          { id: 'dm-6-4', title: 'Add automated end-to-end sync tests', completed: false },
        ],
      },
    ],
    adaptivePlan: {
      source: 'demo',
      strategySummary:
        'Sample recovery schedule redistributing your missed pagination endpoint task alongside pending DSA practice without exceeding 90 minutes/day.',
      overloadPreventedNote:
        'Completed task ("Type Express request/response DTOs in TypeScript") is preserved and excluded from rescheduling; every recovery day stays <= 90 minutes.',
      generatedAt: now,
      days: [
        {
          dayLabel: 'Day 1 (Sample)',
          totalMinutes: 90,
          tasks: [
            {
              title: 'Add PostgreSQL pagination endpoint to project API',
              description: 'Recovered from missed schedule: implement limit/offset validation and curl checks.',
              durationMinutes: 45,
              category: 'project',
              deliverable: 'Working paginated endpoint with boundary checks',
            },
            {
              title: 'Solve 2 Hash Map + Sliding Window problems',
              description: 'Focused 45-minute coding drill to keep DSA momentum steady.',
              durationMinutes: 45,
              category: 'practice',
              deliverable: '2 accepted solutions with complexity notes',
            },
          ],
        },
        {
          dayLabel: 'Day 2 (Sample)',
          totalMinutes: 75,
          tasks: [
            {
              title: 'Write Express error-handling middleware tests',
              description: 'Verify 400 and 404 responses return consistent JSON error payloads.',
              durationMinutes: 45,
              category: 'project',
              deliverable: 'Verified test script passing against local server',
            },
            {
              title: 'Review SQL composite indexing notes',
              description: 'Short spaced-repetition review of B-tree index lookup order.',
              durationMinutes: 30,
              category: 'revision',
              deliverable: '1-page quick reference cheat sheet',
            },
          ],
        },
      ],
    },
    mentorMessages: [
      {
        id: 'demo-msg-1',
        role: 'user',
        content: 'How should I prioritize Week 3 alongside my 90 min/day budget?',
        timestamp: now,
        source: 'demo',
      },
      {
        id: 'demo-msg-2',
        role: 'assistant',
        source: 'demo',
        timestamp: now,
        content: `### Sample Demo Guidance (Alex Rivera · Full-Stack Track)

You have already completed **Weeks 1–2** and your **TypeScript DTO** task today. Since **REST API Design** and **Automated Testing** are your primary missing skills, split your **90 min/day** into two focused blocks:

| Block | Duration | Focus |
| --- | --- | --- |
| Backend Build | 50 min | Finish your paginated Express + SQL endpoint |
| DSA Practice | 40 min | 2 medium Hash Map / Sliding Window drills |

- Keep completed tasks checked off and use **Adaptive Planner** if lab deadlines cause a slip.
- Note: *Readiness percentages and hour estimates are planning estimates, not guaranteed placement outcomes.*

\`\`\`bash
curl -s "http://localhost:3000/api/health"
\`\`\``,
      },
    ],
  };
}

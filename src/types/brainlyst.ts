export type SubjectName = 'Physics' | 'Chemistry' | 'Botany' | 'Zoology';
export type TodoSubject = SubjectName | 'General';
export type ActivityType = 'lecture' | 'practice' | 'revision';
export type PriorityLevel = 'low' | 'medium' | 'high';
export type ProgressStatus = 'not_started' | 'in_progress' | 'completed';
export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'mixed';
export type AcademicLevel =
  | 'Class 9'
  | 'Class 10'
  | 'Class 11'
  | 'Class 12'
  | 'Drop Year'
  | 'College'
  | 'Other';
export type ExamGoalType = 'neet' | 'school' | 'other' | 'undecided';

export type AppRoute =
  | 'dashboard'
  | 'mock-tests'
  | 'test-analysis'
  | 'compare-performance'
  | 'study-hours'
  | 'todo'
  | 'backlog'
  | 'syllabus'
  | 'practice-log'
  | 'ai-insights'
  | 'settings';

export interface ExamConfig {
  maxScore: number;
  physicsMax: number;
  chemistryMax: number;
  biologyMax: number;
  totalQuestions: number;
  correctMarks: number;
  incorrectPenalty: number;
  syllabusVersion: string;
}

export interface UserPreferences {
  theme: 'dark' | 'light';
  timezone: string;
  testReminders: boolean;
  todoReminders: boolean;
  backlogReminders: boolean;
  defaultDashboardView: 'overview' | 'analytics';
}

export interface UserProfile {
  userId: string;
  fullName: string;
  academicLevel?: AcademicLevel;
  otherAcademicLevel?: string;
  academicBoard?: string;
  onboardingCompleted: boolean;
  examGoalType: ExamGoalType;
  targetScore?: number;
  targetPercentage?: number;
  expectedYear?: number;
  examDate?: string;
  targetInstitution?: string;
  customGoal?: string;
  avatarColor?: string;
  examConfig: ExamConfig;
  preferences: UserPreferences;
  longestNoBacklogStreak?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserContactPII {
  userId: string;
  email?: string;
  phone?: string;
  updatedAt?: unknown;
}

export interface ChapterPerformanceEntry {
  subject: SubjectName;
  chapterName: string;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
}

export interface MockTest {
  id: string;
  userId: string;
  name: string;
  date: string;
  totalMarks: number;
  maxMarks: number;
  physicsMarks: number;
  chemistryMarks: number;
  biologyMarks: number;
  botanyMarks?: number;
  zoologyMarks?: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  totalQuestions: number;
  chapterPerformance?: ChapterPerformanceEntry[];
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudySession {
  id: string;
  userId: string;
  subject: SubjectName;
  chapterName: string;
  activityType: ActivityType;
  durationMinutes: number;
  sessionTime?: string;
  date: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TodoTask {
  id: string;
  userId: string;
  title: string;
  subject: TodoSubject;
  chapterName?: string;
  description?: string;
  priority: PriorityLevel;
  dueDate: string;
  completed: boolean;
  completedAt?: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BacklogItem {
  id: string;
  userId: string;
  subject: SubjectName;
  chapterName: string;
  topic: string;
  reason?: string;
  priority: PriorityLevel;
  estimatedMinutes: number;
  targetDate: string;
  status: ProgressStatus;
  completedAt?: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SyllabusChapter {
  id: string;
  subject: SubjectName;
  classLevel: '11' | '12';
  unit: string;
  name: string;
  excluded?: boolean;
}

export interface ChapterProgress {
  userId: string;
  chapterId: string;
  status: ProgressStatus;
  notes?: string;
  revisionCount: number;
  lastRevisedAt?: string;
  revisionDates?: string[];
  updatedAt?: unknown;
}

export interface CustomSyllabusTopic {
  id: string;
  userId: string;
  subject: SubjectName;
  classLevel: '11' | '12';
  name: string;
  status: ProgressStatus;
  notes?: string;
  revisionCount: number;
  lastRevisedAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PracticeLog {
  id: string;
  userId: string;
  date: string;
  subject: SubjectName;
  chapterName: string;
  topic?: string;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  timeSpentMinutes?: number;
  difficulty?: DifficultyLevel;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UpcomingTest {
  id: string;
  userId: string;
  name: string;
  scheduledDate: string;
  testType: string;
  notes?: string;
  completed: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserNotificationState {
  notificationKey: string;
  userId: string;
  read: boolean;
  dismissed: boolean;
  updatedAt?: unknown;
}

export interface DerivedNotification {
  key: string;
  type: 'test' | 'todo_overdue' | 'todo_due' | 'backlog_overdue' | 'backlog_due';
  severity: 'info' | 'warning' | 'error';
  title: string;
  message: string;
  date: string;
  targetRoute: AppRoute;
  read: boolean;
  dismissed: boolean;
}

export interface AiDailyPlanItem {
  id: string;
  subject: SubjectName;
  chapterName: string;
  activityType: ActivityType;
  suggestedMinutes: number;
  reason: string;
  status?: 'pending' | 'accepted' | 'rejected';
}

export interface AiInsightRecord {
  id?: string;
  userId: string;
  overallAnalysis: string;
  subjectAnalysis: {
    Physics: string;
    Chemistry: string;
    Botany: string;
    Zoology: string;
  };
  weakAreas: Array<{
    subject: SubjectName;
    chapterName: string;
    accuracy: number;
    evidence: string;
  }>;
  consistencyAnalysis: string;
  backlogPriorities: Array<{
    topic: string;
    subject: SubjectName;
    reason: string;
  }>;
  dailyPlan: AiDailyPlanItem[];
  generatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

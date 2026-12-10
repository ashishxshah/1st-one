import {
  ActivityType,
  BacklogItem,
  ChapterProgress,
  CustomSyllabusTopic,
  DerivedNotification,
  ExamConfig,
  MockTest,
  PracticeLog,
  StudySession,
  SubjectName,
  SyllabusChapter,
  TodoTask,
  UpcomingTest,
  UserNotificationState,
  UserPreferences,
} from '../types/brainlyst';
import { NEET_SYLLABUS_VERSION } from '../data/neetSyllabus';

export const SUBJECTS: SubjectName[] = ['Physics', 'Chemistry', 'Botany', 'Zoology'];

export const DEFAULT_EXAM_CONFIG: ExamConfig = {
  maxScore: 720,
  physicsMax: 180,
  chemistryMax: 180,
  biologyMax: 360,
  totalQuestions: 180,
  correctMarks: 4,
  incorrectPenalty: 1,
  syllabusVersion: NEET_SYLLABUS_VERSION,
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  timezone: 'Asia/Kolkata',
  testReminders: true,
  todoReminders: true,
  backlogReminders: true,
  defaultDashboardView: 'overview',
};

export function getTodayIsoDate(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getGreetingByHour(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatMinutesToHours(minutes: number): string {
  if (minutes <= 0) return '0h 0m';
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function calculateAccuracy(correctCount: number, incorrectCount: number): number {
  const attempted = correctCount + incorrectCount;
  if (attempted <= 0) return 0;
  return Math.round((correctCount / attempted) * 1000) / 10;
}

export function calculateDaysLeft(examDateStr?: string, todayStr = getTodayIsoDate()): number | null {
  if (!examDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(examDateStr)) return null;
  const target = new Date(`${examDateStr}T00:00:00`);
  const today = new Date(`${todayStr}T00:00:00`);
  if (Number.isNaN(target.getTime()) || Number.isNaN(today.getTime())) return null;
  const diffMs = target.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function isValidIsoDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return false;
  return d.toISOString().slice(0, 10) === dateStr;
}

export interface MockTestInputValidation {
  name: string;
  date: string;
  totalMarks: number;
  physicsMarks: number;
  chemistryMarks: number;
  biologyMarks: number;
  botanyMarks?: number;
  zoologyMarks?: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
}

export function validateMockTestInput(
  input: MockTestInputValidation,
  config: ExamConfig
): string | null {
  if (!input.name.trim()) return 'Test name is required.';
  if (!isValidIsoDate(input.date)) return 'Please enter a valid test date.';

  if (input.physicsMarks < -config.physicsMax || input.physicsMarks > config.physicsMax) {
    return `Physics marks must be between -${config.physicsMax} and ${config.physicsMax}.`;
  }
  if (input.chemistryMarks < -config.chemistryMax || input.chemistryMarks > config.chemistryMax) {
    return `Chemistry marks must be between -${config.chemistryMax} and ${config.chemistryMax}.`;
  }
  if (input.biologyMarks < -config.biologyMax || input.biologyMarks > config.biologyMax) {
    return `Biology marks must be between -${config.biologyMax} and ${config.biologyMax}.`;
  }

  // Subject marks cannot be negative if student expects standard non-negative input unless negative marking applies;
  // Requirement 7.3: "Subject marks cannot be negative."
  if (input.physicsMarks < 0 || input.chemistryMarks < 0 || input.biologyMarks < 0 || input.totalMarks < 0) {
    return 'Marks cannot be negative.';
  }

  if (input.totalMarks > config.maxScore) {
    return `Total marks cannot exceed ${config.maxScore}.`;
  }

  const subjectSum = input.physicsMarks + input.chemistryMarks + input.biologyMarks;
  if (Math.abs(subjectSum - input.totalMarks) > 0.01) {
    return `Total marks (${input.totalMarks}) must match the sum of Physics, Chemistry, and Biology (${subjectSum}).`;
  }

  if (
    input.botanyMarks !== undefined &&
    input.zoologyMarks !== undefined &&
    (input.botanyMarks < 0 || input.zoologyMarks < 0)
  ) {
    return 'Botany and Zoology marks cannot be negative.';
  }

  if (
    input.botanyMarks !== undefined &&
    input.zoologyMarks !== undefined &&
    Math.abs(input.botanyMarks + input.zoologyMarks - input.biologyMarks) > 0.01
  ) {
    return `Botany + Zoology (${input.botanyMarks + input.zoologyMarks}) must equal Biology marks (${input.biologyMarks}).`;
  }

  if (input.correctCount < 0 || input.incorrectCount < 0 || input.unattemptedCount < 0) {
    return 'Question counts cannot be negative.';
  }

  const questionSum = input.correctCount + input.incorrectCount + input.unattemptedCount;
  if (questionSum !== config.totalQuestions) {
    return `Correct + Incorrect + Unattempted (${questionSum}) must equal configured question count (${config.totalQuestions}).`;
  }

  return null;
}

export interface PracticeInputValidation {
  date: string;
  chapterName: string;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  timeSpentMinutes?: number;
}

export function validatePracticeLogInput(input: PracticeInputValidation): string | null {
  if (!isValidIsoDate(input.date)) return 'Please provide a valid practice date.';
  if (!input.chapterName.trim()) return 'Chapter name is required.';
  if (input.totalQuestions <= 0) return 'Total questions must be greater than 0.';
  if (input.correctCount < 0 || input.incorrectCount < 0 || input.unattemptedCount < 0) {
    return 'Question counts cannot be negative.';
  }
  if (input.correctCount + input.incorrectCount + input.unattemptedCount !== input.totalQuestions) {
    return `Correct + Incorrect + Unattempted (${
      input.correctCount + input.incorrectCount + input.unattemptedCount
    }) must equal Total Questions (${input.totalQuestions}).`;
  }
  if (input.timeSpentMinutes !== undefined && input.timeSpentMinutes < 0) {
    return 'Time spent cannot be negative.';
  }
  return null;
}

export interface SubjectSyllabusSummary {
  subject: SubjectName;
  total: number;
  completed: number;
  inProgress: number;
  notStarted: number;
  percentage: number;
}

export interface SyllabusStats {
  totalApplicable: number;
  completed: number;
  inProgress: number;
  notStarted: number;
  remaining: number;
  overallPercentage: number;
  bySubject: Record<SubjectName, SubjectSyllabusSummary>;
}

export function calculateSyllabusStats(
  officialChapters: SyllabusChapter[],
  progressMap: Record<string, ChapterProgress>,
  _customTopics?: CustomSyllabusTopic[]
): SyllabusStats {
  const applicable = officialChapters.filter((ch) => !ch.excluded);

  const bySubject: Record<SubjectName, SubjectSyllabusSummary> = {
    Physics: { subject: 'Physics', total: 0, completed: 0, inProgress: 0, notStarted: 0, percentage: 0 },
    Chemistry: { subject: 'Chemistry', total: 0, completed: 0, inProgress: 0, notStarted: 0, percentage: 0 },
    Botany: { subject: 'Botany', total: 0, completed: 0, inProgress: 0, notStarted: 0, percentage: 0 },
    Zoology: { subject: 'Zoology', total: 0, completed: 0, inProgress: 0, notStarted: 0, percentage: 0 },
  };

  let completed = 0;
  let inProgress = 0;
  let notStarted = 0;

  for (const ch of applicable) {
    const status = progressMap[ch.id]?.status ?? 'not_started';
    const bucket = bySubject[ch.subject];
    bucket.total += 1;
    if (status === 'completed') {
      completed += 1;
      bucket.completed += 1;
    } else if (status === 'in_progress') {
      inProgress += 1;
      bucket.inProgress += 1;
    } else {
      notStarted += 1;
      bucket.notStarted += 1;
    }
  }

  for (const subj of SUBJECTS) {
    const b = bySubject[subj];
    b.percentage = b.total > 0 ? Math.round((b.completed / b.total) * 1000) / 10 : 0;
  }

  const totalApplicable = applicable.length;
  const overallPercentage =
    totalApplicable > 0 ? Math.round((completed / totalApplicable) * 1000) / 10 : 0;

  return {
    totalApplicable,
    completed,
    inProgress,
    notStarted,
    remaining: totalApplicable - completed,
    overallPercentage,
    bySubject,
  };
}

/**
 * Daily No-Backlog Streak rule:
 * - A day is backlog-free if NO backlog item was overdue on that day (i.e. incomplete on that day while targetDate < day, or completed after that day when targetDate < day).
 * - If the user has any currently overdue incomplete backlog items (targetDate < today), currentStreak is 0.
 * - Otherwise, count backwards from today up to the earliest recorded backlog activity (or 365 days max) until hitting a day that had an overdue backlog.
 * - If the user has never recorded any backlog items at all, streak is 0 (until they actively track backlogs or keep items clear; wait: if they had backlog items and cleared them, count days clean since last overdue completion!).
 */
export function calculateNoBacklogStreak(
  backlogs: BacklogItem[],
  savedLongestStreak = 0,
  todayStr = getTodayIsoDate()
): { currentStreak: number; longestStreak: number; overdueCount: number } {
  const overdueIncomplete = backlogs.filter(
    (b) => b.status !== 'completed' && b.targetDate < todayStr
  );
  const overdueCount = overdueIncomplete.length;

  if (backlogs.length === 0) {
    return { currentStreak: 0, longestStreak: savedLongestStreak, overdueCount: 0 };
  }

  if (overdueCount > 0) {
    return { currentStreak: 0, longestStreak: savedLongestStreak, overdueCount };
  }

  // Find earliest date we have backlog tracking data from
  const dates: string[] = [];
  for (const b of backlogs) {
    if (b.targetDate && isValidIsoDate(b.targetDate)) dates.push(b.targetDate);
    if (b.completedAt && b.completedAt.length >= 10) dates.push(b.completedAt.slice(0, 10));
  }
  dates.sort();
  const startDateStr = dates[0] ?? todayStr;
  const startMs = new Date(`${startDateStr}T00:00:00Z`).getTime();
  const todayMs = new Date(`${todayStr}T00:00:00Z`).getTime();
  const dayMs = 86400000;

  // Walk backwards from today until startDateStr (max 365 days)
  let streak = 0;
  for (let offset = 0; offset < 365; offset += 1) {
    const checkMs = todayMs - offset * dayMs;
    if (checkMs < startMs) break;
    const checkStr = new Date(checkMs).toISOString().slice(0, 10);

    const hadOverdueOnDay = backlogs.some((b) => {
      if (!b.targetDate || b.targetDate >= checkStr) return false;
      // targetDate < checkStr: it was overdue on checkStr unless completed on or before checkStr
      if (b.status !== 'completed') return true;
      const completedDay = b.completedAt ? b.completedAt.slice(0, 10) : todayStr;
      return completedDay > checkStr;
    });

    if (hadOverdueOnDay) break;
    streak += 1;
  }

  const longestStreak = Math.max(savedLongestStreak, streak);
  return { currentStreak: streak, longestStreak, overdueCount: 0 };
}

export function getWeekStartMonday(refDateStr = getTodayIsoDate()): string {
  const date = new Date(`${refDateStr}T00:00:00Z`);
  const day = date.getUTCDay(); // 0=Sun, 1=Mon
  const diffToMon = day === 0 ? -6 : 1 - day;
  date.setUTCDate(date.getUTCDate() + diffToMon);
  return date.toISOString().slice(0, 10);
}

export function shiftIsoDate(dateStr: string, deltaDays: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export interface WeeklyDayPoint {
  date: string;
  dayLabel: string;
  lectureMinutes: number;
  practiceMinutes: number;
  revisionMinutes: number;
  lectureHours: number;
  practiceHours: number;
  revisionHours: number;
  totalMinutes: number;
  totalHours: number;
}

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function buildWeeklyStudySeries(
  sessions: StudySession[],
  weekStartMonday: string
): WeeklyDayPoint[] {
  const points: WeeklyDayPoint[] = [];
  for (let i = 0; i < 7; i += 1) {
    const date = shiftIsoDate(weekStartMonday, i);
    const daySessions = sessions.filter((s) => s.date === date);
    let lectureMinutes = 0;
    let practiceMinutes = 0;
    let revisionMinutes = 0;

    for (const s of daySessions) {
      if (s.activityType === 'lecture') lectureMinutes += s.durationMinutes;
      else if (s.activityType === 'practice') practiceMinutes += s.durationMinutes;
      else if (s.activityType === 'revision') revisionMinutes += s.durationMinutes;
    }

    const totalMinutes = lectureMinutes + practiceMinutes + revisionMinutes;
    points.push({
      date,
      dayLabel: DAY_LABELS[i],
      lectureMinutes,
      practiceMinutes,
      revisionMinutes,
      lectureHours: Math.round((lectureMinutes / 60) * 100) / 100,
      practiceHours: Math.round((practiceMinutes / 60) * 100) / 100,
      revisionHours: Math.round((revisionMinutes / 60) * 100) / 100,
      totalMinutes,
      totalHours: Math.round((totalMinutes / 60) * 100) / 100,
    });
  }
  return points;
}

export function computeStudyStats(sessions: StudySession[], todayStr = getTodayIsoDate()) {
  const weekStart = getWeekStartMonday(todayStr);
  const weekEnd = shiftIsoDate(weekStart, 6);
  const monthPrefix = todayStr.slice(0, 7);

  let todayTotal = 0;
  let todayLecture = 0;
  let todayPractice = 0;
  let todayRevision = 0;
  let weekTotal = 0;
  let monthTotal = 0;
  let longestSession = 0;

  const byActivity: Record<ActivityType, number> = { lecture: 0, practice: 0, revision: 0 };
  const bySubject: Record<SubjectName, number> = {
    Physics: 0,
    Chemistry: 0,
    Botany: 0,
    Zoology: 0,
  };
  const distinctDays = new Set<string>();
  let allTimeMinutes = 0;

  for (const s of sessions) {
    const mins = s.durationMinutes || 0;
    allTimeMinutes += mins;
    if (mins > longestSession) longestSession = mins;
    byActivity[s.activityType] = (byActivity[s.activityType] || 0) + mins;
    bySubject[s.subject] = (bySubject[s.subject] || 0) + mins;
    if (s.date) distinctDays.add(s.date);

    if (s.date === todayStr) {
      todayTotal += mins;
      if (s.activityType === 'lecture') todayLecture += mins;
      else if (s.activityType === 'practice') todayPractice += mins;
      else if (s.activityType === 'revision') todayRevision += mins;
    }
    if (s.date >= weekStart && s.date <= weekEnd) {
      weekTotal += mins;
    }
    if (s.date && s.date.startsWith(monthPrefix)) {
      monthTotal += mins;
    }
  }

  const avgDailyMinutes = distinctDays.size > 0 ? Math.round(allTimeMinutes / distinctDays.size) : 0;

  return {
    todayTotal,
    todayLecture,
    todayPractice,
    todayRevision,
    weekTotal,
    monthTotal,
    longestSession,
    avgDailyMinutes,
    byActivity,
    bySubject,
    allTimeMinutes,
  };
}

export function deriveNotifications(
  params: {
    todos: TodoTask[];
    backlogs: BacklogItem[];
    upcomingTests: UpcomingTest[];
    states: Record<string, UserNotificationState>;
    preferences: UserPreferences;
  },
  todayStr = getTodayIsoDate()
): DerivedNotification[] {
  const { todos, backlogs, upcomingTests, states, preferences } = params;
  const list: DerivedNotification[] = [];

  if (preferences.testReminders) {
    const inSevenDays = shiftIsoDate(todayStr, 7);
    for (const t of upcomingTests) {
      if (t.completed) continue;
      if (t.scheduledDate >= todayStr && t.scheduledDate <= inSevenDays) {
        const key = `test_${t.id}`;
        const st = states[key];
        list.push({
          key,
          type: 'test',
          severity: t.scheduledDate === todayStr ? 'warning' : 'info',
          title: t.scheduledDate === todayStr ? 'Test scheduled today' : 'Upcoming test reminder',
          message: `${t.name} (${t.testType}) on ${t.scheduledDate}`,
          date: t.scheduledDate,
          targetRoute: 'dashboard',
          read: st?.read ?? false,
          dismissed: st?.dismissed ?? false,
        });
      }
    }
  }

  if (preferences.todoReminders) {
    for (const todo of todos) {
      if (todo.completed) continue;
      if (todo.dueDate < todayStr) {
        const key = `todo_overdue_${todo.id}`;
        const st = states[key];
        list.push({
          key,
          type: 'todo_overdue',
          severity: 'error',
          title: 'Overdue To-Do task',
          message: `"${todo.title}" was due on ${todo.dueDate}`,
          date: todo.dueDate,
          targetRoute: 'todo',
          read: st?.read ?? false,
          dismissed: st?.dismissed ?? false,
        });
      } else if (todo.dueDate === todayStr) {
        const key = `todo_due_${todo.id}`;
        const st = states[key];
        list.push({
          key,
          type: 'todo_due',
          severity: 'warning',
          title: 'To-Do due today',
          message: `"${todo.title}" (${todo.subject}) is due today`,
          date: todo.dueDate,
          targetRoute: 'todo',
          read: st?.read ?? false,
          dismissed: st?.dismissed ?? false,
        });
      }
    }
  }

  if (preferences.backlogReminders) {
    const inTwoDays = shiftIsoDate(todayStr, 2);
    for (const b of backlogs) {
      if (b.status === 'completed') continue;
      if (b.targetDate < todayStr) {
        const key = `backlog_overdue_${b.id}`;
        const st = states[key];
        list.push({
          key,
          type: 'backlog_overdue',
          severity: 'error',
          title: 'Overdue backlog topic',
          message: `${b.subject}: ${b.topic} (target ${b.targetDate})`,
          date: b.targetDate,
          targetRoute: 'backlog',
          read: st?.read ?? false,
          dismissed: st?.dismissed ?? false,
        });
      } else if (b.targetDate <= inTwoDays) {
        const key = `backlog_due_${b.id}`;
        const st = states[key];
        list.push({
          key,
          type: 'backlog_due',
          severity: 'warning',
          title: 'Backlog deadline approaching',
          message: `${b.subject}: ${b.topic} due ${b.targetDate}`,
          date: b.targetDate,
          targetRoute: 'backlog',
          read: st?.read ?? false,
          dismissed: st?.dismissed ?? false,
        });
      }
    }
  }

  return list
    .filter((n) => !n.dismissed)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export function checkAiDataSufficiency(data: {
  mockTests: MockTest[];
  studySessions: StudySession[];
  practiceLogs: PracticeLog[];
  backlogs: BacklogItem[];
  chapterProgressCount: number;
}): { sufficient: boolean; reason: string; missingItems: string[] } {
  const totalRecords =
    data.mockTests.length +
    data.studySessions.length +
    data.practiceLogs.length +
    data.backlogs.length +
    data.chapterProgressCount;

  const missingItems: string[] = [];
  if (data.mockTests.length === 0) missingItems.push('at least 1 NEET mock test');
  if (data.studySessions.length < 2) missingItems.push('at least 2 study sessions');
  if (data.practiceLogs.length === 0) missingItems.push('at least 1 practice log');

  if (totalRecords < 3 || (data.mockTests.length === 0 && data.practiceLogs.length === 0 && data.studySessions.length < 2)) {
    return {
      sufficient: false,
      reason:
        'Not enough recorded preparation data yet. Brainlyst AI only analyses your real logs and never fabricates conclusions.',
      missingItems,
    };
  }

  return { sufficient: true, reason: '', missingItems: [] };
}

export function sortMockTestsByDateDesc(tests: MockTest[]): MockTest[] {
  return [...tests].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.name.localeCompare(a.name);
  });
}

export function sortMockTestsByDateAsc(tests: MockTest[]): MockTest[] {
  return [...tests].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.name.localeCompare(b.name);
  });
}

export function computePracticeStats(logs: PracticeLog[]) {
  let totalQuestions = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unattemptedCount = 0;

  const bySubject: Record<
    SubjectName,
    { total: number; correct: number; incorrect: number; unattempted: number; accuracy: number }
  > = {
    Physics: { total: 0, correct: 0, incorrect: 0, unattempted: 0, accuracy: 0 },
    Chemistry: { total: 0, correct: 0, incorrect: 0, unattempted: 0, accuracy: 0 },
    Botany: { total: 0, correct: 0, incorrect: 0, unattempted: 0, accuracy: 0 },
    Zoology: { total: 0, correct: 0, incorrect: 0, unattempted: 0, accuracy: 0 },
  };

  for (const log of logs) {
    totalQuestions += log.totalQuestions;
    correctCount += log.correctCount;
    incorrectCount += log.incorrectCount;
    unattemptedCount += log.unattemptedCount;

    const bucket = bySubject[log.subject];
    bucket.total += log.totalQuestions;
    bucket.correct += log.correctCount;
    bucket.incorrect += log.incorrectCount;
    bucket.unattempted += log.unattemptedCount;
  }

  for (const s of SUBJECTS) {
    bySubject[s].accuracy = calculateAccuracy(bySubject[s].correct, bySubject[s].incorrect);
  }

  return {
    totalQuestions,
    correctCount,
    incorrectCount,
    unattemptedCount,
    attemptedCount: correctCount + incorrectCount,
    accuracy: calculateAccuracy(correctCount, incorrectCount),
    bySubject,
  };
}

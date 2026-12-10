import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_EXAM_CONFIG,
  DEFAULT_PREFERENCES,
  buildWeeklyStudySeries,
  calculateAccuracy,
  calculateDaysLeft,
  calculateNoBacklogStreak,
  calculateSyllabusStats,
  checkAiDataSufficiency,
  computePracticeStats,
  computeStudyStats,
  deriveNotifications,
  getGreetingByHour,
  validateMockTestInput,
  validatePracticeLogInput,
} from './calculations';
import { OFFICIAL_NEET_SYLLABUS } from '../data/neetSyllabus';
import { BacklogItem, ChapterProgress, StudySession } from '../types/brainlyst';

test('calculateAccuracy avoids divide-by-zero and computes percentage accurately', () => {
  assert.equal(calculateAccuracy(0, 0), 0);
  assert.equal(calculateAccuracy(45, 5), 90);
  assert.equal(calculateAccuracy(2, 1), 66.7);
});

test('validateMockTestInput catches negative marks, mismatch sums, and question count errors', () => {
  const valid = validateMockTestInput(
    {
      name: 'Grand Test 1',
      date: '2026-12-01',
      totalMarks: 600,
      physicsMarks: 150,
      chemistryMarks: 150,
      biologyMarks: 300,
      correctCount: 155,
      incorrectCount: 20,
      unattemptedCount: 5,
    },
    DEFAULT_EXAM_CONFIG
  );
  assert.equal(valid, null);

  const negative = validateMockTestInput(
    {
      name: 'Grand Test 1',
      date: '2026-12-01',
      totalMarks: 300,
      physicsMarks: -5,
      chemistryMarks: 150,
      biologyMarks: 155,
      correctCount: 155,
      incorrectCount: 20,
      unattemptedCount: 5,
    },
    DEFAULT_EXAM_CONFIG
  );
  assert.ok(negative && negative.includes('negative'));

  const mismatch = validateMockTestInput(
    {
      name: 'Grand Test 2',
      date: '2026-12-01',
      totalMarks: 610,
      physicsMarks: 150,
      chemistryMarks: 150,
      biologyMarks: 300,
      correctCount: 155,
      incorrectCount: 20,
      unattemptedCount: 5,
    },
    DEFAULT_EXAM_CONFIG
  );
  assert.ok(mismatch && mismatch.includes('sum'));

  const badQuestions = validateMockTestInput(
    {
      name: 'Grand Test 3',
      date: '2026-12-01',
      totalMarks: 600,
      physicsMarks: 150,
      chemistryMarks: 150,
      biologyMarks: 300,
      correctCount: 150,
      incorrectCount: 20,
      unattemptedCount: 5,
    },
    DEFAULT_EXAM_CONFIG
  );
  assert.ok(badQuestions && badQuestions.includes('configured question count'));
});

test('validatePracticeLogInput checks question counts sum to total', () => {
  assert.equal(
    validatePracticeLogInput({
      date: '2026-12-05',
      chapterName: 'Laws of Motion',
      totalQuestions: 50,
      correctCount: 40,
      incorrectCount: 5,
      unattemptedCount: 5,
    }),
    null
  );

  assert.ok(
    validatePracticeLogInput({
      date: '2026-12-05',
      chapterName: 'Laws of Motion',
      totalQuestions: 50,
      correctCount: 40,
      incorrectCount: 10,
      unattemptedCount: 5,
    })
  );
});

test('calculateSyllabusStats computes progress excluding excluded chapters', () => {
  const progressMap: Record<string, ChapterProgress> = {
    phy_11_01: { userId: 'u1', chapterId: 'phy_11_01', status: 'completed', revisionCount: 1 },
    phy_11_02: { userId: 'u1', chapterId: 'phy_11_02', status: 'in_progress', revisionCount: 0 },
  };
  const stats = calculateSyllabusStats(OFFICIAL_NEET_SYLLABUS, progressMap);
  assert.equal(stats.totalApplicable, OFFICIAL_NEET_SYLLABUS.length);
  assert.equal(stats.completed, 1);
  assert.equal(stats.inProgress, 1);
  assert.equal(stats.bySubject.Physics.completed, 1);
  assert.equal(stats.bySubject.Physics.inProgress, 1);
});

test('calculateNoBacklogStreak resets to 0 when an overdue incomplete item exists', () => {
  const overdueItem: BacklogItem = {
    id: 'b1',
    userId: 'u1',
    subject: 'Physics',
    chapterName: 'Gravitation',
    topic: 'Orbital velocity',
    priority: 'high',
    estimatedMinutes: 60,
    targetDate: '2026-12-01',
    status: 'not_started',
  };
  const resOverdue = calculateNoBacklogStreak([overdueItem], 4, '2026-12-09');
  assert.equal(resOverdue.currentStreak, 0);
  assert.equal(resOverdue.overdueCount, 1);
  assert.equal(resOverdue.longestStreak, 4);

  const clearedItem: BacklogItem = {
    ...overdueItem,
    status: 'completed',
    completedAt: '2026-12-06T10:00:00Z',
  };
  const resClean = calculateNoBacklogStreak([clearedItem], 2, '2026-12-09');
  // Overdue on Dec 2..5; cleared on Dec 6, so Dec 6, 7, 8, 9 = 4 days
  assert.equal(resClean.currentStreak, 4);
  assert.equal(resClean.longestStreak, 4);
  assert.equal(resClean.overdueCount, 0);
});

test('buildWeeklyStudySeries and computeStudyStats aggregate sessions accurately', () => {
  const sessions: StudySession[] = [
    {
      id: 's1',
      userId: 'u1',
      subject: 'Physics',
      chapterName: 'Waves',
      activityType: 'lecture',
      durationMinutes: 90,
      date: '2026-12-09',
    },
    {
      id: 's2',
      userId: 'u1',
      subject: 'Botany',
      chapterName: 'Photosynthesis in Higher Plants',
      activityType: 'practice',
      durationMinutes: 60,
      date: '2026-12-07',
    },
  ];
  const stats = computeStudyStats(sessions, '2026-12-09');
  assert.equal(stats.todayTotal, 90);
  assert.equal(stats.todayLecture, 90);
  assert.equal(stats.weekTotal, 150);
  assert.equal(stats.longestSession, 90);

  const series = buildWeeklyStudySeries(sessions, '2026-12-07');
  assert.equal(series.length, 7);
  assert.equal(series[0].dayLabel, 'Mon');
  assert.equal(series[0].practiceMinutes, 60);
  assert.equal(series[2].dayLabel, 'Wed');
  assert.equal(series[2].lectureMinutes, 90);
});

test('checkAiDataSufficiency requires real records before allowing AI summary', () => {
  const empty = checkAiDataSufficiency({
    mockTests: [],
    studySessions: [],
    practiceLogs: [],
    backlogs: [],
    chapterProgressCount: 0,
  });
  assert.equal(empty.sufficient, false);
  assert.ok(empty.missingItems.length > 0);
});

test('deriveNotifications filters dismissed items and respects preferences', () => {
  const notifications = deriveNotifications(
    {
      todos: [
        {
          id: 't1',
          userId: 'u1',
          title: 'Solve HC Verma',
          subject: 'Physics',
          priority: 'high',
          dueDate: '2026-12-08',
          completed: false,
        },
      ],
      backlogs: [],
      upcomingTests: [],
      states: {},
      preferences: DEFAULT_PREFERENCES,
    },
    '2026-12-09'
  );
  assert.equal(notifications.length, 1);
  assert.equal(notifications[0].type, 'todo_overdue');
});

test('calculateDaysLeft and getGreetingByHour return expected values', () => {
  assert.equal(calculateDaysLeft('2026-12-19', '2026-12-09'), 10);
  assert.equal(calculateDaysLeft('', '2026-12-09'), null);
  assert.equal(getGreetingByHour(9), 'Good morning');
  assert.equal(getGreetingByHour(14), 'Good afternoon');
  assert.equal(getGreetingByHour(20), 'Good evening');
});

test('computePracticeStats aggregates accuracy per subject safely', () => {
  const stats = computePracticeStats([
    {
      id: 'p1',
      userId: 'u1',
      date: '2026-12-09',
      subject: 'Zoology',
      chapterName: 'Human Reproduction',
      totalQuestions: 40,
      correctCount: 30,
      incorrectCount: 10,
      unattemptedCount: 0,
    },
  ]);
  assert.equal(stats.accuracy, 75);
  assert.equal(stats.bySubject.Zoology.accuracy, 75);
  assert.equal(stats.bySubject.Physics.accuracy, 0);
});

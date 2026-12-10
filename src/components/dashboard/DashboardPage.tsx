import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bell,
  BookOpen,
  BrainCircuit,
  Calendar,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardPlus,
  Edit2,
  Eye,
  Flame,
  HelpCircle,
  Layers,
  PenTool,
  Plus,
  RefreshCw,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { OFFICIAL_NEET_SYLLABUS } from '../../data/neetSyllabus';
import { useBrainlyst } from '../../context/BrainlystContext';
import {
  ActivityType,
  AppRoute,
  StudySession,
  SubjectName,
  UpcomingTest,
} from '../../types/brainlyst';
import {
  DEFAULT_EXAM_CONFIG,
  SUBJECTS,
  buildWeeklyStudySeries,
  calculateDaysLeft,
  calculateSyllabusStats,
  computePracticeStats,
  computeStudyStats,
  formatMinutesToHours,
  getGreetingByHour,
  getTodayIsoDate,
  getWeekStartMonday,
  shiftIsoDate,
  sortMockTestsByDateAsc,
  sortMockTestsByDateDesc,
} from '../../utils/calculations';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';
import { StudySessionModal } from '../modals/StudySessionModal';
import { PracticeLogModal } from '../modals/PracticeLogModal';
import { MockTestModal } from '../modals/MockTestModal';
import { UpcomingTestModal } from '../modals/UpcomingTestModal';

interface DashboardPageProps {
  onNavigate: (
    route: AppRoute,
    options?: { subjectFilter?: SubjectName; settingsTab?: string }
  ) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const {
    profile,
    loadingData,
    mockTests,
    studySessions,
    todos,
    backlogs,
    chapterProgress,
    customTopics,
    practiceLogs,
    upcomingTests,
    notifications,
    streakInfo,
    updateNotificationState,
    markAllNotificationsRead,
    deleteStudySession,
    updateUpcomingTest,
    deleteUpcomingTest,
  } = useBrainlyst();

  const todayStr = getTodayIsoDate();
  const examConfig = profile?.examConfig || DEFAULT_EXAM_CONFIG;
  const firstName = (profile?.fullName || 'Student').trim().split(/\s+/)[0];
  const greeting = getGreetingByHour(new Date().getHours());
  const formattedDate = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  // Modals & Popovers
  const [notifOpen, setNotifOpen] = useState(false);
  const [streakTipOpen, setStreakTipOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);

  const [studyModalOpen, setStudyModalOpen] = useState(false);
  const [studyModalActivity, setStudyModalActivity] = useState<ActivityType>('lecture');
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);

  const [practiceModalOpen, setPracticeModalOpen] = useState(false);
  const [mockModalOpen, setMockModalOpen] = useState(false);
  const [upcomingModalOpen, setUpcomingModalOpen] = useState(false);
  const [editingUpcoming, setEditingUpcoming] = useState<UpcomingTest | null>(null);
  const [viewingUpcoming, setViewingUpcoming] = useState<UpcomingTest | null>(null);
  const [deletingUpcomingId, setDeletingUpcomingId] = useState<string | null>(null);

  // Score Trend state
  const [scoreMode, setScoreMode] = useState<'score' | 'percentage'>('score');
  const [trendFilter, setTrendFilter] = useState<'all' | 'recent' | 'custom'>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  // Weekly hours navigation
  const [weekStart, setWeekStart] = useState(() => getWeekStartMonday(todayStr));

  useEffect(() => {
    const handleOut = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOut);
    return () => document.removeEventListener('mousedown', handleOut);
  }, []);

  // Derived data
  const sortedTestsDesc = useMemo(() => sortMockTestsByDateDesc(mockTests), [mockTests]);
  const latestTest = sortedTestsDesc[0] || null;
  const previousTest = sortedTestsDesc[1] || null;
  const scoreDelta =
    latestTest && previousTest ? latestTest.totalMarks - previousTest.totalMarks : null;

  const pendingTodos = useMemo(() => todos.filter((t) => !t.completed), [todos]);
  const overdueTodos = useMemo(
    () => pendingTodos.filter((t) => t.dueDate < todayStr),
    [pendingTodos, todayStr]
  );

  const daysLeft = useMemo(
    () => calculateDaysLeft(profile?.examDate, todayStr),
    [profile?.examDate, todayStr]
  );

  const filteredTrendTests = useMemo(() => {
    let asc = sortMockTestsByDateAsc(mockTests);
    if (trendFilter === 'recent') {
      asc = asc.slice(-5);
    } else if (trendFilter === 'custom') {
      if (customStartDate) asc = asc.filter((t) => t.date >= customStartDate);
      if (customEndDate) asc = asc.filter((t) => t.date <= customEndDate);
    }
    return asc.map((t) => ({
      name: t.name,
      date: t.date,
      score: t.totalMarks,
      percentage: t.maxMarks > 0 ? Math.round((t.totalMarks / t.maxMarks) * 1000) / 10 : 0,
    }));
  }, [customEndDate, customStartDate, mockTests, trendFilter]);

  const trendDelta = useMemo(() => {
    if (filteredTrendTests.length < 2) return null;
    const first = filteredTrendTests[0];
    const last = filteredTrendTests[filteredTrendTests.length - 1];
    return scoreMode === 'score'
      ? Math.round((last.score - first.score) * 10) / 10
      : Math.round((last.percentage - first.percentage) * 10) / 10;
  }, [filteredTrendTests, scoreMode]);

  const studyStats = useMemo(() => computeStudyStats(studySessions, todayStr), [studySessions, todayStr]);
  const todaysSessions = useMemo(
    () => studySessions.filter((s) => s.date === todayStr),
    [studySessions, todayStr]
  );

  const weeklySeries = useMemo(
    () => buildWeeklyStudySeries(studySessions, weekStart),
    [studySessions, weekStart]
  );
  const weekTotalMinutes = useMemo(
    () => weeklySeries.reduce((acc, d) => acc + d.totalMinutes, 0),
    [weeklySeries]
  );

  const practiceStats = useMemo(() => computePracticeStats(practiceLogs), [practiceLogs]);
  const syllabusStats = useMemo(
    () => calculateSyllabusStats(OFFICIAL_NEET_SYLLABUS, chapterProgress, customTopics),
    [chapterProgress, customTopics]
  );

  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  const activeUpcomingTests = useMemo(
    () =>
      [...upcomingTests]
        .filter((t) => !t.completed)
        .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate)),
    [upcomingTests]
  );

  if (loadingData) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-14 rounded-xl bg-[#111119] border border-[#292936]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-32 rounded-xl bg-[#111119] border border-[#292936]" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 h-80 rounded-xl bg-[#111119] border border-[#292936]" />
          <div className="lg:col-span-4 h-80 rounded-xl bg-[#111119] border border-[#292936]" />
        </div>
      </div>
    );
  }

  const targetScoreVal = profile?.targetScore;
  const targetPct =
    latestTest && targetScoreVal && targetScoreVal > 0
      ? Math.min(100, Math.round((latestTest.totalMarks / targetScoreVal) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* 6.1 Dashboard Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F4F5]">
            {greeting}, {firstName}
          </h1>
          <p className="text-sm text-[#92929F] mt-0.5">{formattedDate}</p>
        </div>

        <div className="flex items-center gap-3">
          {/* Notification Bell */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label={`Notifications (${unreadNotifCount} unread)`}
              aria-expanded={notifOpen}
              className="relative p-2.5 rounded-lg bg-[#111119] border border-[#292936] text-[#92929F] hover:text-[#F4F4F5] hover:border-[#3d3d4f] transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EC78B8] text-[#0B0B10] text-[10px] font-bold font-mono-num flex items-center justify-center">
                  {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-[#181823] border border-[#292936] shadow-2xl z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-[#292936] flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#F4F4F5]">Notifications</span>
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="inline-flex items-center gap-1 text-xs text-[#A78BFA] hover:underline"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-[#292936]">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[#92929F]">
                      You are all caught up. No pending reminders.
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.key}
                        className={`p-3.5 flex items-start justify-between gap-3 ${
                          n.read ? 'opacity-70' : 'bg-[#20202B]/50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            updateNotificationState(n.key, { read: true, dismissed: false });
                            setNotifOpen(false);
                            onNavigate(n.targetRoute);
                          }}
                          className="text-left flex-1 min-w-0"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-xs font-semibold ${
                                n.severity === 'error'
                                  ? 'text-[#F87171]'
                                  : n.severity === 'warning'
                                    ? 'text-[#FBBF24]'
                                    : 'text-[#A78BFA]'
                              }`}
                            >
                              {n.title}
                            </span>
                          </div>
                          <p className="text-xs text-[#F4F4F5] mt-0.5 leading-snug">{n.message}</p>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          {!n.read && (
                            <button
                              type="button"
                              aria-label={`Mark ${n.title} read`}
                              onClick={() =>
                                updateNotificationState(n.key, { read: true, dismissed: false })
                              }
                              className="p-1 rounded text-[#92929F] hover:text-[#34D399]"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Clear ${n.title}`}
                            onClick={() =>
                              updateNotificationState(n.key, { read: true, dismissed: true })
                            }
                            className="p-1 rounded text-[#92929F] hover:text-[#F87171]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('ai-insights')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-sm font-semibold hover:bg-[#9575f8] transition-colors whitespace-nowrap"
          >
            <BrainCircuit className="w-4 h-4" />
            AI Insights
          </button>
        </div>
      </div>

      {/* Incomplete profile prompt if user skipped goals */}
      {profile?.examGoalType === 'undecided' && (
        <div className="rounded-xl bg-[#111119] border border-[#A78BFA]/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-[#F4F4F5]">
            Complete your academic goal profile to unlock target score tracking and exam countdown.
          </div>
          <button
            type="button"
            onClick={() => onNavigate('settings', { settingsTab: 'goals' })}
            className="px-3.5 py-1.5 rounded-lg bg-[#A78BFA]/15 text-[#A78BFA] text-xs font-semibold hover:bg-[#A78BFA]/25 transition-colors whitespace-nowrap"
          >
            Set Academic Goals
          </button>
        </div>
      )}

      {/* 6.2 TOP STATISTICS ROW (5 cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Card 1: Latest NEET Mock Test */}
        <div className="rounded-xl bg-[#111119] border border-[#292936] p-4 flex flex-col justify-between">
          <div className="text-xs font-medium text-[#92929F]">Latest NEET Mock Test</div>
          {latestTest ? (
            <div className="mt-2 space-y-1">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-bold font-mono-num text-[#F4F4F5]">
                  {latestTest.totalMarks}
                </span>
                <span className="text-xs font-mono-num text-[#92929F]">/ {latestTest.maxMarks}</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-[#92929F] truncate">{latestTest.date}</span>
                {scoreDelta !== null && (
                  <span
                    className={`font-mono-num font-medium inline-flex items-center gap-0.5 ${
                      scoreDelta >= 0 ? 'text-[#34D399]' : 'text-[#F87171]'
                    }`}
                  >
                    {scoreDelta >= 0 ? `+${scoreDelta}` : scoreDelta}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-2 space-y-2">
              <p className="text-xs text-[#92929F]">No mock tests recorded yet.</p>
              <button
                type="button"
                onClick={() => setMockModalOpen(true)}
                className="text-xs font-semibold text-[#A78BFA] hover:underline"
              >
                + Add Mock Test
              </button>
            </div>
          )}
        </div>

        {/* Card 2: Target Score */}
        <button
          type="button"
          onClick={() => onNavigate('settings', { settingsTab: 'goals' })}
          className="rounded-xl bg-[#111119] border border-[#292936] p-4 flex flex-col justify-between text-left hover:border-[#A78BFA]/50 transition-colors"
        >
          <div className="text-xs font-medium text-[#92929F]">Target Score</div>
          {targetScoreVal !== undefined ? (
            <div className="mt-2 space-y-2 w-full">
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold font-mono-num text-[#F4F4F5]">
                  {targetScoreVal}
                  <span className="text-xs font-normal text-[#92929F]">/{examConfig.maxScore}</span>
                </span>
                {latestTest && (
                  <span className="text-xs font-mono-num text-[#A78BFA]">{targetPct}%</span>
                )}
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#20202B] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#A78BFA]"
                  style={{ width: `${latestTest ? targetPct : 0}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="mt-2">
              <p className="text-xs text-[#92929F]">Set your target score.</p>
              <span className="inline-block mt-1 text-xs font-semibold text-[#A78BFA]">
                Configure Goal →
              </span>
            </div>
          )}
        </button>

        {/* Card 3: No-Backlog Streak */}
        <div className="relative rounded-xl bg-[#111119] border border-[#292936] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#92929F]">No-Backlog Streak</span>
            <button
              type="button"
              onClick={() => setStreakTipOpen((v) => !v)}
              aria-label="Explain no-backlog streak rule"
              className="text-[#92929F] hover:text-[#F4F4F5]"
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
          </div>
          {streakTipOpen && (
            <div className="absolute top-10 right-3 left-3 z-20 p-2.5 rounded-lg bg-[#20202B] border border-[#292936] text-[11px] text-[#F4F4F5] shadow-xl">
              Counts consecutive days with zero overdue incomplete backlog items. Adding or keeping items overdue resets the current streak to 0.
            </div>
          )}
          <div className="mt-2 space-y-1">
            <div className="flex items-center gap-1.5">
              <Flame
                className={`w-5 h-5 ${
                  streakInfo.currentStreak > 0 ? 'text-[#FBBF24]' : 'text-[#92929F]'
                }`}
              />
              <span className="text-2xl font-bold font-mono-num text-[#F4F4F5]">
                {streakInfo.currentStreak}
              </span>
              <span className="text-xs text-[#92929F]">days</span>
            </div>
            <div className="text-xs text-[#92929F] flex items-center justify-between">
              <span>Longest: {streakInfo.longestStreak}d</span>
              {streakInfo.overdueCount > 0 && (
                <span className="text-[#F87171] font-medium">{streakInfo.overdueCount} overdue</span>
              )}
            </div>
          </div>
        </div>

        {/* Card 4: Pending To-Do */}
        <div className="rounded-xl bg-[#111119] border border-[#292936] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#92929F]">Pending To-Do</span>
            <button
              type="button"
              onClick={() => onNavigate('todo')}
              className="text-xs font-semibold text-[#A78BFA] hover:underline"
            >
              View
            </button>
          </div>
          <div className="mt-2 space-y-1">
            <div className="text-2xl font-bold font-mono-num text-[#F4F4F5]">
              {pendingTodos.length}
            </div>
            <div className="text-xs">
              {overdueTodos.length > 0 ? (
                <span className="text-[#F87171] font-medium">
                  {overdueTodos.length} overdue task{overdueTodos.length > 1 ? 's' : ''}
                </span>
              ) : (
                <span className="text-[#34D399]">No overdue tasks</span>
              )}
            </div>
          </div>
        </div>

        {/* Card 5: Time Left (Circular Countdown) */}
        <button
          type="button"
          onClick={() => onNavigate('settings', { settingsTab: 'goals' })}
          className="rounded-xl bg-[#111119] border border-[#292936] p-4 flex items-center justify-between gap-3 text-left hover:border-[#EC78B8]/50 transition-colors"
        >
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#92929F]">Time Left</div>
            {daysLeft !== null ? (
              <>
                <div className="text-2xl font-bold font-mono-num text-[#F4F4F5] mt-1">
                  {daysLeft > 0 ? `${daysLeft}d` : daysLeft === 0 ? 'Today' : 'Passed'}
                </div>
                <div className="text-[11px] text-[#92929F] truncate mt-0.5">
                  Exam: {profile?.examDate}
                </div>
              </>
            ) : (
              <div className="mt-2">
                <p className="text-xs text-[#92929F]">Set your examination date.</p>
                <span className="inline-block mt-1 text-xs font-semibold text-[#EC78B8]">
                  Add Date →
                </span>
              </div>
            )}
          </div>
          {daysLeft !== null && (
            <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
              <svg className="w-14 h-14 -rotate-90" viewBox="0 0 44 44" aria-hidden="true">
                <circle cx="22" cy="22" r="18" fill="none" stroke="#20202B" strokeWidth="4" />
                <circle
                  cx="22"
                  cy="22"
                  r="18"
                  fill="none"
                  stroke="#EC78B8"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray="113"
                  strokeDashoffset={Math.max(
                    8,
                    113 - Math.min(100, Math.max(5, (1 - Math.min(daysLeft, 365) / 365) * 100)) * 1.13
                  )}
                />
              </svg>
              <Calendar className="w-4 h-4 text-[#EC78B8] absolute" />
            </div>
          )}
        </button>
      </div>

      {/* MAIN GRID ROW 1: Score Trend + Today's Study */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 6.3 SCORE TREND */}
        <section className="lg:col-span-8 rounded-xl bg-[#111119] border border-[#292936] p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-sm font-semibold tracking-wide text-[#F4F4F5]">SCORE TREND</h2>
                {trendDelta !== null && (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-mono-num font-medium ${
                      trendDelta >= 0 ? 'text-[#34D399]' : 'text-[#F87171]'
                    }`}
                  >
                    {trendDelta >= 0 ? (
                      <TrendingUp className="w-3.5 h-3.5" />
                    ) : (
                      <TrendingDown className="w-3.5 h-3.5" />
                    )}
                    {trendDelta >= 0 ? `+${trendDelta}` : trendDelta}
                    {scoreMode === 'percentage' ? '%' : ' pts'}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#92929F] mt-0.5">
                Recorded NEET mock-test progression over time
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center p-0.5 rounded-lg bg-[#181823] border border-[#292936] text-xs">
                <button
                  type="button"
                  onClick={() => setScoreMode('score')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    scoreMode === 'score' ? 'bg-[#20202B] text-[#F4F4F5]' : 'text-[#92929F]'
                  }`}
                >
                  Score
                </button>
                <button
                  type="button"
                  onClick={() => setScoreMode('percentage')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    scoreMode === 'percentage' ? 'bg-[#20202B] text-[#F4F4F5]' : 'text-[#92929F]'
                  }`}
                >
                  Percentage
                </button>
              </div>

              <select
                aria-label="Filter score trend range"
                value={trendFilter}
                onChange={(e) => setTrendFilter(e.target.value as 'all' | 'recent' | 'custom')}
                className="px-2.5 py-1.5 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
              >
                <option value="all">All Tests</option>
                <option value="recent">Recent 5</option>
                <option value="custom">Custom Range</option>
              </select>
            </div>
          </div>

          {trendFilter === 'custom' && (
            <div className="flex flex-wrap items-center gap-3 mb-4 text-xs">
              <label className="flex items-center gap-1.5 text-[#92929F]">
                From
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="px-2 py-1 rounded bg-[#181823] border border-[#292936] text-[#F4F4F5]"
                />
              </label>
              <label className="flex items-center gap-1.5 text-[#92929F]">
                To
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="px-2 py-1 rounded bg-[#181823] border border-[#292936] text-[#F4F4F5]"
                />
              </label>
            </div>
          )}

          {filteredTrendTests.length === 0 ? (
            <div className="h-60 rounded-lg border border-dashed border-[#292936] flex flex-col items-center justify-center text-center p-6 space-y-3">
              <p className="text-sm text-[#92929F]">
                You haven&apos;t recorded a mock test yet. Your score trajectory will appear here.
              </p>
              <button
                type="button"
                onClick={() => setMockModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-xs font-semibold hover:bg-[#9575f8]"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Your First Test
              </button>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={filteredTrendTests} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="scoreTrendFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#A78BFA" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#A78BFA" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#292936" vertical={false} />
                  <XAxis dataKey="date" stroke="#92929F" fontSize={11} tickLine={false} />
                  <YAxis
                    stroke="#92929F"
                    fontSize={11}
                    tickLine={false}
                    domain={scoreMode === 'score' ? [0, examConfig.maxScore] : [0, 100]}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#181823',
                      borderColor: '#292936',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#F4F4F5',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey={scoreMode}
                    name={scoreMode === 'score' ? 'Score' : 'Percentage (%)'}
                    stroke="#A78BFA"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#scoreTrendFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* 6.4 TODAY'S STUDY */}
        <section className="lg:col-span-4 rounded-xl bg-[#111119] border border-[#292936] p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold tracking-wide text-[#F4F4F5]">TODAY&apos;S STUDY</h2>
              <p className="text-xs text-[#92929F] mt-0.5">Activity distribution</p>
            </div>
            <div className="text-xl font-bold font-mono-num text-[#A78BFA]">
              {formatMinutesToHours(studyStats.todayTotal)}
            </div>
          </div>

          {/* Distribution bar */}
          <div className="space-y-2.5">
            <div className="h-2.5 w-full rounded-full bg-[#20202B] overflow-hidden flex">
              {studyStats.todayTotal > 0 && (
                <>
                  <div
                    className="bg-[#A78BFA] h-full"
                    style={{ width: `${(studyStats.todayLecture / studyStats.todayTotal) * 100}%` }}
                  />
                  <div
                    className="bg-[#EC78B8] h-full"
                    style={{ width: `${(studyStats.todayPractice / studyStats.todayTotal) * 100}%` }}
                  />
                  <div
                    className="bg-[#34D399] h-full"
                    style={{ width: `${(studyStats.todayRevision / studyStats.todayTotal) * 100}%` }}
                  />
                </>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-[#181823] border border-[#292936]">
                <div className="text-[#92929F]">Lecture</div>
                <div className="font-mono-num font-semibold text-[#F4F4F5] mt-0.5">
                  {formatMinutesToHours(studyStats.todayLecture)}
                </div>
                <div className="text-[11px] font-mono-num text-[#A78BFA]">
                  {studyStats.todayTotal > 0
                    ? Math.round((studyStats.todayLecture / studyStats.todayTotal) * 100)
                    : 0}
                  %
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#181823] border border-[#292936]">
                <div className="text-[#92929F]">Practice</div>
                <div className="font-mono-num font-semibold text-[#F4F4F5] mt-0.5">
                  {formatMinutesToHours(studyStats.todayPractice)}
                </div>
                <div className="text-[11px] font-mono-num text-[#EC78B8]">
                  {studyStats.todayTotal > 0
                    ? Math.round((studyStats.todayPractice / studyStats.todayTotal) * 100)
                    : 0}
                  %
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#181823] border border-[#292936]">
                <div className="text-[#92929F]">Revision</div>
                <div className="font-mono-num font-semibold text-[#F4F4F5] mt-0.5">
                  {formatMinutesToHours(studyStats.todayRevision)}
                </div>
                <div className="text-[11px] font-mono-num text-[#34D399]">
                  {studyStats.todayTotal > 0
                    ? Math.round((studyStats.todayRevision / studyStats.todayTotal) * 100)
                    : 0}
                  %
                </div>
              </div>
            </div>
          </div>

          {/* Today's logs quick list */}
          <div className="flex-1 min-h-[72px] max-h-32 overflow-y-auto space-y-1.5">
            {todaysSessions.length === 0 ? (
              <p className="text-xs text-[#92929F] py-2">
                No study sessions logged today yet. Use a quick-log button below.
              </p>
            ) : (
              todaysSessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#181823] text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-medium text-[#F4F4F5]">{s.subject}</span>
                    <span className="text-[#92929F]"> · {s.chapterName}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono-num text-[#A78BFA]">{s.durationMinutes}m</span>
                    <button
                      type="button"
                      aria-label={`Edit ${s.chapterName} session`}
                      onClick={() => {
                        setEditingSession(s);
                        setStudyModalOpen(true);
                      }}
                      className="p-1 text-[#92929F] hover:text-[#F4F4F5]"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${s.chapterName} session`}
                      onClick={() => setDeletingSessionId(s.id)}
                      className="p-1 text-[#92929F] hover:text-[#F87171]"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* 3 Quick-log Buttons */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setEditingSession(null);
                setStudyModalActivity('lecture');
                setStudyModalOpen(true);
              }}
              className="py-2 px-2 rounded-lg bg-[#A78BFA]/15 border border-[#A78BFA]/30 text-xs font-semibold text-[#A78BFA] hover:bg-[#A78BFA]/25 transition-colors inline-flex items-center justify-center gap-1"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Lecture
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingSession(null);
                setStudyModalActivity('practice');
                setStudyModalOpen(true);
              }}
              className="py-2 px-2 rounded-lg bg-[#EC78B8]/15 border border-[#EC78B8]/30 text-xs font-semibold text-[#EC78B8] hover:bg-[#EC78B8]/25 transition-colors inline-flex items-center justify-center gap-1"
            >
              <PenTool className="w-3.5 h-3.5" />
              Practice
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingSession(null);
                setStudyModalActivity('revision');
                setStudyModalOpen(true);
              }}
              className="py-2 px-2 rounded-lg bg-[#34D399]/15 border border-[#34D399]/30 text-xs font-semibold text-[#34D399] hover:bg-[#34D399]/25 transition-colors inline-flex items-center justify-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Revision
            </button>
          </div>
        </section>
      </div>

      {/* MAIN GRID ROW 2: Practice Overview + This Week Hours */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 6.5 PRACTICE OVERVIEW */}
        <section className="lg:col-span-4 rounded-xl bg-[#111119] border border-[#292936] p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold tracking-wide text-[#F4F4F5]">
                PRACTICE OVERVIEW
              </h2>
              <p className="text-xs text-[#92929F] mt-0.5">Recorded question accuracy</p>
            </div>
            <button
              type="button"
              onClick={() => setPracticeModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-xs font-semibold hover:bg-[#9575f8] transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Practice
            </button>
          </div>

          {practiceLogs.length === 0 ? (
            <div className="flex-1 rounded-lg border border-dashed border-[#292936] p-5 flex flex-col items-center justify-center text-center space-y-2">
              <p className="text-xs text-[#92929F]">No practice sessions recorded.</p>
              <span className="text-lg font-bold font-mono-num text-[#F4F4F5]">0% Accuracy</span>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-baseline justify-between p-3.5 rounded-lg bg-[#181823] border border-[#292936]">
                <div>
                  <div className="text-xs text-[#92929F]">Overall Accuracy</div>
                  <div className="text-2xl font-bold font-mono-num text-[#A78BFA] mt-0.5">
                    {practiceStats.accuracy}%
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-[#92929F]">Attempted</div>
                  <div className="text-lg font-semibold font-mono-num text-[#F4F4F5]">
                    {practiceStats.attemptedCount}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-[#181823] border border-[#292936]">
                  <div className="text-[#92929F]">Correct</div>
                  <div className="text-base font-bold font-mono-num text-[#34D399] mt-0.5">
                    {practiceStats.correctCount}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#181823] border border-[#292936]">
                  <div className="text-[#92929F]">Incorrect</div>
                  <div className="text-base font-bold font-mono-num text-[#F87171] mt-0.5">
                    {practiceStats.incorrectCount}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#181823] border border-[#292936]">
                  <div className="text-[#92929F]">Unattempted</div>
                  <div className="text-base font-bold font-mono-num text-[#F4F4F5] mt-0.5">
                    {practiceStats.unattemptedCount}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 6.6 THIS WEEK HOURS */}
        <section className="lg:col-span-8 rounded-xl bg-[#111119] border border-[#292936] p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-semibold tracking-wide text-[#F4F4F5]">
                THIS WEEK HOURS
              </h2>
              <p className="text-xs text-[#92929F] mt-0.5">
                {weekStart} to {shiftIsoDate(weekStart, 6)} · Total:{' '}
                <span className="font-mono-num text-[#F4F4F5] font-medium">
                  {formatMinutesToHours(weekTotalMinutes)}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous week"
                onClick={() => setWeekStart((w) => shiftIsoDate(w, -7))}
                className="p-1.5 rounded-lg bg-[#181823] border border-[#292936] text-[#92929F] hover:text-[#F4F4F5]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setWeekStart(getWeekStartMonday(todayStr))}
                className="px-2.5 py-1 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#92929F] hover:text-[#F4F4F5]"
              >
                This Week
              </button>
              <button
                type="button"
                aria-label="Next week"
                onClick={() => setWeekStart((w) => shiftIsoDate(w, 7))}
                className="p-1.5 rounded-lg bg-[#181823] border border-[#292936] text-[#92929F] hover:text-[#F4F4F5]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklySeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#292936" vertical={false} />
                <XAxis dataKey="dayLabel" stroke="#92929F" fontSize={11} tickLine={false} />
                <YAxis
                  stroke="#92929F"
                  fontSize={11}
                  tickLine={false}
                  tickFormatter={(v: number) => `${Number(v.toFixed(1))}h`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#181823',
                    borderColor: '#292936',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F4F4F5',
                  }}
                />
                <Bar dataKey="lectureHours" name="Lectures (h)" stackId="a" fill="#A78BFA" />
                <Bar dataKey="practiceHours" name="Practice (h)" stackId="a" fill="#EC78B8" />
                <Bar
                  dataKey="revisionHours"
                  name="Revision (h)"
                  stackId="a"
                  fill="#34D399"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* MAIN GRID ROW 3: Quick Status + Syllabus Progress + Upcoming Tests */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 6.7 QUICK STATUS */}
        <section className="lg:col-span-4 rounded-xl bg-[#111119] border border-[#292936] p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold tracking-wide text-[#F4F4F5]">QUICK STATUS</h2>
            <p className="text-xs text-[#92929F] mt-0.5">Subject backlog and syllabus health</p>
          </div>

          <div className="space-y-2.5">
            {SUBJECTS.map((subj) => {
              const pendingBacklog = backlogs.filter(
                (b) => b.subject === subj && b.status !== 'completed'
              ).length;
              const overdueBacklog = backlogs.filter(
                (b) => b.subject === subj && b.status !== 'completed' && b.targetDate < todayStr
              ).length;
              const pct = syllabusStats.bySubject[subj].percentage;
              const statusText =
                overdueBacklog > 0
                  ? 'Overdue Backlog'
                  : pendingBacklog > 0
                    ? 'Action Needed'
                    : 'Clear';
              const statusColor =
                overdueBacklog > 0
                  ? 'text-[#F87171]'
                  : pendingBacklog > 0
                    ? 'text-[#FBBF24]'
                    : 'text-[#34D399]';

              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => onNavigate('syllabus', { subjectFilter: subj })}
                  className="w-full p-3 rounded-lg bg-[#181823] border border-[#292936] hover:border-[#A78BFA]/50 transition-colors text-left flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-medium text-[#F4F4F5]">{subj}</div>
                    <div className="text-xs text-[#92929F] mt-0.5">
                      {pendingBacklog} backlog · <span className="font-mono-num">{pct}%</span> syllabus
                    </div>
                  </div>
                  <span className={`text-xs font-semibold whitespace-nowrap ${statusColor}`}>
                    {statusText}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 6.8 SYLLABUS PROGRESS */}
        <section className="lg:col-span-4 rounded-xl bg-[#111119] border border-[#292936] p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold tracking-wide text-[#F4F4F5]">
                SYLLABUS PROGRESS
              </h2>
              <p className="text-xs text-[#92929F] mt-0.5">
                {syllabusStats.completed} of {syllabusStats.totalApplicable} chapters completed (
                {syllabusStats.remaining} remaining)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('syllabus')}
              className="text-xs font-semibold text-[#A78BFA] hover:underline whitespace-nowrap"
            >
              View
            </button>
          </div>

          <div className="p-3 rounded-lg bg-[#181823] border border-[#292936] flex items-center justify-between">
            <span className="text-xs text-[#92929F]">Overall Completion</span>
            <span className="text-xl font-bold font-mono-num text-[#F4F4F5]">
              {syllabusStats.overallPercentage}%
            </span>
          </div>

          <div className="space-y-3">
            {SUBJECTS.map((subj, idx) => {
              const s = syllabusStats.bySubject[subj];
              const barColor =
                idx === 0
                  ? 'bg-[#A78BFA]'
                  : idx === 1
                    ? 'bg-[#EC78B8]'
                    : idx === 2
                      ? 'bg-[#34D399]'
                      : 'bg-[#FBBF24]';
              return (
                <div key={subj} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#F4F4F5] font-medium">{subj}</span>
                    <span className="font-mono-num text-[#92929F]">
                      {s.completed}/{s.total} ({s.percentage}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#20202B] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor} transition-all`}
                      style={{ width: `${s.percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 6.9 UPCOMING TESTS */}
        <section className="lg:col-span-4 rounded-xl bg-[#111119] border border-[#292936] p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold tracking-wide text-[#F4F4F5]">
                UPCOMING TESTS
              </h2>
              <p className="text-xs text-[#92929F] mt-0.5">Scheduled exams &amp; milestones</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingUpcoming(null);
                setUpcomingModalOpen(true);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#181823] border border-[#292936] text-xs font-semibold text-[#A78BFA] hover:bg-[#20202B] whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Test
            </button>
          </div>

          <div className="flex-1 space-y-2.5 max-h-64 overflow-y-auto">
            {activeUpcomingTests.length === 0 ? (
              <div className="h-44 rounded-lg border border-dashed border-[#292936] p-5 flex flex-col items-center justify-center text-center space-y-2">
                <Layers className="w-5 h-5 text-[#92929F]" />
                <p className="text-xs text-[#92929F]">No upcoming tests scheduled yet.</p>
              </div>
            ) : (
              activeUpcomingTests.map((t) => {
                const daysUntil = calculateDaysLeft(t.scheduledDate, todayStr);
                return (
                  <div
                    key={t.id}
                    className="p-3 rounded-lg bg-[#181823] border border-[#292936] flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#F4F4F5] truncate">{t.name}</div>
                      <div className="text-xs text-[#92929F] mt-0.5">
                        {t.scheduledDate} · {t.testType}
                        {daysUntil !== null && daysUntil >= 0 && (
                          <span className="text-[#EC78B8] ml-1.5 font-mono-num">
                            ({daysUntil === 0 ? 'Today' : `in ${daysUntil}d`})
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`View ${t.name}`}
                        onClick={() => setViewingUpcoming(t)}
                        className="p-1 text-[#92929F] hover:text-[#F4F4F5]"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Mark ${t.name} completed`}
                        onClick={() => updateUpcomingTest(t.id, { completed: true })}
                        className="p-1 text-[#92929F] hover:text-[#34D399]"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Edit ${t.name}`}
                        onClick={() => {
                          setEditingUpcoming(t);
                          setUpcomingModalOpen(true);
                        }}
                        className="p-1 text-[#92929F] hover:text-[#A78BFA]"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${t.name}`}
                        onClick={() => setDeletingUpcomingId(t.id)}
                        className="p-1 text-[#92929F] hover:text-[#F87171]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Modals */}
      <StudySessionModal
        open={studyModalOpen}
        onClose={() => {
          setStudyModalOpen(false);
          setEditingSession(null);
        }}
        defaultActivityType={studyModalActivity}
        editingSession={editingSession}
      />

      <PracticeLogModal
        open={practiceModalOpen}
        onClose={() => setPracticeModalOpen(false)}
      />

      <MockTestModal
        open={mockModalOpen}
        onClose={() => setMockModalOpen(false)}
      />

      <UpcomingTestModal
        open={upcomingModalOpen}
        onClose={() => {
          setUpcomingModalOpen(false);
          setEditingUpcoming(null);
        }}
        editingTest={editingUpcoming}
      />

      <Modal
        open={viewingUpcoming !== null}
        onClose={() => setViewingUpcoming(null)}
        title={viewingUpcoming?.name || 'Test Details'}
        subtitle={viewingUpcoming ? `${viewingUpcoming.testType} · ${viewingUpcoming.scheduledDate}` : ''}
      >
        {viewingUpcoming && (
          <div className="space-y-4">
            <div className="text-sm text-[#92929F]">
              {viewingUpcoming.notes || 'No additional notes recorded for this test.'}
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  updateUpcomingTest(viewingUpcoming.id, { completed: true });
                  setViewingUpcoming(null);
                  setMockModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-xs font-semibold"
              >
                <ClipboardPlus className="w-3.5 h-3.5" />
                Mark Completed &amp; Log Score
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={deletingSessionId !== null}
        title="Delete Study Session"
        description="Are you sure you want to remove this study session? This will update your daily and weekly study hours."
        onConfirm={async () => {
          if (deletingSessionId) await deleteStudySession(deletingSessionId);
          setDeletingSessionId(null);
        }}
        onCancel={() => setDeletingSessionId(null)}
      />

      <ConfirmDialog
        open={deletingUpcomingId !== null}
        title="Delete Upcoming Test"
        description="Remove this scheduled test from your upcoming tests list?"
        onConfirm={async () => {
          if (deletingUpcomingId) await deleteUpcomingTest(deletingUpcomingId);
          setDeletingUpcomingId(null);
        }}
        onCancel={() => setDeletingUpcomingId(null)}
      />
    </div>
  );
};

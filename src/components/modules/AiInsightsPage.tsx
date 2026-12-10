import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  BrainCircuit,
  CalendarPlus,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Edit2,
  Loader2,
  MessageSquare,
  RefreshCw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { OFFICIAL_NEET_SYLLABUS } from '../../data/neetSyllabus';
import { useBrainlyst } from '../../context/BrainlystContext';
import {
  ActivityType,
  AiDailyPlanItem,
  AiInsightRecord,
  AppRoute,
  ChatMessage,
  SubjectName,
} from '../../types/brainlyst';
import {
  SUBJECTS,
  calculateAccuracy,
  calculateSyllabusStats,
  checkAiDataSufficiency,
  computePracticeStats,
  computeStudyStats,
  getTodayIsoDate,
  shiftIsoDate,
  sortMockTestsByDateDesc,
} from '../../utils/calculations';

interface AiInsightsPageProps {
  onNavigate: (route: AppRoute) => void;
}

const STARTER_PROMPTS = [
  'Give me 3 high-yield NCERT MCQs from Human Physiology with explanations.',
  'How should I balance Physics numericals and Biology NCERT revision this week?',
  'Explain SN1 vs SN2 mechanisms with key NEET UG traps.',
  'Summarise the most tested formulas from Electrostatics for NEET.',
];

export const AiInsightsPage: React.FC<AiInsightsPageProps> = ({ onNavigate }) => {
  const {
    profile,
    isSandbox,
    mockTests,
    studySessions,
    practiceLogs,
    backlogs,
    chapterProgress,
    customTopics,
    aiInsights,
    getIdToken,
    saveAiInsight,
    addTodo,
    showToast,
  } = useBrainlyst();

  const [activeTab, setActiveTab] = useState<'insights' | 'tutor'>('insights');
  const [generating, setGenerating] = useState(false);
  const [insightsError, setInsightsError] = useState('');

  // Inline edit state for daily plan items
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [editSubject, setEditSubject] = useState<SubjectName>('Physics');
  const [editChapter, setEditChapter] = useState('');
  const [editActivity, setEditActivity] = useState<ActivityType>('practice');
  const [editMinutes, setEditMinutes] = useState('60');

  // AI Tutor Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [lastFailedPrompt, setLastFailedPrompt] = useState('');

  const todayStr = getTodayIsoDate();
  const tomorrowStr = shiftIsoDate(todayStr, 1);

  const sufficiency = useMemo(
    () =>
      checkAiDataSufficiency({
        mockTests,
        studySessions,
        practiceLogs,
        backlogs,
        chapterProgressCount: Object.keys(chapterProgress).length,
      }),
    [backlogs, chapterProgress, mockTests, practiceLogs, studySessions]
  );

  const syllabusStats = useMemo(
    () => calculateSyllabusStats(OFFICIAL_NEET_SYLLABUS, chapterProgress, customTopics),
    [chapterProgress, customTopics]
  );

  const studyStats = useMemo(() => computeStudyStats(studySessions, todayStr), [studySessions, todayStr]);
  const practiceStats = useMemo(() => computePracticeStats(practiceLogs), [practiceLogs]);

  const handleGenerateInsights = async () => {
    setInsightsError('');
    if (!sufficiency.sufficient) {
      setInsightsError(sufficiency.reason);
      return;
    }

    setGenerating(true);
    try {
      const idToken = await getIdToken();
      if (!idToken) {
        setInsightsError(
          isSandbox
            ? 'Live AI Insights require signing in with a verified Brainlyst account so requests can authenticate securely with the server.'
            : 'Please sign in again to refresh your authentication session before generating AI insights.'
        );
        return;
      }

      // Build strictly grounded, non-PII student preparation summary
      const sortedMocks = sortMockTestsByDateDesc(mockTests).slice(0, 8);
      const chapterPracticeMap = new Map<
        string,
        { subject: SubjectName; chapterName: string; correct: number; incorrect: number; total: number }
      >();
      for (const log of practiceLogs) {
        const key = `${log.subject}::${log.chapterName}`;
        const prev = chapterPracticeMap.get(key) ?? {
          subject: log.subject,
          chapterName: log.chapterName,
          correct: 0,
          incorrect: 0,
          total: 0,
        };
        prev.correct += log.correctCount;
        prev.incorrect += log.incorrectCount;
        prev.total += log.totalQuestions;
        chapterPracticeMap.set(key, prev);
      }

      const chapterPracticeSummary = Array.from(chapterPracticeMap.values()).map((c) => ({
        subject: c.subject,
        chapterName: c.chapterName,
        totalQuestions: c.total,
        accuracy: calculateAccuracy(c.correct, c.incorrect),
      }));

      const activeBacklogs = backlogs
        .filter((b) => b.status !== 'completed')
        .slice(0, 15)
        .map((b) => ({
          subject: b.subject,
          chapterName: b.chapterName,
          topic: b.topic,
          priority: b.priority,
          estimatedMinutes: b.estimatedMinutes,
          targetDate: b.targetDate,
          overdue: b.targetDate < todayStr,
        }));

      const studentContext = {
        today: todayStr,
        academicLevel: profile?.academicLevel || 'NEET UG Aspirant',
        examGoalType: profile?.examGoalType || 'neet',
        targetScore: profile?.targetScore ?? null,
        examDate: profile?.examDate ?? null,
        mockTestsCount: mockTests.length,
        recentMockTests: sortedMocks.map((t) => ({
          name: t.name,
          date: t.date,
          totalMarks: t.totalMarks,
          maxMarks: t.maxMarks,
          physicsMarks: t.physicsMarks,
          chemistryMarks: t.chemistryMarks,
          biologyMarks: t.biologyMarks,
          accuracy: calculateAccuracy(t.correctCount, t.incorrectCount),
          chapterPerformance: (t.chapterPerformance || []).slice(0, 10),
        })),
        studySummary: {
          todayMinutes: studyStats.todayTotal,
          thisWeekMinutes: studyStats.weekTotal,
          thisMonthMinutes: studyStats.monthTotal,
          avgDailyMinutes: studyStats.avgDailyMinutes,
          bySubjectMinutes: studyStats.bySubject,
          byActivityMinutes: studyStats.byActivity,
          totalSessionsLogged: studySessions.length,
        },
        practiceSummary: {
          totalQuestions: practiceStats.totalQuestions,
          overallAccuracy: practiceStats.accuracy,
          bySubject: practiceStats.bySubject,
          byChapter: chapterPracticeSummary.slice(0, 25),
        },
        activeBacklogs,
        syllabusProgress: {
          overallPercentage: syllabusStats.overallPercentage,
          completedChapters: syllabusStats.completed,
          totalApplicableChapters: syllabusStats.totalApplicable,
          bySubject: syllabusStats.bySubject,
        },
      };

      const res = await fetch('/api/ai/insights', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ studentContext }),
      });

      const data = (await res.json()) as {
        insights?: Omit<AiInsightRecord, 'id' | 'userId' | 'generatedAt'>;
        error?: string;
        code?: string;
      };

      if (!res.ok || !data.insights) {
        setInsightsError(data.error || 'Could not generate AI insights right now.');
        return;
      }

      const normalizedPlan: AiDailyPlanItem[] = Array.isArray(data.insights.dailyPlan)
        ? data.insights.dailyPlan.map((item, idx) => ({
            id: `plan_${Date.now()}_${idx}`,
            subject: SUBJECTS.includes(item.subject) ? item.subject : 'Physics',
            chapterName: String(item.chapterName || 'General Revision'),
            activityType: ['lecture', 'practice', 'revision'].includes(item.activityType)
              ? item.activityType
              : 'practice',
            suggestedMinutes: Math.max(20, Math.min(180, Number(item.suggestedMinutes) || 60)),
            reason: String(item.reason || ''),
            status: 'pending',
          }))
        : [];

      await saveAiInsight({
        overallAnalysis: data.insights.overallAnalysis || '',
        subjectAnalysis: {
          Physics: data.insights.subjectAnalysis?.Physics || '',
          Chemistry: data.insights.subjectAnalysis?.Chemistry || '',
          Botany: data.insights.subjectAnalysis?.Botany || '',
          Zoology: data.insights.subjectAnalysis?.Zoology || '',
        },
        weakAreas: Array.isArray(data.insights.weakAreas) ? data.insights.weakAreas : [],
        consistencyAnalysis: data.insights.consistencyAnalysis || '',
        backlogPriorities: Array.isArray(data.insights.backlogPriorities)
          ? data.insights.backlogPriorities
          : [],
        dailyPlan: normalizedPlan,
      });

      showToast('success', 'Fresh AI insights generated from your real logs.');
    } catch {
      setInsightsError('Network error while connecting to Brainlyst AI. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const updatePlanItemStatus = async (
    itemId: string,
    nextStatus: 'accepted' | 'rejected',
    override?: Partial<AiDailyPlanItem>
  ) => {
    if (!aiInsights) return;
    const updatedPlan = aiInsights.dailyPlan.map((item) =>
      item.id === itemId ? { ...item, ...override, status: nextStatus } : item
    );
    await saveAiInsight({
      overallAnalysis: aiInsights.overallAnalysis,
      subjectAnalysis: aiInsights.subjectAnalysis,
      weakAreas: aiInsights.weakAreas,
      consistencyAnalysis: aiInsights.consistencyAnalysis,
      backlogPriorities: aiInsights.backlogPriorities,
      dailyPlan: updatedPlan,
    });
  };

  const handleAcceptPlanItem = async (item: AiDailyPlanItem) => {
    await addTodo({
      title: `${item.chapterName} — ${item.activityType} (${item.suggestedMinutes}m)`,
      subject: item.subject,
      chapterName: item.chapterName,
      description: item.reason,
      priority: 'high',
      dueDate: tomorrowStr,
      completed: false,
    });
    await updatePlanItemStatus(item.id, 'accepted');
    showToast('success', `Added "${item.chapterName}" to tomorrow's To-Do list.`);
  };

  const startEditPlan = (item: AiDailyPlanItem) => {
    setEditingPlanId(item.id);
    setEditSubject(item.subject);
    setEditChapter(item.chapterName);
    setEditActivity(item.activityType);
    setEditMinutes(String(item.suggestedMinutes));
  };

  const handleSaveAndAcceptEdit = async (item: AiDailyPlanItem) => {
    const mins = Math.max(15, Math.min(240, Number(editMinutes) || item.suggestedMinutes));
    const chapter = editChapter.trim() || item.chapterName;
    await addTodo({
      title: `${chapter} — ${editActivity} (${mins}m)`,
      subject: editSubject,
      chapterName: chapter,
      description: item.reason,
      priority: 'high',
      dueDate: tomorrowStr,
      completed: false,
    });
    await updatePlanItemStatus(item.id, 'accepted', {
      subject: editSubject,
      chapterName: chapter,
      activityType: editActivity,
      suggestedMinutes: mins,
    });
    setEditingPlanId(null);
    showToast('success', `Edited & added "${chapter}" to tomorrow's To-Do list.`);
  };

  const handleRejectPlanItem = async (itemId: string) => {
    await updatePlanItemStatus(itemId, 'rejected');
    showToast('info', 'Suggested session skipped.');
  };

  const sendTutorMessage = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || chatLoading) return;

    setChatError('');
    setLastFailedPrompt('');
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setChatInput('');
    setChatLoading(true);

    try {
      const idToken = await getIdToken();
      if (!idToken) {
        setChatError(
          isSandbox
            ? 'Sign in with a verified Brainlyst account to chat with the AI Tutor.'
            : 'Session expired. Please sign in again.'
        );
        setLastFailedPrompt(trimmed);
        return;
      }

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          message: trimmed,
          history: messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
          academicLevel: profile?.academicLevel || 'NEET UG aspirant',
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        setChatError(data.error || 'Could not reach Brainlyst AI Tutor.');
        setLastFailedPrompt(trimmed);
        return;
      }

      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setChatError('Network error while contacting AI Tutor.');
      setLastFailedPrompt(trimmed);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F4F4F5] flex items-center gap-2.5">
            <BrainCircuit className="w-6 h-6 text-[#A78BFA]" />
            AI Insights & Tutor
          </h1>
          <p className="text-sm text-[#92929F] mt-0.5">
            Evidence-based preparation analysis grounded solely in your recorded logs, plus an interactive NEET UG tutor.
          </p>
        </div>

        {/* Mode Switch */}
        <div className="inline-flex rounded-xl bg-[#111119] border border-[#292936] p-1 self-start">
          <button
            type="button"
            onClick={() => setActiveTab('insights')}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors ${
              activeTab === 'insights'
                ? 'bg-[#A78BFA]/20 text-[#A78BFA]'
                : 'text-[#92929F] hover:text-[#F4F4F5]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Preparation Insights
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tutor')}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors ${
              activeTab === 'tutor'
                ? 'bg-[#A78BFA]/20 text-[#A78BFA]'
                : 'text-[#92929F] hover:text-[#F4F4F5]'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            AI Tutor Chat
          </button>
        </div>
      </div>

      {activeTab === 'insights' ? (
        <div className="space-y-6">
          {/* Recorded Data Grounding Strip */}
          <div className="rounded-xl bg-[#111119] border border-[#292936] p-5">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-[#F4F4F5]">Your Recorded Data Footprint</h2>
                <p className="text-xs text-[#92929F] mt-0.5">
                  AI analysis never fabricates scores or weaknesses — it inspects only the records below.
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-md bg-[#181823] border border-[#292936] text-[#F4F4F5] font-mono-num">
                    {mockTests.length} Mock Tests
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-[#181823] border border-[#292936] text-[#F4F4F5] font-mono-num">
                    {studySessions.length} Study Sessions
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-[#181823] border border-[#292936] text-[#F4F4F5] font-mono-num">
                    {practiceLogs.length} Practice Logs
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-[#181823] border border-[#292936] text-[#F4F4F5] font-mono-num">
                    {backlogs.length} Backlogs
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-[#181823] border border-[#292936] text-[#F4F4F5] font-mono-num">
                    {Object.keys(chapterProgress).length} Syllabus Chapters Tracked
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGenerateInsights}
                disabled={generating || !sufficiency.sufficient}
                className="px-5 py-2.5 rounded-xl bg-[#A78BFA] hover:bg-[#9370F8] disabled:opacity-45 disabled:cursor-not-allowed text-[#0B0B10] font-semibold text-sm flex items-center gap-2 shrink-0 self-start lg:self-center transition-colors"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Analysing Real Logs...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4" />
                    {aiInsights ? 'Regenerate AI Insights' : 'Generate AI Insights'}
                  </>
                )}
              </button>
            </div>

            {insightsError && (
              <div className="mt-4 p-3.5 rounded-xl bg-[#F87171]/10 border border-[#F87171]/30 text-sm text-[#F87171] flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p>{insightsError}</p>
                </div>
              </div>
            )}
          </div>

          {/* Insufficient Data Gate */}
          {!sufficiency.sufficient && (
            <div className="rounded-xl bg-[#111119] border border-[#292936] p-8 text-center">
              <div className="w-12 h-12 rounded-xl bg-[#A78BFA]/15 border border-[#A78BFA]/25 text-[#A78BFA] flex items-center justify-center mx-auto mb-4">
                <BrainCircuit className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-semibold text-[#F4F4F5]">
                Insufficient Data for AI Analysis
              </h2>
              <p className="text-sm text-[#92929F] max-w-xl mx-auto mt-2">
                {sufficiency.reason}
              </p>
              {sufficiency.missingItems.length > 0 && (
                <div className="mt-4 inline-flex flex-col items-start text-left bg-[#181823] border border-[#292936] rounded-xl p-4 text-xs text-[#F4F4F5] space-y-1.5">
                  <div className="text-[#92929F] font-semibold uppercase tracking-wider mb-1">
                    Recommended minimum logs:
                  </div>
                  {sufficiency.missingItems.map((item) => (
                    <div key={item} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#A78BFA]" />
                      <span>Log {item}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('mock-tests')}
                  className="px-4 py-2 rounded-lg bg-[#181823] hover:bg-[#20202B] border border-[#292936] text-sm text-[#F4F4F5] flex items-center gap-2"
                >
                  <ClipboardCheck className="w-4 h-4 text-[#A78BFA]" />
                  Record Mock Test
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('study-hours')}
                  className="px-4 py-2 rounded-lg bg-[#181823] hover:bg-[#20202B] border border-[#292936] text-sm text-[#F4F4F5] flex items-center gap-2"
                >
                  <Clock className="w-4 h-4 text-[#34D399]" />
                  Log Study Session
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('practice-log')}
                  className="px-4 py-2 rounded-lg bg-[#181823] hover:bg-[#20202B] border border-[#292936] text-sm text-[#F4F4F5] flex items-center gap-2"
                >
                  <BookOpen className="w-4 h-4 text-[#EC78B8]" />
                  Log Practice Questions
                </button>
              </div>
            </div>
          )}

          {/* Prompt to generate when sufficient but no saved insights yet */}
          {sufficiency.sufficient && !aiInsights && !generating && (
            <div className="rounded-xl bg-[#111119] border border-[#292936] p-8 text-center">
              <Sparkles className="w-8 h-8 text-[#A78BFA] mx-auto mb-3" />
              <h2 className="text-lg font-semibold text-[#F4F4F5]">
                Ready to Analyse Your Preparation
              </h2>
              <p className="text-sm text-[#92929F] max-w-lg mx-auto mt-1.5">
                You have enough real study, practice, or mock test records. Click &ldquo;Generate AI Insights&rdquo; above to get a subject breakdown, weak-chapter evidence, and a personalised tomorrow study plan.
              </p>
            </div>
          )}

          {/* Rendered AI Insights */}
          {aiInsights && (
            <div className="space-y-6">
              {/* Overall & Consistency */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-xl bg-[#111119] border border-[#292936] p-5">
                  <h3 className="text-sm font-semibold text-[#A78BFA] uppercase tracking-wider mb-2">
                    Overall Preparation Analysis
                  </h3>
                  <p className="text-sm text-[#F4F4F5] leading-relaxed whitespace-pre-line">
                    {aiInsights.overallAnalysis}
                  </p>
                </div>

                <div className="rounded-xl bg-[#111119] border border-[#292936] p-5">
                  <h3 className="text-sm font-semibold text-[#34D399] uppercase tracking-wider mb-2">
                    Study Consistency Analysis
                  </h3>
                  <p className="text-sm text-[#F4F4F5] leading-relaxed whitespace-pre-line">
                    {aiInsights.consistencyAnalysis}
                  </p>
                </div>
              </div>

              {/* Subject-by-Subject Analysis */}
              <div className="rounded-xl bg-[#111119] border border-[#292936] p-5">
                <h3 className="text-base font-semibold text-[#F4F4F5] mb-4">
                  Subject Analysis
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {SUBJECTS.map((subj) => (
                    <div
                      key={subj}
                      className="rounded-xl bg-[#181823] border border-[#292936] p-4"
                    >
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#A78BFA] mb-1.5">
                        {subj}
                      </div>
                      <p className="text-sm text-[#F4F4F5]/90 leading-relaxed">
                        {aiInsights.subjectAnalysis[subj] || 'No subject-specific analysis yet.'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Weak Areas & Backlog Priorities */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-xl bg-[#111119] border border-[#292936] p-5">
                  <h3 className="text-base font-semibold text-[#F4F4F5] mb-3">
                    Confirmed Weak Areas
                  </h3>
                  {aiInsights.weakAreas.length === 0 ? (
                    <p className="text-sm text-[#92929F]">
                      No confirmed weak chapters detected from your current logs. Keep logging chapter-tagged practice questions for sharper diagnostics.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {aiInsights.weakAreas.map((w, idx) => (
                        <div
                          key={`${w.chapterName}_${idx}`}
                          className="rounded-lg bg-[#181823] border border-[#292936] p-3.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#F4F4F5]">
                              {w.chapterName}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded bg-[#F87171]/15 text-[#F87171] font-mono-num">
                              {w.subject} · {w.accuracy}%
                            </span>
                          </div>
                          <p className="text-xs text-[#92929F] mt-1.5">{w.evidence}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-xl bg-[#111119] border border-[#292936] p-5">
                  <h3 className="text-base font-semibold text-[#F4F4F5] mb-3">
                    Backlog Priorities
                  </h3>
                  {aiInsights.backlogPriorities.length === 0 ? (
                    <p className="text-sm text-[#92929F]">
                      No pending backlog topics need immediate reprioritisation right now.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {aiInsights.backlogPriorities.map((bp, idx) => (
                        <div
                          key={`${bp.topic}_${idx}`}
                          className="rounded-lg bg-[#181823] border border-[#292936] p-3.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#F4F4F5]">{bp.topic}</span>
                            <span className="text-xs px-2 py-0.5 rounded bg-[#FBBF24]/15 text-[#FBBF24]">
                              {bp.subject}
                            </span>
                          </div>
                          <p className="text-xs text-[#92929F] mt-1.5">{bp.reason}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Personalised Next-Day Plan */}
              <div className="rounded-xl bg-[#111119] border border-[#292936] p-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                  <div>
                    <h3 className="text-base font-semibold text-[#F4F4F5] flex items-center gap-2">
                      <CalendarPlus className="w-4 h-4 text-[#EC78B8]" />
                      Personalised Next-Day Plan ({tomorrowStr})
                    </h3>
                    <p className="text-xs text-[#92929F] mt-0.5">
                      Accept any recommendation to add it directly to your To-Do list for tomorrow, edit it first, or skip it.
                    </p>
                  </div>
                </div>

                {aiInsights.dailyPlan.length === 0 ? (
                  <p className="text-sm text-[#92929F]">No daily plan items generated.</p>
                ) : (
                  <div className="space-y-3">
                    {aiInsights.dailyPlan.map((item) => {
                      const isEditing = editingPlanId === item.id;
                      const status = item.status || 'pending';

                      return (
                        <div
                          key={item.id}
                          className={`rounded-xl border p-4 transition-colors ${
                            status === 'accepted'
                              ? 'bg-[#34D399]/5 border-[#34D399]/30'
                              : status === 'rejected'
                              ? 'bg-[#181823]/50 border-[#292936] opacity-60'
                              : 'bg-[#181823] border-[#292936]'
                          }`}
                        >
                          {isEditing ? (
                            <div className="space-y-3">
                              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                                <div>
                                  <label className="block text-xs text-[#92929F] mb-1">Subject</label>
                                  <select
                                    value={editSubject}
                                    onChange={(e) => setEditSubject(e.target.value as SubjectName)}
                                    className="w-full px-3 py-2 rounded-lg bg-[#111119] border border-[#292936] text-sm text-[#F4F4F5]"
                                  >
                                    {SUBJECTS.map((s) => (
                                      <option key={s} value={s}>
                                        {s}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="sm:col-span-2">
                                  <label className="block text-xs text-[#92929F] mb-1">Chapter</label>
                                  <input
                                    type="text"
                                    value={editChapter}
                                    onChange={(e) => setEditChapter(e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg bg-[#111119] border border-[#292936] text-sm text-[#F4F4F5]"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs text-[#92929F] mb-1">Minutes</label>
                                  <input
                                    type="number"
                                    min={15}
                                    max={240}
                                    value={editMinutes}
                                    onChange={(e) => setEditMinutes(e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg bg-[#111119] border border-[#292936] text-sm text-[#F4F4F5]"
                                  />
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  {(['lecture', 'practice', 'revision'] as ActivityType[]).map((act) => (
                                    <button
                                      key={act}
                                      type="button"
                                      onClick={() => setEditActivity(act)}
                                      className={`px-3 py-1.5 rounded-lg text-xs capitalize border ${
                                        editActivity === act
                                          ? 'bg-[#A78BFA]/20 border-[#A78BFA] text-[#A78BFA]'
                                          : 'bg-[#111119] border-[#292936] text-[#92929F]'
                                      }`}
                                    >
                                      {act}
                                    </button>
                                  ))}
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setEditingPlanId(null)}
                                    className="px-3 py-1.5 rounded-lg bg-[#111119] border border-[#292936] text-xs text-[#92929F] hover:text-[#F4F4F5]"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSaveAndAcceptEdit(item)}
                                    className="px-3.5 py-1.5 rounded-lg bg-[#34D399] text-[#0B0B10] font-semibold text-xs flex items-center gap-1.5"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    Save & Add to To-Do
                                  </button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="px-2 py-0.5 rounded bg-[#A78BFA]/15 text-[#A78BFA] text-xs font-medium">
                                    {item.subject}
                                  </span>
                                  <span className="text-sm font-semibold text-[#F4F4F5]">
                                    {item.chapterName}
                                  </span>
                                  <span className="px-2 py-0.5 rounded bg-[#20202B] text-xs text-[#92929F] capitalize">
                                    {item.activityType}
                                  </span>
                                  <span className="text-xs font-mono-num text-[#EC78B8]">
                                    {item.suggestedMinutes} mins
                                  </span>
                                </div>
                                <p className="text-xs text-[#92929F]">{item.reason}</p>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {status === 'accepted' ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#34D399]/15 text-[#34D399] text-xs font-medium">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Added to To-Do
                                  </span>
                                ) : status === 'rejected' ? (
                                  <span className="text-xs text-[#92929F]">Skipped</span>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleAcceptPlanItem(item)}
                                      className="px-3 py-1.5 rounded-lg bg-[#34D399]/15 hover:bg-[#34D399]/25 text-[#34D399] text-xs font-medium flex items-center gap-1"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      Accept
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => startEditPlan(item)}
                                      className="px-3 py-1.5 rounded-lg bg-[#20202B] hover:bg-[#292936] text-[#F4F4F5] text-xs font-medium flex items-center gap-1"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleRejectPlanItem(item.id)}
                                      className="px-2.5 py-1.5 rounded-lg bg-[#20202B] hover:bg-[#F87171]/15 text-[#92929F] hover:text-[#F87171] text-xs flex items-center gap-1"
                                      aria-label="Reject plan item"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                      Reject
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* AI TUTOR CHAT TAB */
        <div className="rounded-xl bg-[#111119] border border-[#292936] flex flex-col min-h-[540px] max-h-[75vh]">
          <div className="px-5 py-3.5 border-b border-[#292936] flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#F4F4F5]">
                Brainlyst AI Tutor ({profile?.academicLevel || 'NEET UG'})
              </h2>
              <p className="text-xs text-[#92929F]">
                Ask NCERT doubts, request concept derivations, or generate topic-wise MCQs. Study aid only — verify with official NCERT/NTA materials.
              </p>
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setChatError('');
                }}
                className="text-xs text-[#92929F] hover:text-[#F4F4F5] px-2.5 py-1 rounded-lg bg-[#181823] border border-[#292936]"
              >
                Clear Chat
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 ? (
              <div className="py-8 max-w-2xl mx-auto text-center space-y-5">
                <div className="w-11 h-11 rounded-xl bg-[#A78BFA]/15 border border-[#A78BFA]/25 text-[#A78BFA] flex items-center justify-center mx-auto">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#F4F4F5]">
                    Ask anything across Physics, Chemistry, Botany, or Zoology
                  </h3>
                  <p className="text-xs text-[#92929F] mt-1">
                    Choose a starter prompt below or type your own question.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendTutorMessage(prompt)}
                      className="p-3.5 rounded-xl bg-[#181823] hover:bg-[#20202B] border border-[#292936] text-xs text-[#F4F4F5] transition-colors text-left"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-[#A78BFA] text-[#0B0B10] font-medium'
                        : 'bg-[#181823] border border-[#292936] text-[#F4F4F5]'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))
            )}

            {chatLoading && (
              <div className="flex justify-start">
                <div className="rounded-2xl px-4 py-3 bg-[#181823] border border-[#292936] text-sm text-[#92929F] flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#A78BFA]" />
                  Thinking through your question...
                </div>
              </div>
            )}

            {chatError && (
              <div className="rounded-xl p-3.5 bg-[#F87171]/10 border border-[#F87171]/30 text-sm text-[#F87171] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{chatError}</span>
                </div>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    onClick={() => sendTutorMessage(lastFailedPrompt)}
                    className="px-3 py-1 rounded-lg bg-[#F87171]/20 hover:bg-[#F87171]/30 text-xs font-medium shrink-0"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendTutorMessage(chatInput);
            }}
            className="p-4 border-t border-[#292936] flex items-center gap-3"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask a NEET concept, numerical doubt, or request practice MCQs..."
              maxLength={4000}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] placeholder:text-[#92929F]/60 focus:outline-none focus:border-[#A78BFA]"
            />
            <button
              type="submit"
              disabled={!chatInput.trim() || chatLoading}
              aria-label="Send message to AI Tutor"
              className="px-4 py-2.5 rounded-xl bg-[#A78BFA] hover:bg-[#9370F8] disabled:opacity-45 disabled:cursor-not-allowed text-[#0B0B10] font-semibold text-sm flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

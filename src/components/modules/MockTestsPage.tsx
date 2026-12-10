import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Edit2,
  Eye,
  GitCompare,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useBrainlyst } from '../../context/BrainlystContext';
import { AppRoute, MockTest, SubjectName } from '../../types/brainlyst';
import {
  DEFAULT_EXAM_CONFIG,
  calculateAccuracy,
  sortMockTestsByDateAsc,
  sortMockTestsByDateDesc,
} from '../../utils/calculations';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';
import { MockTestModal } from '../modals/MockTestModal';

interface MockTestsPageProps {
  mode: 'mock-tests' | 'test-analysis' | 'compare-performance';
  onNavigate: (route: AppRoute) => void;
}

export const MockTestsPage: React.FC<MockTestsPageProps> = ({ mode, onNavigate }) => {
  const { profile, mockTests, practiceLogs, deleteMockTest, updateProfileFields } = useBrainlyst();
  const examConfig = profile?.examConfig || DEFAULT_EXAM_CONFIG;

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTest, setEditingTest] = useState<MockTest | null>(null);
  const [viewingTest, setViewingTest] = useState<MockTest | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [configOpen, setConfigOpen] = useState(false);
  const [cfgMax, setCfgMax] = useState(String(examConfig.maxScore));
  const [cfgPhy, setCfgPhy] = useState(String(examConfig.physicsMax));
  const [cfgChem, setCfgChem] = useState(String(examConfig.chemistryMax));
  const [cfgBio, setCfgBio] = useState(String(examConfig.biologyMax));
  const [cfgQCount, setCfgQCount] = useState(String(examConfig.totalQuestions));
  const [cfgError, setCfgError] = useState('');

  // Filters & sorting
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'score_desc' | 'score_asc'>(
    'date_desc'
  );

  // Compare selection
  const descTests = useMemo(() => sortMockTestsByDateDesc(mockTests), [mockTests]);
  const ascTests = useMemo(() => sortMockTestsByDateAsc(mockTests), [mockTests]);
  const [compareAId, setCompareAId] = useState<string>('');
  const [compareBId, setCompareBId] = useState<string>('');

  const effectiveA = useMemo(
    () => descTests.find((t) => t.id === compareAId) || descTests[0] || null,
    [compareAId, descTests]
  );
  const effectiveB = useMemo(
    () => descTests.find((t) => t.id === compareBId) || descTests[1] || descTests[0] || null,
    [compareBId, descTests]
  );

  const overviewStats = useMemo(() => {
    if (descTests.length === 0) {
      return { count: 0, latest: null, highest: 0, lowest: 0, average: 0, improvement: null };
    }
    const scores = descTests.map((t) => t.totalMarks);
    const highest = Math.max(...scores);
    const lowest = Math.min(...scores);
    const average = Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10;
    const improvement =
      ascTests.length >= 2
        ? Math.round((ascTests[ascTests.length - 1].totalMarks - ascTests[0].totalMarks) * 10) / 10
        : null;
    return {
      count: descTests.length,
      latest: descTests[0],
      highest,
      lowest,
      average,
      improvement,
    };
  }, [ascTests, descTests]);

  const filteredTests = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = descTests.filter((t) => !q || t.name.toLowerCase().includes(q) || t.date.includes(q));
    if (sortBy === 'date_asc') return [...list].sort((a, b) => a.date.localeCompare(b.date));
    if (sortBy === 'score_desc') return [...list].sort((a, b) => b.totalMarks - a.totalMarks);
    if (sortBy === 'score_asc') return [...list].sort((a, b) => a.totalMarks - b.totalMarks);
    return list;
  }, [descTests, searchTerm, sortBy]);

  // Previous test helper for test details modal
  const previousForViewing = useMemo(() => {
    if (!viewingTest) return null;
    const idx = descTests.findIndex((t) => t.id === viewingTest.id);
    return idx >= 0 && idx + 1 < descTests.length ? descTests[idx + 1] : null;
  }, [descTests, viewingTest]);

  // Chapter-level analysis strictly from chapter-tagged test data or practice logs
  const chapterBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { subject: SubjectName; chapterName: string; total: number; correct: number; incorrect: number }
    >();

    for (const t of mockTests) {
      if (!t.chapterPerformance) continue;
      for (const cp of t.chapterPerformance) {
        const key = `${cp.subject}::${cp.chapterName}`;
        const cur = map.get(key) || {
          subject: cp.subject,
          chapterName: cp.chapterName,
          total: 0,
          correct: 0,
          incorrect: 0,
        };
        cur.total += cp.totalQuestions;
        cur.correct += cp.correctCount;
        cur.incorrect += cp.incorrectCount;
        map.set(key, cur);
      }
    }

    for (const p of practiceLogs) {
      const key = `${p.subject}::${p.chapterName}`;
      const cur = map.get(key) || {
        subject: p.subject,
        chapterName: p.chapterName,
        total: 0,
        correct: 0,
        incorrect: 0,
      };
      cur.total += p.totalQuestions;
      cur.correct += p.correctCount;
      cur.incorrect += p.incorrectCount;
      map.set(key, cur);
    }

    const rows = Array.from(map.values()).map((r) => ({
      ...r,
      accuracy: calculateAccuracy(r.correct, r.incorrect),
    }));

    const qualified = rows.filter((r) => r.correct + r.incorrect >= 5);
    return {
      strong: qualified.filter((r) => r.accuracy >= 75).sort((a, b) => b.accuracy - a.accuracy),
      weak: qualified.filter((r) => r.accuracy < 55).sort((a, b) => a.accuracy - b.accuracy),
      revision: qualified.filter((r) => r.accuracy >= 55 && r.accuracy < 75),
      hasAnyChapterData: rows.length > 0,
    };
  }, [mockTests, practiceLogs]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setCfgError('');
    const m = Number(cfgMax);
    const p = Number(cfgPhy);
    const c = Number(cfgChem);
    const b = Number(cfgBio);
    const q = Number(cfgQCount);
    if (m <= 0 || p < 0 || c < 0 || b < 0 || q <= 0) {
      setCfgError('Values must be positive.');
      return;
    }
    if (p + c + b !== m) {
      setCfgError(`Physics + Chemistry + Biology (${p + c + b}) must equal Max Score (${m}).`);
      return;
    }
    await updateProfileFields({
      examConfig: {
        ...examConfig,
        maxScore: m,
        physicsMax: p,
        chemistryMax: c,
        biologyMax: b,
        totalQuestions: q,
      },
    });
    setConfigOpen(false);
  };

  const tabButton = (targetMode: MockTestsPageProps['mode'], label: string) => (
    <button
      type="button"
      onClick={() => onNavigate(targetMode)}
      className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
        mode === targetMode
          ? 'bg-[#A78BFA]/15 text-[#A78BFA] border border-[#A78BFA]/40'
          : 'text-[#92929F] hover:text-[#F4F4F5] border border-transparent'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F4F4F5]">
            {mode === 'mock-tests'
              ? 'NEET Mock Tests'
              : mode === 'test-analysis'
                ? 'Test Analysis'
                : 'Compare Performance'}
          </h1>
          <p className="text-sm text-[#92929F] mt-0.5">
            Configured scale: {examConfig.maxScore} marks ({examConfig.physicsMax} Phy ·{' '}
            {examConfig.chemistryMax} Chem · {examConfig.biologyMax} Bio · {examConfig.totalQuestions} Qs)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCfgMax(String(examConfig.maxScore));
              setCfgPhy(String(examConfig.physicsMax));
              setCfgChem(String(examConfig.chemistryMax));
              setCfgBio(String(examConfig.biologyMax));
              setCfgQCount(String(examConfig.totalQuestions));
              setConfigOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#292936] bg-[#111119] text-xs font-medium text-[#F4F4F5] hover:bg-[#181823]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#92929F]" />
            Exam Config
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingTest(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-xs font-semibold hover:bg-[#9575f8]"
          >
            <Plus className="w-4 h-4" />
            Add Mock Test
          </button>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabButton('mock-tests', 'Test History')}
        {tabButton('test-analysis', 'Test Analysis')}
        {tabButton('compare-performance', 'Compare Performance')}
      </div>

      {/* Overview KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="rounded-xl bg-[#111119] border border-[#292936] p-4">
          <div className="text-xs text-[#92929F]">Tests Taken</div>
          <div className="text-xl font-bold font-mono-num text-[#F4F4F5] mt-1">{overviewStats.count}</div>
        </div>
        <div className="rounded-xl bg-[#111119] border border-[#292936] p-4">
          <div className="text-xs text-[#92929F]">Latest Score</div>
          <div className="text-xl font-bold font-mono-num text-[#A78BFA] mt-1">
            {overviewStats.latest ? `${overviewStats.latest.totalMarks}` : '—'}
          </div>
        </div>
        <div className="rounded-xl bg-[#111119] border border-[#292936] p-4">
          <div className="text-xs text-[#92929F]">Highest Score</div>
          <div className="text-xl font-bold font-mono-num text-[#34D399] mt-1">
            {overviewStats.count > 0 ? overviewStats.highest : '—'}
          </div>
        </div>
        <div className="rounded-xl bg-[#111119] border border-[#292936] p-4">
          <div className="text-xs text-[#92929F]">Average Score</div>
          <div className="text-xl font-bold font-mono-num text-[#F4F4F5] mt-1">
            {overviewStats.count > 0 ? overviewStats.average : '—'}
          </div>
        </div>
        <div className="rounded-xl bg-[#111119] border border-[#292936] p-4">
          <div className="text-xs text-[#92929F]">Latest Date</div>
          <div className="text-sm font-mono-num text-[#F4F4F5] mt-2">
            {overviewStats.latest ? overviewStats.latest.date : '—'}
          </div>
        </div>
        <div className="rounded-xl bg-[#111119] border border-[#292936] p-4">
          <div className="text-xs text-[#92929F]">Overall Change</div>
          <div
            className={`text-xl font-bold font-mono-num mt-1 ${
              overviewStats.improvement === null
                ? 'text-[#92929F]'
                : overviewStats.improvement >= 0
                  ? 'text-[#34D399]'
                  : 'text-[#F87171]'
            }`}
          >
            {overviewStats.improvement === null
              ? '—'
              : overviewStats.improvement >= 0
                ? `+${overviewStats.improvement}`
                : overviewStats.improvement}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {mockTests.length === 0 ? (
        <div className="rounded-xl bg-[#111119] border border-dashed border-[#292936] p-12 text-center space-y-3">
          <TrendingUp className="w-8 h-8 text-[#A78BFA] mx-auto" />
          <h2 className="text-base font-semibold text-[#F4F4F5]">
            You haven&apos;t recorded a mock test yet.
          </h2>
          <p className="text-sm text-[#92929F] max-w-md mx-auto">
            Add your first NEET mock test to track subject marks, accuracy trends, and test-by-test comparisons.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-sm font-semibold hover:bg-[#9575f8]"
          >
            <Plus className="w-4 h-4" />
            Add Your First Test
          </button>
        </div>
      ) : (
        <>
          {/* MODE 1: TEST HISTORY */}
          {mode === 'mock-tests' && (
            <div className="rounded-xl bg-[#111119] border border-[#292936] overflow-hidden">
              <div className="p-4 border-b border-[#292936] flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search className="w-4 h-4 text-[#92929F] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    aria-label="Search mock tests"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by test name or date..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
                  />
                </div>
                <select
                  aria-label="Sort mock tests"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5]"
                >
                  <option value="date_desc">Newest First</option>
                  <option value="date_asc">Oldest First</option>
                  <option value="score_desc">Highest Score</option>
                  <option value="score_asc">Lowest Score</option>
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#181823] text-xs text-[#92929F] border-b border-[#292936]">
                    <tr>
                      <th className="py-3 px-4 font-medium">Test Name</th>
                      <th className="py-3 px-4 font-medium">Date</th>
                      <th className="py-3 px-4 font-medium text-right">Score</th>
                      <th className="py-3 px-4 font-medium text-right">Physics</th>
                      <th className="py-3 px-4 font-medium text-right">Chemistry</th>
                      <th className="py-3 px-4 font-medium text-right">Biology</th>
                      <th className="py-3 px-4 font-medium text-right">%</th>
                      <th className="py-3 px-4 font-medium text-right">Accuracy</th>
                      <th className="py-3 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#292936]">
                    {filteredTests.map((t) => {
                      const pct = t.maxMarks > 0 ? Math.round((t.totalMarks / t.maxMarks) * 1000) / 10 : 0;
                      const acc = calculateAccuracy(t.correctCount, t.incorrectCount);
                      return (
                        <tr key={t.id} className="hover:bg-[#181823]/60 transition-colors">
                          <td className="py-3 px-4 font-medium text-[#F4F4F5]">{t.name}</td>
                          <td className="py-3 px-4 font-mono-num text-xs text-[#92929F]">{t.date}</td>
                          <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#A78BFA]">
                            {t.totalMarks}/{t.maxMarks}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num text-[#F4F4F5]">
                            {t.physicsMarks}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num text-[#F4F4F5]">
                            {t.chemistryMarks}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num text-[#F4F4F5]">
                            {t.biologyMarks}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num text-[#F4F4F5]">{pct}%</td>
                          <td className="py-3 px-4 text-right font-mono-num text-[#34D399]">{acc}%</td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                aria-label={`View ${t.name}`}
                                onClick={() => setViewingTest(t)}
                                className="p-1.5 rounded text-[#92929F] hover:text-[#F4F4F5] hover:bg-[#20202B]"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Edit ${t.name}`}
                                onClick={() => {
                                  setEditingTest(t);
                                  setModalOpen(true);
                                }}
                                className="p-1.5 rounded text-[#92929F] hover:text-[#A78BFA] hover:bg-[#20202B]"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete ${t.name}`}
                                onClick={() => setDeletingId(t.id)}
                                className="p-1.5 rounded text-[#92929F] hover:text-[#F87171] hover:bg-[#20202B]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* MODE 2: TEST ANALYSIS */}
          {mode === 'test-analysis' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="rounded-xl bg-[#111119] border border-[#292936] p-5 space-y-3">
                  <h2 className="text-sm font-semibold text-[#F4F4F5]">
                    Subject-Wise Score Trends
                  </h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={ascTests} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#292936" vertical={false} />
                        <XAxis dataKey="date" stroke="#92929F" fontSize={11} />
                        <YAxis stroke="#92929F" fontSize={11} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#181823',
                            borderColor: '#292936',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Line type="monotone" dataKey="physicsMarks" name="Physics" stroke="#A78BFA" strokeWidth={2} />
                        <Line type="monotone" dataKey="chemistryMarks" name="Chemistry" stroke="#EC78B8" strokeWidth={2} />
                        <Line type="monotone" dataKey="biologyMarks" name="Biology" stroke="#34D399" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-xl bg-[#111119] border border-[#292936] p-5 space-y-3">
                  <h2 className="text-sm font-semibold text-[#F4F4F5]">
                    Accuracy &amp; Question Distribution
                  </h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={ascTests} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#292936" vertical={false} />
                        <XAxis dataKey="date" stroke="#92929F" fontSize={11} />
                        <YAxis stroke="#92929F" fontSize={11} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#181823',
                            borderColor: '#292936',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Bar dataKey="correctCount" name="Correct" stackId="q" fill="#34D399" />
                        <Bar dataKey="incorrectCount" name="Incorrect" stackId="q" fill="#F87171" />
                        <Bar dataKey="unattemptedCount" name="Unattempted" stackId="q" fill="#92929F" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Chapter-wise analysis (strictly grounded in chapter-tagged data) */}
              <div className="rounded-xl bg-[#111119] border border-[#292936] p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-[#F4F4F5]">Chapter-Wise Analysis</h2>
                  <p className="text-xs text-[#92929F] mt-0.5">
                    Calculated strictly from chapter-tagged mock questions and practice logs (minimum 5 attempted questions per chapter).
                  </p>
                </div>

                {!chapterBreakdown.hasAnyChapterData ? (
                  <p className="text-xs text-[#92929F] py-3">
                    No chapter-level question data recorded yet. Add chapter tags inside a Mock Test or log Practice Sessions to unlock chapter strength diagnostics.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 rounded-lg bg-[#181823] border border-[#292936] space-y-2">
                      <div className="text-xs font-semibold text-[#34D399]">Strong Chapters (≥75%)</div>
                      {chapterBreakdown.strong.length === 0 ? (
                        <p className="text-xs text-[#92929F]">No chapters meet ≥75% yet.</p>
                      ) : (
                        chapterBreakdown.strong.map((c) => (
                          <div key={`${c.subject}-${c.chapterName}`} className="flex justify-between text-xs">
                            <span className="text-[#F4F4F5] truncate">{c.chapterName}</span>
                            <span className="font-mono-num text-[#34D399] ml-2">{c.accuracy}%</span>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="p-4 rounded-lg bg-[#181823] border border-[#292936] space-y-2">
                      <div className="text-xs font-semibold text-[#FBBF24]">Needs Revision (55–74%)</div>
                      {chapterBreakdown.revision.length === 0 ? (
                        <p className="text-xs text-[#92929F]">No chapters in this band.</p>
                      ) : (
                        chapterBreakdown.revision.map((c) => (
                          <div key={`${c.subject}-${c.chapterName}`} className="flex justify-between text-xs">
                            <span className="text-[#F4F4F5] truncate">{c.chapterName}</span>
                            <span className="font-mono-num text-[#FBBF24] ml-2">{c.accuracy}%</span>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="p-4 rounded-lg bg-[#181823] border border-[#292936] space-y-2">
                      <div className="text-xs font-semibold text-[#F87171]">Weak Chapters (&lt;55%)</div>
                      {chapterBreakdown.weak.length === 0 ? (
                        <p className="text-xs text-[#92929F]">No weak chapters identified.</p>
                      ) : (
                        chapterBreakdown.weak.map((c) => (
                          <div key={`${c.subject}-${c.chapterName}`} className="flex justify-between text-xs">
                            <span className="text-[#F4F4F5] truncate">{c.chapterName}</span>
                            <span className="font-mono-num text-[#F87171] ml-2">{c.accuracy}%</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MODE 3: COMPARE PERFORMANCE */}
          {mode === 'compare-performance' && effectiveA && effectiveB && (
            <div className="space-y-5">
              <div className="rounded-xl bg-[#111119] border border-[#292936] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="cmp-a" className="block text-xs font-medium text-[#92929F] mb-1.5">
                    Test A (Primary / Recent)
                  </label>
                  <select
                    id="cmp-a"
                    value={effectiveA.id}
                    onChange={(e) => setCompareAId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
                  >
                    {descTests.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.date}) — {t.totalMarks}/{t.maxMarks}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="cmp-b" className="block text-xs font-medium text-[#92929F] mb-1.5">
                    Test B (Baseline / Previous)
                  </label>
                  <select
                    id="cmp-b"
                    value={effectiveB.id}
                    onChange={(e) => setCompareBId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
                  >
                    {descTests.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.date}) — {t.totalMarks}/{t.maxMarks}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-6 rounded-xl bg-[#111119] border border-[#292936] p-5">
                  <h2 className="text-sm font-semibold text-[#F4F4F5] mb-4 flex items-center gap-2">
                    <GitCompare className="w-4 h-4 text-[#A78BFA]" />
                    Subject-Wise Delta (Test A vs Test B)
                  </h2>
                  <div className="space-y-3 text-sm">
                    {[
                      { label: 'Total Marks', a: effectiveA.totalMarks, b: effectiveB.totalMarks },
                      { label: 'Physics', a: effectiveA.physicsMarks, b: effectiveB.physicsMarks },
                      { label: 'Chemistry', a: effectiveA.chemistryMarks, b: effectiveB.chemistryMarks },
                      { label: 'Biology', a: effectiveA.biologyMarks, b: effectiveB.biologyMarks },
                      {
                        label: 'Accuracy (%)',
                        a: calculateAccuracy(effectiveA.correctCount, effectiveA.incorrectCount),
                        b: calculateAccuracy(effectiveB.correctCount, effectiveB.incorrectCount),
                      },
                    ].map((row) => {
                      const diff = Math.round((row.a - row.b) * 10) / 10;
                      return (
                        <div
                          key={row.label}
                          className="flex items-center justify-between p-3 rounded-lg bg-[#181823] border border-[#292936]"
                        >
                          <span className="text-[#92929F]">{row.label}</span>
                          <div className="flex items-center gap-4 font-mono-num">
                            <span className="text-[#F4F4F5]">{row.a}</span>
                            <span className="text-xs text-[#92929F]">vs {row.b}</span>
                            <span
                              className={`text-xs font-semibold min-w-[48px] text-right ${
                                diff > 0
                                  ? 'text-[#34D399]'
                                  : diff < 0
                                    ? 'text-[#F87171]'
                                    : 'text-[#92929F]'
                              }`}
                            >
                              {diff > 0 ? `+${diff}` : diff}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-6 rounded-xl bg-[#111119] border border-[#292936] p-5">
                  <h2 className="text-sm font-semibold text-[#F4F4F5] mb-4">Visual Comparison</h2>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={[
                          { subject: 'Physics', testA: effectiveA.physicsMarks, testB: effectiveB.physicsMarks },
                          { subject: 'Chemistry', testA: effectiveA.chemistryMarks, testB: effectiveB.chemistryMarks },
                          { subject: 'Biology', testA: effectiveA.biologyMarks, testB: effectiveB.biologyMarks },
                        ]}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#292936" vertical={false} />
                        <XAxis dataKey="subject" stroke="#92929F" fontSize={12} />
                        <YAxis stroke="#92929F" fontSize={12} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#181823',
                            borderColor: '#292936',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Bar dataKey="testA" name={effectiveA.name} fill="#A78BFA" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="testB" name={effectiveB.name} fill="#EC78B8" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modals */}
      <MockTestModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTest(null);
        }}
        editingTest={editingTest}
      />

      {/* Test Details Modal */}
      <Modal
        open={viewingTest !== null}
        onClose={() => setViewingTest(null)}
        title={viewingTest?.name || 'Test Details'}
        subtitle={viewingTest ? `${viewingTest.date} · Score ${viewingTest.totalMarks}/${viewingTest.maxMarks}` : ''}
        maxWidthClass="max-w-xl"
      >
        {viewingTest && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#181823] border border-[#292936]">
                <div className="text-[#92929F]">Physics</div>
                <div className="text-base font-bold font-mono-num text-[#F4F4F5] mt-0.5">
                  {viewingTest.physicsMarks}/{examConfig.physicsMax}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#181823] border border-[#292936]">
                <div className="text-[#92929F]">Chemistry</div>
                <div className="text-base font-bold font-mono-num text-[#F4F4F5] mt-0.5">
                  {viewingTest.chemistryMarks}/{examConfig.chemistryMax}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#181823] border border-[#292936]">
                <div className="text-[#92929F]">Biology</div>
                <div className="text-base font-bold font-mono-num text-[#F4F4F5] mt-0.5">
                  {viewingTest.biologyMarks}/{examConfig.biologyMax}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#181823] border border-[#292936]">
                <span className="text-[#92929F]">Accuracy:</span>{' '}
                <span className="font-mono-num font-semibold text-[#34D399]">
                  {calculateAccuracy(viewingTest.correctCount, viewingTest.incorrectCount)}%
                </span>
                <div className="text-[#92929F] mt-1">
                  {viewingTest.correctCount} correct · {viewingTest.incorrectCount} incorrect ·{' '}
                  {viewingTest.unattemptedCount} skipped
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#181823] border border-[#292936]">
                <span className="text-[#92929F]">vs Previous Test:</span>{' '}
                {previousForViewing ? (
                  <span
                    className={`font-mono-num font-semibold ${
                      viewingTest.totalMarks - previousForViewing.totalMarks >= 0
                        ? 'text-[#34D399]'
                        : 'text-[#F87171]'
                    }`}
                  >
                    {viewingTest.totalMarks - previousForViewing.totalMarks >= 0 ? '+' : ''}
                    {viewingTest.totalMarks - previousForViewing.totalMarks} marks
                  </span>
                ) : (
                  <span className="text-[#92929F]">First recorded test</span>
                )}
              </div>
            </div>

            {viewingTest.notes && (
              <div className="p-3 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#92929F]">
                <div className="font-medium text-[#F4F4F5] mb-1">Notes</div>
                {viewingTest.notes}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Exam Config Modal */}
      <Modal
        open={configOpen}
        onClose={() => setConfigOpen(false)}
        title="Exam Structure Configuration"
        subtitle="Customize maximum marks and question counts if the official NEET UG structure changes."
      >
        <form onSubmit={handleSaveConfig} className="space-y-4">
          {cfgError && (
            <div className="p-3 rounded-lg bg-[#F87171]/10 border border-[#F87171]/30 text-xs text-[#F87171]">
              {cfgError}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="cfg-max" className="block text-xs text-[#92929F] mb-1">Max Score</label>
              <input
                id="cfg-max"
                type="number"
                value={cfgMax}
                onChange={(e) => setCfgMax(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5]"
              />
            </div>
            <div>
              <label htmlFor="cfg-qs" className="block text-xs text-[#92929F] mb-1">Total Questions</label>
              <input
                id="cfg-qs"
                type="number"
                value={cfgQCount}
                onChange={(e) => setCfgQCount(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5]"
              />
            </div>
            <div>
              <label htmlFor="cfg-phy" className="block text-xs text-[#92929F] mb-1">Physics Max</label>
              <input
                id="cfg-phy"
                type="number"
                value={cfgPhy}
                onChange={(e) => setCfgPhy(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5]"
              />
            </div>
            <div>
              <label htmlFor="cfg-chem" className="block text-xs text-[#92929F] mb-1">Chemistry Max</label>
              <input
                id="cfg-chem"
                type="number"
                value={cfgChem}
                onChange={(e) => setCfgChem(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5]"
              />
            </div>
            <div>
              <label htmlFor="cfg-bio" className="block text-xs text-[#92929F] mb-1">Biology Max</label>
              <input
                id="cfg-bio"
                type="number"
                value={cfgBio}
                onChange={(e) => setCfgBio(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfigOpen(false)}
              className="px-4 py-2 rounded-lg border border-[#292936] text-sm text-[#F4F4F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-sm font-semibold"
            >
              Save Config
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deletingId !== null}
        title="Delete Mock Test"
        description="Are you sure you want to delete this mock test record? Score trends and averages will update immediately."
        onConfirm={async () => {
          if (deletingId) await deleteMockTest(deletingId);
          setDeletingId(null);
        }}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
};

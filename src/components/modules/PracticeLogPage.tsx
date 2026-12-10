import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Edit2, Plus, Search, Trash2 } from 'lucide-react';
import { useBrainlyst } from '../../context/BrainlystContext';
import { PracticeLog } from '../../types/brainlyst';
import {
  SUBJECTS,
  calculateAccuracy,
  computePracticeStats,
} from '../../utils/calculations';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { PracticeLogModal } from '../modals/PracticeLogModal';

export const PracticeLogPage: React.FC = () => {
  const { practiceLogs, deletePracticeLog } = useBrainlyst();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PracticeLog | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [subjectFilter, setSubjectFilter] = useState('All');
  const [chapterSearch, setChapterSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [accFilter, setAccFilter] = useState<'all' | 'low' | 'mid' | 'high'>('all');

  const overallStats = useMemo(() => computePracticeStats(practiceLogs), [practiceLogs]);

  const filteredLogs = useMemo(() => {
    const q = chapterSearch.trim().toLowerCase();
    return [...practiceLogs]
      .filter((l) => (subjectFilter === 'All' ? true : l.subject === subjectFilter))
      .filter((l) => (!q ? true : l.chapterName.toLowerCase().includes(q)))
      .filter((l) => (!dateFrom ? true : l.date >= dateFrom))
      .filter((l) => (!dateTo ? true : l.date <= dateTo))
      .filter((l) => {
        if (accFilter === 'all') return true;
        const acc = calculateAccuracy(l.correctCount, l.incorrectCount);
        if (accFilter === 'low') return acc < 50;
        if (accFilter === 'mid') return acc >= 50 && acc <= 75;
        return acc > 75;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [accFilter, chapterSearch, dateFrom, dateTo, practiceLogs, subjectFilter]);

  const dailyChartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of filteredLogs) {
      map.set(l.date, (map.get(l.date) || 0) + l.totalQuestions);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([date, questions]) => ({ date: date.slice(5), questions }));
  }, [filteredLogs]);

  const chapterAccuracyRows = useMemo(() => {
    const map = new Map<
      string,
      { subject: string; chapterName: string; total: number; correct: number; incorrect: number }
    >();
    for (const l of practiceLogs) {
      const key = `${l.subject}::${l.chapterName}`;
      const cur = map.get(key) || {
        subject: l.subject,
        chapterName: l.chapterName,
        total: 0,
        correct: 0,
        incorrect: 0,
      };
      cur.total += l.totalQuestions;
      cur.correct += l.correctCount;
      cur.incorrect += l.incorrectCount;
      map.set(key, cur);
    }
    return Array.from(map.values())
      .map((r) => ({ ...r, accuracy: calculateAccuracy(r.correct, r.incorrect) }))
      .sort((a, b) => a.accuracy - b.accuracy);
  }, [practiceLogs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F4F4F5]">Practice Log</h1>
          <p className="text-sm text-[#92929F] mt-0.5">
            Track question-solving volume, subject accuracy, and chapter precision.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-xs font-semibold hover:bg-[#9575f8] self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Log Practice
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <div className="col-span-1 lg:col-span-2 rounded-xl bg-[#111119] border border-[#292936] p-4">
          <div className="text-xs text-[#92929F]">Questions Solved</div>
          <div className="text-xl font-bold font-mono-num text-[#F4F4F5] mt-1">
            {overallStats.totalQuestions}
          </div>
          <div className="text-[11px] text-[#92929F] mt-0.5">
            {overallStats.correctCount} correct · {overallStats.incorrectCount} wrong
          </div>
        </div>
        <div className="col-span-1 lg:col-span-2 rounded-xl bg-[#111119] border border-[#292936] p-4">
          <div className="text-xs text-[#92929F]">Overall Accuracy</div>
          <div className="text-xl font-bold font-mono-num text-[#A78BFA] mt-1">
            {overallStats.accuracy}%
          </div>
          <div className="text-[11px] text-[#92929F] mt-0.5">
            {overallStats.attemptedCount} attempted
          </div>
        </div>
        {SUBJECTS.map((s) => (
          <div key={s} className="rounded-xl bg-[#111119] border border-[#292936] p-4">
            <div className="text-xs text-[#92929F]">{s}</div>
            <div className="text-lg font-bold font-mono-num text-[#F4F4F5] mt-1">
              {overallStats.bySubject[s].accuracy}%
            </div>
            <div className="text-[11px] font-mono-num text-[#92929F]">
              {overallStats.bySubject[s].total} Qs
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="rounded-xl bg-[#111119] border border-[#292936] p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-4 h-4 text-[#92929F] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Filter by chapter"
            value={chapterSearch}
            onChange={(e) => setChapterSearch(e.target.value)}
            placeholder="Search chapter..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5]"
          />
        </div>
        <select
          aria-label="Filter practice by subject"
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5]"
        >
          <option value="All">All Subjects</option>
          {SUBJECTS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          aria-label="Filter by accuracy range"
          value={accFilter}
          onChange={(e) => setAccFilter(e.target.value as typeof accFilter)}
          className="px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5]"
        >
          <option value="all">All Accuracies</option>
          <option value="low">&lt; 50%</option>
          <option value="mid">50% – 75%</option>
          <option value="high">&gt; 75%</option>
        </select>
        <input
          type="date"
          aria-label="From date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="px-2.5 py-2 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5]"
        />
        <input
          type="date"
          aria-label="To date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="px-2.5 py-2 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5]"
        />
      </div>

      {/* Analytics Row */}
      {practiceLogs.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-xl bg-[#111119] border border-[#292936] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#F4F4F5]">Questions Solved Per Day</h2>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#292936" vertical={false} />
                  <XAxis dataKey="date" stroke="#92929F" fontSize={11} />
                  <YAxis stroke="#92929F" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#181823', borderColor: '#292936', borderRadius: '8px', fontSize: '12px' }} />
                  <Bar dataKey="questions" name="Questions" fill="#EC78B8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl bg-[#111119] border border-[#292936] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#F4F4F5]">Chapter-Wise Accuracy</h2>
            <div className="max-h-52 overflow-y-auto space-y-2">
              {chapterAccuracyRows.map((row) => (
                <div
                  key={`${row.subject}-${row.chapterName}`}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-[#181823] text-xs"
                >
                  <div className="min-w-0">
                    <div className="text-[#F4F4F5] font-medium truncate">{row.chapterName}</div>
                    <div className="text-[#92929F]">{row.subject} · {row.total} Qs</div>
                  </div>
                  <span
                    className={`font-mono-num font-semibold ml-2 ${
                      row.accuracy >= 75
                        ? 'text-[#34D399]'
                        : row.accuracy >= 50
                          ? 'text-[#FBBF24]'
                          : 'text-[#F87171]'
                    }`}
                  >
                    {row.accuracy}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Logs Table */}
      <section className="rounded-xl bg-[#111119] border border-[#292936] overflow-hidden">
        {filteredLogs.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-[#92929F]">No practice sessions recorded.</p>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="px-4 py-2 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-xs font-semibold"
            >
              Log Practice
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#181823] text-xs text-[#92929F] border-b border-[#292936]">
                <tr>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium">Subject</th>
                  <th className="py-3 px-4 font-medium">Chapter</th>
                  <th className="py-3 px-4 font-medium text-right">Total</th>
                  <th className="py-3 px-4 font-medium text-right">Correct</th>
                  <th className="py-3 px-4 font-medium text-right">Wrong</th>
                  <th className="py-3 px-4 font-medium text-right">Accuracy</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#292936]">
                {filteredLogs.map((l) => {
                  const acc = calculateAccuracy(l.correctCount, l.incorrectCount);
                  return (
                    <tr key={l.id} className="hover:bg-[#181823]/60">
                      <td className="py-3 px-4 font-mono-num text-xs text-[#92929F]">{l.date}</td>
                      <td className="py-3 px-4 font-medium text-[#F4F4F5]">{l.subject}</td>
                      <td className="py-3 px-4 text-[#F4F4F5]">
                        {l.chapterName}
                        {l.topic && <span className="text-xs text-[#92929F]"> · {l.topic}</span>}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num">{l.totalQuestions}</td>
                      <td className="py-3 px-4 text-right font-mono-num text-[#34D399]">
                        {l.correctCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-[#F87171]">
                        {l.incorrectCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#A78BFA]">
                        {acc}%
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Edit practice log ${l.chapterName}`}
                            onClick={() => {
                              setEditing(l);
                              setModalOpen(true);
                            }}
                            className="p-1.5 rounded text-[#92929F] hover:text-[#A78BFA]"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete practice log ${l.chapterName}`}
                            onClick={() => setDeletingId(l.id)}
                            className="p-1.5 rounded text-[#92929F] hover:text-[#F87171]"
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
        )}
      </section>

      <PracticeLogModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        editingLog={editing}
      />

      <ConfirmDialog
        open={deletingId !== null}
        title="Delete Practice Log"
        description="Are you sure you want to delete this practice log? Accuracy statistics will recalculate automatically."
        onConfirm={async () => {
          if (deletingId) await deletePracticeLog(deletingId);
          setDeletingId(null);
        }}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
};

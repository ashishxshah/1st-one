import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Edit2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Square,
  Trash2,
} from 'lucide-react';
import { OFFICIAL_NEET_SYLLABUS } from '../../data/neetSyllabus';
import { useBrainlyst } from '../../context/BrainlystContext';
import { ActivityType, StudySession, SubjectName } from '../../types/brainlyst';
import {
  SUBJECTS,
  buildWeeklyStudySeries,
  computeStudyStats,
  formatMinutesToHours,
  getTodayIsoDate,
  getWeekStartMonday,
  shiftIsoDate,
} from '../../utils/calculations';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { StudySessionModal } from '../modals/StudySessionModal';

const TIMER_KEY = 'brainlyst_study_timer_v1';

interface TimerState {
  running: boolean;
  startedAtMs: number | null;
  accumulatedMs: number;
  subject: SubjectName;
  chapterName: string;
  activityType: ActivityType;
  stoppedToSave: boolean;
}

function loadTimer(): TimerState {
  try {
    const raw = localStorage.getItem(TIMER_KEY);
    if (raw) return JSON.parse(raw) as TimerState;
  } catch {
    // ignore storage errors
  }
  return {
    running: false,
    startedAtMs: null,
    accumulatedMs: 0,
    subject: 'Physics',
    chapterName: '',
    activityType: 'lecture',
    stoppedToSave: false,
  };
}

export const StudyHoursPage: React.FC = () => {
  const { studySessions, addStudySession, deleteStudySession, showToast } = useBrainlyst();
  const todayStr = getTodayIsoDate();

  const [timer, setTimer] = useState<TimerState>(loadTimer);
  const [tick, setTick] = useState(0);
  const [savingTimer, setSavingTimer] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [filterSubject, setFilterSubject] = useState<string>('All');
  const [filterActivity, setFilterActivity] = useState<string>('All');

  useEffect(() => {
    try {
      localStorage.setItem(TIMER_KEY, JSON.stringify(timer));
    } catch {
      // ignore
    }
  }, [timer]);

  useEffect(() => {
    if (!timer.running) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [timer.running]);

  const elapsedMs = useMemo(() => {
    void tick;
    if (timer.running && timer.startedAtMs) {
      return timer.accumulatedMs + (Date.now() - timer.startedAtMs);
    }
    return timer.accumulatedMs;
  }, [tick, timer]);

  const formatClock = (ms: number) => {
    const totalSecs = Math.floor(ms / 1000);
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleStart = () => {
    setTimer((t) => ({ ...t, running: true, startedAtMs: Date.now(), stoppedToSave: false }));
  };

  const handlePause = () => {
    setTimer((t) => ({
      ...t,
      running: false,
      accumulatedMs: t.startedAtMs ? t.accumulatedMs + (Date.now() - t.startedAtMs) : t.accumulatedMs,
      startedAtMs: null,
    }));
  };

  const handleStop = () => {
    const totalMs =
      timer.running && timer.startedAtMs
        ? timer.accumulatedMs + (Date.now() - timer.startedAtMs)
        : timer.accumulatedMs;
    setTimer((t) => ({
      ...t,
      running: false,
      startedAtMs: null,
      accumulatedMs: totalMs,
      stoppedToSave: totalMs >= 60_000,
    }));
    if (totalMs < 60_000) {
      showToast('info', 'Sessions under 1 minute are not saved automatically.');
    }
  };

  const handleReset = () => {
    setTimer((t) => ({
      ...t,
      running: false,
      startedAtMs: null,
      accumulatedMs: 0,
      stoppedToSave: false,
    }));
  };

  const handleSaveTimerSession = async () => {
    if (savingTimer) return;
    const mins = Math.max(1, Math.round(timer.accumulatedMs / 60000));
    const chapter = timer.chapterName.trim() || `${timer.subject} General Study`;
    setSavingTimer(true);
    try {
      await addStudySession({
        subject: timer.subject,
        chapterName: chapter,
        activityType: timer.activityType,
        durationMinutes: mins,
        date: todayStr,
      });
      handleReset();
    } finally {
      setSavingTimer(false);
    }
  };

  const stats = useMemo(() => computeStudyStats(studySessions, todayStr), [studySessions, todayStr]);
  const weeklySeries = useMemo(
    () => buildWeeklyStudySeries(studySessions, getWeekStartMonday(todayStr)),
    [studySessions, todayStr]
  );

  // Monthly weekly breakdown (last 4 weeks)
  const monthlySeries = useMemo(() => {
    const curMon = getWeekStartMonday(todayStr);
    return [-3, -2, -1, 0].map((offset) => {
      const wkStart = shiftIsoDate(curMon, offset * 7);
      const wkEnd = shiftIsoDate(wkStart, 6);
      const mins = studySessions
        .filter((s) => s.date >= wkStart && s.date <= wkEnd)
        .reduce((acc, s) => acc + s.durationMinutes, 0);
      return {
        label: wkStart.slice(5),
        hours: Math.round((mins / 60) * 10) / 10,
      };
    });
  }, [studySessions, todayStr]);

  const subjectChartData = useMemo(
    () =>
      SUBJECTS.map((subj, idx) => ({
        name: subj,
        minutes: stats.bySubject[subj],
        hours: Math.round((stats.bySubject[subj] / 60) * 10) / 10,
        color: ['#A78BFA', '#EC78B8', '#34D399', '#FBBF24'][idx],
      })),
    [stats.bySubject]
  );

  // 42-day (6-week) consistency heatmap
  const heatmapDays = useMemo(() => {
    const minutesByDay: Record<string, number> = {};
    for (const s of studySessions) {
      minutesByDay[s.date] = (minutesByDay[s.date] || 0) + s.durationMinutes;
    }
    const cells: Array<{ date: string; minutes: number }> = [];
    for (let i = 41; i >= 0; i -= 1) {
      const d = shiftIsoDate(todayStr, -i);
      cells.push({ date: d, minutes: minutesByDay[d] || 0 });
    }
    return cells;
  }, [studySessions, todayStr]);

  const filteredSessions = useMemo(
    () =>
      [...studySessions]
        .filter((s) => (filterSubject === 'All' ? true : s.subject === filterSubject))
        .filter((s) => (filterActivity === 'All' ? true : s.activityType === filterActivity))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [filterActivity, filterSubject, studySessions]
  );

  const chapterSuggestions = useMemo(
    () => OFFICIAL_NEET_SYLLABUS.filter((c) => c.subject === timer.subject).map((c) => c.name),
    [timer.subject]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F4F4F5]">Study Hours</h1>
          <p className="text-sm text-[#92929F] mt-0.5">
            Track daily study sessions, subject balance, and weekly consistency.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingSession(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-xs font-semibold hover:bg-[#9575f8] self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Log Study Session
        </button>
      </div>

      {/* Main Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="rounded-xl bg-[#111119] border border-[#292936] p-4">
          <div className="text-xs text-[#92929F]">Today</div>
          <div className="text-xl font-bold font-mono-num text-[#A78BFA] mt-1">
            {formatMinutesToHours(stats.todayTotal)}
          </div>
        </div>
        <div className="rounded-xl bg-[#111119] border border-[#292936] p-4">
          <div className="text-xs text-[#92929F]">This Week</div>
          <div className="text-xl font-bold font-mono-num text-[#F4F4F5] mt-1">
            {formatMinutesToHours(stats.weekTotal)}
          </div>
        </div>
        <div className="rounded-xl bg-[#111119] border border-[#292936] p-4">
          <div className="text-xs text-[#92929F]">This Month</div>
          <div className="text-xl font-bold font-mono-num text-[#F4F4F5] mt-1">
            {formatMinutesToHours(stats.monthTotal)}
          </div>
        </div>
        <div className="rounded-xl bg-[#111119] border border-[#292936] p-4">
          <div className="text-xs text-[#92929F]">Daily Average</div>
          <div className="text-xl font-bold font-mono-num text-[#EC78B8] mt-1">
            {formatMinutesToHours(stats.avgDailyMinutes)}
          </div>
        </div>
        <div className="rounded-xl bg-[#111119] border border-[#292936] p-4">
          <div className="text-xs text-[#92929F]">Longest Session</div>
          <div className="text-xl font-bold font-mono-num text-[#34D399] mt-1">
            {formatMinutesToHours(stats.longestSession)}
          </div>
        </div>
      </div>

      {/* Live Study Timer */}
      <section className="rounded-xl bg-[#111119] border border-[#292936] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#F4F4F5]">Study Timer</h2>
            <p className="text-xs text-[#92929F]">
              Timer progress stays saved if you navigate or refresh the page.
            </p>
          </div>
          <div className="text-3xl sm:text-4xl font-bold font-mono-num text-[#F4F4F5] tracking-wider">
            {formatClock(elapsedMs)}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            aria-label="Timer subject"
            value={timer.subject}
            onChange={(e) => setTimer((t) => ({ ...t, subject: e.target.value as SubjectName }))}
            className="px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5]"
          >
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <input
            type="text"
            list="timer-chap-list"
            aria-label="Timer chapter"
            placeholder="Chapter being studied"
            value={timer.chapterName}
            onChange={(e) => setTimer((t) => ({ ...t, chapterName: e.target.value }))}
            className="px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5]"
          />
          <datalist id="timer-chap-list">
            {chapterSuggestions.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <select
            aria-label="Timer activity type"
            value={timer.activityType}
            onChange={(e) => setTimer((t) => ({ ...t, activityType: e.target.value as ActivityType }))}
            className="px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5]"
          >
            <option value="lecture">Lecture</option>
            <option value="practice">Practice</option>
            <option value="revision">Revision</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!timer.running ? (
            <button
              type="button"
              onClick={handleStart}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-xs font-semibold hover:bg-[#9575f8]"
            >
              <Play className="w-3.5 h-3.5" />
              {elapsedMs > 0 ? 'Resume' : 'Start Timer'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePause}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FBBF24] text-[#0B0B10] text-xs font-semibold"
            >
              <Pause className="w-3.5 h-3.5" />
              Pause
            </button>
          )}
          <button
            type="button"
            disabled={elapsedMs === 0}
            onClick={handleStop}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#292936] bg-[#181823] text-xs font-medium text-[#F4F4F5] hover:bg-[#20202B] disabled:opacity-40"
          >
            <Square className="w-3.5 h-3.5" />
            Stop
          </button>
          <button
            type="button"
            disabled={elapsedMs === 0}
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#292936] text-xs text-[#92929F] hover:text-[#F4F4F5] disabled:opacity-40"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>

          {timer.stoppedToSave && (
            <button
              type="button"
              disabled={savingTimer}
              onClick={handleSaveTimerSession}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#34D399] text-[#0B0B10] text-xs font-semibold ml-auto disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {savingTimer ? 'Saving...' : `Save ${Math.max(1, Math.round(elapsedMs / 60000))}m Session`}
            </button>
          )}
        </div>
      </section>

      {/* Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-xl bg-[#111119] border border-[#292936] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#F4F4F5]">Weekly Hours</h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklySeries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#292936" vertical={false} />
                <XAxis dataKey="dayLabel" stroke="#92929F" fontSize={11} />
                <YAxis stroke="#92929F" fontSize={11} unit="h" />
                <Tooltip contentStyle={{ backgroundColor: '#181823', borderColor: '#292936', borderRadius: '8px', fontSize: '12px' }} />
                <Bar dataKey="lectureHours" name="Lecture (h)" stackId="a" fill="#A78BFA" />
                <Bar dataKey="practiceHours" name="Practice (h)" stackId="a" fill="#EC78B8" />
                <Bar dataKey="revisionHours" name="Revision (h)" stackId="a" fill="#34D399" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl bg-[#111119] border border-[#292936] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#F4F4F5]">Monthly Trend (Weekly Hours)</h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySeries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#292936" vertical={false} />
                <XAxis dataKey="label" stroke="#92929F" fontSize={11} />
                <YAxis stroke="#92929F" fontSize={11} unit="h" />
                <Tooltip contentStyle={{ backgroundColor: '#181823', borderColor: '#292936', borderRadius: '8px', fontSize: '12px' }} />
                <Bar dataKey="hours" name="Hours" fill="#A78BFA" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-3 rounded-xl bg-[#111119] border border-[#292936] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#F4F4F5]">Subject Split</h2>
          {stats.allTimeMinutes === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-[#92929F]">
              No hours logged yet.
            </div>
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={subjectChartData.filter((d) => d.minutes > 0)}
                    dataKey="hours"
                    nameKey="name"
                    innerRadius={42}
                    outerRadius={70}
                  >
                    {subjectChartData
                      .filter((d) => d.minutes > 0)
                      .map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#181823', borderColor: '#292936', borderRadius: '8px', fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Consistency Heatmap */}
      <section className="rounded-xl bg-[#111119] border border-[#292936] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#F4F4F5]">Study Consistency (Last 42 Days)</h2>
            <p className="text-xs text-[#92929F]">Darker cells indicate higher daily logged minutes.</p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#92929F]">
            <span>0h</span>
            <span className="w-3 h-3 rounded bg-[#181823] border border-[#292936]" />
            <span className="w-3 h-3 rounded bg-[#A78BFA]/30" />
            <span className="w-3 h-3 rounded bg-[#A78BFA]/60" />
            <span className="w-3 h-3 rounded bg-[#A78BFA]" />
            <span>4h+</span>
          </div>
        </div>
        <div className="grid grid-cols-7 sm:grid-cols-14 lg:grid-cols-21 gap-1.5">
          {heatmapDays.map((cell) => {
            const bg =
              cell.minutes === 0
                ? 'bg-[#181823]'
                : cell.minutes < 60
                  ? 'bg-[#A78BFA]/30'
                  : cell.minutes < 180
                    ? 'bg-[#A78BFA]/60'
                    : 'bg-[#A78BFA]';
            return (
              <div
                key={cell.date}
                title={`${cell.date}: ${formatMinutesToHours(cell.minutes)}`}
                className={`h-7 rounded border border-[#292936]/70 ${bg} flex items-center justify-center text-[10px] font-mono-num text-[#F4F4F5]/75`}
              >
                {cell.date.slice(8)}
              </div>
            );
          })}
        </div>
      </section>

      {/* Study History Table */}
      <section className="rounded-xl bg-[#111119] border border-[#292936] overflow-hidden">
        <div className="p-4 border-b border-[#292936] flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[#F4F4F5]">Study History</h2>
          <div className="flex items-center gap-2">
            <select
              aria-label="Filter study history by subject"
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5]"
            >
              <option value="All">All Subjects</option>
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              aria-label="Filter study history by activity"
              value={filterActivity}
              onChange={(e) => setFilterActivity(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5]"
            >
              <option value="All">All Activities</option>
              <option value="lecture">Lecture</option>
              <option value="practice">Practice</option>
              <option value="revision">Revision</option>
            </select>
          </div>
        </div>

        {filteredSessions.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-[#92929F]">Your study journey starts here.</p>
            <button
              type="button"
              onClick={() => {
                setEditingSession(null);
                setModalOpen(true);
              }}
              className="px-4 py-2 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-xs font-semibold"
            >
              Log Study Session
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
                  <th className="py-3 px-4 font-medium">Activity</th>
                  <th className="py-3 px-4 font-medium text-right">Duration</th>
                  <th className="py-3 px-4 font-medium">Notes</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#292936]">
                {filteredSessions.map((s) => (
                  <tr key={s.id} className="hover:bg-[#181823]/60">
                    <td className="py-3 px-4 font-mono-num text-xs text-[#92929F]">{s.date}</td>
                    <td className="py-3 px-4 font-medium text-[#F4F4F5]">{s.subject}</td>
                    <td className="py-3 px-4 text-[#F4F4F5]">{s.chapterName}</td>
                    <td className="py-3 px-4 text-xs capitalize text-[#A78BFA]">{s.activityType}</td>
                    <td className="py-3 px-4 text-right font-mono-num text-[#F4F4F5]">
                      {formatMinutesToHours(s.durationMinutes)}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#92929F] max-w-xs truncate">
                      {s.notes || '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Edit ${s.chapterName} log`}
                          onClick={() => {
                            setEditingSession(s);
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded text-[#92929F] hover:text-[#A78BFA]"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${s.chapterName} log`}
                          onClick={() => setDeletingId(s.id)}
                          className="p-1.5 rounded text-[#92929F] hover:text-[#F87171]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <StudySessionModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingSession(null);
        }}
        editingSession={editingSession}
      />

      <ConfirmDialog
        open={deletingId !== null}
        title="Delete Study Session"
        description="Are you sure you want to delete this study log?"
        onConfirm={async () => {
          if (deletingId) await deleteStudySession(deletingId);
          setDeletingId(null);
        }}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
};

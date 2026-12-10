import React, { useMemo, useState } from 'react';
import { Check, Edit2, Layers, Plus, Trash2 } from 'lucide-react';
import { OFFICIAL_NEET_SYLLABUS } from '../../data/neetSyllabus';
import { useBrainlyst } from '../../context/BrainlystContext';
import {
  BacklogItem,
  PriorityLevel,
  ProgressStatus,
  SubjectName,
} from '../../types/brainlyst';
import {
  SUBJECTS,
  formatMinutesToHours,
  getTodayIsoDate,
  isValidIsoDate,
} from '../../utils/calculations';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';

const PRIORITY_RANK: Record<PriorityLevel, number> = { high: 3, medium: 2, low: 1 };

export const BacklogPage: React.FC = () => {
  const { backlogs, addBacklog, updateBacklog, deleteBacklog, streakInfo } = useBrainlyst();
  const todayStr = getTodayIsoDate();

  const [subjectFilter, setSubjectFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'priority' | 'deadline' | 'subject'>('priority');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BacklogItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [subject, setSubject] = useState<SubjectName>('Physics');
  const [chapterName, setChapterName] = useState('');
  const [topic, setTopic] = useState('');
  const [reason, setReason] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('high');
  const [estimatedMinutes, setEstimatedMinutes] = useState('90');
  const [targetDate, setTargetDate] = useState(todayStr);
  const [status, setStatus] = useState<ProgressStatus>('not_started');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setSubject('Physics');
    setChapterName('');
    setTopic('');
    setReason('');
    setPriority('high');
    setEstimatedMinutes('90');
    setTargetDate(todayStr);
    setStatus('not_started');
    setNotes('');
    setErrorMsg('');
    setModalOpen(true);
  };

  const openEdit = (b: BacklogItem) => {
    setEditing(b);
    setSubject(b.subject);
    setChapterName(b.chapterName);
    setTopic(b.topic);
    setReason(b.reason || '');
    setPriority(b.priority);
    setEstimatedMinutes(String(b.estimatedMinutes));
    setTargetDate(b.targetDate);
    setStatus(b.status);
    setNotes(b.notes || '');
    setErrorMsg('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const est = Number(estimatedMinutes);
    if (!chapterName.trim() || !topic.trim()) {
      setErrorMsg('Chapter and topic are required.');
      return;
    }
    if (Number.isNaN(est) || est < 5 || est > 6000) {
      setErrorMsg('Estimated completion time must be between 5 and 6000 minutes.');
      return;
    }
    if (!isValidIsoDate(targetDate)) {
      setErrorMsg('Please provide a valid target completion date.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        subject,
        chapterName: chapterName.trim(),
        topic: topic.trim(),
        reason: reason.trim() || undefined,
        priority,
        estimatedMinutes: Math.round(est),
        targetDate,
        status,
        completedAt: status === 'completed' ? editing?.completedAt || new Date().toISOString() : undefined,
        notes: notes.trim() || undefined,
      };
      if (editing) {
        await updateBacklog(editing.id, payload);
      } else {
        await addBacklog(payload);
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const stats = useMemo(() => {
    const total = backlogs.length;
    const pending = backlogs.filter((b) => b.status === 'not_started').length;
    const inProgress = backlogs.filter((b) => b.status === 'in_progress').length;
    const completed = backlogs.filter((b) => b.status === 'completed').length;
    const overdue = backlogs.filter(
      (b) => b.status !== 'completed' && b.targetDate < todayStr
    ).length;
    return { total, pending, inProgress, completed, overdue };
  }, [backlogs, todayStr]);

  const filtered = useMemo(() => {
    let list = backlogs
      .filter((b) => (subjectFilter === 'All' ? true : b.subject === subjectFilter))
      .filter((b) => (statusFilter === 'all' ? true : b.status === statusFilter));

    if (sortBy === 'priority') {
      list = [...list].sort((a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]);
    } else if (sortBy === 'deadline') {
      list = [...list].sort((a, b) => a.targetDate.localeCompare(b.targetDate));
    } else {
      list = [...list].sort((a, b) => a.subject.localeCompare(b.subject));
    }
    return list;
  }, [backlogs, sortBy, statusFilter, subjectFilter]);

  const chapterOptions = useMemo(
    () => OFFICIAL_NEET_SYLLABUS.filter((c) => c.subject === subject).map((c) => c.name),
    [subject]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F4F4F5]">Backlog Management</h1>
          <p className="text-sm text-[#92929F] mt-0.5">
            Track unfinished chapters and topics independently from your daily To-Do list and Syllabus status.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-xs font-semibold hover:bg-[#9575f8] self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Backlog Item
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <div className="rounded-xl bg-[#111119] border border-[#292936] p-4">
          <div className="text-xs text-[#92929F]">Total Items</div>
          <div className="text-xl font-bold font-mono-num text-[#F4F4F5] mt-1">{stats.total}</div>
        </div>
        <div className="rounded-xl bg-[#111119] border border-[#292936] p-4">
          <div className="text-xs text-[#92929F]">Not Started</div>
          <div className="text-xl font-bold font-mono-num text-[#FBBF24] mt-1">{stats.pending}</div>
        </div>
        <div className="rounded-xl bg-[#111119] border border-[#292936] p-4">
          <div className="text-xs text-[#92929F]">In Progress</div>
          <div className="text-xl font-bold font-mono-num text-[#A78BFA] mt-1">{stats.inProgress}</div>
        </div>
        <div className="rounded-xl bg-[#111119] border border-[#292936] p-4">
          <div className="text-xs text-[#92929F]">Completed</div>
          <div className="text-xl font-bold font-mono-num text-[#34D399] mt-1">{stats.completed}</div>
        </div>
        <div className="rounded-xl bg-[#111119] border border-[#292936] p-4">
          <div className="text-xs text-[#92929F]">Overdue ({streakInfo.currentStreak}d streak)</div>
          <div
            className={`text-xl font-bold font-mono-num mt-1 ${
              stats.overdue > 0 ? 'text-[#F87171]' : 'text-[#34D399]'
            }`}
          >
            {stats.overdue}
          </div>
        </div>
      </div>

      {/* Filters & Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#111119] border border-[#292936]">
            {['All', ...SUBJECTS].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSubjectFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  subjectFilter === s
                    ? 'bg-[#20202B] text-[#F4F4F5]'
                    : 'text-[#92929F] hover:text-[#F4F4F5]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter backlog by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#111119] border border-[#292936] text-xs text-[#F4F4F5]"
          >
            <option value="all">All Statuses</option>
            <option value="not_started">Not Started</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        <select
          aria-label="Sort backlog items"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="px-3 py-2 rounded-lg bg-[#111119] border border-[#292936] text-xs text-[#F4F4F5]"
        >
          <option value="priority">Sort by Priority</option>
          <option value="deadline">Sort by Target Date</option>
          <option value="subject">Sort by Subject</option>
        </select>
      </div>

      {/* Backlog List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl bg-[#111119] border border-dashed border-[#292936] p-12 text-center space-y-3">
          <Layers className="w-8 h-8 text-[#34D399] mx-auto" />
          <h2 className="text-base font-semibold text-[#F4F4F5]">Your backlog is clear.</h2>
          <p className="text-sm text-[#92929F] max-w-md mx-auto">
            Whenever you miss a lecture or leave a topic unfinished, add it here with an estimate and target date to stay on schedule.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-xs font-semibold"
          >
            Add Backlog Item
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((b) => {
            const isOverdue = b.status !== 'completed' && b.targetDate < todayStr;
            const priorityColor =
              b.priority === 'high'
                ? 'text-[#F87171]'
                : b.priority === 'medium'
                  ? 'text-[#FBBF24]'
                  : 'text-[#34D399]';

            return (
              <div
                key={b.id}
                className={`rounded-xl bg-[#111119] border p-5 space-y-3 ${
                  isOverdue
                    ? 'border-[#F87171]/50'
                    : b.priority === 'high' && b.status !== 'completed'
                      ? 'border-[#FBBF24]/40'
                      : 'border-[#292936]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-[#92929F]">
                      <span className="font-semibold text-[#A78BFA]">{b.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{b.chapterName}</span>
                    </div>
                    <h3 className="text-base font-semibold text-[#F4F4F5] mt-1">{b.topic}</h3>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {b.status !== 'completed' && (
                      <button
                        type="button"
                        aria-label={`Mark "${b.topic}" completed`}
                        onClick={() =>
                          updateBacklog(b.id, {
                            status: 'completed',
                            completedAt: new Date().toISOString(),
                          })
                        }
                        className="p-1.5 rounded bg-[#34D399]/15 text-[#34D399] hover:bg-[#34D399]/25"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`Edit "${b.topic}"`}
                      onClick={() => openEdit(b)}
                      className="p-1.5 rounded text-[#92929F] hover:text-[#A78BFA] hover:bg-[#181823]"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete "${b.topic}"`}
                      onClick={() => setDeletingId(b.id)}
                      className="p-1.5 rounded text-[#92929F] hover:text-[#F87171] hover:bg-[#181823]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {b.reason && (
                  <p className="text-xs text-[#92929F]">Reason: {b.reason}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#292936] text-xs">
                  <div className="flex items-center gap-3 text-[#92929F]">
                    <span className={`capitalize font-semibold ${priorityColor}`}>
                      {b.priority} priority
                    </span>
                    <span className="font-mono-num">{formatMinutesToHours(b.estimatedMinutes)}</span>
                    <span className={`font-mono-num ${isOverdue ? 'text-[#F87171] font-semibold' : ''}`}>
                      {isOverdue ? `Overdue (${b.targetDate})` : `Target ${b.targetDate}`}
                    </span>
                  </div>

                  <select
                    aria-label={`Change status for ${b.topic}`}
                    value={b.status}
                    onChange={(e) => {
                      const nextStatus = e.target.value as ProgressStatus;
                      updateBacklog(b.id, {
                        status: nextStatus,
                        completedAt:
                          nextStatus === 'completed' ? new Date().toISOString() : '',
                      });
                    }}
                    className="px-2 py-1 rounded bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5]"
                  >
                    <option value="not_started">Not Started</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Backlog Item' : 'Add Backlog Item'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-[#F87171]/10 border border-[#F87171]/30 text-xs text-[#F87171]">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="bl-subj" className="block text-xs font-medium text-[#92929F] mb-1.5">Subject</label>
              <select
                id="bl-subj"
                value={subject}
                onChange={(e) => setSubject(e.target.value as SubjectName)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="bl-chap" className="block text-xs font-medium text-[#92929F] mb-1.5">Chapter</label>
              <input
                id="bl-chap"
                type="text"
                list="bl-chap-list"
                required
                value={chapterName}
                onChange={(e) => setChapterName(e.target.value)}
                placeholder="Select or type chapter"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
              />
              <datalist id="bl-chap-list">
                {chapterOptions.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label htmlFor="bl-topic" className="block text-xs font-medium text-[#92929F] mb-1.5">Topic</label>
            <input
              id="bl-topic"
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Rolling Motion & Moment of Inertia"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label htmlFor="bl-pri" className="block text-xs font-medium text-[#92929F] mb-1.5">Priority</label>
              <select
                id="bl-pri"
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                className="w-full px-2.5 py-2 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5]"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label htmlFor="bl-est" className="block text-xs font-medium text-[#92929F] mb-1.5">Est. Mins</label>
              <input
                id="bl-est"
                type="number"
                min={5}
                max={6000}
                required
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-[#181823] border border-[#292936] text-xs font-mono-num text-[#F4F4F5]"
              />
            </div>
            <div>
              <label htmlFor="bl-target" className="block text-xs font-medium text-[#92929F] mb-1.5">Target Date</label>
              <input
                id="bl-target"
                type="date"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5]"
              />
            </div>
            <div>
              <label htmlFor="bl-status" className="block text-xs font-medium text-[#92929F] mb-1.5">Status</label>
              <select
                id="bl-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProgressStatus)}
                className="w-full px-2.5 py-2 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5]"
              >
                <option value="not_started">Not Started</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="bl-reason" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Reason (optional)
            </label>
            <input
              id="bl-reason"
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Missed lecture due to school exams"
              className="w-full px-3.5 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
            />
          </div>

          <div>
            <label htmlFor="bl-notes" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Notes (optional)
            </label>
            <textarea
              id="bl-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-[#292936] text-sm text-[#F4F4F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-sm font-semibold disabled:opacity-50"
            >
              {saving ? 'Saving...' : editing ? 'Update Backlog' : 'Add Backlog'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deletingId !== null}
        title="Delete Backlog Item"
        description="Are you sure you want to remove this backlog item?"
        onConfirm={async () => {
          if (deletingId) await deleteBacklog(deletingId);
          setDeletingId(null);
        }}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
};

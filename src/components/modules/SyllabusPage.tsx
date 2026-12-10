import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Edit2, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import { NEET_SYLLABUS_VERSION, OFFICIAL_NEET_SYLLABUS } from '../../data/neetSyllabus';
import { useBrainlyst } from '../../context/BrainlystContext';
import {
  CustomSyllabusTopic,
  ProgressStatus,
  SubjectName,
  SyllabusChapter,
} from '../../types/brainlyst';
import {
  SUBJECTS,
  calculateAccuracy,
  calculateSyllabusStats,
  formatMinutesToHours,
  getTodayIsoDate,
} from '../../utils/calculations';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';

interface SyllabusPageProps {
  initialSubjectFilter?: SubjectName;
}

export const SyllabusPage: React.FC<SyllabusPageProps> = ({ initialSubjectFilter }) => {
  const {
    profile,
    chapterProgress,
    customTopics,
    studySessions,
    practiceLogs,
    upsertChapterProgress,
    addCustomTopic,
    updateCustomTopic,
    deleteCustomTopic,
    showToast,
  } = useBrainlyst();

  const [subjectFilter, setSubjectFilter] = useState<string>(initialSubjectFilter || 'All');
  const [classFilter, setClassFilter] = useState<'All' | '11' | '12'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | ProgressStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedChapter, setSelectedChapter] = useState<SyllabusChapter | null>(null);
  const [chapterNotes, setChapterNotes] = useState('');

  // Custom topic modal
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [editingCustom, setEditingCustom] = useState<CustomSyllabusTopic | null>(null);
  const [customSubject, setCustomSubject] = useState<SubjectName>('Physics');
  const [customClass, setCustomClass] = useState<'11' | '12'>('11');
  const [customName, setCustomName] = useState('');
  const [customNotes, setCustomNotes] = useState('');
  const [deletingCustomId, setDeletingCustomId] = useState<string | null>(null);

  useEffect(() => {
    if (initialSubjectFilter) setSubjectFilter(initialSubjectFilter);
  }, [initialSubjectFilter]);

  const stats = useMemo(
    () => calculateSyllabusStats(OFFICIAL_NEET_SYLLABUS, chapterProgress, customTopics),
    [chapterProgress, customTopics]
  );

  const filteredOfficial = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return OFFICIAL_NEET_SYLLABUS.filter((ch) => !ch.excluded)
      .filter((ch) => (subjectFilter === 'All' ? true : ch.subject === subjectFilter))
      .filter((ch) => (classFilter === 'All' ? true : ch.classLevel === classFilter))
      .filter((ch) => {
        if (statusFilter === 'All') return true;
        const st = chapterProgress[ch.id]?.status ?? 'not_started';
        return st === statusFilter;
      })
      .filter(
        (ch) =>
          !q || ch.name.toLowerCase().includes(q) || ch.unit.toLowerCase().includes(q)
      );
  }, [chapterProgress, classFilter, searchQuery, statusFilter, subjectFilter]);

  const filteredCustom = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customTopics
      .filter((t) => (subjectFilter === 'All' ? true : t.subject === subjectFilter))
      .filter((t) => (classFilter === 'All' ? true : t.classLevel === classFilter))
      .filter((t) => (statusFilter === 'All' ? true : t.status === statusFilter))
      .filter((t) => !q || t.name.toLowerCase().includes(q));
  }, [classFilter, customTopics, searchQuery, statusFilter, subjectFilter]);

  const openChapterDetails = (ch: SyllabusChapter) => {
    setSelectedChapter(ch);
    setChapterNotes(chapterProgress[ch.id]?.notes || '');
  };

  const handleLogRevision = async (ch: SyllabusChapter) => {
    const cur = chapterProgress[ch.id];
    const nextCount = (cur?.revisionCount ?? 0) + 1;
    const today = getTodayIsoDate();
    const dates = [...(cur?.revisionDates || []), today].slice(-50);
    await upsertChapterProgress(ch.id, {
      revisionCount: nextCount,
      lastRevisedAt: today,
      revisionDates: dates,
    });
    showToast('success', `Recorded revision #${nextCount} for ${ch.name}.`);
  };

  const openCustomModal = (topic?: CustomSyllabusTopic) => {
    if (topic) {
      setEditingCustom(topic);
      setCustomSubject(topic.subject);
      setCustomClass(topic.classLevel);
      setCustomName(topic.name);
      setCustomNotes(topic.notes || '');
    } else {
      setEditingCustom(null);
      setCustomSubject(subjectFilter !== 'All' ? (subjectFilter as SubjectName) : 'Physics');
      setCustomClass('11');
      setCustomName('');
      setCustomNotes('');
    }
    setCustomModalOpen(true);
  };

  const saveCustomTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    if (editingCustom) {
      await updateCustomTopic(editingCustom.id, {
        subject: customSubject,
        classLevel: customClass,
        name: customName.trim(),
        notes: customNotes.trim() || undefined,
      });
    } else {
      await addCustomTopic({
        subject: customSubject,
        classLevel: customClass,
        name: customName.trim(),
        status: 'not_started',
        notes: customNotes.trim() || undefined,
        revisionCount: 0,
      });
    }
    setCustomModalOpen(false);
  };

  const chapterStudyHistory = useMemo(() => {
    if (!selectedChapter) return [];
    return studySessions.filter(
      (s) =>
        s.subject === selectedChapter.subject &&
        s.chapterName.toLowerCase() === selectedChapter.name.toLowerCase()
    );
  }, [selectedChapter, studySessions]);

  const chapterPracticeHistory = useMemo(() => {
    if (!selectedChapter) return [];
    return practiceLogs.filter(
      (p) =>
        p.subject === selectedChapter.subject &&
        p.chapterName.toLowerCase() === selectedChapter.name.toLowerCase()
    );
  }, [practiceLogs, selectedChapter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F4F4F5]">Syllabus Management</h1>
          <p className="text-sm text-[#92929F] mt-0.5">
            {profile?.examConfig?.syllabusVersion || NEET_SYLLABUS_VERSION}
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCustomModal()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-xs font-semibold hover:bg-[#9575f8] self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Custom Topic
        </button>
      </div>

      {/* Overall & Subject Progress */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-xl bg-[#111119] border border-[#292936] p-4">
          <div className="text-xs text-[#92929F]">Overall Official Syllabus</div>
          <div className="text-2xl font-bold font-mono-num text-[#A78BFA] mt-1">
            {stats.overallPercentage}%
          </div>
          <div className="text-xs text-[#92929F] mt-1">
            {stats.completed}/{stats.totalApplicable} chapters done
          </div>
        </div>
        {SUBJECTS.map((subj) => {
          const s = stats.bySubject[subj];
          return (
            <div key={subj} className="rounded-xl bg-[#111119] border border-[#292936] p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#F4F4F5]">{subj}</span>
                <span className="font-mono-num text-[#92929F]">
                  {s.completed}/{s.total}
                </span>
              </div>
              <div className="text-xl font-bold font-mono-num text-[#F4F4F5] mt-1">
                {s.percentage}%
              </div>
              <div className="h-1.5 rounded-full bg-[#20202B] overflow-hidden mt-2">
                <div className="h-full rounded-full bg-[#A78BFA]" style={{ width: `${s.percentage}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-4 h-4 text-[#92929F] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Search syllabus chapters"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chapters or units..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#111119] border border-[#292936] text-xs text-[#F4F4F5]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#111119] border border-[#292936]">
          {['All', ...SUBJECTS].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSubjectFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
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
          aria-label="Filter by class"
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value as typeof classFilter)}
          className="px-3 py-2 rounded-lg bg-[#111119] border border-[#292936] text-xs text-[#F4F4F5]"
        >
          <option value="All">Class 11 &amp; 12</option>
          <option value="11">Class 11</option>
          <option value="12">Class 12</option>
        </select>

        <select
          aria-label="Filter by completion status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="px-3 py-2 rounded-lg bg-[#111119] border border-[#292936] text-xs text-[#F4F4F5]"
        >
          <option value="All">All Statuses</option>
          <option value="not_started">Not Started</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {/* Official Syllabus List */}
      <section className="rounded-xl bg-[#111119] border border-[#292936] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#292936] flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F4F5]">
            <BookOpen className="w-4 h-4 text-[#A78BFA]" />
            Official NEET UG Chapters ({filteredOfficial.length})
          </div>
        </div>

        {filteredOfficial.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#92929F]">
            No chapters match your filters.
          </div>
        ) : (
          <div className="divide-y divide-[#292936]">
            {filteredOfficial.map((ch) => {
              const prog = chapterProgress[ch.id];
              const status = prog?.status ?? 'not_started';
              const revCount = prog?.revisionCount ?? 0;

              return (
                <div
                  key={ch.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#181823]/50 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => openChapterDetails(ch)}
                    className="text-left min-w-0 flex-1"
                  >
                    <div className="text-sm font-medium text-[#F4F4F5] hover:text-[#A78BFA] transition-colors">
                      {ch.name}
                    </div>
                    <div className="text-xs text-[#92929F] mt-0.5">
                      {ch.subject} · Class {ch.classLevel} · {ch.unit}
                      {revCount > 0 && (
                        <span className="text-[#34D399] ml-2 font-mono-num">
                          · {revCount} revision{revCount > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleLogRevision(ch)}
                      aria-label={`Log revision for ${ch.name}`}
                      className="px-2.5 py-1.5 rounded-lg border border-[#292936] bg-[#181823] text-xs text-[#92929F] hover:text-[#F4F4F5] inline-flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Revise
                    </button>

                    <select
                      aria-label={`Status for ${ch.name}`}
                      value={status}
                      onChange={(e) =>
                        upsertChapterProgress(ch.id, {
                          status: e.target.value as ProgressStatus,
                        })
                      }
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium bg-[#181823] ${
                        status === 'completed'
                          ? 'border-[#34D399]/50 text-[#34D399]'
                          : status === 'in_progress'
                            ? 'border-[#A78BFA]/50 text-[#A78BFA]'
                            : 'border-[#292936] text-[#92929F]'
                      }`}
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
      </section>

      {/* Custom Personal Topics */}
      <section className="rounded-xl bg-[#111119] border border-[#292936] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#292936] flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-[#F4F4F5]">
              Personal Custom Topics ({filteredCustom.length})
            </div>
            <div className="text-xs text-[#92929F]">
              Tracked separately from the official NMC syllabus percentage.
            </div>
          </div>
          <button
            type="button"
            onClick={() => openCustomModal()}
            className="text-xs font-semibold text-[#A78BFA] hover:underline"
          >
            + Add Custom Topic
          </button>
        </div>

        {filteredCustom.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#92929F]">
            No custom topics added yet.
          </div>
        ) : (
          <div className="divide-y divide-[#292936]">
            {filteredCustom.map((t) => (
              <div
                key={t.id}
                className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-medium text-[#F4F4F5]">
                    {t.name}{' '}
                    <span className="text-[11px] font-normal text-[#EC78B8] ml-1">
                      (Custom Topic)
                    </span>
                  </div>
                  <div className="text-xs text-[#92929F]">
                    {t.subject} · Class {t.classLevel}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Status for custom topic ${t.name}`}
                    value={t.status}
                    onChange={(e) =>
                      updateCustomTopic(t.id, { status: e.target.value as ProgressStatus })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5]"
                  >
                    <option value="not_started">Not Started</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                  <button
                    type="button"
                    aria-label={`Edit custom topic ${t.name}`}
                    onClick={() => openCustomModal(t)}
                    className="p-1.5 text-[#92929F] hover:text-[#A78BFA]"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete custom topic ${t.name}`}
                    onClick={() => setDeletingCustomId(t.id)}
                    className="p-1.5 text-[#92929F] hover:text-[#F87171]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Chapter Details Modal */}
      <Modal
        open={selectedChapter !== null}
        onClose={() => setSelectedChapter(null)}
        title={selectedChapter?.name || 'Chapter Details'}
        subtitle={
          selectedChapter
            ? `${selectedChapter.subject} · Class ${selectedChapter.classLevel} · ${selectedChapter.unit}`
            : ''
        }
        maxWidthClass="max-w-xl"
      >
        {selectedChapter && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#92929F]">
                Revisions logged:{' '}
                <span className="font-mono-num font-semibold text-[#F4F4F5]">
                  {chapterProgress[selectedChapter.id]?.revisionCount ?? 0}
                </span>
                {chapterProgress[selectedChapter.id]?.lastRevisedAt && (
                  <span> · Last: {chapterProgress[selectedChapter.id]?.lastRevisedAt}</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleLogRevision(selectedChapter)}
                  className="px-3 py-1.5 rounded-lg bg-[#34D399]/15 text-[#34D399] text-xs font-semibold"
                >
                  + Log Revision
                </button>
                <select
                  aria-label="Chapter completion status"
                  value={chapterProgress[selectedChapter.id]?.status ?? 'not_started'}
                  onChange={(e) =>
                    upsertChapterProgress(selectedChapter.id, {
                      status: e.target.value as ProgressStatus,
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5]"
                >
                  <option value="not_started">Not Started</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="chap-notes" className="block text-xs font-medium text-[#92929F]">
                Personal Chapter Notes
              </label>
              <textarea
                id="chap-notes"
                rows={3}
                value={chapterNotes}
                onChange={(e) => setChapterNotes(e.target.value)}
                placeholder="Important NCERT pages, exceptions, weak formulas..."
                className="w-full px-3.5 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={async () => {
                    await upsertChapterProgress(selectedChapter.id, { notes: chapterNotes });
                    showToast('success', 'Chapter notes saved.');
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-xs font-semibold"
                >
                  Save Notes
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-lg bg-[#181823] border border-[#292936] space-y-2">
                <div className="font-semibold text-[#F4F4F5]">
                  Study Logs ({chapterStudyHistory.length})
                </div>
                {chapterStudyHistory.length === 0 ? (
                  <p className="text-[#92929F]">No study sessions logged for this chapter.</p>
                ) : (
                  chapterStudyHistory.slice(0, 5).map((s) => (
                    <div key={s.id} className="flex justify-between text-[#92929F]">
                      <span>
                        {s.date} · {s.activityType}
                      </span>
                      <span className="font-mono-num text-[#F4F4F5]">
                        {formatMinutesToHours(s.durationMinutes)}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="p-3.5 rounded-lg bg-[#181823] border border-[#292936] space-y-2">
                <div className="font-semibold text-[#F4F4F5]">
                  Practice History ({chapterPracticeHistory.length})
                </div>
                {chapterPracticeHistory.length === 0 ? (
                  <p className="text-[#92929F]">No practice logs for this chapter.</p>
                ) : (
                  chapterPracticeHistory.slice(0, 5).map((p) => (
                    <div key={p.id} className="flex justify-between text-[#92929F]">
                      <span>
                        {p.date} · {p.totalQuestions} Qs
                      </span>
                      <span className="font-mono-num text-[#A78BFA]">
                        {calculateAccuracy(p.correctCount, p.incorrectCount)}%
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Custom Topic Modal */}
      <Modal
        open={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        title={editingCustom ? 'Edit Custom Topic' : 'Add Custom Personal Topic'}
      >
        <form onSubmit={saveCustomTopic} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="cust-subj" className="block text-xs text-[#92929F] mb-1">Subject</label>
              <select
                id="cust-subj"
                value={customSubject}
                onChange={(e) => setCustomSubject(e.target.value as SubjectName)}
                className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cust-class" className="block text-xs text-[#92929F] mb-1">Class</label>
              <select
                id="cust-class"
                value={customClass}
                onChange={(e) => setCustomClass(e.target.value as '11' | '12')}
                className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
              >
                <option value="11">Class 11</option>
                <option value="12">Class 12</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="cust-name" className="block text-xs text-[#92929F] mb-1">Topic Name</label>
            <input
              id="cust-name"
              type="text"
              required
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="e.g. Dimensional Analysis Extra Problems"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
            />
          </div>
          <div>
            <label htmlFor="cust-notes" className="block text-xs text-[#92929F] mb-1">Notes (optional)</label>
            <textarea
              id="cust-notes"
              rows={2}
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCustomModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-[#292936] text-sm text-[#F4F4F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-sm font-semibold"
            >
              Save Topic
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deletingCustomId !== null}
        title="Delete Custom Topic"
        description="Remove this personal custom topic from your syllabus list?"
        onConfirm={async () => {
          if (deletingCustomId) await deleteCustomTopic(deletingCustomId);
          setDeletingCustomId(null);
        }}
        onCancel={() => setDeletingCustomId(null)}
      />
    </div>
  );
};

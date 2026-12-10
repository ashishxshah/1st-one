import React, { useEffect, useMemo, useState } from 'react';
import { OFFICIAL_NEET_SYLLABUS } from '../../data/neetSyllabus';
import { useBrainlyst } from '../../context/BrainlystContext';
import { ActivityType, StudySession, SubjectName } from '../../types/brainlyst';
import { SUBJECTS, getTodayIsoDate, isValidIsoDate } from '../../utils/calculations';
import { Modal } from '../ui/Modal';

interface StudySessionModalProps {
  open: boolean;
  onClose: () => void;
  defaultActivityType?: ActivityType;
  editingSession?: StudySession | null;
}

export const StudySessionModal: React.FC<StudySessionModalProps> = ({
  open,
  onClose,
  defaultActivityType = 'lecture',
  editingSession = null,
}) => {
  const { addStudySession, updateStudySession, customTopics } = useBrainlyst();

  const [subject, setSubject] = useState<SubjectName>('Physics');
  const [chapterName, setChapterName] = useState('');
  const [activityType, setActivityType] = useState<ActivityType>(defaultActivityType);
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [date, setDate] = useState(getTodayIsoDate());
  const [sessionTime, setSessionTime] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    if (editingSession) {
      setSubject(editingSession.subject);
      setChapterName(editingSession.chapterName);
      setActivityType(editingSession.activityType);
      setDurationMinutes(String(editingSession.durationMinutes));
      setDate(editingSession.date);
      setSessionTime(editingSession.sessionTime || '');
      setNotes(editingSession.notes || '');
    } else {
      setSubject('Physics');
      setChapterName('');
      setActivityType(defaultActivityType);
      setDurationMinutes('60');
      setDate(getTodayIsoDate());
      const now = new Date();
      setSessionTime(
        `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      );
      setNotes('');
    }
  }, [defaultActivityType, editingSession, open]);

  const chapterOptions = useMemo(() => {
    const official = OFFICIAL_NEET_SYLLABUS.filter((c) => !c.excluded && c.subject === subject).map(
      (c) => c.name
    );
    const custom = customTopics.filter((c) => c.subject === subject).map((c) => c.name);
    return Array.from(new Set([...official, ...custom]));
  }, [customTopics, subject]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanChapter = chapterName.trim();
    const mins = Number(durationMinutes);
    if (!cleanChapter) {
      setErrorMsg('Please enter or select a chapter name.');
      return;
    }
    if (Number.isNaN(mins) || mins < 1 || mins > 1440) {
      setErrorMsg('Duration must be between 1 and 1440 minutes.');
      return;
    }
    if (!isValidIsoDate(date)) {
      setErrorMsg('Please select a valid date.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        subject,
        chapterName: cleanChapter,
        activityType,
        durationMinutes: Math.round(mins),
        date,
        sessionTime: sessionTime.trim() || undefined,
        notes: notes.trim() || undefined,
      };
      if (editingSession) {
        await updateStudySession(editingSession.id, payload);
      } else {
        await addStudySession(payload);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingSession ? 'Edit Study Session' : 'Log Study Session'}
      subtitle="Record your study time across Physics, Chemistry, Botany, or Zoology."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 rounded-lg bg-[#F87171]/10 border border-[#F87171]/30 text-xs text-[#F87171]">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="study-subject" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Subject
            </label>
            <select
              id="study-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value as SubjectName)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            >
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="study-activity" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Activity Type
            </label>
            <select
              id="study-activity"
              value={activityType}
              onChange={(e) => setActivityType(e.target.value as ActivityType)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            >
              <option value="lecture">Lecture</option>
              <option value="practice">Practice</option>
              <option value="revision">Revision</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="study-chapter" className="block text-xs font-medium text-[#92929F] mb-1.5">
            Chapter
          </label>
          <input
            id="study-chapter"
            type="text"
            list="study-chapter-list"
            required
            value={chapterName}
            onChange={(e) => setChapterName(e.target.value)}
            placeholder="Select or type chapter name"
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] placeholder-[#92929F]/60 focus:outline-none focus:border-[#A78BFA]"
          />
          <datalist id="study-chapter-list">
            {chapterOptions.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="study-duration" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Duration (minutes)
            </label>
            <input
              id="study-duration"
              type="number"
              min={1}
              max={1440}
              required
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            />
          </div>
          <div>
            <label htmlFor="study-date" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Date
            </label>
            <input
              id="study-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            />
          </div>
          <div>
            <label htmlFor="study-time" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Start Time
            </label>
            <input
              id="study-time"
              type="time"
              value={sessionTime}
              onChange={(e) => setSessionTime(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="study-notes" className="block text-xs font-medium text-[#92929F] mb-1.5">
            Notes (optional)
          </label>
          <textarea
            id="study-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Key takeaways, formulas revised, or pending doubts..."
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] placeholder-[#92929F]/60 focus:outline-none focus:border-[#A78BFA]"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#292936] text-sm font-medium text-[#F4F4F5] hover:bg-[#181823]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-sm font-semibold hover:bg-[#9575f8] disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Session'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

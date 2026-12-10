import React, { useEffect, useMemo, useState } from 'react';
import { OFFICIAL_NEET_SYLLABUS } from '../../data/neetSyllabus';
import { useBrainlyst } from '../../context/BrainlystContext';
import { DifficultyLevel, PracticeLog, SubjectName } from '../../types/brainlyst';
import {
  SUBJECTS,
  calculateAccuracy,
  getTodayIsoDate,
  validatePracticeLogInput,
} from '../../utils/calculations';
import { Modal } from '../ui/Modal';

interface PracticeLogModalProps {
  open: boolean;
  onClose: () => void;
  editingLog?: PracticeLog | null;
}

export const PracticeLogModal: React.FC<PracticeLogModalProps> = ({
  open,
  onClose,
  editingLog = null,
}) => {
  const { addPracticeLog, updatePracticeLog, customTopics } = useBrainlyst();

  const [subject, setSubject] = useState<SubjectName>('Biology' as SubjectName);
  const [chapterName, setChapterName] = useState('');
  const [topic, setTopic] = useState('');
  const [date, setDate] = useState(getTodayIsoDate());
  const [totalQuestions, setTotalQuestions] = useState('45');
  const [correctCount, setCorrectCount] = useState('35');
  const [incorrectCount, setIncorrectCount] = useState('8');
  const [unattemptedCount, setUnattemptedCount] = useState('2');
  const [timeSpentMinutes, setTimeSpentMinutes] = useState('45');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    if (editingLog) {
      setSubject(editingLog.subject);
      setChapterName(editingLog.chapterName);
      setTopic(editingLog.topic || '');
      setDate(editingLog.date);
      setTotalQuestions(String(editingLog.totalQuestions));
      setCorrectCount(String(editingLog.correctCount));
      setIncorrectCount(String(editingLog.incorrectCount));
      setUnattemptedCount(String(editingLog.unattemptedCount));
      setTimeSpentMinutes(
        editingLog.timeSpentMinutes !== undefined ? String(editingLog.timeSpentMinutes) : ''
      );
      setDifficulty(editingLog.difficulty || 'medium');
      setNotes(editingLog.notes || '');
    } else {
      setSubject('Physics');
      setChapterName('');
      setTopic('');
      setDate(getTodayIsoDate());
      setTotalQuestions('45');
      setCorrectCount('35');
      setIncorrectCount('5');
      setUnattemptedCount('5');
      setTimeSpentMinutes('45');
      setDifficulty('medium');
      setNotes('');
    }
  }, [editingLog, open]);

  const chapterOptions = useMemo(() => {
    const official = OFFICIAL_NEET_SYLLABUS.filter((c) => !c.excluded && c.subject === subject).map(
      (c) => c.name
    );
    const custom = customTopics.filter((c) => c.subject === subject).map((c) => c.name);
    return Array.from(new Set([...official, ...custom]));
  }, [customTopics, subject]);

  const previewAccuracy = calculateAccuracy(
    Math.max(0, Number(correctCount) || 0),
    Math.max(0, Number(incorrectCount) || 0)
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const total = Number(totalQuestions);
    const correct = Number(correctCount);
    const incorrect = Number(incorrectCount);
    const unattempted = Number(unattemptedCount);
    const timeMins = timeSpentMinutes.trim() ? Number(timeSpentMinutes) : undefined;

    const validationError = validatePracticeLogInput({
      date,
      chapterName,
      totalQuestions: total,
      correctCount: correct,
      incorrectCount: incorrect,
      unattemptedCount: unattempted,
      timeSpentMinutes: timeMins,
    });
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        date,
        subject,
        chapterName: chapterName.trim(),
        topic: topic.trim() || undefined,
        totalQuestions: total,
        correctCount: correct,
        incorrectCount: incorrect,
        unattemptedCount: unattempted,
        timeSpentMinutes: timeMins,
        difficulty,
        notes: notes.trim() || undefined,
      };
      if (editingLog) {
        await updatePracticeLog(editingLog.id, payload);
      } else {
        await addPracticeLog(payload);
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
      title={editingLog ? 'Edit Practice Log' : 'Log Practice Session'}
      subtitle="Track question counts and accuracy for each chapter."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 rounded-lg bg-[#F87171]/10 border border-[#F87171]/30 text-xs text-[#F87171]">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prac-subject" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Subject
            </label>
            <select
              id="prac-subject"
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
            <label htmlFor="prac-date" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Date
            </label>
            <input
              id="prac-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prac-chapter" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Chapter
            </label>
            <input
              id="prac-chapter"
              type="text"
              list="prac-chapter-list"
              required
              value={chapterName}
              onChange={(e) => setChapterName(e.target.value)}
              placeholder="Select or type chapter"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            />
            <datalist id="prac-chapter-list">
              {chapterOptions.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div>
            <label htmlFor="prac-topic" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Topic (optional)
            </label>
            <input
              id="prac-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. PYQs 2018-2024"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label htmlFor="prac-total" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Total Qs
            </label>
            <input
              id="prac-total"
              type="number"
              min={1}
              required
              value={totalQuestions}
              onChange={(e) => setTotalQuestions(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            />
          </div>
          <div>
            <label htmlFor="prac-correct" className="block text-xs font-medium text-[#34D399] mb-1.5">
              Correct
            </label>
            <input
              id="prac-correct"
              type="number"
              min={0}
              required
              value={correctCount}
              onChange={(e) => setCorrectCount(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            />
          </div>
          <div>
            <label htmlFor="prac-incorrect" className="block text-xs font-medium text-[#F87171] mb-1.5">
              Incorrect
            </label>
            <input
              id="prac-incorrect"
              type="number"
              min={0}
              required
              value={incorrectCount}
              onChange={(e) => setIncorrectCount(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            />
          </div>
          <div>
            <label htmlFor="prac-unattempted" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Unattempted
            </label>
            <input
              id="prac-unattempted"
              type="number"
              min={0}
              required
              value={unattemptedCount}
              onChange={(e) => setUnattemptedCount(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-xs">
          <span className="text-[#92929F]">Calculated Accuracy (Correct / Attempted)</span>
          <span className="font-mono-num font-semibold text-[#A78BFA]">{previewAccuracy}%</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prac-time" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Time Spent (minutes, optional)
            </label>
            <input
              id="prac-time"
              type="number"
              min={0}
              max={1440}
              value={timeSpentMinutes}
              onChange={(e) => setTimeSpentMinutes(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            />
          </div>
          <div>
            <label htmlFor="prac-diff" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Difficulty
            </label>
            <select
              id="prac-diff"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
              className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
              <option value="mixed">Mixed</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="prac-notes" className="block text-xs font-medium text-[#92929F] mb-1.5">
            Notes (optional)
          </label>
          <textarea
            id="prac-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Silly mistakes, NCERT lines missed, or concepts to revisit..."
            className="w-full px-3.5 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] placeholder-[#92929F]/60 focus:outline-none focus:border-[#A78BFA]"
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
            {saving ? 'Saving...' : 'Save Practice Log'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

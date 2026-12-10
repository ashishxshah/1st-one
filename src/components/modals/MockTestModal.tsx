import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { OFFICIAL_NEET_SYLLABUS } from '../../data/neetSyllabus';
import { useBrainlyst } from '../../context/BrainlystContext';
import { ChapterPerformanceEntry, MockTest, SubjectName } from '../../types/brainlyst';
import {
  DEFAULT_EXAM_CONFIG,
  SUBJECTS,
  getTodayIsoDate,
  validateMockTestInput,
} from '../../utils/calculations';
import { Modal } from '../ui/Modal';

interface MockTestModalProps {
  open: boolean;
  onClose: () => void;
  editingTest?: MockTest | null;
}

export const MockTestModal: React.FC<MockTestModalProps> = ({
  open,
  onClose,
  editingTest = null,
}) => {
  const { profile, addMockTest, updateMockTest } = useBrainlyst();
  const examConfig = profile?.examConfig || DEFAULT_EXAM_CONFIG;

  const [name, setName] = useState('');
  const [date, setDate] = useState(getTodayIsoDate());
  const [physicsMarks, setPhysicsMarks] = useState('140');
  const [chemistryMarks, setChemistryMarks] = useState('145');
  const [biologyMarks, setBiologyMarks] = useState('315');
  const [trackBioSplit, setTrackBioSplit] = useState(false);
  const [botanyMarks, setBotanyMarks] = useState('');
  const [zoologyMarks, setZoologyMarks] = useState('');
  const [totalMarks, setTotalMarks] = useState('600');
  const [correctCount, setCorrectCount] = useState('155');
  const [incorrectCount, setIncorrectCount] = useState('20');
  const [unattemptedCount, setUnattemptedCount] = useState(
    String(Math.max(0, examConfig.totalQuestions - 175))
  );
  const [chapterPerformance, setChapterPerformance] = useState<ChapterPerformanceEntry[]>([]);
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    if (editingTest) {
      setName(editingTest.name);
      setDate(editingTest.date);
      setPhysicsMarks(String(editingTest.physicsMarks));
      setChemistryMarks(String(editingTest.chemistryMarks));
      setBiologyMarks(String(editingTest.biologyMarks));
      const hasSplit =
        editingTest.botanyMarks !== undefined && editingTest.zoologyMarks !== undefined;
      setTrackBioSplit(hasSplit);
      setBotanyMarks(hasSplit ? String(editingTest.botanyMarks) : '');
      setZoologyMarks(hasSplit ? String(editingTest.zoologyMarks) : '');
      setTotalMarks(String(editingTest.totalMarks));
      setCorrectCount(String(editingTest.correctCount));
      setIncorrectCount(String(editingTest.incorrectCount));
      setUnattemptedCount(String(editingTest.unattemptedCount));
      setChapterPerformance(editingTest.chapterPerformance || []);
      setNotes(editingTest.notes || '');
    } else {
      setName('');
      setDate(getTodayIsoDate());
      setPhysicsMarks('0');
      setChemistryMarks('0');
      setBiologyMarks('0');
      setTrackBioSplit(false);
      setBotanyMarks('');
      setZoologyMarks('');
      setTotalMarks('0');
      setCorrectCount('0');
      setIncorrectCount('0');
      setUnattemptedCount(String(examConfig.totalQuestions));
      setChapterPerformance([]);
      setNotes('');
    }
  }, [editingTest, examConfig.totalQuestions, open]);

  const syncTotal = (p: string, c: string, b: string) => {
    const sum = (Number(p) || 0) + (Number(c) || 0) + (Number(b) || 0);
    setTotalMarks(String(sum));
  };

  const addChapterRow = () => {
    setChapterPerformance((prev) => [
      ...prev,
      { subject: 'Physics', chapterName: '', totalQuestions: 5, correctCount: 3, incorrectCount: 2 },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const p = Number(physicsMarks);
    const c = Number(chemistryMarks);
    const b = Number(biologyMarks);
    const total = Number(totalMarks);
    const bot = trackBioSplit && botanyMarks.trim() !== '' ? Number(botanyMarks) : undefined;
    const zoo = trackBioSplit && zoologyMarks.trim() !== '' ? Number(zoologyMarks) : undefined;
    const corr = Number(correctCount);
    const inc = Number(incorrectCount);
    const unatt = Number(unattemptedCount);

    const validationError = validateMockTestInput(
      {
        name,
        date,
        totalMarks: total,
        physicsMarks: p,
        chemistryMarks: c,
        biologyMarks: b,
        botanyMarks: bot,
        zoologyMarks: zoo,
        correctCount: corr,
        incorrectCount: inc,
        unattemptedCount: unatt,
      },
      examConfig
    );
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    const cleanedChapters = chapterPerformance.filter((cp) => cp.chapterName.trim().length > 0);
    for (const cp of cleanedChapters) {
      if (cp.correctCount + cp.incorrectCount > cp.totalQuestions || cp.totalQuestions <= 0) {
        setErrorMsg(`Check chapter question counts for "${cp.chapterName}".`);
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        date,
        totalMarks: total,
        maxMarks: examConfig.maxScore,
        physicsMarks: p,
        chemistryMarks: c,
        biologyMarks: b,
        botanyMarks: bot,
        zoologyMarks: zoo,
        correctCount: corr,
        incorrectCount: inc,
        unattemptedCount: unatt,
        totalQuestions: examConfig.totalQuestions,
        chapterPerformance: cleanedChapters.length > 0 ? cleanedChapters : undefined,
        notes: notes.trim() || undefined,
      };
      if (editingTest) {
        await updateMockTest(editingTest.id, payload);
      } else {
        await addMockTest(payload);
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
      title={editingTest ? 'Edit NEET Mock Test' : 'Record NEET Mock Test'}
      subtitle={`Configured exam scale: ${examConfig.maxScore} marks (${examConfig.totalQuestions} questions)`}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 rounded-lg bg-[#F87171]/10 border border-[#F87171]/30 text-xs text-[#F87171]">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="mock-name" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Test Name
            </label>
            <input
              id="mock-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Full Syllabus Mock #04"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            />
          </div>
          <div>
            <label htmlFor="mock-date" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Test Date
            </label>
            <input
              id="mock-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label htmlFor="mock-phy" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Physics (/{examConfig.physicsMax})
            </label>
            <input
              id="mock-phy"
              type="number"
              min={0}
              max={examConfig.physicsMax}
              required
              value={physicsMarks}
              onChange={(e) => {
                setPhysicsMarks(e.target.value);
                syncTotal(e.target.value, chemistryMarks, biologyMarks);
              }}
              className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            />
          </div>
          <div>
            <label htmlFor="mock-chem" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Chemistry (/{examConfig.chemistryMax})
            </label>
            <input
              id="mock-chem"
              type="number"
              min={0}
              max={examConfig.chemistryMax}
              required
              value={chemistryMarks}
              onChange={(e) => {
                setChemistryMarks(e.target.value);
                syncTotal(physicsMarks, e.target.value, biologyMarks);
              }}
              className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            />
          </div>
          <div>
            <label htmlFor="mock-bio" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Biology (/{examConfig.biologyMax})
            </label>
            <input
              id="mock-bio"
              type="number"
              min={0}
              max={examConfig.biologyMax}
              required
              value={biologyMarks}
              onChange={(e) => {
                setBiologyMarks(e.target.value);
                syncTotal(physicsMarks, chemistryMarks, e.target.value);
              }}
              className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            />
          </div>
          <div>
            <label htmlFor="mock-total" className="block text-xs font-medium text-[#A78BFA] mb-1.5">
              Total (/{examConfig.maxScore})
            </label>
            <input
              id="mock-total"
              type="number"
              min={0}
              max={examConfig.maxScore}
              required
              value={totalMarks}
              onChange={(e) => setTotalMarks(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#A78BFA]/40 text-sm font-mono-num font-semibold text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            id="mock-bio-split"
            type="checkbox"
            checked={trackBioSplit}
            onChange={(e) => setTrackBioSplit(e.target.checked)}
            className="rounded border-[#292936] bg-[#181823] text-[#A78BFA]"
          />
          <label htmlFor="mock-bio-split" className="text-xs text-[#92929F]">
            Optional: record internal Botany &amp; Zoology split (personal tracking only)
          </label>
        </div>

        {trackBioSplit && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="mock-botany" className="block text-xs font-medium text-[#92929F] mb-1">
                Botany Marks
              </label>
              <input
                id="mock-botany"
                type="number"
                min={0}
                value={botanyMarks}
                onChange={(e) => setBotanyMarks(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5]"
              />
            </div>
            <div>
              <label htmlFor="mock-zoology" className="block text-xs font-medium text-[#92929F] mb-1">
                Zoology Marks
              </label>
              <input
                id="mock-zoology"
                type="number"
                min={0}
                value={zoologyMarks}
                onChange={(e) => setZoologyMarks(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5]"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label htmlFor="mock-correct" className="block text-xs font-medium text-[#34D399] mb-1.5">
              Correct Qs
            </label>
            <input
              id="mock-correct"
              type="number"
              min={0}
              max={examConfig.totalQuestions}
              required
              value={correctCount}
              onChange={(e) => setCorrectCount(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5]"
            />
          </div>
          <div>
            <label htmlFor="mock-incorrect" className="block text-xs font-medium text-[#F87171] mb-1.5">
              Incorrect Qs
            </label>
            <input
              id="mock-incorrect"
              type="number"
              min={0}
              max={examConfig.totalQuestions}
              required
              value={incorrectCount}
              onChange={(e) => setIncorrectCount(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5]"
            />
          </div>
          <div>
            <label htmlFor="mock-unattempted" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Unattempted Qs
            </label>
            <input
              id="mock-unattempted"
              type="number"
              min={0}
              max={examConfig.totalQuestions}
              required
              value={unattemptedCount}
              onChange={(e) => setUnattemptedCount(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5]"
            />
          </div>
        </div>

        {/* Optional Chapter-wise tagging */}
        <div className="border-t border-[#292936] pt-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-[#F4F4F5]">
                Chapter-wise breakdown (optional)
              </div>
              <div className="text-[11px] text-[#92929F]">
                Associate questions with chapters to unlock chapter-level Test Analysis.
              </div>
            </div>
            <button
              type="button"
              onClick={addChapterRow}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#181823] border border-[#292936] text-xs font-medium text-[#A78BFA] hover:bg-[#20202B]"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Chapter
            </button>
          </div>

          {chapterPerformance.map((cp, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-center">
              <select
                aria-label="Chapter subject"
                value={cp.subject}
                onChange={(e) => {
                  const next = [...chapterPerformance];
                  next[idx] = { ...cp, subject: e.target.value as SubjectName };
                  setChapterPerformance(next);
                }}
                className="col-span-3 px-2 py-1.5 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5]"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <input
                type="text"
                list="mock-chap-list"
                placeholder="Chapter name"
                value={cp.chapterName}
                onChange={(e) => {
                  const next = [...chapterPerformance];
                  next[idx] = { ...cp, chapterName: e.target.value };
                  setChapterPerformance(next);
                }}
                className="col-span-4 px-2 py-1.5 rounded-lg bg-[#181823] border border-[#292936] text-xs text-[#F4F4F5]"
              />
              <input
                type="number"
                aria-label="Total chapter questions"
                placeholder="Tot"
                min={1}
                value={cp.totalQuestions}
                onChange={(e) => {
                  const next = [...chapterPerformance];
                  next[idx] = { ...cp, totalQuestions: Number(e.target.value) };
                  setChapterPerformance(next);
                }}
                className="col-span-2 px-2 py-1.5 rounded-lg bg-[#181823] border border-[#292936] text-xs font-mono-num text-[#F4F4F5]"
              />
              <input
                type="number"
                aria-label="Correct chapter questions"
                placeholder="Corr"
                min={0}
                value={cp.correctCount}
                onChange={(e) => {
                  const next = [...chapterPerformance];
                  const corrVal = Number(e.target.value);
                  next[idx] = {
                    ...cp,
                    correctCount: corrVal,
                    incorrectCount: Math.max(0, cp.totalQuestions - corrVal),
                  };
                  setChapterPerformance(next);
                }}
                className="col-span-2 px-2 py-1.5 rounded-lg bg-[#181823] border border-[#292936] text-xs font-mono-num text-[#34D399]"
              />
              <button
                type="button"
                aria-label="Remove chapter row"
                onClick={() =>
                  setChapterPerformance((prev) => prev.filter((_, i) => i !== idx))
                }
                className="col-span-1 p-1.5 text-[#92929F] hover:text-[#F87171]"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          <datalist id="mock-chap-list">
            {OFFICIAL_NEET_SYLLABUS.map((c) => (
              <option key={c.id} value={c.name} />
            ))}
          </datalist>
        </div>

        <div>
          <label htmlFor="mock-notes" className="block text-xs font-medium text-[#92929F] mb-1.5">
            Notes (optional)
          </label>
          <textarea
            id="mock-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Time management observations, negative marking traps..."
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
            {saving ? 'Saving...' : editingTest ? 'Update Test' : 'Save Mock Test'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

import React, { useEffect, useState } from 'react';
import { useBrainlyst } from '../../context/BrainlystContext';
import { UpcomingTest } from '../../types/brainlyst';
import { getTodayIsoDate, isValidIsoDate } from '../../utils/calculations';
import { Modal } from '../ui/Modal';

interface UpcomingTestModalProps {
  open: boolean;
  onClose: () => void;
  editingTest?: UpcomingTest | null;
}

const TEST_TYPES = ['Full Syllabus Mock', 'Part Test', 'Subject Test', 'NCERT Revision Test', 'Grand Test'];

export const UpcomingTestModal: React.FC<UpcomingTestModalProps> = ({
  open,
  onClose,
  editingTest = null,
}) => {
  const { addUpcomingTest, updateUpcomingTest } = useBrainlyst();

  const [name, setName] = useState('');
  const [scheduledDate, setScheduledDate] = useState(getTodayIsoDate());
  const [testType, setTestType] = useState('Full Syllabus Mock');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    if (editingTest) {
      setName(editingTest.name);
      setScheduledDate(editingTest.scheduledDate);
      setTestType(editingTest.testType);
      setNotes(editingTest.notes || '');
    } else {
      setName('');
      setScheduledDate(getTodayIsoDate());
      setTestType('Full Syllabus Mock');
      setNotes('');
    }
  }, [editingTest, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!name.trim()) {
      setErrorMsg('Test name is required.');
      return;
    }
    if (!isValidIsoDate(scheduledDate)) {
      setErrorMsg('Please select a valid scheduled date.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        scheduledDate,
        testType: testType.trim(),
        notes: notes.trim() || undefined,
        completed: editingTest ? editingTest.completed : false,
      };
      if (editingTest) {
        await updateUpcomingTest(editingTest.id, payload);
      } else {
        await addUpcomingTest(payload);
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
      title={editingTest ? 'Edit Upcoming Test' : 'Schedule Upcoming Test'}
      subtitle="Keep track of coaching or self-scheduled mock examinations."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 rounded-lg bg-[#F87171]/10 border border-[#F87171]/30 text-xs text-[#F87171]">
            {errorMsg}
          </div>
        )}

        <div>
          <label htmlFor="uptest-name" className="block text-xs font-medium text-[#92929F] mb-1.5">
            Test Name
          </label>
          <input
            id="uptest-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Major Test Series 07"
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="uptest-date" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Scheduled Date
            </label>
            <input
              id="uptest-date"
              type="date"
              required
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            />
          </div>
          <div>
            <label htmlFor="uptest-type" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Test Type
            </label>
            <select
              id="uptest-type"
              value={testType}
              onChange={(e) => setTestType(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            >
              {TEST_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="uptest-notes" className="block text-xs font-medium text-[#92929F] mb-1.5">
            Syllabus / Notes (optional)
          </label>
          <textarea
            id="uptest-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Chapters covered, revision targets..."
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
            {saving ? 'Saving...' : editingTest ? 'Update Test' : 'Add Test'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

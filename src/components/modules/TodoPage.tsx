import React, { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Edit2, Plus, Trash2 } from 'lucide-react';
import { useBrainlyst } from '../../context/BrainlystContext';
import { PriorityLevel, TodoSubject, TodoTask } from '../../types/brainlyst';
import { SUBJECTS, getTodayIsoDate, isValidIsoDate } from '../../utils/calculations';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';

type TodoFilter = 'all' | 'today' | 'upcoming' | 'overdue' | 'completed';
type TodoSort = 'deadline' | 'priority' | 'created';

const PRIORITY_RANK: Record<PriorityLevel, number> = { high: 3, medium: 2, low: 1 };

export const TodoPage: React.FC = () => {
  const { todos, addTodo, updateTodo, deleteTodo } = useBrainlyst();
  const todayStr = getTodayIsoDate();

  const [filter, setFilter] = useState<TodoFilter>('all');
  const [sortBy, setSortBy] = useState<TodoSort>('deadline');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TodoTask | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState<TodoSubject>('Physics');
  const [chapterName, setChapterName] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [dueDate, setDueDate] = useState(todayStr);
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setSubject('Physics');
    setChapterName('');
    setDescription('');
    setPriority('medium');
    setDueDate(todayStr);
    setNotes('');
    setErrorMsg('');
    setModalOpen(true);
  };

  const openEdit = (t: TodoTask) => {
    setEditing(t);
    setTitle(t.title);
    setSubject(t.subject);
    setChapterName(t.chapterName || '');
    setDescription(t.description || '');
    setPriority(t.priority);
    setDueDate(t.dueDate);
    setNotes(t.notes || '');
    setErrorMsg('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!title.trim()) {
      setErrorMsg('Task title is required.');
      return;
    }
    if (!isValidIsoDate(dueDate)) {
      setErrorMsg('Please select a valid due date.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        subject,
        chapterName: chapterName.trim() || undefined,
        description: description.trim() || undefined,
        priority,
        dueDate,
        completed: editing ? editing.completed : false,
        completedAt: editing?.completedAt,
        notes: notes.trim() || undefined,
      };
      if (editing) {
        await updateTodo(editing.id, payload);
      } else {
        await addTodo(payload);
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const counts = useMemo(() => {
    const pending = todos.filter((t) => !t.completed);
    return {
      all: todos.length,
      today: pending.filter((t) => t.dueDate === todayStr).length,
      upcoming: pending.filter((t) => t.dueDate > todayStr).length,
      overdue: pending.filter((t) => t.dueDate < todayStr).length,
      completed: todos.filter((t) => t.completed).length,
    };
  }, [todos, todayStr]);

  const filteredTodos = useMemo(() => {
    let list = [...todos];
    if (filter === 'today') list = list.filter((t) => !t.completed && t.dueDate === todayStr);
    else if (filter === 'upcoming') list = list.filter((t) => !t.completed && t.dueDate > todayStr);
    else if (filter === 'overdue') list = list.filter((t) => !t.completed && t.dueDate < todayStr);
    else if (filter === 'completed') list = list.filter((t) => t.completed);

    if (sortBy === 'deadline') {
      list.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    } else if (sortBy === 'priority') {
      list.sort((a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]);
    }
    return list;
  }, [filter, sortBy, todayStr, todos]);

  const toggleComplete = async (t: TodoTask) => {
    const nextCompleted = !t.completed;
    await updateTodo(t.id, {
      completed: nextCompleted,
      completedAt: nextCompleted ? new Date().toISOString() : '',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F4F4F5]">To-Do Manager</h1>
          <p className="text-sm text-[#92929F] mt-0.5">
            Organise daily tasks, problem sets, and revision deadlines.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-xs font-semibold hover:bg-[#9575f8] self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          New Task
        </button>
      </div>

      {/* Filters & Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#111119] border border-[#292936]">
          {(
            [
              { id: 'all', label: `All (${counts.all})` },
              { id: 'today', label: `Today (${counts.today})` },
              { id: 'upcoming', label: `Upcoming (${counts.upcoming})` },
              { id: 'overdue', label: `Overdue (${counts.overdue})` },
              { id: 'completed', label: `Completed (${counts.completed})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[#20202B] text-[#F4F4F5]'
                  : 'text-[#92929F] hover:text-[#F4F4F5]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select
          aria-label="Sort tasks"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as TodoSort)}
          className="px-3 py-2 rounded-lg bg-[#111119] border border-[#292936] text-xs text-[#F4F4F5]"
        >
          <option value="deadline">Sort by Deadline</option>
          <option value="priority">Sort by Priority</option>
          <option value="created">Sort by Created</option>
        </select>
      </div>

      {/* Overdue Notice */}
      {counts.overdue > 0 && filter !== 'completed' && (
        <div className="rounded-xl bg-[#F87171]/10 border border-[#F87171]/30 px-4 py-2.5 text-xs text-[#F87171]">
          You have {counts.overdue} overdue task{counts.overdue > 1 ? 's' : ''} past their deadline.
        </div>
      )}

      {/* Task List */}
      {filteredTodos.length === 0 ? (
        <div className="rounded-xl bg-[#111119] border border-dashed border-[#292936] p-10 text-center space-y-3">
          <p className="text-sm text-[#92929F]">No tasks match the current filter.</p>
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2 rounded-lg bg-[#A78BFA] text-[#0B0B10] text-xs font-semibold"
          >
            Create Your First Task
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredTodos.map((t) => {
            const isOverdue = !t.completed && t.dueDate < todayStr;
            const priorityColor =
              t.priority === 'high'
                ? 'text-[#F87171]'
                : t.priority === 'medium'
                  ? 'text-[#FBBF24]'
                  : 'text-[#34D399]';
            return (
              <div
                key={t.id}
                className={`rounded-xl bg-[#111119] border p-4 flex items-start justify-between gap-4 transition-colors ${
                  isOverdue ? 'border-[#F87171]/40' : 'border-[#292936]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    aria-label={t.completed ? `Reopen "${t.title}"` : `Complete "${t.title}"`}
                    onClick={() => toggleComplete(t)}
                    className="mt-0.5 text-[#92929F] hover:text-[#34D399] shrink-0"
                  >
                    {t.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-[#34D399]" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>
                  <div className="min-w-0 space-y-1">
                    <div
                      className={`text-sm font-medium ${
                        t.completed ? 'line-through text-[#92929F]' : 'text-[#F4F4F5]'
                      }`}
                    >
                      {t.title}
                    </div>
                    {t.description && (
                      <p className="text-xs text-[#92929F]">{t.description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#92929F]">
                      <span>{t.subject}</span>
                      {t.chapterName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{t.chapterName}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className={`capitalize font-medium ${priorityColor}`}>
                        {t.priority} priority
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-mono-num ${isOverdue ? 'text-[#F87171] font-medium' : ''}`}>
                        {isOverdue ? `Overdue (${t.dueDate})` : `Due ${t.dueDate}`}
                      </span>
                      {t.completed && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#34D399] font-medium">Completed</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Edit "${t.title}"`}
                    onClick={() => openEdit(t)}
                    className="p-1.5 rounded text-[#92929F] hover:text-[#A78BFA] hover:bg-[#181823]"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete "${t.title}"`}
                    onClick={() => setDeletingId(t.id)}
                    className="p-1.5 rounded text-[#92929F] hover:text-[#F87171] hover:bg-[#181823]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Task' : 'Create Task'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-[#F87171]/10 border border-[#F87171]/30 text-xs text-[#F87171]">
              {errorMsg}
            </div>
          )}
          <div>
            <label htmlFor="todo-title" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Task Title
            </label>
            <input
              id="todo-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Solve 50 Electrostatics PYQs"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="todo-subject" className="block text-xs font-medium text-[#92929F] mb-1.5">
                Subject
              </label>
              <select
                id="todo-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value as TodoSubject)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
                <option value="General">General</option>
              </select>
            </div>
            <div>
              <label htmlFor="todo-chapter" className="block text-xs font-medium text-[#92929F] mb-1.5">
                Related Chapter (optional)
              </label>
              <input
                id="todo-chapter"
                type="text"
                value={chapterName}
                onChange={(e) => setChapterName(e.target.value)}
                placeholder="e.g. Electric Charges and Fields"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="todo-priority" className="block text-xs font-medium text-[#92929F] mb-1.5">
                Priority
              </label>
              <select
                id="todo-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label htmlFor="todo-due" className="block text-xs font-medium text-[#92929F] mb-1.5">
                Due Date
              </label>
              <input
                id="todo-due"
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="todo-desc" className="block text-xs font-medium text-[#92929F] mb-1.5">
              Description (optional)
            </label>
            <textarea
              id="todo-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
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
              {saving ? 'Saving...' : editing ? 'Update Task' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deletingId !== null}
        title="Delete Task"
        description="Are you sure you want to delete this task?"
        onConfirm={async () => {
          if (deletingId) await deleteTodo(deletingId);
          setDeletingId(null);
        }}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
};

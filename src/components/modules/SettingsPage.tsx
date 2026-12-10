import React, { useEffect, useState } from 'react';
import {
  Bell,
  LogOut,
  RotateCcw,
  Save,
  ShieldAlert,
  Sliders,
  Target,
  Trash2,
  User,
} from 'lucide-react';
import { useBrainlyst } from '../../context/BrainlystContext';
import { AcademicLevel, ExamGoalType } from '../../types/brainlyst';
import { DEFAULT_EXAM_CONFIG, DEFAULT_PREFERENCES } from '../../utils/calculations';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface SettingsPageProps {
  initialTab?: string;
}

type SettingsTab = 'profile' | 'goals' | 'preferences' | 'account';

const ACADEMIC_LEVELS: AcademicLevel[] = [
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
  'Drop Year',
  'College',
  'Other',
];

const AVATAR_COLORS = ['#A78BFA', '#EC78B8', '#34D399', '#FBBF24', '#60A5FA', '#F472B6'];

export const SettingsPage: React.FC<SettingsPageProps> = ({ initialTab }) => {
  const {
    profile,
    contactPII,
    firebaseUser,
    isSandbox,
    updateProfileFields,
    logout,
    deleteAllUserData,
    showToast,
  } = useBrainlyst();

  const normalizeTab = (t?: string): SettingsTab => {
    if (t === 'goals' || t === 'preferences' || t === 'account' || t === 'profile') return t;
    return 'profile';
  };

  const [tab, setTab] = useState<SettingsTab>(normalizeTab(initialTab));

  useEffect(() => {
    if (initialTab) {
      setTab(normalizeTab(initialTab));
    }
  }, [initialTab]);

  // Profile fields
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [academicLevel, setAcademicLevel] = useState<AcademicLevel>(
    profile?.academicLevel || 'Class 12'
  );
  const [otherAcademicLevel, setOtherAcademicLevel] = useState(profile?.otherAcademicLevel || '');
  const [academicBoard, setAcademicBoard] = useState(profile?.academicBoard || 'CBSE');
  const [avatarColor, setAvatarColor] = useState(profile?.avatarColor || '#A78BFA');
  const [email, setEmail] = useState(contactPII?.email || '');
  const [phone, setPhone] = useState(contactPII?.phone || '');

  // Goals & Exam Config
  const [goalType, setGoalType] = useState<ExamGoalType>(profile?.examGoalType || 'neet');
  const [targetScore, setTargetScore] = useState(
    profile?.targetScore !== undefined ? String(profile.targetScore) : '650'
  );
  const [targetPercentage, setTargetPercentage] = useState(
    profile?.targetPercentage !== undefined ? String(profile.targetPercentage) : '92'
  );
  const [expectedYear, setExpectedYear] = useState(
    profile?.expectedYear !== undefined ? String(profile.expectedYear) : String(new Date().getFullYear() + 1)
  );
  const [examDate, setExamDate] = useState(profile?.examDate || '');
  const [targetInstitution, setTargetInstitution] = useState(profile?.targetInstitution || '');
  const [customGoal, setCustomGoal] = useState(profile?.customGoal || '');

  const examCfg = profile?.examConfig || DEFAULT_EXAM_CONFIG;
  const [maxScore, setMaxScore] = useState(String(examCfg.maxScore));
  const [physicsMax, setPhysicsMax] = useState(String(examCfg.physicsMax));
  const [chemistryMax, setChemistryMax] = useState(String(examCfg.chemistryMax));
  const [biologyMax, setBiologyMax] = useState(String(examCfg.biologyMax));
  const [totalQuestions, setTotalQuestions] = useState(String(examCfg.totalQuestions));
  const [correctMarks, setCorrectMarks] = useState(String(examCfg.correctMarks));
  const [incorrectPenalty, setIncorrectPenalty] = useState(String(examCfg.incorrectPenalty));

  // Preferences
  const prefs = profile?.preferences || DEFAULT_PREFERENCES;
  const [theme, setTheme] = useState<'dark' | 'light'>(prefs.theme);
  const [timezone, setTimezone] = useState(prefs.timezone);
  const [defaultDashboardView, setDefaultDashboardView] = useState<'overview' | 'analytics'>(
    prefs.defaultDashboardView
  );
  const [testReminders, setTestReminders] = useState(prefs.testReminders);
  const [todoReminders, setTodoReminders] = useState(prefs.todoReminders);
  const [backlogReminders, setBacklogReminders] = useState(prefs.backlogReminders);

  const [saving, setSaving] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.fullName || '');
    setAcademicLevel(profile.academicLevel || 'Class 12');
    setOtherAcademicLevel(profile.otherAcademicLevel || '');
    setAcademicBoard(profile.academicBoard || 'CBSE');
    setAvatarColor(profile.avatarColor || '#A78BFA');
    setGoalType(profile.examGoalType || 'neet');
    setTargetScore(profile.targetScore !== undefined ? String(profile.targetScore) : '650');
    setTargetPercentage(profile.targetPercentage !== undefined ? String(profile.targetPercentage) : '92');
    setExpectedYear(profile.expectedYear !== undefined ? String(profile.expectedYear) : '');
    setExamDate(profile.examDate || '');
    setTargetInstitution(profile.targetInstitution || '');
    setCustomGoal(profile.customGoal || '');

    const cfg = profile.examConfig || DEFAULT_EXAM_CONFIG;
    setMaxScore(String(cfg.maxScore));
    setPhysicsMax(String(cfg.physicsMax));
    setChemistryMax(String(cfg.chemistryMax));
    setBiologyMax(String(cfg.biologyMax));
    setTotalQuestions(String(cfg.totalQuestions));
    setCorrectMarks(String(cfg.correctMarks));
    setIncorrectPenalty(String(cfg.incorrectPenalty));

    const p = profile.preferences || DEFAULT_PREFERENCES;
    setTheme(p.theme);
    setTimezone(p.timezone);
    setDefaultDashboardView(p.defaultDashboardView);
    setTestReminders(p.testReminders);
    setTodoReminders(p.todoReminders);
    setBacklogReminders(p.backlogReminders);
  }, [profile]);

  useEffect(() => {
    if (contactPII) {
      setEmail(contactPII.email || '');
      setPhone(contactPII.phone || '');
    }
  }, [contactPII]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      showToast('error', 'Full name cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await updateProfileFields(
        {
          fullName: fullName.trim().slice(0, 100),
          academicLevel,
          otherAcademicLevel: academicLevel === 'Other' ? otherAcademicLevel.trim() : '',
          academicBoard: academicBoard.trim(),
          avatarColor,
        },
        {
          email: email.trim(),
          phone: phone.trim(),
        }
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveGoals = async (e: React.FormEvent) => {
    e.preventDefault();
    const maxS = Number(maxScore);
    const pMax = Number(physicsMax);
    const cMax = Number(chemistryMax);
    const bMax = Number(biologyMax);
    const tQ = Number(totalQuestions);
    const cMarks = Number(correctMarks);
    const iPen = Number(incorrectPenalty);

    if (
      !Number.isFinite(maxS) ||
      maxS <= 0 ||
      maxS > 2000 ||
      !Number.isFinite(tQ) ||
      tQ < 1 ||
      tQ > 500 ||
      pMax < 0 ||
      cMax < 0 ||
      bMax < 0 ||
      cMarks < 1 ||
      iPen < 0
    ) {
      showToast('error', 'Please enter valid positive values for exam configuration.');
      return;
    }

    setSaving(true);
    try {
      await updateProfileFields({
        examGoalType: goalType,
        targetScore:
          goalType === 'neet' && targetScore.trim() !== '' ? Number(targetScore) : undefined,
        targetPercentage:
          goalType === 'school' && targetPercentage.trim() !== ''
            ? Number(targetPercentage)
            : undefined,
        expectedYear: expectedYear.trim() ? Number(expectedYear) : undefined,
        examDate: examDate.trim(),
        targetInstitution: targetInstitution.trim(),
        customGoal: goalType === 'other' ? customGoal.trim() : '',
        examConfig: {
          maxScore: maxS,
          physicsMax: pMax,
          chemistryMax: cMax,
          biologyMax: bMax,
          totalQuestions: tQ,
          correctMarks: cMarks,
          incorrectPenalty: iPen,
          syllabusVersion: examCfg.syllabusVersion || DEFAULT_EXAM_CONFIG.syllabusVersion,
        },
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetNeetConfig = () => {
    setMaxScore(String(DEFAULT_EXAM_CONFIG.maxScore));
    setPhysicsMax(String(DEFAULT_EXAM_CONFIG.physicsMax));
    setChemistryMax(String(DEFAULT_EXAM_CONFIG.chemistryMax));
    setBiologyMax(String(DEFAULT_EXAM_CONFIG.biologyMax));
    setTotalQuestions(String(DEFAULT_EXAM_CONFIG.totalQuestions));
    setCorrectMarks(String(DEFAULT_EXAM_CONFIG.correctMarks));
    setIncorrectPenalty(String(DEFAULT_EXAM_CONFIG.incorrectPenalty));
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfileFields({
        preferences: {
          theme,
          timezone,
          defaultDashboardView,
          testReminders,
          todoReminders,
          backlogReminders,
        },
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-[#F4F4F5]">Settings & Profile</h1>
        <p className="text-sm text-[#92929F] mt-0.5">
          Manage your personal details, NEET UG targets, exam scoring rules, and notification preferences.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#292936] pb-3">
        {[
          { id: 'profile' as SettingsTab, label: 'Personal Profile', icon: User },
          { id: 'goals' as SettingsTab, label: 'Academic Goals & Exam', icon: Target },
          { id: 'preferences' as SettingsTab, label: 'Preferences & Reminders', icon: Sliders },
          { id: 'account' as SettingsTab, label: 'Account', icon: ShieldAlert },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition-colors ${
                active
                  ? 'bg-[#A78BFA]/15 text-[#A78BFA] border border-[#A78BFA]/30'
                  : 'bg-[#111119] text-[#92929F] hover:text-[#F4F4F5] border border-[#292936]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* PROFILE TAB */}
      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-xl bg-[#111119] border border-[#292936] p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-4 border-b border-[#292936]">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center text-lg font-bold text-[#0B0B10] shrink-0"
              style={{ backgroundColor: avatarColor }}
            >
              {(fullName || 'ST')
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((p) => p[0].toUpperCase())
                .join('')}
            </div>
            <div>
              <div className="text-sm font-semibold text-[#F4F4F5]">Avatar Accent Colour</div>
              <div className="flex items-center gap-2 mt-2">
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setAvatarColor(color)}
                    aria-label={`Select avatar colour ${color}`}
                    className={`w-7 h-7 rounded-full border-2 transition-transform ${
                      avatarColor === color
                        ? 'border-white scale-110'
                        : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#92929F] mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                maxLength={100}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#92929F] mb-1.5">
                Academic Level
              </label>
              <select
                value={academicLevel}
                onChange={(e) => setAcademicLevel(e.target.value as AcademicLevel)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
              >
                {ACADEMIC_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            {academicLevel === 'Other' && (
              <div>
                <label className="block text-xs font-medium text-[#92929F] mb-1.5">
                  Specify Academic Level
                </label>
                <input
                  type="text"
                  value={otherAcademicLevel}
                  onChange={(e) => setOtherAcademicLevel(e.target.value)}
                  maxLength={100}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#92929F] mb-1.5">
                Academic Board / Curriculum
              </label>
              <input
                type="text"
                value={academicBoard}
                onChange={(e) => setAcademicBoard(e.target.value)}
                placeholder="CBSE, ICSE, State Board..."
                maxLength={80}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#92929F] mb-1.5">
                Contact Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                maxLength={160}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#92929F] mb-1.5">
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91..."
                maxLength={32}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#A78BFA] hover:bg-[#9370F8] disabled:opacity-50 text-[#0B0B10] font-semibold text-sm flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      )}

      {/* GOALS & EXAM CONFIG TAB */}
      {tab === 'goals' && (
        <form onSubmit={handleSaveGoals} className="space-y-6">
          <div className="rounded-xl bg-[#111119] border border-[#292936] p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#F4F4F5]">Academic Goals</h2>

            <div>
              <label className="block text-xs font-medium text-[#92929F] mb-2">Goal Focus</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(
                  [
                    { id: 'neet', label: 'NEET UG' },
                    { id: 'school', label: 'School / Board' },
                    { id: 'other', label: 'Other Goal' },
                    { id: 'undecided', label: 'Undecided' },
                  ] as Array<{ id: ExamGoalType; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGoalType(opt.id)}
                    className={`px-3 py-2.5 rounded-xl text-sm font-medium border text-center transition-colors ${
                      goalType === opt.id
                        ? 'bg-[#A78BFA]/15 border-[#A78BFA] text-[#A78BFA]'
                        : 'bg-[#181823] border-[#292936] text-[#92929F] hover:text-[#F4F4F5]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {goalType === 'neet' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[#92929F] mb-1.5">
                      Target NEET Score (out of {maxScore || 720})
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={2000}
                      value={targetScore}
                      onChange={(e) => setTargetScore(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#92929F] mb-1.5">
                      Target Medical Institution
                    </label>
                    <input
                      type="text"
                      value={targetInstitution}
                      onChange={(e) => setTargetInstitution(e.target.value)}
                      placeholder="e.g., AIIMS Delhi, MAMC, GMC"
                      maxLength={120}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
                    />
                  </div>
                </>
              )}

              {goalType === 'school' && (
                <div>
                  <label className="block text-xs font-medium text-[#92929F] mb-1.5">
                    Target Percentage (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={targetPercentage}
                    onChange={(e) => setTargetPercentage(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
                  />
                </div>
              )}

              {goalType === 'other' && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#92929F] mb-1.5">
                    Custom Study Goal
                  </label>
                  <input
                    type="text"
                    value={customGoal}
                    onChange={(e) => setCustomGoal(e.target.value)}
                    maxLength={120}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#92929F] mb-1.5">
                  Expected Exam Year
                </label>
                <input
                  type="number"
                  min={2024}
                  max={2040}
                  value={expectedYear}
                  onChange={(e) => setExpectedYear(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#92929F] mb-1.5">
                  Exam Date (for Dashboard Countdown)
                </label>
                <input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#111119] border border-[#292936] p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#F4F4F5]">
                  Exam Marking & Structure Configuration
                </h2>
                <p className="text-xs text-[#92929F]">
                  Used for mock test validation and dashboard score denominators.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetNeetConfig}
                className="px-3 py-1.5 rounded-lg bg-[#181823] hover:bg-[#20202B] border border-[#292936] text-xs text-[#92929F] hover:text-[#F4F4F5] flex items-center gap-1.5 self-start"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset to Standard NEET (720)
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs text-[#92929F] mb-1">Max Score</label>
                <input
                  type="number"
                  min={1}
                  max={2000}
                  value={maxScore}
                  onChange={(e) => setMaxScore(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#92929F] mb-1">Physics Max</label>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={physicsMax}
                  onChange={(e) => setPhysicsMax(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#92929F] mb-1">Chemistry Max</label>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={chemistryMax}
                  onChange={(e) => setChemistryMax(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#92929F] mb-1">Biology Max</label>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={biologyMax}
                  onChange={(e) => setBiologyMax(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#92929F] mb-1">Question Count</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={totalQuestions}
                  onChange={(e) => setTotalQuestions(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#92929F] mb-1">Correct (+Marks)</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={correctMarks}
                  onChange={(e) => setCorrectMarks(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#92929F] mb-1">Penalty (-Marks)</label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={incorrectPenalty}
                  onChange={(e) => setIncorrectPenalty(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
                />
              </div>
              <div className="flex items-end">
                <div className="text-xs text-[#92929F] bg-[#181823] border border-[#292936] rounded-xl px-3 py-2 w-full">
                  Syllabus: {examCfg.syllabusVersion}
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-[#A78BFA] hover:bg-[#9370F8] disabled:opacity-50 text-[#0B0B10] font-semibold text-sm flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Goals & Exam Rules'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* PREFERENCES TAB */}
      {tab === 'preferences' && (
        <form
          onSubmit={handleSavePreferences}
          className="rounded-xl bg-[#111119] border border-[#292936] p-6 space-y-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#92929F] mb-1.5">Theme</label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as 'dark' | 'light')}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
              >
                <option value="dark">Dark (Default)</option>
                <option value="light">Light</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#92929F] mb-1.5">Timezone</label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
              >
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="UTC">UTC</option>
                <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                <option value="Europe/London">Europe/London</option>
                <option value="America/New_York">America/New_York</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#92929F] mb-1.5">
                Dashboard Layout
              </label>
              <select
                value={defaultDashboardView}
                onChange={(e) =>
                  setDefaultDashboardView(e.target.value as 'overview' | 'analytics')
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5]"
              >
                <option value="overview">Command Overview</option>
                <option value="analytics">Analytics Focus</option>
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-[#292936] space-y-3">
            <div className="text-sm font-semibold text-[#F4F4F5] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#A78BFA]" />
              Notification Preferences
            </div>

            {[
              {
                label: 'Upcoming test reminders (within 7 days)',
                checked: testReminders,
                onChange: setTestReminders,
              },
              {
                label: 'To-Do due today & overdue task alerts',
                checked: todoReminders,
                onChange: setTodoReminders,
              },
              {
                label: 'Backlog deadline & overdue alerts',
                checked: backlogReminders,
                onChange: setBacklogReminders,
              },
            ].map((toggle) => (
              <label
                key={toggle.label}
                className="flex items-center justify-between gap-4 p-3 rounded-xl bg-[#181823] border border-[#292936] cursor-pointer"
              >
                <span className="text-sm text-[#F4F4F5]">{toggle.label}</span>
                <input
                  type="checkbox"
                  checked={toggle.checked}
                  onChange={(e) => toggle.onChange(e.target.checked)}
                  className="w-4 h-4 accent-[#A78BFA] rounded"
                />
              </label>
            ))}
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#A78BFA] hover:bg-[#9370F8] disabled:opacity-50 text-[#0B0B10] font-semibold text-sm flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </form>
      )}

      {/* ACCOUNT TAB */}
      {tab === 'account' && (
        <div className="space-y-6">
          <div className="rounded-xl bg-[#111119] border border-[#292936] p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#F4F4F5]">Session & Account</h2>
            <div className="text-sm text-[#92929F] space-y-1">
              <p>
                Signed in as:{' '}
                <span className="text-[#F4F4F5] font-medium">
                  {isSandbox
                    ? 'Preview Sandbox Session'
                    : firebaseUser?.email || firebaseUser?.phoneNumber || profile?.fullName}
                </span>
              </p>
              <p>
                Account verification:{' '}
                <span className="text-[#34D399] font-medium">
                  {isSandbox ? 'Sandbox' : 'Verified'}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2 rounded-xl bg-[#181823] hover:bg-[#20202B] border border-[#292936] text-sm text-[#F4F4F5] flex items-center gap-2"
            >
              <LogOut className="w-4 h-4 text-[#92929F]" />
              Sign Out
            </button>
          </div>

          <div className="rounded-xl bg-[#F87171]/5 border border-[#F87171]/30 p-6 space-y-3">
            <h2 className="text-base font-semibold text-[#F87171]">Danger Zone</h2>
            <p className="text-sm text-[#92929F]">
              Permanently delete your Brainlyst profile, mock tests, study hours, syllabus progress, practice logs, tasks, and backlogs. This action cannot be undone.
            </p>
            <button
              type="button"
              onClick={() => setDeleteDialogOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#F87171]/15 hover:bg-[#F87171]/25 border border-[#F87171]/40 text-sm font-semibold text-[#F87171] flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Delete All My Data
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Delete All Brainlyst Data?"
        description="This will permanently erase all your mock tests, study sessions, syllabus progress, backlogs, tasks, and profile settings. You will be signed out immediately."
        confirmLabel="Yes, Delete Everything"
        onCancel={() => setDeleteDialogOpen(false)}
        onConfirm={async () => {
          setDeleteDialogOpen(false);
          await deleteAllUserData();
        }}
      />
    </div>
  );
};

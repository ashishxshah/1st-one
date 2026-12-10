import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, GraduationCap, LogOut, Sparkles } from 'lucide-react';
import { useBrainlyst } from '../../context/BrainlystContext';
import { AcademicLevel, ExamGoalType } from '../../types/brainlyst';
import { DEFAULT_EXAM_CONFIG } from '../../utils/calculations';
import { BrandLogo } from '../ui/BrandLogo';

const ACADEMIC_LEVELS: AcademicLevel[] = [
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
  'Drop Year',
  'College',
  'Other',
];

export const OnboardingPage: React.FC = () => {
  const { profile, saveOnboarding, logout } = useBrainlyst();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [academicLevel, setAcademicLevel] = useState<AcademicLevel>(
    profile?.academicLevel || 'Class 12'
  );
  const [otherAcademicLevel, setOtherAcademicLevel] = useState(profile?.otherAcademicLevel || '');

  const [goalType, setGoalType] = useState<ExamGoalType>('neet');
  const [targetScore, setTargetScore] = useState<string>('650');
  const [expectedYear, setExpectedYear] = useState<string>(String(new Date().getFullYear() + 1));
  const [examDate, setExamDate] = useState<string>('');
  const [targetInstitution, setTargetInstitution] = useState<string>('');

  const [academicBoard, setAcademicBoard] = useState<string>('CBSE');
  const [targetPercentage, setTargetPercentage] = useState<string>('92');
  const [customGoal, setCustomGoal] = useState<string>('');

  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const maxScore = profile?.examConfig?.maxScore || DEFAULT_EXAM_CONFIG.maxScore;

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = fullName.trim().replace(/\s+/g, ' ');
    if (trimmed.length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (trimmed.length > 80) {
      setErrorMsg('Full name must be 80 characters or fewer.');
      return;
    }
    setFullName(trimmed);
    setErrorMsg('');
    setStep(2);
  };

  const handleStep2Next = () => {
    if (academicLevel === 'Other' && !otherAcademicLevel.trim()) {
      setErrorMsg('Please specify your academic level.');
      return;
    }
    setErrorMsg('');
    setStep(3);
  };

  const submitFinal = async (skipGoals = false) => {
    setErrorMsg('');
    const cleanName = fullName.trim().replace(/\s+/g, ' ');
    if (cleanName.length < 2) {
      setStep(1);
      setErrorMsg('Please enter your full name.');
      return;
    }

    if (!skipGoals) {
      if (goalType === 'neet') {
        const parsedScore = Number(targetScore);
        if (targetScore.trim() !== '' && (Number.isNaN(parsedScore) || parsedScore < 0 || parsedScore > maxScore)) {
          setErrorMsg(`Target NEET score must be between 0 and ${maxScore}.`);
          return;
        }
      } else if (goalType === 'school') {
        const pct = Number(targetPercentage);
        if (Number.isNaN(pct) || pct < 0 || pct > 100) {
          setErrorMsg('Target percentage must be between 0 and 100.');
          return;
        }
      } else if (goalType === 'other' && !customGoal.trim()) {
        setErrorMsg('Please describe your academic goal or click "I\'ll decide later".');
        return;
      }
    }

    setSaving(true);
    try {
      await saveOnboarding({
        fullName: cleanName,
        academicLevel,
        otherAcademicLevel: academicLevel === 'Other' ? otherAcademicLevel.trim() : undefined,
        academicBoard: !skipGoals && goalType === 'school' ? academicBoard.trim() : undefined,
        examGoalType: skipGoals ? 'undecided' : goalType,
        targetScore:
          !skipGoals && goalType === 'neet' && targetScore.trim() !== ''
            ? Number(targetScore)
            : undefined,
        targetPercentage:
          !skipGoals && goalType === 'school' && targetPercentage.trim() !== ''
            ? Number(targetPercentage)
            : undefined,
        expectedYear:
          !skipGoals && expectedYear.trim() !== '' ? Number(expectedYear) : undefined,
        examDate: !skipGoals && goalType === 'neet' && examDate ? examDate : undefined,
        targetInstitution:
          !skipGoals && goalType === 'neet' && targetInstitution.trim()
            ? targetInstitution.trim()
            : undefined,
        customGoal: !skipGoals && goalType === 'other' ? customGoal.trim() : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B10] text-[#F4F4F5] flex flex-col justify-center p-4 sm:p-6">
      <div className="max-w-2xl w-full mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo size="md" />
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 text-xs text-[#92929F] hover:text-[#F4F4F5] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>

        <div className="bg-[#111119] border border-[#292936] rounded-xl p-6 sm:p-8 shadow-2xl space-y-6">
          {/* Progress header */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-[#92929F]">
              <span>Let&apos;s personalise your Brainlyst experience.</span>
              <span className="font-mono-num text-[#A78BFA]">Step {step} of 3</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className={`h-1.5 rounded-full transition-colors ${
                    s <= step ? 'bg-[#A78BFA]' : 'bg-[#20202B]'
                  }`}
                />
              ))}
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-[#F87171]/10 border border-[#F87171]/30 text-xs text-[#F87171]">
              {errorMsg}
            </div>
          )}

          {/* STEP 1 */}
          {step === 1 && (
            <form onSubmit={handleStep1Next} className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#F4F4F5]">
                  First, let&apos;s get to know you.
                </h1>
                <p className="text-sm text-[#92929F] mt-1">What should we call you?</p>
              </div>

              <div>
                <label htmlFor="onboard-name" className="block text-xs font-medium text-[#92929F] mb-2">
                  Full Name
                </label>
                <input
                  id="onboard-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Ananya Verma"
                  className="w-full px-4 py-3 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] placeholder-[#92929F]/60 focus:outline-none focus:border-[#A78BFA]"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#A78BFA] text-[#0B0B10] font-semibold text-sm hover:bg-[#9575f8] transition-colors"
                >
                  Next
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#F4F4F5]">
                  Where are you in your academic journey?
                </h1>
                <p className="text-sm text-[#92929F] mt-1">
                  Which class or academic level are you currently studying in?
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {ACADEMIC_LEVELS.map((lvl) => {
                  const selected = academicLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setAcademicLevel(lvl)}
                      className={`p-3.5 rounded-xl border text-left transition-colors flex items-center justify-between ${
                        selected
                          ? 'bg-[#A78BFA]/15 border-[#A78BFA] text-[#F4F4F5]'
                          : 'bg-[#181823] border-[#292936] text-[#92929F] hover:text-[#F4F4F5] hover:border-[#3d3d4f]'
                      }`}
                    >
                      <span className="text-sm font-medium">{lvl}</span>
                      {selected && <Check className="w-4 h-4 text-[#A78BFA]" />}
                    </button>
                  );
                })}
              </div>

              {academicLevel === 'Other' && (
                <div>
                  <label htmlFor="onboard-other-lvl" className="block text-xs font-medium text-[#92929F] mb-1.5">
                    Specify your academic level
                  </label>
                  <input
                    id="onboard-other-lvl"
                    type="text"
                    value={otherAcademicLevel}
                    onChange={(e) => setOtherAcademicLevel(e.target.value)}
                    placeholder="e.g. B.Sc. First Year"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
                  />
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => { setErrorMsg(''); setStep(1); }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#292936] text-sm font-medium text-[#F4F4F5] hover:bg-[#181823] transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleStep2Next}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#A78BFA] text-[#0B0B10] font-semibold text-sm hover:bg-[#9575f8] transition-colors"
                >
                  Next
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#F4F4F5]">
                  What are you preparing for?
                </h1>
                <p className="text-sm text-[#92929F] mt-1">
                  Select your primary pathway. You can update these targets anytime in Settings.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setGoalType('neet')}
                  className={`p-4 rounded-xl border text-left transition-colors ${
                    goalType === 'neet'
                      ? 'bg-[#A78BFA]/15 border-[#A78BFA] text-[#F4F4F5]'
                      : 'bg-[#181823] border-[#292936] text-[#92929F] hover:text-[#F4F4F5]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <Sparkles className="w-4 h-4 text-[#A78BFA]" />
                    {goalType === 'neet' && <Check className="w-4 h-4 text-[#A78BFA]" />}
                  </div>
                  <div className="text-sm font-semibold text-[#F4F4F5]">NEET UG</div>
                  <div className="text-xs text-[#92929F] mt-0.5">Medical entrance preparation</div>
                </button>

                <button
                  type="button"
                  onClick={() => setGoalType('school')}
                  className={`p-4 rounded-xl border text-left transition-colors ${
                    goalType === 'school'
                      ? 'bg-[#A78BFA]/15 border-[#A78BFA] text-[#F4F4F5]'
                      : 'bg-[#181823] border-[#292936] text-[#92929F] hover:text-[#F4F4F5]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <GraduationCap className="w-4 h-4 text-[#EC78B8]" />
                    {goalType === 'school' && <Check className="w-4 h-4 text-[#A78BFA]" />}
                  </div>
                  <div className="text-sm font-semibold text-[#F4F4F5]">School Exams</div>
                  <div className="text-xs text-[#92929F] mt-0.5">Regular board &amp; term study</div>
                </button>

                <button
                  type="button"
                  onClick={() => setGoalType('other')}
                  className={`p-4 rounded-xl border text-left transition-colors ${
                    goalType === 'other'
                      ? 'bg-[#A78BFA]/15 border-[#A78BFA] text-[#F4F4F5]'
                      : 'bg-[#181823] border-[#292936] text-[#92929F] hover:text-[#F4F4F5]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-[#34D399]">Other</span>
                    {goalType === 'other' && <Check className="w-4 h-4 text-[#A78BFA]" />}
                  </div>
                  <div className="text-sm font-semibold text-[#F4F4F5]">Other Goals</div>
                  <div className="text-xs text-[#92929F] mt-0.5">Custom academic goal</div>
                </button>
              </div>

              {goalType === 'neet' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <label htmlFor="onboard-target-score" className="block text-xs font-medium text-[#92929F] mb-1.5">
                      Target NEET Score (0–{maxScore})
                    </label>
                    <input
                      id="onboard-target-score"
                      type="number"
                      min={0}
                      max={maxScore}
                      value={targetScore}
                      onChange={(e) => setTargetScore(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
                    />
                  </div>
                  <div>
                    <label htmlFor="onboard-exam-year" className="block text-xs font-medium text-[#92929F] mb-1.5">
                      Expected Examination Year
                    </label>
                    <input
                      id="onboard-exam-year"
                      type="number"
                      min={2025}
                      max={2035}
                      value={expectedYear}
                      onChange={(e) => setExpectedYear(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
                    />
                  </div>
                  <div>
                    <label htmlFor="onboard-exam-date" className="block text-xs font-medium text-[#92929F] mb-1.5">
                      Examination Date (optional)
                    </label>
                    <input
                      id="onboard-exam-date"
                      type="date"
                      value={examDate}
                      onChange={(e) => setExamDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
                    />
                  </div>
                  <div>
                    <label htmlFor="onboard-college" className="block text-xs font-medium text-[#92929F] mb-1.5">
                      Target College (optional)
                    </label>
                    <input
                      id="onboard-college"
                      type="text"
                      value={targetInstitution}
                      onChange={(e) => setTargetInstitution(e.target.value)}
                      placeholder="e.g. AIIMS, MAMC, AFMC"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
                    />
                  </div>
                </div>
              )}

              {goalType === 'school' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                  <div>
                    <label htmlFor="onboard-board" className="block text-xs font-medium text-[#92929F] mb-1.5">
                      Academic Board
                    </label>
                    <input
                      id="onboard-board"
                      type="text"
                      value={academicBoard}
                      onChange={(e) => setAcademicBoard(e.target.value)}
                      placeholder="CBSE / ICSE / State"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
                    />
                  </div>
                  <div>
                    <label htmlFor="onboard-pct" className="block text-xs font-medium text-[#92929F] mb-1.5">
                      Target Percentage (0–100)
                    </label>
                    <input
                      id="onboard-pct"
                      type="number"
                      min={0}
                      max={100}
                      value={targetPercentage}
                      onChange={(e) => setTargetPercentage(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
                    />
                  </div>
                  <div>
                    <label htmlFor="onboard-school-year" className="block text-xs font-medium text-[#92929F] mb-1.5">
                      Expected Year
                    </label>
                    <input
                      id="onboard-school-year"
                      type="number"
                      min={2025}
                      max={2035}
                      value={expectedYear}
                      onChange={(e) => setExpectedYear(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm font-mono-num text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
                    />
                  </div>
                </div>
              )}

              {goalType === 'other' && (
                <div>
                  <label htmlFor="onboard-custom-goal" className="block text-xs font-medium text-[#92929F] mb-1.5">
                    Describe your academic or entrance goal
                  </label>
                  <input
                    id="onboard-custom-goal"
                    type="text"
                    value={customGoal}
                    onChange={(e) => setCustomGoal(e.target.value)}
                    placeholder="e.g. Biology Olympiad, CUET UG"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#181823] border border-[#292936] text-sm text-[#F4F4F5] focus:outline-none focus:border-[#A78BFA]"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setErrorMsg(''); setStep(2); }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#292936] text-sm font-medium text-[#F4F4F5] hover:bg-[#181823] transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => submitFinal(true)}
                    className="px-4 py-2.5 rounded-lg text-sm font-medium text-[#92929F] hover:text-[#F4F4F5] transition-colors"
                  >
                    I&apos;ll decide later
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => submitFinal(false)}
                    className="px-6 py-2.5 rounded-lg bg-[#A78BFA] text-[#0B0B10] font-semibold text-sm hover:bg-[#9575f8] transition-colors disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Submit & Open Dashboard'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

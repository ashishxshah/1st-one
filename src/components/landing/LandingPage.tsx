import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  BrainCircuit,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Layers,
  Menu,
  Target,
  X,
} from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { Modal } from '../ui/Modal';

interface LandingPageProps {
  onOpenAuth: (mode: 'login' | 'signup') => void;
}

const FEATURES = [
  {
    title: 'Smart Dashboard',
    points: ['View preparation statistics', 'Monitor progress', 'See pending tasks'],
    icon: BarChart3,
  },
  {
    title: 'Mock Test Analysis',
    points: ['Record NEET mock-test scores', 'Compare results', 'Identify weak subjects'],
    icon: ClipboardCheck,
  },
  {
    title: 'Study Hour Tracking',
    points: ['Record daily study activity', 'Track weekly consistency', 'Analyse time distribution'],
    icon: Clock,
  },
  {
    title: 'Syllabus Management',
    points: ['Monitor chapter completion', 'Track Class 11 and Class 12 syllabus', 'Organise revision'],
    icon: BookOpen,
  },
  {
    title: 'Backlog Management',
    points: ['Organise pending chapters', 'Set priorities', 'Monitor overdue work'],
    icon: Layers,
  },
  {
    title: 'Practice Logging',
    points: ['Record attempted questions', 'Track accuracy', 'Analyse performance'],
    icon: Target,
  },
  {
    title: 'AI Insights',
    points: ['Identify weak areas', 'Generate personalised recommendations', 'Understand study patterns'],
    icon: BrainCircuit,
  },
  {
    title: 'Smart Planning',
    points: ['Organise daily activities', 'Create study schedules', 'Track tasks'],
    icon: CalendarClock,
  },
];

const STEPS = [
  { num: '01', title: 'Create your account.', desc: 'Sign up with Google, phone, or email to create your private preparation workspace.' },
  { num: '02', title: 'Set up your academic profile.', desc: 'Choose your class or drop year, target NEET score, and examination timeline.' },
  { num: '03', title: 'Organise your preparation.', desc: 'Map out your NMC revised syllabus, backlog priorities, and daily To-Do tasks.' },
  { num: '04', title: 'Track, analyse and improve.', desc: 'Log study sessions, mock tests, and practice sets to unlock real AI guidance.' },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onOpenAuth }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<'contact' | 'privacy' | 'terms' | null>(null);

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div id="home" className="min-h-screen bg-[#0B0B10] text-[#F4F4F5] flex flex-col">
      {/* Sticky 3-Zone Header */}
      <header className="sticky top-0 z-40 border-b border-[#292936]/80 bg-[#0B0B10]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a href="#home" onClick={(e) => { e.preventDefault(); scrollTo('home'); }} className="whitespace-nowrap shrink-0">
            <BrandLogo size="md" />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#92929F]">
            <a
              href="#home"
              onClick={(e) => { e.preventDefault(); scrollTo('home'); }}
              className="hover:text-[#F4F4F5] transition-colors whitespace-nowrap shrink-0"
            >
              Home
            </a>
            <a
              href="#features"
              onClick={(e) => { e.preventDefault(); scrollTo('features'); }}
              className="hover:text-[#F4F4F5] transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={(e) => { e.preventDefault(); scrollTo('how-it-works'); }}
              className="hover:text-[#F4F4F5] transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#about"
              onClick={(e) => { e.preventDefault(); scrollTo('about'); }}
              className="hover:text-[#F4F4F5] transition-colors whitespace-nowrap shrink-0"
            >
              About
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-4 py-2 text-sm font-medium text-[#F4F4F5] hover:text-[#A78BFA] transition-colors whitespace-nowrap shrink-0"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#A78BFA] text-[#0B0B10] hover:bg-[#9575f8] transition-colors whitespace-nowrap shrink-0"
            >
              Sign Up
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 rounded-lg text-[#92929F] hover:text-[#F4F4F5] hover:bg-[#181823]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#292936] bg-[#111119] px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2 text-sm font-medium text-[#92929F]">
              <button type="button" onClick={() => scrollTo('home')} className="text-left py-2 hover:text-[#F4F4F5]">Home</button>
              <button type="button" onClick={() => scrollTo('features')} className="text-left py-2 hover:text-[#F4F4F5]">Features</button>
              <button type="button" onClick={() => scrollTo('how-it-works')} className="text-left py-2 hover:text-[#F4F4F5]">How It Works</button>
              <button type="button" onClick={() => scrollTo('about')} className="text-left py-2 hover:text-[#F4F4F5]">About</button>
            </div>
            <div className="pt-2 border-t border-[#292936] flex items-center gap-3">
              <button
                type="button"
                onClick={() => { setMobileMenuOpen(false); onOpenAuth('login'); }}
                className="flex-1 py-2.5 text-sm font-medium rounded-lg border border-[#292936] text-[#F4F4F5]"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => { setMobileMenuOpen(false); onOpenAuth('signup'); }}
                className="flex-1 py-2.5 text-sm font-semibold rounded-lg bg-[#A78BFA] text-[#0B0B10]"
              >
                Sign Up
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pt-20 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-medium tracking-wide text-[#A78BFA]">
                NEET UG Preparation & Academic Command Centre
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#F4F4F5] leading-[1.12] text-balance">
                Your preparation. Your progress. Your potential.
              </h1>
              <p className="text-base sm:text-lg text-[#92929F] leading-relaxed max-w-xl">
                Meet Brainlyst — your personal academic command centre. Organise your NEET preparation, track your performance, manage your syllabus and discover smarter ways to study.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#A78BFA] text-[#0B0B10] font-semibold text-sm hover:bg-[#9575f8] transition-colors whitespace-nowrap"
                >
                  Get Started Free
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollTo('features')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-[#292936] bg-[#111119] text-[#F4F4F5] font-medium text-sm hover:bg-[#181823] transition-colors whitespace-nowrap"
                >
                  Explore Features
                </button>
              </div>
              <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#92929F]">
                <span>Class 11 &amp; 12</span>
                <span aria-hidden="true">·</span>
                <span>Drop Year Aspirants</span>
                <span aria-hidden="true">·</span>
                <span>NMC Revised NEET UG Syllabus</span>
              </div>
            </div>

            {/* Product Preview Card */}
            <div className="lg:col-span-6">
              <div className="rounded-xl bg-[#111119] border border-[#292936] p-4 sm:p-5 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-[#292936] pb-3">
                  <div>
                    <div className="text-sm font-semibold text-[#F4F4F5]">Workspace Preview</div>
                    <div className="text-xs text-[#92929F]">Illustrative layout of your personal dashboard</div>
                  </div>
                  <span className="text-xs font-medium text-[#A78BFA]">NEET UG 720 Scale</span>
                </div>

                {/* Preview KPI row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-lg bg-[#181823] border border-[#292936] p-3">
                    <div className="text-[11px] text-[#92929F]">Latest Mock</div>
                    <div className="text-lg font-bold font-mono-num text-[#F4F4F5] mt-0.5">642 / 720</div>
                    <div className="text-[11px] text-[#34D399] mt-0.5">+18 vs previous</div>
                  </div>
                  <div className="rounded-lg bg-[#181823] border border-[#292936] p-3">
                    <div className="text-[11px] text-[#92929F]">No-Backlog Streak</div>
                    <div className="text-lg font-bold font-mono-num text-[#F4F4F5] mt-0.5">14 days</div>
                    <div className="text-[11px] text-[#A78BFA] mt-0.5">On schedule</div>
                  </div>
                  <div className="rounded-lg bg-[#181823] border border-[#292936] p-3 flex items-center justify-between">
                    <div>
                      <div className="text-[11px] text-[#92929F]">Time Left</div>
                      <div className="text-lg font-bold font-mono-num text-[#EC78B8] mt-0.5">145d</div>
                    </div>
                    <svg className="w-9 h-9 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
                      <circle cx="18" cy="18" r="14" fill="none" stroke="#292936" strokeWidth="3.5" />
                      <circle cx="18" cy="18" r="14" fill="none" stroke="#EC78B8" strokeWidth="3.5" strokeDasharray="62 100" strokeLinecap="round" />
                    </svg>
                  </div>
                </div>

                {/* Preview Trend SVG */}
                <div className="rounded-lg bg-[#181823] border border-[#292936] p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold tracking-wide text-[#F4F4F5]">SCORE TREND</span>
                    <span className="text-[11px] text-[#92929F]">Physics · Chemistry · Biology</span>
                  </div>
                  <svg viewBox="0 0 360 110" className="w-full h-24 overflow-visible" aria-hidden="true">
                    <line x1="0" y1="25" x2="360" y2="25" stroke="#292936" strokeDasharray="3 3" />
                    <line x1="0" y1="60" x2="360" y2="60" stroke="#292936" strokeDasharray="3 3" />
                    <line x1="0" y1="95" x2="360" y2="95" stroke="#292936" strokeDasharray="3 3" />
                    <defs>
                      <linearGradient id="previewGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.32" />
                        <stop offset="100%" stopColor="#A78BFA" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 10 85 L 80 72 L 150 64 L 220 48 L 290 36 L 350 22 L 350 105 L 10 105 Z"
                      fill="url(#previewGrad)"
                    />
                    <path
                      d="M 10 85 L 80 72 L 150 64 L 220 48 L 290 36 L 350 22"
                      fill="none"
                      stroke="#A78BFA"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <circle cx="80" cy="72" r="3.5" fill="#A78BFA" />
                    <circle cx="150" cy="64" r="3.5" fill="#A78BFA" />
                    <circle cx="220" cy="48" r="3.5" fill="#EC78B8" />
                    <circle cx="290" cy="36" r="3.5" fill="#A78BFA" />
                    <circle cx="350" cy="22" r="4" fill="#34D399" />
                  </svg>
                </div>

                {/* Preview Syllabus Bars */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  {[
                    { name: 'Physics', pct: 68, color: 'bg-[#A78BFA]' },
                    { name: 'Chemistry', pct: 74, color: 'bg-[#EC78B8]' },
                    { name: 'Botany', pct: 82, color: 'bg-[#34D399]' },
                    { name: 'Zoology', pct: 79, color: 'bg-[#A78BFA]' },
                  ].map((s) => (
                    <div key={s.name} className="space-y-1">
                      <div className="flex justify-between text-[#92929F]">
                        <span>{s.name}</span>
                        <span className="font-mono-num text-[#F4F4F5]">{s.pct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#20202B] overflow-hidden">
                        <div className={`h-full rounded-full ${s.color}`} style={{ width: `${s.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="border-t border-[#292936] bg-[#111119]/40 py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F4F4F5] text-balance">
                Everything your preparation needs. In one place.
              </h2>
              <p className="mt-3 text-[#92929F] text-base">
                Built specifically around the daily rhythm of NEET UG preparation — from NCERT chapter mastery to mock-test accuracy diagnostics.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="rounded-xl bg-[#111119] border border-[#292936] p-5 hover:border-[#A78BFA]/50 transition-colors flex flex-col justify-between"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-lg bg-[#181823] border border-[#292936] flex items-center justify-center mb-4">
                        <Icon className="w-5 h-5 text-[#A78BFA]" />
                      </div>
                      <h3 className="text-base font-semibold text-[#F4F4F5] mb-3">{feat.title}</h3>
                      <ul className="space-y-2 text-sm text-[#92929F]">
                        {feat.points.map((pt) => (
                          <li key={pt} className="flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399] shrink-0 mt-1" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-t border-[#292936] py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F4F4F5]">
                How Brainlyst works
              </h2>
              <p className="mt-3 text-[#92929F] text-base">
                Start with a clean slate and turn every study hour, practice session, and test into structured insight.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {STEPS.map((st) => (
                <div key={st.num} className="rounded-xl bg-[#111119] border border-[#292936] p-6">
                  <div className="text-sm font-mono-num font-semibold text-[#EC78B8] mb-3">
                    STEP {st.num}
                  </div>
                  <h3 className="text-base font-semibold text-[#F4F4F5] mb-2">{st.title}</h3>
                  <p className="text-sm text-[#92929F] leading-relaxed">{st.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* About & Final CTA */}
        <section id="about" className="border-t border-[#292936] bg-[#111119]/50 py-20">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-6">
            <p className="text-xs font-medium tracking-wide text-[#A78BFA]">About Brainlyst</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F4F4F5] text-balance">
              Your next chapter starts here.
            </h2>
            <p className="text-base sm:text-lg text-[#92929F] max-w-2xl mx-auto leading-relaxed">
              Take control of your preparation with Brainlyst. Designed for Class 11 students, Class 12 candidates, and drop-year NEET UG aspirants who want clarity over guesswork.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-[#A78BFA] text-[#0B0B10] font-semibold text-sm hover:bg-[#9575f8] transition-colors"
              >
                Start Your Journey
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#292936] bg-[#0B0B10] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <BrandLogo size="sm" showTagline />
          <div className="flex flex-wrap items-center gap-6 text-sm text-[#92929F]">
            <button type="button" onClick={() => scrollTo('about')} className="hover:text-[#F4F4F5] transition-colors">
              About
            </button>
            <button type="button" onClick={() => setLegalModal('contact')} className="hover:text-[#F4F4F5] transition-colors">
              Contact
            </button>
            <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-[#F4F4F5] transition-colors">
              Privacy Policy
            </button>
            <button type="button" onClick={() => setLegalModal('terms')} className="hover:text-[#F4F4F5] transition-colors">
              Terms and Conditions
            </button>
          </div>
          <div className="text-xs text-[#92929F]">
            © {new Date().getFullYear()} Brainlyst. All rights reserved.
          </div>
        </div>
      </footer>

      <Modal
        open={legalModal !== null}
        onClose={() => setLegalModal(null)}
        title={
          legalModal === 'contact'
            ? 'Contact Brainlyst'
            : legalModal === 'privacy'
              ? 'Privacy Policy'
              : 'Terms and Conditions'
        }
      >
        {legalModal === 'contact' && (
          <div className="space-y-3 text-sm text-[#92929F] leading-relaxed">
            <p>
              Brainlyst is an academic productivity and NEET UG preparation workspace.
            </p>
            <p>
              For account assistance, data export, or deletion requests, please sign in to your workspace and visit Account Settings.
            </p>
          </div>
        )}
        {legalModal === 'privacy' && (
          <div className="space-y-3 text-sm text-[#92929F] leading-relaxed">
            <p>
              Your study sessions, mock-test records, syllabus progress, tasks, and backlog items are stored in isolated per-user collections tied strictly to your authenticated account.
            </p>
            <p>
              When you request AI Insights or use the AI Tutor, only the preparation context required to answer your request is sent securely to the server-side AI service. You may delete your account data at any time from Settings.
            </p>
          </div>
        )}
        {legalModal === 'terms' && (
          <div className="space-y-3 text-sm text-[#92929F] leading-relaxed">
            <p>
              Brainlyst provides preparation tracking, analytics, and AI study assistance. AI-generated explanations and practice questions are study aids and should not be treated as official NTA/NMC answer keys or examination notifications.
            </p>
            <p>
              Always verify official NEET UG syllabus updates and exam dates through official National Testing Agency (NTA) and National Medical Commission (NMC) announcements.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
};

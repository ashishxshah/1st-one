/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { BrainlystProvider, useBrainlyst } from './context/BrainlystContext';
import { AppRoute, SubjectName } from './types/brainlyst';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { BrandLogo } from './components/ui/BrandLogo';
import { LandingPage } from './components/landing/LandingPage';
import { AuthPage } from './components/auth/AuthPage';
import { OnboardingPage } from './components/onboarding/OnboardingPage';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './components/dashboard/DashboardPage';
import { MockTestsPage } from './components/modules/MockTestsPage';
import { StudyHoursPage } from './components/modules/StudyHoursPage';
import { TodoPage } from './components/modules/TodoPage';
import { BacklogPage } from './components/modules/BacklogPage';
import { SyllabusPage } from './components/modules/SyllabusPage';
import { PracticeLogPage } from './components/modules/PracticeLogPage';
import { AiInsightsPage } from './components/modules/AiInsightsPage';
import { SettingsPage } from './components/modules/SettingsPage';

const BrainlystRouter: React.FC = () => {
  const { authReady, firebaseUser, needsEmailVerification, isSandbox, profile, loadingData } =
    useBrainlyst();

  const [publicView, setPublicView] = useState<'landing' | 'auth'>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [activeRoute, setActiveRoute] = useState<AppRoute>('dashboard');
  const [syllabusSubjectFilter, setSyllabusSubjectFilter] = useState<SubjectName | undefined>(
    undefined
  );
  const [settingsTab, setSettingsTab] = useState<string | undefined>(undefined);

  const handleNavigate = (
    route: AppRoute,
    options?: { subjectFilter?: SubjectName; settingsTab?: string }
  ) => {
    setSyllabusSubjectFilter(route === 'syllabus' ? options?.subjectFilter : undefined);
    setSettingsTab(route === 'settings' ? options?.settingsTab : undefined);
    setActiveRoute(route);
  };

  if (!authReady || (firebaseUser && !needsEmailVerification && loadingData && !profile)) {
    return (
      <div className="min-h-screen bg-[#0B0B10] text-[#F4F4F5] flex flex-col items-center justify-center gap-4 p-6">
        <BrandLogo size="md" />
        <div className="w-48 h-1.5 rounded-full bg-[#181823] overflow-hidden">
          <div className="h-full w-1/2 bg-[#A78BFA] rounded-full animate-pulse" />
        </div>
        <p className="text-xs text-[#92929F]">Loading your academic command centre...</p>
      </div>
    );
  }

  // Email verification gate
  if (needsEmailVerification) {
    return (
      <AuthPage
        initialMode="signup"
        onBackToLanding={() => {
          setPublicView('landing');
        }}
      />
    );
  }

  // Public unauthenticated view
  if (!firebaseUser && !isSandbox) {
    if (publicView === 'auth') {
      return (
        <AuthPage
          initialMode={authMode}
          onBackToLanding={() => setPublicView('landing')}
        />
      );
    }
    return (
      <LandingPage
        onOpenAuth={(mode) => {
          setAuthMode(mode);
          setPublicView('auth');
        }}
      />
    );
  }

  // Multi-step Student Onboarding gate
  if (profile && !profile.onboardingCompleted) {
    return <OnboardingPage />;
  }

  // Authenticated Workspace
  const renderModule = () => {
    switch (activeRoute) {
      case 'dashboard':
        return <DashboardPage onNavigate={handleNavigate} />;
      case 'mock-tests':
      case 'test-analysis':
      case 'compare-performance':
        return <MockTestsPage mode={activeRoute} onNavigate={handleNavigate} />;
      case 'study-hours':
        return <StudyHoursPage />;
      case 'todo':
        return <TodoPage />;
      case 'backlog':
        return <BacklogPage />;
      case 'syllabus':
        return <SyllabusPage initialSubjectFilter={syllabusSubjectFilter} />;
      case 'practice-log':
        return <PracticeLogPage />;
      case 'ai-insights':
        return <AiInsightsPage onNavigate={handleNavigate} />;
      case 'settings':
        return <SettingsPage initialTab={settingsTab} />;
      default:
        return <DashboardPage onNavigate={handleNavigate} />;
    }
  };

  return (
    <AppShell activeRoute={activeRoute} onNavigate={handleNavigate}>
      {renderModule()}
    </AppShell>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <BrainlystProvider>
        <BrainlystRouter />
      </BrainlystProvider>
    </ErrorBoundary>
  );
}

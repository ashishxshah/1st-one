import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart2,
  BookOpen,
  BrainCircuit,
  CheckSquare,
  ClipboardCheck,
  Clock,
  GitCompare,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Target,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { useBrainlyst } from '../../context/BrainlystContext';
import { AppRoute } from '../../types/brainlyst';
import { BrandLogo } from '../ui/BrandLogo';

interface AppShellProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute, options?: { settingsTab?: string }) => void;
  children: React.ReactNode;
}

interface NavGroup {
  label: string;
  items: Array<{ id: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'OVERVIEW',
    items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'MOCK TESTS',
    items: [
      { id: 'mock-tests', label: 'NEET Mock Tests', icon: ClipboardCheck },
      { id: 'test-analysis', label: 'Test Analysis', icon: TrendingUp },
      { id: 'compare-performance', label: 'Compare Performance', icon: GitCompare },
    ],
  },
  {
    label: 'STUDY',
    items: [
      { id: 'study-hours', label: 'Study Hours', icon: Clock },
      { id: 'todo', label: 'To-Do', icon: CheckSquare },
      { id: 'backlog', label: 'Backlog', icon: Layers },
      { id: 'syllabus', label: 'Syllabus', icon: BookOpen },
      { id: 'practice-log', label: 'Practice Log', icon: BarChart2 },
    ],
  },
  {
    label: 'INTELLIGENCE',
    items: [{ id: 'ai-insights', label: 'AI Insights', icon: BrainCircuit }],
  },
];

export const AppShell: React.FC<AppShellProps> = ({ activeRoute, onNavigate, children }) => {
  const { profile, logout, isSandbox } = useBrainlyst();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fullName = profile?.fullName || 'Student';
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const handleNav = (route: AppRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  const sidebarContent = (
    <div className="h-full flex flex-col bg-[#111119] border-r border-[#292936] select-none">
      {/* Brand */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#292936]">
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="text-left focus:outline-none"
          aria-label="Brainlyst Dashboard"
        >
          <BrandLogo size="sm" />
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation drawer"
          className="lg:hidden p-1.5 rounded-lg text-[#92929F] hover:text-[#F4F4F5] hover:bg-[#20202B]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-[#92929F]/80">
              {group.label}
            </div>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#A78BFA]/15 text-[#A78BFA]'
                        : 'text-[#92929F] hover:text-[#F4F4F5] hover:bg-[#181823]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#A78BFA]' : ''}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Profile Section */}
      <div ref={menuRef} className="relative p-3 border-t border-[#292936]">
        {profileMenuOpen && (
          <div className="absolute bottom-full left-3 right-3 mb-2 rounded-xl bg-[#181823] border border-[#292936] shadow-2xl py-1.5 z-50">
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen(false);
                setMobileOpen(false);
                onNavigate('settings', { settingsTab: 'profile' });
              }}
              className="w-full px-3.5 py-2 text-left text-sm text-[#F4F4F5] hover:bg-[#20202B] flex items-center gap-2.5"
            >
              <User className="w-4 h-4 text-[#92929F]" />
              My Profile
            </button>
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen(false);
                setMobileOpen(false);
                onNavigate('settings', { settingsTab: 'goals' });
              }}
              className="w-full px-3.5 py-2 text-left text-sm text-[#F4F4F5] hover:bg-[#20202B] flex items-center gap-2.5"
            >
              <Target className="w-4 h-4 text-[#92929F]" />
              Academic Goals
            </button>
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen(false);
                setMobileOpen(false);
                onNavigate('settings', { settingsTab: 'preferences' });
              }}
              className="w-full px-3.5 py-2 text-left text-sm text-[#F4F4F5] hover:bg-[#20202B] flex items-center gap-2.5"
            >
              <Settings className="w-4 h-4 text-[#92929F]" />
              Account Settings
            </button>
            <div className="my-1 border-t border-[#292936]" />
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen(false);
                logout();
              }}
              className="w-full px-3.5 py-2 text-left text-sm text-[#F87171] hover:bg-[#20202B] flex items-center gap-2.5"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setProfileMenuOpen((v) => !v)}
          aria-expanded={profileMenuOpen}
          aria-label="Open profile and account menu"
          className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-[#181823] transition-colors text-left"
        >
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold text-[#0B0B10] shrink-0"
            style={{ backgroundColor: profile?.avatarColor || '#A78BFA' }}
          >
            {initials || 'ST'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium text-[#F4F4F5] truncate">{fullName}</div>
            <div className="text-xs text-[#92929F] truncate">
              {profile?.academicLevel === 'Other'
                ? profile.otherAcademicLevel || 'Student'
                : profile?.academicLevel || 'NEET UG'}
            </div>
          </div>
          <Settings className="w-4 h-4 text-[#92929F] shrink-0" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0B0B10] text-[#F4F4F5] flex">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation drawer"
        >
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Header */}
        <div className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-[#0B0B10]/95 backdrop-blur-md border-b border-[#292936] flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="p-2 -ml-2 rounded-lg text-[#92929F] hover:text-[#F4F4F5] hover:bg-[#181823]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <BrandLogo size="sm" />
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            aria-label="Account settings"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-[#0B0B10]"
            style={{ backgroundColor: profile?.avatarColor || '#A78BFA' }}
          >
            {initials || 'ST'}
          </button>
        </div>

        {isSandbox && (
          <div className="bg-[#A78BFA]/10 border-b border-[#A78BFA]/25 px-4 py-1.5 text-xs text-[#A78BFA] flex items-center justify-between gap-2">
            <span>Preview sandbox active — changes are stored locally in this session.</span>
            <button
              type="button"
              onClick={logout}
              className="underline hover:text-[#F4F4F5] whitespace-nowrap"
            >
              Exit Preview
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

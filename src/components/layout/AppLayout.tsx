import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Briefcase,
  ChevronDown,
  FileText,
  Home,
  LogOut,
  Menu,
  MessageSquare,
  Search,
  Settings,
  User,
  X,
  CheckCircle2,
  AlertCircle,
  Info,
  FolderKanban,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BrandLogo } from '../ui/BrandLogo';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: Home },
  { to: '/resume', label: 'Analyze Resume', icon: FileText },
  { to: '/skills', label: 'Skill Gap', icon: BarChart3 },
  { to: '/jobs', label: 'AI Job Finder', icon: Briefcase },
  { to: '/applications', label: 'My Applications', icon: FolderKanban },
  { to: '/assistant', label: 'AI Career Assistant', icon: MessageSquare },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const AppLayout: React.FC = () => {
  const { user, profile, applications, latestAnalysis, globalSearch, setGlobalSearch, logout, toasts, dismissToast } =
    useApp();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const displayName = profile?.fullName || user?.name || 'Member';
  const avatarSrc =
    user?.photoURL || '/src/assets/images/demo_user_avatar_1798180744591.jpg';

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (globalSearch.trim()) {
      navigate('/jobs');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  // Real derived notifications from user data
  const notifications: Array<{ id: string; title: string; subtitle: string }> = [];
  if (user?.isDemo) {
    notifications.push({
      id: 'demo',
      title: 'Demo Mode active',
      subtitle: 'Viewing sample workspace data. Sign in with Google for private cloud sync.',
    });
  }
  const upcomingInterviews = applications.filter((a) => a.status === 'Interview' && a.interviewDate);
  upcomingInterviews.slice(0, 2).forEach((app) => {
    notifications.push({
      id: app.id,
      title: `Interview: ${app.jobTitle}`,
      subtitle: `${app.company} · Scheduled ${app.interviewDate}`,
    });
  });
  if (latestAnalysis) {
    notifications.push({
      id: `ana_${latestAnalysis.id}`,
      title: `Resume match: ${latestAnalysis.matchScore}%`,
      subtitle: `Evaluated for ${latestAnalysis.targetRole}`,
    });
  }

  return (
    <div className="min-h-screen flex bg-[#F4F5F7] dark:bg-[#0B0C10] text-neutral-900 dark:text-neutral-100">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Near-Black Fixed Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[240px] shrink-0 bg-[#0B0B0E] text-white flex flex-col transition-transform duration-200 ease-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
        aria-label="Primary Sidebar Navigation"
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-5 h-20 shrink-0">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-lg"
          >
            <BrandLogo className="w-8 h-8 text-white shrink-0" />
            <div className="leading-tight">
              <div className="font-display font-bold text-[15px] text-white tracking-tight whitespace-nowrap">
                AI Career Platform
              </div>
              <div className="text-[11px] font-medium text-neutral-400 tracking-wide whitespace-nowrap">
                All Tech Roles
              </div>
            </div>
          </button>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#232329] text-white shadow-sm'
                    : 'text-neutral-400 hover:text-white hover:bg-white/5'
                }`
              }
            >
              <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.85} />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Logout at bottom */}
        <div className="p-3 border-t border-white/10 shrink-0">
          {user?.isDemo && (
            <div className="mb-2 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/25 text-[11.5px] text-amber-200 leading-snug">
              Demo Mode · Sample data stored locally
            </div>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <LogOut className="w-[18px] h-[18px] shrink-0" strokeWidth={1.85} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#111318]/95 backdrop-blur border-b border-neutral-200/80 dark:border-neutral-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-xl text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <form onSubmit={handleSearchSubmit} className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search tech roles, languages, skills, or companies..."
                aria-label="Search tech roles, languages, skills, or companies"
                className="w-full pl-10 pr-4 py-2 rounded-full bg-[#F2F3F5] dark:bg-neutral-800/80 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-500 dark:placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900/15 dark:focus:ring-white/20 transition"
              />
            </form>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative p-2 rounded-full text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              >
                <Bell className="w-5 h-5" strokeWidth={1.85} />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-[#111318]" />
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#171921] border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-lg p-3 z-20">
                    <div className="px-2 py-1.5 text-sm font-semibold text-neutral-900 dark:text-white border-b border-neutral-100 dark:border-neutral-800">
                      Notifications
                    </div>
                    {notifications.length === 0 ? (
                      <p className="px-2 py-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
                        You are all caught up. Updates appear here when you analyze resumes or add interview dates.
                      </p>
                    ) : (
                      <ul className="divide-y divide-neutral-100 dark:divide-neutral-800 max-h-72 overflow-y-auto">
                        {notifications.map((n) => (
                          <li key={n.id} className="px-2 py-2.5">
                            <p className="text-xs font-semibold text-neutral-900 dark:text-white">{n.title}</p>
                            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">{n.subtitle}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 py-1 pl-1 pr-2 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                aria-label="Account menu"
              >
                <img
                  src={avatarSrc}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover border border-neutral-200 dark:border-neutral-700 bg-neutral-100"
                />
                <span className="hidden sm:inline text-sm font-medium text-neutral-800 dark:text-neutral-100 max-w-[140px] truncate">
                  {displayName}
                </span>
                <ChevronDown className="w-4 h-4 text-neutral-500 hidden sm:inline" />
              </button>

              {profileOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setProfileOpen(false)} />
                  <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#171921] border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-lg p-1.5 z-20">
                    <div className="px-3 py-2 border-b border-neutral-100 dark:border-neutral-800 mb-1">
                      <p className="text-sm font-semibold text-neutral-900 dark:text-white truncate">{displayName}</p>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                        {user?.isDemo ? 'Demo Mode (local only)' : user?.email}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/profile');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    >
                      <User className="w-4 h-4" /> Profile
                    </button>
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/settings');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    >
                      <Settings className="w-4 h-4" /> Settings
                    </button>
                    <div className="my-1 border-t border-neutral-100 dark:border-neutral-800" />
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <LogOut className="w-4 h-4" /> Logout
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Toast Stack */}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((t) => {
          const Icon = t.type === 'success' ? CheckCircle2 : t.type === 'error' ? AlertCircle : Info;
          const colors =
            t.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/90 dark:border-emerald-800 dark:text-emerald-100'
              : t.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-900 dark:bg-red-950/90 dark:border-red-800 dark:text-red-100'
                : 'bg-white border-neutral-200 text-neutral-900 dark:bg-[#171921] dark:border-neutral-700 dark:text-neutral-100';
          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-xl border shadow-md text-sm ${colors}`}
            >
              <Icon className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="flex-1 leading-snug">{t.text}</span>
              <button
                onClick={() => dismissToast(t.id)}
                className="opacity-60 hover:opacity-100"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, LogOut, Monitor, Moon, Sun, Trash2 } from 'lucide-react';
import { deleteUser } from 'firebase/auth';
import { auth } from '../firebase/config';
import { useApp } from '../context/AppContext';
import * as store from '../services/storageService';
import type { ThemeMode } from '../types';

export const SettingsPage: React.FC = () => {
  const { user, settings, resumes, updateSettingsState, removeResumeRecord, logout, toast } = useApp();
  const navigate = useNavigate();

  const [confirmAction, setConfirmAction] = useState<'resumes' | 'chats' | 'account' | null>(null);
  const [busy, setBusy] = useState(false);

  const handleToggle = async (
    key: 'emailNotifications' | 'applicationReminders' | 'learningReminders' | 'jobRecommendations' | 'shareContextWithAI'
  ) => {
    await updateSettingsState({ [key]: !settings[key] });
    toast('Preference saved.', 'success');
  };

  const handleTheme = async (theme: ThemeMode) => {
    await updateSettingsState({ theme });
  };

  const executeConfirm = async () => {
    if (!user || !confirmAction) return;
    setBusy(true);
    try {
      if (confirmAction === 'resumes') {
        for (const r of resumes) {
          await removeResumeRecord(r.id);
        }
        toast('All uploaded resumes deleted.', 'success');
      } else if (confirmAction === 'chats') {
        const sessions = await store.loadChatSessions(user);
        for (const s of sessions) {
          await store.deleteChatSession(user, s.id);
        }
        toast('Chat history cleared.', 'success');
      } else if (confirmAction === 'account') {
        if (user.isDemo) {
          await store.clearAllDemoData(user.id);
          await logout();
          navigate('/login');
        } else if (auth.currentUser) {
          await deleteUser(auth.currentUser);
          await logout();
          navigate('/login');
        }
        toast('Account removed.', 'info');
      }
    } catch (err) {
      toast(
        err instanceof Error
          ? err.message
          : 'Could not complete action. Recent sign-in may be required to delete an account.',
        'error'
      );
    } finally {
      setBusy(false);
      setConfirmAction(null);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-neutral-950 dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
          Manage your account, appearance, notifications, and privacy preferences.
        </p>
      </div>

      {/* Account */}
      <section className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">Account</h2>

        <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-neutral-100 dark:border-neutral-800">
          <div>
            <p className="text-sm font-semibold text-neutral-900 dark:text-white">{user?.name}</p>
            <p className="text-xs text-neutral-500">{user?.isDemo ? 'Demo Mode (local storage only)' : user?.email}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
            {user?.provider === 'google' ? 'Connected with Google' : user?.isDemo ? 'Demo Session' : 'Email Account'}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-neutral-500">
            Apple Sign-In is optional and can be enabled in Firebase Console Authentication settings.
          </p>
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </section>

      {/* Appearance */}
      <section className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">Appearance</h2>
        <div className="grid grid-cols-3 gap-3">
          {([
            { id: 'light', label: 'Light Mode', icon: Sun },
            { id: 'dark', label: 'Dark Mode', icon: Moon },
            { id: 'system', label: 'System Default', icon: Monitor },
          ] as const).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => handleTheme(id)}
              className={`p-3.5 rounded-xl border text-center flex flex-col items-center gap-2 transition-colors ${
                settings.theme === id
                  ? 'border-neutral-900 dark:border-white bg-neutral-950 dark:bg-white text-white dark:text-neutral-950'
                  : 'border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-xs font-semibold">{label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Preferences */}
      <section className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">Notifications &amp; AI Preferences</h2>

        <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
          {([
            { key: 'jobRecommendations', title: 'Job Recommendations', desc: 'Highlight templates aligned with your skills.' },
            { key: 'emailNotifications', title: 'Email Notifications', desc: 'Preference stored for future digest integrations.' },
            { key: 'applicationReminders', title: 'Application Reminders', desc: 'Show interview dates inside the top bell menu.' },
            { key: 'learningReminders', title: 'Learning Reminders', desc: 'Keep active roadmap skills featured on Dashboard.' },
            { key: 'shareContextWithAI', title: 'Default AI Context Sharing', desc: 'Authorize sharing resume/profile context with AI Career Assistant by default.' },
          ] as const).map(({ key, title, desc }) => (
            <div key={key} className="py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-neutral-900 dark:text-white">{title}</p>
                <p className="text-xs text-neutral-500">{desc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings[key]}
                onClick={() => handleToggle(key)}
                className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                  settings[key] ? 'bg-[#0B0B0E] dark:bg-emerald-500' : 'bg-neutral-300 dark:bg-neutral-700'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                    settings[key] ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Privacy & Security */}
      <section className="bg-white dark:bg-[#14161C] border border-red-200/70 dark:border-red-900/50 rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">Privacy &amp; Data Management</h2>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-neutral-900 dark:text-white">Delete Uploaded Resumes</p>
              <p className="text-xs text-neutral-500">Removes {resumes.length} saved resume record(s).</p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmAction('resumes')}
              disabled={resumes.length === 0}
              className="px-4 py-2 rounded-full border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-40"
            >
              Delete Resumes
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-neutral-100 dark:border-neutral-800">
            <div>
              <p className="text-sm font-medium text-neutral-900 dark:text-white">Clear Chat History</p>
              <p className="text-xs text-neutral-500">Deletes all saved AI Career Assistant conversations.</p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmAction('chats')}
              className="px-4 py-2 rounded-full border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
            >
              Clear Chats
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-neutral-100 dark:border-neutral-800">
            <div>
              <p className="text-sm font-medium text-red-600 dark:text-red-400">Delete Account</p>
              <p className="text-xs text-neutral-500">Permanently removes your account access or clears local Demo Mode data.</p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmAction('account')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete Account
            </button>
          </div>
        </div>
      </section>

      {/* Confirmation Modal */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#14161C] border border-neutral-200 dark:border-neutral-800 rounded-2xl max-w-sm w-full p-6 space-y-4">
            <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/50 text-red-600 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                Confirm destructive action
              </h3>
              <p className="mt-1 text-xs text-neutral-500 leading-relaxed">
                {confirmAction === 'resumes'
                  ? 'This will permanently delete all saved resume records from your workspace.'
                  : confirmAction === 'chats'
                    ? 'This will permanently delete all saved AI Career Assistant conversations.'
                    : 'This will remove your account and sign you out immediately. This cannot be undone.'}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-full text-xs font-semibold text-neutral-600 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={executeConfirm}
                className="px-4 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                {busy ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

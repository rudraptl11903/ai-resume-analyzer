import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider, testConnection } from '../firebase/config';
import {
  createDemoAnalysis,
  createDemoApplications,
  createDemoProfile,
  createDemoResume,
  createDemoRoadmap,
} from '../data/demoData';
import * as store from '../services/storageService';
import type {
  AppUser,
  JobApplication,
  ResumeAnalysis,
  SavedJob,
  SkillRoadmap,
  StoredResume,
  ThemeMode,
  UserProfile,
  UserSettings,
} from '../types';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface AppContextValue {
  user: AppUser | null;
  authReady: boolean;
  dataLoading: boolean;
  profile: UserProfile | null;
  settings: UserSettings;
  resumes: StoredResume[];
  analyses: ResumeAnalysis[];
  roadmaps: SkillRoadmap[];
  savedJobs: SavedJob[];
  applications: JobApplication[];
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  toast: (text: string, type?: ToastMessage['type']) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  signInGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  enterDemoMode: () => Promise<void>;
  logout: () => Promise<void>;
  refreshWorkspace: () => Promise<void>;
  updateUserProfileState: (next: UserProfile) => Promise<void>;
  updateSettingsState: (next: Partial<UserSettings>) => Promise<void>;
  addResumeRecord: (payload: Omit<StoredResume, 'id' | 'userId' | 'uploadedAt'>) => Promise<StoredResume>;
  removeResumeRecord: (id: string) => Promise<void>;
  addAnalysisRecord: (payload: Omit<ResumeAnalysis, 'id' | 'userId' | 'createdAt'>) => Promise<ResumeAnalysis>;
  removeAnalysisRecord: (id: string) => Promise<void>;
  addRoadmapRecord: (payload: Omit<SkillRoadmap, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<SkillRoadmap>;
  patchRoadmapProgress: (
    roadmapId: string,
    readinessScore: number,
    skillStatuses: SkillRoadmap['skillStatuses']
  ) => Promise<void>;
  toggleSaveJob: (job: Omit<SavedJob, 'id' | 'userId' | 'savedAt'>) => Promise<void>;
  addApplicationRecord: (
    app: Omit<JobApplication, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
  ) => Promise<JobApplication>;
  patchApplicationRecord: (
    appId: string,
    patch: Partial<Omit<JobApplication, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
  ) => Promise<void>;
  removeApplicationRecord: (appId: string) => Promise<void>;
  loadSampleDataIntoWorkspace: () => Promise<void>;
  latestAnalysis: ResumeAnalysis | null;
  latestRoadmap: SkillRoadmap | null;
  latestResume: StoredResume | null;
}

const DEMO_SESSION_KEY = 'acp_active_demo_session';

const AppContext = createContext<AppContextValue | undefined>(undefined);

function applyThemeClass(theme: ThemeMode) {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else if (theme === 'light') {
    root.classList.remove('dark');
  } else {
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    root.classList.toggle('dark', Boolean(prefersDark));
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<UserSettings>(store.defaultSettings('anon'));
  const [resumes, setResumes] = useState<StoredResume[]>([]);
  const [analyses, setAnalyses] = useState<ResumeAnalysis[]>([]);
  const [roadmaps, setRoadmaps] = useState<SkillRoadmap[]>([]);
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [globalSearch, setGlobalSearch] = useState('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = useCallback((text: string, type: ToastMessage['type'] = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Apply theme whenever settings.theme changes
  useEffect(() => {
    applyThemeClass(settings.theme);
  }, [settings.theme]);

  // Boot Firestore connectivity check
  useEffect(() => {
    testConnection().catch(() => {});
  }, []);

  const hydrateWorkspace = useCallback(
    async (activeUser: AppUser) => {
      setDataLoading(true);
      try {
        if (!activeUser.isDemo) {
          await store.ensureUserDocument(activeUser);
        }
        const [prof, sett, resList, anaList, mapList, savedList, appList] = await Promise.all([
          store.loadProfile(activeUser),
          store.loadSettings(activeUser),
          store.loadResumes(activeUser),
          store.loadAnalyses(activeUser),
          store.loadRoadmaps(activeUser),
          store.loadSavedJobs(activeUser),
          store.loadApplications(activeUser),
        ]);
        setProfile(prof);
        setSettings(sett);
        setResumes(resList);
        setAnalyses(anaList);
        setRoadmaps(mapList);
        setSavedJobs(savedList);
        setApplications(appList);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load your workspace data.';
        toast(message.includes('Missing or insufficient permissions') ? 'Permission check failed while loading workspace.' : message, 'error');
      } finally {
        setDataLoading(false);
      }
    },
    [toast]
  );

  // Listen to Firebase Auth state OR restored Demo Mode session
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        localStorage.removeItem(DEMO_SESSION_KEY);
        const mapped: AppUser = {
          id: fbUser.uid,
          name: fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
          email: fbUser.email || '',
          photoURL: fbUser.photoURL || undefined,
          emailVerified: fbUser.emailVerified,
          provider: fbUser.providerData[0]?.providerId === 'google.com' ? 'google' : 'password',
          isDemo: false,
        };
        setUser(mapped);
        setAuthReady(true);
        await hydrateWorkspace(mapped);
      } else {
        const hasDemo = localStorage.getItem(DEMO_SESSION_KEY) === 'true';
        if (hasDemo) {
          const demoUser: AppUser = {
            id: 'demo_user',
            name: 'Demo Candidate',
            email: 'demo@local-preview.invalid',
            photoURL: '/src/assets/images/demo_user_avatar_1798180744591.jpg',
            emailVerified: true,
            provider: 'demo',
            isDemo: true,
          };
          setUser(demoUser);
          setAuthReady(true);
          await hydrateWorkspace(demoUser);
        } else {
          setUser(null);
          setProfile(null);
          setResumes([]);
          setAnalyses([]);
          setRoadmaps([]);
          setSavedJobs([]);
          setApplications([]);
          setSettings(store.defaultSettings('anon'));
          setAuthReady(true);
        }
      }
    });
    return unsub;
  }, [hydrateWorkspace]);

  const signInGoogle = useCallback(async () => {
    localStorage.removeItem(DEMO_SESSION_KEY);
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signInEmail = useCallback(async (email: string, password: string) => {
    localStorage.removeItem(DEMO_SESSION_KEY);
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signUpEmail = useCallback(async (name: string, email: string, password: string) => {
    localStorage.removeItem(DEMO_SESSION_KEY);
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // verification email may be throttled
    }
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const enterDemoMode = useCallback(async () => {
    const demoUser: AppUser = {
      id: 'demo_user',
      name: 'Demo Candidate',
      email: 'demo@local-preview.invalid',
      photoURL: '/src/assets/images/demo_user_avatar_1798180744591.jpg',
      emailVerified: true,
      provider: 'demo',
      isDemo: true,
    };
    localStorage.setItem(DEMO_SESSION_KEY, 'true');
    // Seed realistic clearly labeled sample data if empty
    const existing = await store.loadAnalyses(demoUser);
    if (existing.length === 0) {
      store.seedDemoLocalStorage(
        demoUser.id,
        createDemoProfile(demoUser.id),
        createDemoResume(demoUser.id),
        createDemoAnalysis(demoUser.id),
        createDemoRoadmap(demoUser.id),
        createDemoApplications(demoUser.id)
      );
    }
    setUser(demoUser);
    setAuthReady(true);
    await hydrateWorkspace(demoUser);
    toast('Entered Demo Mode with clearly labeled sample data.', 'info');
  }, [hydrateWorkspace, toast]);

  const logout = useCallback(async () => {
    localStorage.removeItem(DEMO_SESSION_KEY);
    if (auth.currentUser) {
      await signOut(auth);
    }
    setUser(null);
    setProfile(null);
    setResumes([]);
    setAnalyses([]);
    setRoadmaps([]);
    setSavedJobs([]);
    setApplications([]);
  }, []);

  const refreshWorkspace = useCallback(async () => {
    if (user) await hydrateWorkspace(user);
  }, [user, hydrateWorkspace]);

  const updateUserProfileState = useCallback(
    async (next: UserProfile) => {
      if (!user) return;
      await store.saveProfile(user, next);
      setProfile({ ...next, updatedAt: new Date().toISOString() });
      toast('Profile saved.', 'success');
    },
    [user, toast]
  );

  const updateSettingsState = useCallback(
    async (patch: Partial<UserSettings>) => {
      if (!user) {
        setSettings((prev) => ({ ...prev, ...patch }));
        return;
      }
      const next: UserSettings = { ...settings, ...patch, userId: user.id };
      setSettings(next);
      await store.saveSettings(user, next);
    },
    [user, settings]
  );

  const addResumeRecord = useCallback(
    async (payload: Omit<StoredResume, 'id' | 'userId' | 'uploadedAt'>) => {
      if (!user) throw new Error('Not authenticated');
      const created = await store.saveResume(user, payload);
      setResumes((prev) => [created, ...prev]);
      return created;
    },
    [user]
  );

  const removeResumeRecord = useCallback(
    async (id: string) => {
      if (!user) return;
      await store.deleteResume(user, id);
      setResumes((prev) => prev.filter((r) => r.id !== id));
      toast('Resume deleted.', 'info');
    },
    [user, toast]
  );

  const addAnalysisRecord = useCallback(
    async (payload: Omit<ResumeAnalysis, 'id' | 'userId' | 'createdAt'>) => {
      if (!user) throw new Error('Not authenticated');
      const created = await store.saveAnalysis(user, payload);
      setAnalyses((prev) => [created, ...prev]);
      return created;
    },
    [user]
  );

  const removeAnalysisRecord = useCallback(
    async (id: string) => {
      if (!user) return;
      await store.deleteAnalysis(user, id);
      setAnalyses((prev) => prev.filter((a) => a.id !== id));
      toast('Analysis removed.', 'info');
    },
    [user, toast]
  );

  const addRoadmapRecord = useCallback(
    async (payload: Omit<SkillRoadmap, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      if (!user) throw new Error('Not authenticated');
      const created = await store.saveRoadmap(user, payload);
      setRoadmaps((prev) => [created, ...prev]);
      return created;
    },
    [user]
  );

  const patchRoadmapProgress = useCallback(
    async (roadmapId: string, readinessScore: number, skillStatuses: SkillRoadmap['skillStatuses']) => {
      if (!user) return;
      await store.updateRoadmapProgress(user, roadmapId, readinessScore, skillStatuses);
      setRoadmaps((prev) =>
        prev.map((r) =>
          r.id === roadmapId
            ? { ...r, readinessScore, skillStatuses, updatedAt: new Date().toISOString() }
            : r
        )
      );
    },
    [user]
  );

  const toggleSaveJob = useCallback(
    async (job: Omit<SavedJob, 'id' | 'userId' | 'savedAt'>) => {
      if (!user) return;
      const existing = savedJobs.find(
        (s) => s.jobTitle === job.jobTitle && s.company === job.company
      );
      if (existing) {
        await store.removeSavedJob(user, existing.id);
        setSavedJobs((prev) => prev.filter((s) => s.id !== existing.id));
        toast('Removed from saved jobs.', 'info');
      } else {
        const created = await store.saveJob(user, job);
        setSavedJobs((prev) => [created, ...prev]);
        toast('Job saved to your list.', 'success');
      }
    },
    [user, savedJobs, toast]
  );

  const addApplicationRecord = useCallback(
    async (app: Omit<JobApplication, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      if (!user) throw new Error('Not authenticated');
      const created = await store.createApplication(user, app);
      setApplications((prev) => [created, ...prev]);
      toast('Application tracked.', 'success');
      return created;
    },
    [user, toast]
  );

  const patchApplicationRecord = useCallback(
    async (
      appId: string,
      patch: Partial<Omit<JobApplication, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
    ) => {
      if (!user) return;
      await store.updateApplication(user, appId, patch);
      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, ...patch, updatedAt: new Date().toISOString() } : a))
      );
    },
    [user]
  );

  const removeApplicationRecord = useCallback(
    async (appId: string) => {
      if (!user) return;
      await store.deleteApplication(user, appId);
      setApplications((prev) => prev.filter((a) => a.id !== appId));
      toast('Application removed.', 'info');
    },
    [user, toast]
  );

  const loadSampleDataIntoWorkspace = useCallback(async () => {
    if (!user) return;
    if (!user.isDemo) {
      toast('Sample workspace seeding is available in Demo Mode. Use real AI tools with your account!', 'info');
      return;
    }
    store.seedDemoLocalStorage(
      user.id,
      createDemoProfile(user.id),
      createDemoResume(user.id),
      createDemoAnalysis(user.id),
      createDemoRoadmap(user.id),
      createDemoApplications(user.id)
    );
    await hydrateWorkspace(user);
    toast('Loaded clearly labeled sample data.', 'success');
  }, [user, hydrateWorkspace, toast]);

  return (
    <AppContext.Provider
      value={{
        user,
        authReady,
        dataLoading,
        profile,
        settings,
        resumes,
        analyses,
        roadmaps,
        savedJobs,
        applications,
        globalSearch,
        setGlobalSearch,
        toast,
        toasts,
        dismissToast,
        signInGoogle,
        signInEmail,
        signUpEmail,
        resetPassword,
        enterDemoMode,
        logout,
        refreshWorkspace,
        updateUserProfileState,
        updateSettingsState,
        addResumeRecord,
        removeResumeRecord,
        addAnalysisRecord,
        removeAnalysisRecord,
        addRoadmapRecord,
        patchRoadmapProgress,
        toggleSaveJob,
        addApplicationRecord,
        patchApplicationRecord,
        removeApplicationRecord,
        loadSampleDataIntoWorkspace,
        latestAnalysis: analyses[0] ?? null,
        latestRoadmap: roadmaps[0] ?? null,
        latestResume: resumes[0] ?? null,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

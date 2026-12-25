import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, safeId } from '../firebase/config';
import type {
  AppUser,
  ChatMessage,
  ChatSession,
  JobApplication,
  ResumeAnalysis,
  SavedJob,
  SkillRoadmap,
  StoredResume,
  UserProfile,
  UserSettings,
} from '../types';

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val) return val;
  return new Date().toISOString();
}

function demoKey(userId: string, bucket: string): string {
  return `acp_demo_${userId}_${bucket}`;
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota failures in demo mode
  }
}

export function defaultSettings(userId: string): UserSettings {
  return {
    userId,
    theme: 'light',
    emailNotifications: true,
    applicationReminders: true,
    learningReminders: true,
    jobRecommendations: true,
    shareContextWithAI: true,
    careerInterests: '',
    locationPreference: '',
    updatedAt: new Date().toISOString(),
  };
}

export function defaultProfile(user: AppUser): UserProfile {
  return {
    userId: user.id,
    fullName: user.name || 'Career Member',
    phone: '',
    location: '',
    headline: '',
    about: '',
    education: '',
    degree: '',
    experienceLevel: 'Fresher',
    currentRole: '',
    currentDomain: 'ai-ml',
    targetDomain: 'web-dev',
    targetRole: 'Full Stack Developer',
    preferredIndustries: '',
    preferredLocation: '',
    remotePreference: 'Any',
    githubURL: '',
    linkedinURL: '',
    portfolioURL: '',
    programmingLanguages: [],
    frameworks: [],
    tools: [],
    databases: [],
    cloudSkills: [],
    certifications: [],
    projects: [],
    skills: [],
    softSkills: [],
    languages: [],
    jobTypes: ['Internship', 'Full-time'],
    updatedAt: new Date().toISOString(),
  };
}

// --- User Record ---
export async function ensureUserDocument(user: AppUser): Promise<void> {
  if (user.isDemo) return;
  const path = `users/${user.id}`;
  try {
    const ref = doc(db, 'users', user.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        id: user.id,
        name: (user.name || 'User').slice(0, 120),
        email: (user.email || '').slice(0, 200),
        photoURL: (user.photoURL || '').slice(0, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: (user.name || 'User').slice(0, 120),
        email: (user.email || '').slice(0, 200),
        photoURL: (user.photoURL || '').slice(0, 1000),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// --- Profile ---
export async function loadProfile(user: AppUser): Promise<UserProfile> {
  if (user.isDemo) {
    return readLocal<UserProfile>(demoKey(user.id, 'profile'), defaultProfile(user));
  }
  const path = `users/${user.id}/profiles/main`;
  try {
    const snap = await getDoc(doc(db, 'users', user.id, 'profiles', 'main'));
    if (!snap.exists()) return defaultProfile(user);
    const d = snap.data();
    return {
      userId: user.id,
      fullName: String(d.fullName ?? user.name ?? ''),
      phone: String(d.phone ?? ''),
      location: String(d.location ?? ''),
      headline: String(d.headline ?? ''),
      about: String(d.about ?? ''),
      education: String(d.education ?? ''),
      degree: String(d.degree ?? ''),
      experienceLevel: (d.experienceLevel ?? 'Fresher') as UserProfile['experienceLevel'],
      currentRole: String(d.currentRole ?? ''),
      currentDomain: String(d.currentDomain ?? ''),
      targetDomain: String(d.targetDomain ?? 'web-dev'),
      targetRole: String(d.targetRole ?? ''),
      preferredIndustries: String(d.preferredIndustries ?? ''),
      preferredLocation: String(d.preferredLocation ?? ''),
      remotePreference: (d.remotePreference ?? 'Any') as UserProfile['remotePreference'],
      githubURL: String(d.githubURL ?? ''),
      linkedinURL: String(d.linkedinURL ?? ''),
      portfolioURL: String(d.portfolioURL ?? ''),
      programmingLanguages: Array.isArray(d.programmingLanguages) ? d.programmingLanguages : [],
      frameworks: Array.isArray(d.frameworks) ? d.frameworks : [],
      tools: Array.isArray(d.tools) ? d.tools : [],
      databases: Array.isArray(d.databases) ? d.databases : [],
      cloudSkills: Array.isArray(d.cloudSkills) ? d.cloudSkills : [],
      certifications: Array.isArray(d.certifications) ? d.certifications : [],
      projects: Array.isArray(d.projects) ? d.projects : [],
      skills: Array.isArray(d.skills) ? d.skills : [],
      softSkills: Array.isArray(d.softSkills) ? d.softSkills : [],
      languages: Array.isArray(d.languages) ? d.languages : [],
      jobTypes: Array.isArray(d.jobTypes) ? d.jobTypes : [],
      updatedAt: tsToIso(d.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveProfile(user: AppUser, profile: UserProfile): Promise<void> {
  const sanitized = {
    userId: user.id,
    fullName: (profile.fullName || user.name || 'User').slice(0, 120),
    phone: (profile.phone || '').slice(0, 40),
    location: (profile.location || '').slice(0, 120),
    headline: (profile.headline || '').slice(0, 200),
    about: (profile.about || '').slice(0, 2000),
    education: (profile.education || '').slice(0, 200),
    degree: (profile.degree || '').slice(0, 160),
    experienceLevel: profile.experienceLevel || 'Fresher',
    currentRole: (profile.currentRole || '').slice(0, 120),
    currentDomain: (profile.currentDomain || '').slice(0, 120),
    targetDomain: (profile.targetDomain || '').slice(0, 120),
    targetRole: (profile.targetRole || '').slice(0, 120),
    preferredIndustries: (profile.preferredIndustries || '').slice(0, 400),
    preferredLocation: (profile.preferredLocation || '').slice(0, 120),
    remotePreference: profile.remotePreference || 'Any',
    githubURL: (profile.githubURL || '').slice(0, 400),
    linkedinURL: (profile.linkedinURL || '').slice(0, 400),
    portfolioURL: (profile.portfolioURL || '').slice(0, 400),
    programmingLanguages: (profile.programmingLanguages || []).slice(0, 40),
    frameworks: (profile.frameworks || []).slice(0, 40),
    tools: (profile.tools || []).slice(0, 40),
    databases: (profile.databases || []).slice(0, 30),
    cloudSkills: (profile.cloudSkills || []).slice(0, 30),
    certifications: (profile.certifications || []).slice(0, 30),
    projects: (profile.projects || []).slice(0, 20),
    skills: (profile.skills || []).slice(0, 60),
    softSkills: (profile.softSkills || []).slice(0, 30),
    languages: (profile.languages || []).slice(0, 20),
    jobTypes: (profile.jobTypes || []).slice(0, 10),
  };

  if (user.isDemo) {
    writeLocal(demoKey(user.id, 'profile'), { ...sanitized, updatedAt: new Date().toISOString() });
    return;
  }
  const path = `users/${user.id}/profiles/main`;
  try {
    const ref = doc(db, 'users', user.id, 'profiles', 'main');
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const { userId: _omit, ...updatable } = sanitized;
      await updateDoc(ref, { ...updatable, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, { ...sanitized, updatedAt: serverTimestamp() });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// --- Settings ---
export async function loadSettings(user: AppUser): Promise<UserSettings> {
  if (user.isDemo) {
    return readLocal<UserSettings>(demoKey(user.id, 'settings'), defaultSettings(user.id));
  }
  const path = `users/${user.id}/settings/main`;
  try {
    const snap = await getDoc(doc(db, 'users', user.id, 'settings', 'main'));
    if (!snap.exists()) return defaultSettings(user.id);
    const d = snap.data();
    return {
      userId: user.id,
      theme: (d.theme ?? 'light') as UserSettings['theme'],
      emailNotifications: Boolean(d.emailNotifications ?? true),
      applicationReminders: Boolean(d.applicationReminders ?? true),
      learningReminders: Boolean(d.learningReminders ?? true),
      jobRecommendations: Boolean(d.jobRecommendations ?? true),
      shareContextWithAI: Boolean(d.shareContextWithAI ?? true),
      careerInterests: String(d.careerInterests ?? ''),
      locationPreference: String(d.locationPreference ?? ''),
      updatedAt: tsToIso(d.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveSettings(user: AppUser, settings: UserSettings): Promise<void> {
  const sanitized = {
    userId: user.id,
    theme: settings.theme,
    emailNotifications: Boolean(settings.emailNotifications),
    applicationReminders: Boolean(settings.applicationReminders),
    learningReminders: Boolean(settings.learningReminders),
    jobRecommendations: Boolean(settings.jobRecommendations),
    shareContextWithAI: Boolean(settings.shareContextWithAI),
    careerInterests: (settings.careerInterests || '').slice(0, 400),
    locationPreference: (settings.locationPreference || '').slice(0, 120),
  };

  if (user.isDemo) {
    writeLocal(demoKey(user.id, 'settings'), { ...sanitized, updatedAt: new Date().toISOString() });
    return;
  }
  const path = `users/${user.id}/settings/main`;
  try {
    const ref = doc(db, 'users', user.id, 'settings', 'main');
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const { userId: _omit, ...updatable } = sanitized;
      await updateDoc(ref, { ...updatable, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, { ...sanitized, updatedAt: serverTimestamp() });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// --- Resumes ---
export async function loadResumes(user: AppUser): Promise<StoredResume[]> {
  if (user.isDemo) {
    return readLocal<StoredResume[]>(demoKey(user.id, 'resumes'), []);
  }
  const path = `users/${user.id}/resumes`;
  try {
    const q = query(
      collection(db, 'users', user.id, 'resumes'),
      where('userId', '==', user.id),
      orderBy('uploadedAt', 'desc'),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        userId: user.id,
        fileName: String(d.fileName ?? ''),
        mimeType: String(d.mimeType ?? 'text/plain'),
        sizeBytes: Number(d.sizeBytes ?? 0),
        extractedText: String(d.extractedText ?? ''),
        uploadedAt: tsToIso(d.uploadedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveResume(
  user: AppUser,
  payload: Omit<StoredResume, 'id' | 'userId' | 'uploadedAt'>
): Promise<StoredResume> {
  const id = safeId('res');
  const record: StoredResume = {
    id,
    userId: user.id,
    fileName: payload.fileName.slice(0, 200),
    mimeType: payload.mimeType.slice(0, 120),
    sizeBytes: Math.min(payload.sizeBytes, 5_242_880),
    extractedText: payload.extractedText.slice(0, 24_000),
    uploadedAt: new Date().toISOString(),
  };

  if (user.isDemo) {
    const list = [record, ...readLocal<StoredResume[]>(demoKey(user.id, 'resumes'), [])].slice(0, 10);
    writeLocal(demoKey(user.id, 'resumes'), list);
    return record;
  }

  const path = `users/${user.id}/resumes/${id}`;
  try {
    await setDoc(doc(db, 'users', user.id, 'resumes', id), {
      id: record.id,
      userId: user.id,
      fileName: record.fileName,
      mimeType: record.mimeType,
      sizeBytes: record.sizeBytes,
      extractedText: record.extractedText,
      uploadedAt: serverTimestamp(),
    });
    return record;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteResume(user: AppUser, resumeId: string): Promise<void> {
  if (user.isDemo) {
    const next = readLocal<StoredResume[]>(demoKey(user.id, 'resumes'), []).filter((r) => r.id !== resumeId);
    writeLocal(demoKey(user.id, 'resumes'), next);
    return;
  }
  const path = `users/${user.id}/resumes/${resumeId}`;
  try {
    await deleteDoc(doc(db, 'users', user.id, 'resumes', resumeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// --- Resume Analyses ---
export async function loadAnalyses(user: AppUser): Promise<ResumeAnalysis[]> {
  if (user.isDemo) {
    return readLocal<ResumeAnalysis[]>(demoKey(user.id, 'analyses'), []);
  }
  const path = `users/${user.id}/resumeAnalyses`;
  try {
    const q = query(
      collection(db, 'users', user.id, 'resumeAnalyses'),
      where('userId', '==', user.id),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        userId: user.id,
        resumeId: d.resumeId ? String(d.resumeId) : undefined,
        fileName: d.fileName ? String(d.fileName) : undefined,
        targetDomain: d.targetDomain ? String(d.targetDomain) : undefined,
        targetRole: String(d.targetRole ?? ''),
        candidateName: d.candidateName ? String(d.candidateName) : undefined,
        matchScore: Number(d.matchScore ?? 0),
        technicalSkillsScore: typeof d.technicalSkillsScore === 'number' ? d.technicalSkillsScore : undefined,
        summary: String(d.summary ?? ''),
        educationMatch: String(d.educationMatch ?? ''),
        experienceMatch: String(d.experienceMatch ?? ''),
        educationScore: Number(d.educationScore ?? 0),
        experienceScore: Number(d.experienceScore ?? 0),
        matchedSkills: Array.isArray(d.matchedSkills) ? d.matchedSkills : [],
        missingSkills: Array.isArray(d.missingSkills) ? d.missingSkills : [],
        programmingLanguages: Array.isArray(d.programmingLanguages) ? d.programmingLanguages : [],
        frameworks: Array.isArray(d.frameworks) ? d.frameworks : [],
        developerTools: Array.isArray(d.developerTools) ? d.developerTools : [],
        databases: Array.isArray(d.databases) ? d.databases : [],
        cloudTechnologies: Array.isArray(d.cloudTechnologies) ? d.cloudTechnologies : [],
        certifications: Array.isArray(d.certifications) ? d.certifications : [],
        projects: Array.isArray(d.projects) ? d.projects : [],
        softSkills: Array.isArray(d.softSkills) ? d.softSkills : [],
        projectQualitySuggestions: Array.isArray(d.projectQualitySuggestions) ? d.projectQualitySuggestions : [],
        strengths: Array.isArray(d.strengths) ? d.strengths : [],
        weaknesses: Array.isArray(d.weaknesses) ? d.weaknesses : [],
        missingSections: Array.isArray(d.missingSections) ? d.missingSections : [],
        suggestedKeywords: Array.isArray(d.suggestedKeywords) ? d.suggestedKeywords : [],
        atsSuggestions: Array.isArray(d.atsSuggestions) ? d.atsSuggestions : [],
        improvementSteps: Array.isArray(d.improvementSteps) ? d.improvementSteps : [],
        createdAt: tsToIso(d.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveAnalysis(
  user: AppUser,
  analysis: Omit<ResumeAnalysis, 'id' | 'userId' | 'createdAt'>
): Promise<ResumeAnalysis> {
  const id = safeId('ana');
  const record: ResumeAnalysis = {
    ...analysis,
    id,
    userId: user.id,
    createdAt: new Date().toISOString(),
  };

  if (user.isDemo) {
    const list = [record, ...readLocal<ResumeAnalysis[]>(demoKey(user.id, 'analyses'), [])].slice(0, 20);
    writeLocal(demoKey(user.id, 'analyses'), list);
    return record;
  }

  const path = `users/${user.id}/resumeAnalyses/${id}`;
  try {
    await setDoc(doc(db, 'users', user.id, 'resumeAnalyses', id), {
      id,
      userId: user.id,
      resumeId: (analysis.resumeId || '').slice(0, 128),
      fileName: (analysis.fileName || '').slice(0, 200),
      targetDomain: (analysis.targetDomain || '').slice(0, 120),
      targetRole: analysis.targetRole.slice(0, 160),
      candidateName: (analysis.candidateName || '').slice(0, 120),
      matchScore: Math.max(0, Math.min(100, Math.round(analysis.matchScore))),
      technicalSkillsScore: Math.max(0, Math.min(100, Math.round(analysis.technicalSkillsScore ?? analysis.matchScore))),
      summary: analysis.summary.slice(0, 1950),
      educationMatch: (analysis.educationMatch || '').slice(0, 150),
      experienceMatch: (analysis.experienceMatch || '').slice(0, 150),
      educationScore: Math.max(0, Math.min(100, Math.round(analysis.educationScore ?? 0))),
      experienceScore: Math.max(0, Math.min(100, Math.round(analysis.experienceScore ?? 0))),
      matchedSkills: (analysis.matchedSkills || []).slice(0, 60),
      missingSkills: (analysis.missingSkills || []).slice(0, 60),
      programmingLanguages: (analysis.programmingLanguages || []).slice(0, 40),
      frameworks: (analysis.frameworks || []).slice(0, 40),
      developerTools: (analysis.developerTools || []).slice(0, 40),
      databases: (analysis.databases || []).slice(0, 30),
      cloudTechnologies: (analysis.cloudTechnologies || []).slice(0, 30),
      certifications: (analysis.certifications || []).slice(0, 30),
      projects: (analysis.projects || []).slice(0, 20),
      softSkills: (analysis.softSkills || []).slice(0, 25),
      projectQualitySuggestions: (analysis.projectQualitySuggestions || []).slice(0, 15),
      strengths: (analysis.strengths || []).slice(0, 20),
      weaknesses: (analysis.weaknesses || []).slice(0, 20),
      missingSections: (analysis.missingSections || []).slice(0, 20),
      suggestedKeywords: (analysis.suggestedKeywords || []).slice(0, 40),
      atsSuggestions: (analysis.atsSuggestions || []).slice(0, 20),
      improvementSteps: (analysis.improvementSteps || []).slice(0, 20),
      createdAt: serverTimestamp(),
    });
    return record;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteAnalysis(user: AppUser, analysisId: string): Promise<void> {
  if (user.isDemo) {
    const next = readLocal<ResumeAnalysis[]>(demoKey(user.id, 'analyses'), []).filter((a) => a.id !== analysisId);
    writeLocal(demoKey(user.id, 'analyses'), next);
    return;
  }
  const path = `users/${user.id}/resumeAnalyses/${analysisId}`;
  try {
    await deleteDoc(doc(db, 'users', user.id, 'resumeAnalyses', analysisId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// --- Skill Roadmaps ---
export async function loadRoadmaps(user: AppUser): Promise<SkillRoadmap[]> {
  if (user.isDemo) {
    return readLocal<SkillRoadmap[]>(demoKey(user.id, 'roadmaps'), []);
  }
  const path = `users/${user.id}/skillRoadmaps`;
  try {
    const q = query(
      collection(db, 'users', user.id, 'skillRoadmaps'),
      where('userId', '==', user.id),
      orderBy('updatedAt', 'desc'),
      limit(15)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        userId: user.id,
        targetDomain: d.targetDomain ? String(d.targetDomain) : undefined,
        targetRole: String(d.targetRole ?? ''),
        experienceLevel: String(d.experienceLevel ?? 'Entry-level'),
        readinessScore: Number(d.readinessScore ?? 0),
        overallLevel: d.overallLevel ? String(d.overallLevel) : undefined,
        matchedSkills: Array.isArray(d.matchedSkills) ? d.matchedSkills : [],
        essentialSkills: Array.isArray(d.essentialSkills) ? d.essentialSkills : [],
        optionalSkills: Array.isArray(d.optionalSkills) ? d.optionalSkills : [],
        certifications: Array.isArray(d.certifications) ? d.certifications : [],
        missingSkills: Array.isArray(d.missingSkills) ? d.missingSkills : [],
        prioritySkills: Array.isArray(d.prioritySkills) ? d.prioritySkills : [],
        learningRoadmap: Array.isArray(d.learningRoadmap) ? d.learningRoadmap : [],
        skillStatuses: (d.skillStatuses ?? {}) as SkillRoadmap['skillStatuses'],
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveRoadmap(
  user: AppUser,
  roadmap: Omit<SkillRoadmap, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<SkillRoadmap> {
  const id = safeId('map');
  const now = new Date().toISOString();
  const record: SkillRoadmap = {
    ...roadmap,
    id,
    userId: user.id,
    createdAt: now,
    updatedAt: now,
  };

  if (user.isDemo) {
    const list = [record, ...readLocal<SkillRoadmap[]>(demoKey(user.id, 'roadmaps'), [])].slice(0, 15);
    writeLocal(demoKey(user.id, 'roadmaps'), list);
    return record;
  }

  const path = `users/${user.id}/skillRoadmaps/${id}`;
  try {
    await setDoc(doc(db, 'users', user.id, 'skillRoadmaps', id), {
      id,
      userId: user.id,
      targetDomain: (roadmap.targetDomain || '').slice(0, 120),
      targetRole: roadmap.targetRole.slice(0, 160),
      experienceLevel: (roadmap.experienceLevel || 'Entry-level').slice(0, 60),
      readinessScore: Math.max(0, Math.min(100, Math.round(roadmap.readinessScore))),
      overallLevel: (roadmap.overallLevel || '').slice(0, 80),
      matchedSkills: (roadmap.matchedSkills || []).slice(0, 60),
      essentialSkills: (roadmap.essentialSkills || []).slice(0, 40),
      optionalSkills: (roadmap.optionalSkills || []).slice(0, 40),
      certifications: (roadmap.certifications || []).slice(0, 20),
      missingSkills: (roadmap.missingSkills || []).slice(0, 40),
      prioritySkills: (roadmap.prioritySkills || []).slice(0, 40),
      learningRoadmap: (roadmap.learningRoadmap || []).slice(0, 16),
      skillStatuses: roadmap.skillStatuses || {},
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return record;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateRoadmapProgress(
  user: AppUser,
  roadmapId: string,
  readinessScore: number,
  skillStatuses: SkillRoadmap['skillStatuses']
): Promise<void> {
  if (user.isDemo) {
    const list = readLocal<SkillRoadmap[]>(demoKey(user.id, 'roadmaps'), []).map((r) =>
      r.id === roadmapId
        ? { ...r, readinessScore, skillStatuses, updatedAt: new Date().toISOString() }
        : r
    );
    writeLocal(demoKey(user.id, 'roadmaps'), list);
    return;
  }
  const path = `users/${user.id}/skillRoadmaps/${roadmapId}`;
  try {
    await updateDoc(doc(db, 'users', user.id, 'skillRoadmaps', roadmapId), {
      readinessScore: Math.max(0, Math.min(100, Math.round(readinessScore))),
      skillStatuses,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Saved Jobs ---
export async function loadSavedJobs(user: AppUser): Promise<SavedJob[]> {
  if (user.isDemo) {
    return readLocal<SavedJob[]>(demoKey(user.id, 'savedJobs'), []);
  }
  const path = `users/${user.id}/savedJobs`;
  try {
    const q = query(
      collection(db, 'users', user.id, 'savedJobs'),
      where('userId', '==', user.id),
      orderBy('savedAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        userId: user.id,
        jobTitle: String(d.jobTitle ?? ''),
        company: String(d.company ?? ''),
        location: d.location ? String(d.location) : undefined,
        jobType: d.jobType ? String(d.jobType) : undefined,
        workMode: d.workMode ? String(d.workMode) : undefined,
        externalURL: d.externalURL ? String(d.externalURL) : undefined,
        matchScore: typeof d.matchScore === 'number' ? d.matchScore : undefined,
        isSample: Boolean(d.isSample),
        savedAt: tsToIso(d.savedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveJob(
  user: AppUser,
  job: Omit<SavedJob, 'id' | 'userId' | 'savedAt'>
): Promise<SavedJob> {
  const id = safeId('job');
  const record: SavedJob = {
    ...job,
    id,
    userId: user.id,
    savedAt: new Date().toISOString(),
  };

  if (user.isDemo) {
    const list = [record, ...readLocal<SavedJob[]>(demoKey(user.id, 'savedJobs'), [])];
    writeLocal(demoKey(user.id, 'savedJobs'), list);
    return record;
  }

  const path = `users/${user.id}/savedJobs/${id}`;
  try {
    await setDoc(doc(db, 'users', user.id, 'savedJobs', id), {
      id,
      userId: user.id,
      jobTitle: job.jobTitle.slice(0, 200),
      company: job.company.slice(0, 160),
      location: (job.location || '').slice(0, 160),
      jobType: (job.jobType || '').slice(0, 60),
      workMode: (job.workMode || '').slice(0, 60),
      externalURL: (job.externalURL || '').slice(0, 1000),
      matchScore: Math.max(0, Math.min(100, Math.round(job.matchScore ?? 0))),
      isSample: Boolean(job.isSample),
      savedAt: serverTimestamp(),
    });
    return record;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function removeSavedJob(user: AppUser, jobId: string): Promise<void> {
  if (user.isDemo) {
    const next = readLocal<SavedJob[]>(demoKey(user.id, 'savedJobs'), []).filter((j) => j.id !== jobId);
    writeLocal(demoKey(user.id, 'savedJobs'), next);
    return;
  }
  const path = `users/${user.id}/savedJobs/${jobId}`;
  try {
    await deleteDoc(doc(db, 'users', user.id, 'savedJobs', jobId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// --- Applications ---
export async function loadApplications(user: AppUser): Promise<JobApplication[]> {
  if (user.isDemo) {
    return readLocal<JobApplication[]>(demoKey(user.id, 'applications'), []);
  }
  const path = `users/${user.id}/applications`;
  try {
    const q = query(
      collection(db, 'users', user.id, 'applications'),
      where('userId', '==', user.id),
      orderBy('updatedAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        userId: user.id,
        jobTitle: String(d.jobTitle ?? ''),
        company: String(d.company ?? ''),
        location: d.location ? String(d.location) : undefined,
        jobType: d.jobType ? String(d.jobType) : undefined,
        workMode: d.workMode ? String(d.workMode) : undefined,
        status: (d.status ?? 'Saved') as JobApplication['status'],
        appliedDate: d.appliedDate ? String(d.appliedDate) : '',
        interviewDate: d.interviewDate ? String(d.interviewDate) : '',
        notes: d.notes ? String(d.notes) : '',
        externalURL: d.externalURL ? String(d.externalURL) : '',
        matchScore: typeof d.matchScore === 'number' ? d.matchScore : undefined,
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createApplication(
  user: AppUser,
  app: Omit<JobApplication, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<JobApplication> {
  const id = safeId('app');
  const now = new Date().toISOString();
  const record: JobApplication = {
    ...app,
    id,
    userId: user.id,
    createdAt: now,
    updatedAt: now,
  };

  if (user.isDemo) {
    const list = [record, ...readLocal<JobApplication[]>(demoKey(user.id, 'applications'), [])];
    writeLocal(demoKey(user.id, 'applications'), list);
    return record;
  }

  const path = `users/${user.id}/applications/${id}`;
  try {
    await setDoc(doc(db, 'users', user.id, 'applications', id), {
      id,
      userId: user.id,
      jobTitle: app.jobTitle.slice(0, 200),
      company: app.company.slice(0, 160),
      location: (app.location || '').slice(0, 160),
      jobType: (app.jobType || '').slice(0, 60),
      workMode: (app.workMode || '').slice(0, 60),
      status: app.status,
      appliedDate: (app.appliedDate || '').slice(0, 40),
      interviewDate: (app.interviewDate || '').slice(0, 40),
      notes: (app.notes || '').slice(0, 2000),
      externalURL: (app.externalURL || '').slice(0, 1000),
      matchScore: Math.max(0, Math.min(100, Math.round(app.matchScore ?? 0))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return record;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateApplication(
  user: AppUser,
  appId: string,
  patch: Partial<Omit<JobApplication, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  if (user.isDemo) {
    const list = readLocal<JobApplication[]>(demoKey(user.id, 'applications'), []).map((item) =>
      item.id === appId ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item
    );
    writeLocal(demoKey(user.id, 'applications'), list);
    return;
  }

  const path = `users/${user.id}/applications/${appId}`;
  try {
    const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.jobTitle !== undefined) cleanPatch.jobTitle = patch.jobTitle.slice(0, 200);
    if (patch.company !== undefined) cleanPatch.company = patch.company.slice(0, 160);
    if (patch.location !== undefined) cleanPatch.location = patch.location.slice(0, 160);
    if (patch.jobType !== undefined) cleanPatch.jobType = patch.jobType.slice(0, 60);
    if (patch.workMode !== undefined) cleanPatch.workMode = patch.workMode.slice(0, 60);
    if (patch.status !== undefined) cleanPatch.status = patch.status;
    if (patch.appliedDate !== undefined) cleanPatch.appliedDate = patch.appliedDate.slice(0, 40);
    if (patch.interviewDate !== undefined) cleanPatch.interviewDate = patch.interviewDate.slice(0, 40);
    if (patch.notes !== undefined) cleanPatch.notes = patch.notes.slice(0, 2000);
    if (patch.externalURL !== undefined) cleanPatch.externalURL = patch.externalURL.slice(0, 1000);
    if (patch.matchScore !== undefined) cleanPatch.matchScore = Math.max(0, Math.min(100, Math.round(patch.matchScore)));
    await updateDoc(doc(db, 'users', user.id, 'applications', appId), cleanPatch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteApplication(user: AppUser, appId: string): Promise<void> {
  if (user.isDemo) {
    const next = readLocal<JobApplication[]>(demoKey(user.id, 'applications'), []).filter((a) => a.id !== appId);
    writeLocal(demoKey(user.id, 'applications'), next);
    return;
  }
  const path = `users/${user.id}/applications/${appId}`;
  try {
    await deleteDoc(doc(db, 'users', user.id, 'applications', appId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// --- Chat Sessions & Messages ---
export async function loadChatSessions(user: AppUser): Promise<ChatSession[]> {
  if (user.isDemo) {
    return readLocal<ChatSession[]>(demoKey(user.id, 'chatSessions'), []);
  }
  const path = `users/${user.id}/chatSessions`;
  try {
    const q = query(
      collection(db, 'users', user.id, 'chatSessions'),
      where('userId', '==', user.id),
      orderBy('updatedAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        userId: user.id,
        title: String(d.title ?? 'New Chat'),
        contextAuthorized: Boolean(d.contextAuthorized),
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createChatSession(
  user: AppUser,
  title: string,
  contextAuthorized: boolean
): Promise<ChatSession> {
  const id = safeId('chat');
  const now = new Date().toISOString();
  const record: ChatSession = {
    id,
    userId: user.id,
    title: title.slice(0, 160),
    contextAuthorized,
    createdAt: now,
    updatedAt: now,
  };

  if (user.isDemo) {
    const list = [record, ...readLocal<ChatSession[]>(demoKey(user.id, 'chatSessions'), [])].slice(0, 30);
    writeLocal(demoKey(user.id, 'chatSessions'), list);
    return record;
  }

  const path = `users/${user.id}/chatSessions/${id}`;
  try {
    await setDoc(doc(db, 'users', user.id, 'chatSessions', id), {
      id,
      userId: user.id,
      title: record.title,
      contextAuthorized: record.contextAuthorized,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return record;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateChatSession(
  user: AppUser,
  sessionId: string,
  patch: { title?: string; contextAuthorized?: boolean }
): Promise<void> {
  if (user.isDemo) {
    const list = readLocal<ChatSession[]>(demoKey(user.id, 'chatSessions'), []).map((s) =>
      s.id === sessionId ? { ...s, ...patch, updatedAt: new Date().toISOString() } : s
    );
    writeLocal(demoKey(user.id, 'chatSessions'), list);
    return;
  }
  const path = `users/${user.id}/chatSessions/${sessionId}`;
  try {
    const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.title !== undefined) cleanPatch.title = patch.title.slice(0, 160);
    if (patch.contextAuthorized !== undefined) cleanPatch.contextAuthorized = patch.contextAuthorized;
    await updateDoc(doc(db, 'users', user.id, 'chatSessions', sessionId), cleanPatch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteChatSession(user: AppUser, sessionId: string): Promise<void> {
  if (user.isDemo) {
    const next = readLocal<ChatSession[]>(demoKey(user.id, 'chatSessions'), []).filter((s) => s.id !== sessionId);
    writeLocal(demoKey(user.id, 'chatSessions'), next);
    localStorage.removeItem(demoKey(user.id, `chatMsgs_${sessionId}`));
    return;
  }
  const path = `users/${user.id}/chatSessions/${sessionId}`;
  try {
    const msgs = await loadChatMessages(user, sessionId);
    for (const m of msgs) {
      await deleteDoc(doc(db, 'users', user.id, 'chatSessions', sessionId, 'messages', m.id));
    }
    await deleteDoc(doc(db, 'users', user.id, 'chatSessions', sessionId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function loadChatMessages(user: AppUser, sessionId: string): Promise<ChatMessage[]> {
  if (user.isDemo) {
    return readLocal<ChatMessage[]>(demoKey(user.id, `chatMsgs_${sessionId}`), []);
  }
  const path = `users/${user.id}/chatSessions/${sessionId}/messages`;
  try {
    const q = query(
      collection(db, 'users', user.id, 'chatSessions', sessionId, 'messages'),
      where('userId', '==', user.id),
      orderBy('createdAt', 'asc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        userId: user.id,
        sessionId,
        role: (d.role ?? 'user') as ChatMessage['role'],
        message: String(d.message ?? ''),
        sources: Array.isArray(d.sources) ? d.sources : [],
        cards: Array.isArray(d.cards) ? d.cards : [],
        createdAt: tsToIso(d.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addChatMessage(
  user: AppUser,
  sessionId: string,
  payload: Omit<ChatMessage, 'id' | 'userId' | 'sessionId' | 'createdAt'>
): Promise<ChatMessage> {
  const id = safeId('msg');
  const now = new Date().toISOString();
  const record: ChatMessage = {
    id,
    userId: user.id,
    sessionId,
    role: payload.role,
    message: payload.message.slice(0, 15_500),
    sources: (payload.sources || []).slice(0, 20),
    cards: (payload.cards || []).slice(0, 12),
    createdAt: now,
  };

  if (user.isDemo) {
    const key = demoKey(user.id, `chatMsgs_${sessionId}`);
    const list = [...readLocal<ChatMessage[]>(key, []), record].slice(-100);
    writeLocal(key, list);
    return record;
  }

  const path = `users/${user.id}/chatSessions/${sessionId}/messages/${id}`;
  try {
    await setDoc(doc(db, 'users', user.id, 'chatSessions', sessionId, 'messages', id), {
      id,
      userId: user.id,
      sessionId,
      role: record.role,
      message: record.message,
      sources: record.sources,
      cards: record.cards,
      createdAt: serverTimestamp(),
    });
    return record;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function clearAllDemoData(userId: string): Promise<void> {
  const buckets = ['profile', 'settings', 'resumes', 'analyses', 'roadmaps', 'savedJobs', 'applications', 'chatSessions'];
  buckets.forEach((b) => localStorage.removeItem(demoKey(userId, b)));
}

export function seedDemoLocalStorage(
  userId: string,
  profile: UserProfile,
  resume: StoredResume,
  analysis: ResumeAnalysis,
  roadmap: SkillRoadmap,
  applications: JobApplication[]
): void {
  writeLocal(demoKey(userId, 'profile'), profile);
  writeLocal(demoKey(userId, 'resumes'), [resume]);
  writeLocal(demoKey(userId, 'analyses'), [analysis]);
  writeLocal(demoKey(userId, 'roadmaps'), [roadmap]);
  writeLocal(demoKey(userId, 'applications'), applications);
}

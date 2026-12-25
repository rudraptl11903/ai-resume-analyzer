import type { ChatCard, CitedSource, JobMatchResult, MissingSkillDetail, RoadmapWeek } from '../types';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export async function checkAiStatus(): Promise<{ aiConfigured: boolean }> {
  const res = await fetch('/api/ai/status');
  if (!res.ok) return { aiConfigured: false };
  return res.json();
}

export interface AnalyzeResumeApiResponse {
  targetDomain?: string;
  targetRole: string;
  candidateName?: string;
  matchScore: number;
  technicalSkillsScore?: number;
  summary: string;
  matchedSkills: string[];
  missingSkills: string[];
  programmingLanguages?: string[];
  frameworks?: string[];
  developerTools?: string[];
  databases?: string[];
  cloudTechnologies?: string[];
  certifications?: string[];
  projects?: string[];
  softSkills?: string[];
  projectQualitySuggestions?: string[];
  strengths: string[];
  weaknesses: string[];
  missingSections: string[];
  suggestedKeywords: string[];
  educationMatch: string;
  educationScore: number;
  experienceMatch: string;
  experienceScore: number;
  atsSuggestions: string[];
  improvementSteps: string[];
  extractedTextDigest: string;
}

export function analyzeResumeApi(payload: {
  fileName: string;
  mimeType: string;
  fileBase64?: string;
  resumeText?: string;
  targetDomain?: string;
  targetRole: string;
  experienceLevel?: string;
  customJobDescription?: string;
}): Promise<AnalyzeResumeApiResponse> {
  return postJson<AnalyzeResumeApiResponse>('/api/ai/analyze-resume', payload);
}

export interface SkillGapApiResponse {
  targetDomain?: string;
  targetRole: string;
  experienceLevel: string;
  readinessScore: number;
  overallLevel: string;
  matchedSkills: string[];
  essentialSkills?: string[];
  optionalSkills?: string[];
  certifications?: string[];
  prioritySkills: string[];
  missingSkills: MissingSkillDetail[];
  learningRoadmap: RoadmapWeek[];
}

export function analyzeSkillGapApi(payload: {
  targetDomain?: string;
  targetRole: string;
  careerGoal?: string;
  experienceLevel: string;
  currentSkills: string[];
  resumeSummary?: string;
}): Promise<SkillGapApiResponse> {
  return postJson<SkillGapApiResponse>('/api/ai/skill-gap', payload);
}

export interface FindJobsApiResponse {
  query: string;
  markdown: string;
  sources: CitedSource[];
  searchLinks: Array<{ label: string; url: string }>;
}

export function findJobsApi(payload: {
  query: string;
  domain?: string;
  location: string;
  state?: string;
  city?: string;
  languageOrFramework?: string;
  company?: string;
  jobType: string;
  workMode: string;
  experienceLevel: string;
  skills: string[];
}): Promise<FindJobsApiResponse> {
  return postJson<FindJobsApiResponse>('/api/ai/find-jobs', payload);
}

export function matchJobApi(payload: {
  jobTitle: string;
  company: string;
  jobDescription: string;
  requiredSkills: string[];
  userSkills: string[];
  education?: string;
  experienceLevel?: string;
  resumeText?: string;
}): Promise<JobMatchResult> {
  return postJson<JobMatchResult>('/api/ai/match-job', payload);
}

export interface ChatApiResponse {
  message: string;
  cards: ChatCard[];
  sources: CitedSource[];
}

export function sendCareerChatApi(payload: {
  messages: Array<{ role: 'user' | 'assistant'; message: string }>;
  contextAuthorized: boolean;
  useWebSearch: boolean;
  userContext?: {
    targetDomain?: string;
    targetRole?: string;
    experienceLevel?: string;
    skills?: string[];
    missingSkills?: string[];
    resumeSummary?: string;
    savedJobTitles?: string[];
  };
}): Promise<ChatApiResponse> {
  return postJson<ChatApiResponse>('/api/ai/chat', payload);
}

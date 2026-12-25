export type ExperienceLevel =
  | 'Student'
  | 'Fresher'
  | 'Entry-level'
  | 'Mid-level'
  | 'Senior'
  | 'Executive';

export type RemotePreference = 'Any' | 'Remote' | 'Hybrid' | 'On-site';

export type ApplicationStatus = 'Saved' | 'Applied' | 'Interview' | 'Offer' | 'Rejected';

export type ThemeMode = 'light' | 'dark' | 'system';

export type SkillLearningStatus = 'todo' | 'learning' | 'completed';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  photoURL?: string;
  isDemo?: boolean;
  emailVerified?: boolean;
  provider?: 'google' | 'password' | 'demo';
  createdAt?: string;
}

export interface UserProfile {
  userId: string;
  fullName: string;
  phone?: string;
  location?: string;
  headline?: string;
  about?: string;
  education?: string;
  degree?: string;
  experienceLevel: ExperienceLevel;
  currentRole?: string;
  currentDomain?: string;
  targetDomain?: string;
  targetRole?: string;
  preferredIndustries?: string;
  preferredLocation?: string;
  remotePreference: RemotePreference;
  githubURL?: string;
  linkedinURL?: string;
  portfolioURL?: string;
  programmingLanguages?: string[];
  frameworks?: string[];
  tools?: string[];
  databases?: string[];
  cloudSkills?: string[];
  certifications?: string[];
  projects?: string[];
  skills: string[];
  softSkills: string[];
  languages: string[];
  jobTypes: string[];
  updatedAt?: string;
}

export interface UserSettings {
  userId: string;
  theme: ThemeMode;
  emailNotifications: boolean;
  applicationReminders: boolean;
  learningReminders: boolean;
  jobRecommendations: boolean;
  shareContextWithAI: boolean;
  careerInterests: string;
  locationPreference: string;
  updatedAt?: string;
}

export interface StoredResume {
  id: string;
  userId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  extractedText: string;
  uploadedAt: string;
}

export interface ResumeAnalysis {
  id: string;
  userId: string;
  resumeId?: string;
  fileName?: string;
  targetDomain?: string;
  targetRole: string;
  candidateName?: string;
  matchScore: number;
  technicalSkillsScore?: number;
  summary: string;
  educationMatch: string;
  experienceMatch: string;
  educationScore: number;
  experienceScore: number;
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
  atsSuggestions: string[];
  improvementSteps: string[];
  createdAt: string;
  isDemo?: boolean;
}

export interface LearningResourceLink {
  title: string;
  provider: string;
  searchUrl: string;
  level?: string;
  costLabel?: string;
}

export interface MissingSkillDetail {
  name: string;
  importance: string;
  whatItIsUsedFor?: string;
  currentLevel: string;
  requiredLevel: string;
  difficulty?: string;
  priority: 'High' | 'Medium' | 'Low';
  isOptional?: boolean;
  whatToLearn: string;
  topicsToLearn?: string[];
  durationEstimate: string;
  prerequisites: string[];
  documentationUrl?: string;
  tutorials: LearningResourceLink[];
  courses: LearningResourceLink[];
  practiceExercises?: string[];
  projects: string[];
  majorProjects?: string[];
  interviewQuestions: string[];
}

export interface RoadmapWeek {
  week: number;
  title: string;
  skills: string[];
  tasks: string[];
  resources: string[];
  projects: string[];
}

export interface SkillRoadmap {
  id: string;
  userId: string;
  targetDomain?: string;
  targetRole: string;
  experienceLevel: string;
  readinessScore: number;
  overallLevel?: string;
  matchedSkills: string[];
  essentialSkills?: string[];
  optionalSkills?: string[];
  certifications?: string[];
  missingSkills: MissingSkillDetail[];
  prioritySkills: string[];
  learningRoadmap: RoadmapWeek[];
  skillStatuses: Record<string, SkillLearningStatus>;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export interface JobListing {
  id: string;
  domainId?: string;
  domainName?: string;
  jobTitle: string;
  company: string;
  location: string;
  country?: string;
  state?: string;
  city?: string;
  jobType: 'Internship' | 'Full-time' | 'Part-time' | 'Placement' | 'Contract';
  workMode: 'Remote' | 'Hybrid' | 'On-site';
  experienceLevel: 'Freshers' | 'Entry-level' | 'Experienced';
  salaryRange?: string;
  postedDate?: string;
  about: string;
  responsibilities: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  qualifications: string[];
  externalURL: string;
  isSample?: boolean;
  sourceLabel?: string;
}

export interface JobMatchResult {
  matchScore: number;
  matchingSkills: string[];
  missingSkills: string[];
  reasons: string[];
  improvementSuggestions: string[];
  readinessVerdict: string;
}

export interface SavedJob {
  id: string;
  userId: string;
  jobTitle: string;
  company: string;
  location?: string;
  jobType?: string;
  workMode?: string;
  externalURL?: string;
  matchScore?: number;
  isSample?: boolean;
  savedAt: string;
}

export interface JobApplication {
  id: string;
  userId: string;
  jobTitle: string;
  company: string;
  location?: string;
  jobType?: string;
  workMode?: string;
  status: ApplicationStatus;
  appliedDate?: string;
  interviewDate?: string;
  notes?: string;
  externalURL?: string;
  matchScore?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CitedSource {
  url: string;
  title: string;
}

export interface ChatCard {
  type: 'skill' | 'course' | 'tutorial' | 'job' | 'roadmap' | 'project';
  title: string;
  description: string;
  provider?: string;
  company?: string;
  priority?: string;
  url?: string;
}

export interface ChatSession {
  id: string;
  userId: string;
  title: string;
  contextAuthorized: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  userId: string;
  sessionId: string;
  role: 'user' | 'assistant';
  message: string;
  sources?: CitedSource[];
  cards?: ChatCard[];
  createdAt: string;
}

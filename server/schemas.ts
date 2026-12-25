import { z } from 'zod';

export const analyzeResumeInputSchema = z.object({
  fileName: z.string().min(1).max(200),
  mimeType: z.string().min(1).max(120),
  fileBase64: z.string().max(8_000_000).optional(),
  resumeText: z.string().max(40_000).optional(),
  targetDomain: z.string().max(160).optional(),
  targetRole: z.string().min(1).max(160),
  experienceLevel: z.string().max(60).optional(),
  customJobDescription: z.string().max(15_000).optional(),
});

export const skillGapInputSchema = z.object({
  targetDomain: z.string().max(160).optional(),
  targetRole: z.string().min(1).max(160),
  careerGoal: z.string().max(300).optional(),
  experienceLevel: z.string().max(60).default('Entry-level'),
  currentSkills: z.array(z.string().max(80)).max(60).default([]),
  resumeSummary: z.string().max(6000).optional(),
});

export const findJobsInputSchema = z.object({
  query: z.string().max(200).default(''),
  domain: z.string().max(160).default(''),
  location: z.string().max(120).default(''),
  state: z.string().max(80).default(''),
  city: z.string().max(80).default(''),
  languageOrFramework: z.string().max(120).default(''),
  company: z.string().max(120).default(''),
  jobType: z.string().max(60).default('All'),
  workMode: z.string().max(60).default('All'),
  experienceLevel: z.string().max(60).default('All'),
  skills: z.array(z.string().max(80)).max(30).default([]),
});

export const matchJobInputSchema = z.object({
  jobTitle: z.string().min(1).max(200),
  company: z.string().max(160).default(''),
  jobDescription: z.string().min(1).max(20_000),
  requiredSkills: z.array(z.string().max(80)).max(40).default([]),
  userSkills: z.array(z.string().max(80)).max(60).default([]),
  education: z.string().max(240).optional(),
  experienceLevel: z.string().max(80).optional(),
  resumeText: z.string().max(12_000).optional(),
});

export const chatInputSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        message: z.string().min(1).max(12_000),
      })
    )
    .min(1)
    .max(30),
  contextAuthorized: z.boolean().default(false),
  useWebSearch: z.boolean().default(true),
  userContext: z
    .object({
      targetDomain: z.string().max(160).optional(),
      targetRole: z.string().max(160).optional(),
      experienceLevel: z.string().max(80).optional(),
      skills: z.array(z.string().max(80)).max(60).optional(),
      missingSkills: z.array(z.string().max(80)).max(40).optional(),
      resumeSummary: z.string().max(4000).optional(),
      savedJobTitles: z.array(z.string().max(180)).max(15).optional(),
    })
    .optional(),
});

export function clampScore(value: unknown, fallback = 50): number {
  const num = Number(value);
  if (Number.isNaN(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function asStringArray(value: unknown, maxLen = 40, itemMax = 240): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, itemMax))
    .slice(0, maxLen);
}

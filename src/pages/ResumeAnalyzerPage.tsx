import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  CloudUpload,
  Code2,
  Download,
  FileText,
  GraduationCap,
  History,
  Loader2,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { analyzeResumeApi } from '../services/aiService';
import { findDomainById, findDomainByRole, TECH_DOMAINS } from '../data/techDomains';
import { CircularScoreChart } from '../components/ui/CircularScoreChart';
import type { ResumeAnalysis } from '../types';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXT = ['.pdf', '.docx', '.txt'];

function inferMime(file: File): string {
  if (file.type) return file.type;
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.docx')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  return 'text/plain';
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

export const ResumeAnalyzerPage: React.FC = () => {
  const {
    profile,
    analyses,
    latestResume,
    latestAnalysis,
    addResumeRecord,
    addAnalysisRecord,
    removeAnalysisRecord,
    toast,
  } = useApp();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const initialDomain = profile?.targetDomain
    ? TECH_DOMAINS.find((d) => d.name === profile.targetDomain || d.id === profile.targetDomain) ??
      findDomainByRole(profile.targetRole)
    : findDomainByRole(profile?.targetRole || latestAnalysis?.targetRole);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [useSavedResume, setUseSavedResume] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [showPasteMode, setShowPasteMode] = useState(false);
  const [domainId, setDomainId] = useState(initialDomain.id);
  const [targetRole, setTargetRole] = useState(profile?.targetRole || latestAnalysis?.targetRole || initialDomain.roles[0]);
  const [experienceLevel, setExperienceLevel] = useState(profile?.experienceLevel || 'Entry-level');
  const [showCustomJD, setShowCustomJD] = useState(false);
  const [customJD, setCustomJD] = useState('');
  const [dragging, setDragging] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeResult, setActiveResult] = useState<ResumeAnalysis | null>(latestAnalysis);

  const selectedDomain = findDomainById(domainId);
  const shownAnalysis = activeResult ?? latestAnalysis;

  const validateAndSetFile = (file: File) => {
    setError(null);
    const lower = file.name.toLowerCase();
    const okExt = ALLOWED_EXT.some((ext) => lower.endsWith(ext));
    if (!okExt) {
      setError('Unsupported file format. Please upload a PDF, DOCX, or TXT file.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('File exceeds the 5 MB maximum upload size.');
      return;
    }
    setSelectedFile(file);
    setUseSavedResume(false);
    setShowPasteMode(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndSetFile(file);
  };

  const handleUseSaved = () => {
    if (!latestResume) return;
    setSelectedFile(null);
    setShowPasteMode(false);
    setUseSavedResume(true);
    setError(null);
    toast(`Selected saved resume: ${latestResume.fileName}`, 'info');
  };

  const runAnalysis = async (roleOverride?: string, domainNameOverride?: string) => {
    setError(null);
    const effectiveRole = (roleOverride ?? targetRole).trim();
    const effectiveDomain = domainNameOverride ?? selectedDomain.name;

    if (!effectiveRole) {
      setError('Please select or enter a target tech role before analyzing.');
      return;
    }

    if (!selectedFile && !useSavedResume && !pastedText.trim()) {
      if (latestResume) {
        setUseSavedResume(true);
      } else {
        setError('Upload a resume file (PDF, DOCX, TXT), select your saved resume, or paste resume text.');
        return;
      }
    }

    setAnalyzing(true);
    try {
      let fileName = 'Pasted_Resume.txt';
      let mimeType = 'text/plain';
      let fileBase64: string | undefined;
      let resumeText: string | undefined;
      let resumeId = latestResume?.id;

      if (selectedFile) {
        fileName = selectedFile.name;
        mimeType = inferMime(selectedFile);
        if (mimeType === 'text/plain') {
          resumeText = await selectedFile.text();
        } else {
          fileBase64 = await fileToBase64(selectedFile);
        }
      } else if ((useSavedResume || (!pastedText.trim() && latestResume)) && latestResume) {
        fileName = latestResume.fileName;
        mimeType = 'text/plain';
        resumeText = latestResume.extractedText;
      } else {
        resumeText = pastedText.trim();
      }

      const aiResult = await analyzeResumeApi({
        fileName,
        mimeType,
        fileBase64,
        resumeText,
        targetDomain: effectiveDomain,
        targetRole: effectiveRole,
        experienceLevel,
        customJobDescription: showCustomJD && customJD.trim() ? customJD.trim() : undefined,
      });

      if (selectedFile || (showPasteMode && pastedText.trim())) {
        const stored = await addResumeRecord({
          fileName,
          mimeType,
          sizeBytes: selectedFile ? selectedFile.size : pastedText.length,
          extractedText: aiResult.extractedTextDigest || resumeText || `Uploaded file: ${fileName}`,
        });
        resumeId = stored.id;
      }

      const savedAnalysis = await addAnalysisRecord({
        resumeId,
        fileName,
        targetDomain: aiResult.targetDomain || effectiveDomain,
        targetRole: aiResult.targetRole,
        candidateName: aiResult.candidateName,
        matchScore: aiResult.matchScore,
        technicalSkillsScore: aiResult.technicalSkillsScore,
        summary: aiResult.summary,
        educationMatch: aiResult.educationMatch,
        experienceMatch: aiResult.experienceMatch,
        educationScore: aiResult.educationScore,
        experienceScore: aiResult.experienceScore,
        matchedSkills: aiResult.matchedSkills,
        missingSkills: aiResult.missingSkills,
        programmingLanguages: aiResult.programmingLanguages,
        frameworks: aiResult.frameworks,
        developerTools: aiResult.developerTools,
        databases: aiResult.databases,
        cloudTechnologies: aiResult.cloudTechnologies,
        certifications: aiResult.certifications,
        projects: aiResult.projects,
        softSkills: aiResult.softSkills,
        projectQualitySuggestions: aiResult.projectQualitySuggestions,
        strengths: aiResult.strengths,
        weaknesses: aiResult.weaknesses,
        missingSections: aiResult.missingSections,
        suggestedKeywords: aiResult.suggestedKeywords,
        atsSuggestions: aiResult.atsSuggestions,
        improvementSteps: aiResult.improvementSteps,
      });

      setActiveResult(savedAnalysis);
      toast(`Resume analyzed for ${aiResult.targetRole}!`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to analyze resume.';
      setError(msg);
      toast(msg, 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDownloadReport = () => {
    if (!shownAnalysis) return;
    const fmt = (arr?: string[]) => (arr && arr.length ? arr.join(', ') : 'None detected');
    const lines = [
      `AI Career Platform — All Tech Roles | Resume Analysis Report`,
      `Note: Scores below are AI-estimated matches, not official ATS scores.`,
      ``,
      `Candidate: ${shownAnalysis.candidateName || profile?.fullName || 'Candidate'}`,
      `Technology Domain: ${shownAnalysis.targetDomain || selectedDomain.name}`,
      `Target Tech Role: ${shownAnalysis.targetRole}`,
      `Source File: ${shownAnalysis.fileName || 'Resume'}`,
      `Date: ${new Date(shownAnalysis.createdAt).toLocaleString()}`,
      `AI-Estimated Match Score: ${shownAnalysis.matchScore}/100`,
      `Technical Skills Score: ${shownAnalysis.technicalSkillsScore ?? shownAnalysis.matchScore}/100`,
      `Education Match: ${shownAnalysis.educationMatch} (${shownAnalysis.educationScore}%)`,
      `Experience Match: ${shownAnalysis.experienceMatch} (${shownAnalysis.experienceScore}%)`,
      ``,
      `SUMMARY`,
      shownAnalysis.summary,
      ``,
      `EXTRACTED TECH STACK`,
      `Programming Languages: ${fmt(shownAnalysis.programmingLanguages)}`,
      `Frameworks & Libraries: ${fmt(shownAnalysis.frameworks)}`,
      `Developer Tools: ${fmt(shownAnalysis.developerTools)}`,
      `Databases: ${fmt(shownAnalysis.databases)}`,
      `Cloud Technologies: ${fmt(shownAnalysis.cloudTechnologies)}`,
      `Certifications: ${fmt(shownAnalysis.certifications)}`,
      `Soft Skills: ${fmt(shownAnalysis.softSkills)}`,
      ``,
      `MATCHED SKILLS`,
      ...shownAnalysis.matchedSkills.map((s) => `- ${s}`),
      ``,
      `MISSING SKILLS`,
      ...shownAnalysis.missingSkills.map((s) => `- ${s}`),
      ``,
      `PROJECTS DETECTED`,
      ...(shownAnalysis.projects?.length ? shownAnalysis.projects.map((p) => `- ${p}`) : ['- None listed']),
      ``,
      `PROJECT QUALITY SUGGESTIONS`,
      ...(shownAnalysis.projectQualitySuggestions?.length
        ? shownAnalysis.projectQualitySuggestions.map((p) => `- ${p}`)
        : ['- Add quantified metrics and repository links']),
      ``,
      `STRENGTHS`,
      ...shownAnalysis.strengths.map((s) => `- ${s}`),
      ``,
      `AREAS TO STRENGTHEN`,
      ...shownAnalysis.weaknesses.map((w) => `- ${w}`),
      ``,
      `FORMATTING & IMPROVEMENT STEPS`,
      ...[...shownAnalysis.atsSuggestions, ...shownAnalysis.improvementSteps].map((s, i) => `${i + 1}. ${s}`),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Tech_Resume_Analysis_${shownAnalysis.targetRole.replace(/[^a-zA-Z0-9]+/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const extractedCategories = shownAnalysis
    ? [
        { label: 'Languages', items: shownAnalysis.programmingLanguages ?? [] },
        { label: 'Frameworks', items: shownAnalysis.frameworks ?? [] },
        { label: 'Tools', items: shownAnalysis.developerTools ?? [] },
        { label: 'Databases', items: shownAnalysis.databases ?? [] },
        { label: 'Cloud', items: shownAnalysis.cloudTechnologies ?? [] },
        { label: 'Certifications', items: shownAnalysis.certifications ?? [] },
        { label: 'Soft Skills', items: shownAnalysis.softSkills ?? [] },
      ].filter((g) => g.items.length > 0)
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-neutral-950 dark:text-white">
          Resume Analyzer
        </h1>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
          Upload your technical resume and evaluate it across any of 15 technology domains or a custom job description.
        </p>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left Card: Upload & Target Settings */}
        <section className="xl:col-span-5 bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
              Technology Domain
            </label>
            <select
              value={domainId}
              onChange={(e) => {
                const next = findDomainById(e.target.value);
                setDomainId(next.id);
                setTargetRole(next.roles[0]);
              }}
              className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-900/15"
            >
              {TECH_DOMAINS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                Target Tech Role
              </label>
              <input
                type="text"
                list="domain-roles-list"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Full Stack Developer, SOC Analyst"
                className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-900/15"
              />
              <datalist id="domain-roles-list">
                {selectedDomain.roles.map((role) => (
                  <option key={role} value={role} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                Level
              </label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value as typeof experienceLevel)}
                className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-900/15"
              >
                <option value="Student">Student</option>
                <option value="Fresher">Fresher</option>
                <option value="Entry-level">Entry-level</option>
                <option value="Mid-level">Mid-level</option>
                <option value="Senior">Senior</option>
              </select>
            </div>
          </div>

          {/* Optional Custom JD */}
          <div>
            <button
              type="button"
              onClick={() => setShowCustomJD((v) => !v)}
              className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:underline"
            >
              {showCustomJD ? '− Hide custom job description' : '+ Compare against a custom job description'}
            </button>
            {showCustomJD && (
              <textarea
                rows={4}
                value={customJD}
                onChange={(e) => setCustomJD(e.target.value)}
                placeholder="Paste a real job description here to compare your resume directly against it..."
                className="mt-2 w-full rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#FAFAFB] dark:bg-neutral-900 p-3 text-xs sm:text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-900/15"
              />
            )}
          </div>

          {/* Dropzone */}
          {!showPasteMode ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
                dragging
                  ? 'border-neutral-900 dark:border-white bg-neutral-100/70 dark:bg-neutral-800/60'
                  : 'border-neutral-300 dark:border-neutral-700 bg-[#FAFAFB] dark:bg-neutral-900/40'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) validateAndSetFile(f);
                  e.target.value = '';
                }}
              />

              <CloudUpload className="w-9 h-9 mx-auto text-neutral-800 dark:text-neutral-200 mb-2.5" strokeWidth={1.6} />

              {selectedFile ? (
                <div className="space-y-2.5">
                  <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm font-medium text-neutral-900 dark:text-white max-w-full">
                    <FileText className="w-4 h-4 shrink-0 text-emerald-600" />
                    <span className="truncate">{selectedFile.name}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedFile(null)}
                      aria-label="Remove selected file"
                      className="text-neutral-400 hover:text-red-500 ml-1"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-neutral-500">
                    {(selectedFile.size / 1024).toFixed(0)} KB · Ready for analysis
                  </p>
                </div>
              ) : useSavedResume && latestResume ? (
                <div className="space-y-2.5">
                  <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-sm font-medium text-emerald-900 dark:text-emerald-100 max-w-full">
                    <FileText className="w-4 h-4 shrink-0" />
                    <span className="truncate">{latestResume.fileName}</span>
                    <button
                      type="button"
                      onClick={() => setUseSavedResume(false)}
                      aria-label="Clear saved resume selection"
                      className="ml-1 opacity-70 hover:opacity-100"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-neutral-500">Using saved resume text</p>
                </div>
              ) : (
                <>
                  <p className="text-[14.5px] font-semibold text-neutral-900 dark:text-white">
                    Drag &amp; drop your resume here
                  </p>
                  <p className="text-xs text-neutral-400 my-1">or</p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 text-xs sm:text-sm font-semibold hover:opacity-90 transition-opacity"
                  >
                    <CloudUpload className="w-4 h-4" />
                    Browse File
                  </button>
                  <p className="mt-2.5 text-xs text-neutral-500 dark:text-neutral-400">
                    Supported: PDF, DOCX, TXT (Max 5 MB)
                  </p>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Paste Resume Text
                </label>
                <button
                  type="button"
                  onClick={() => setShowPasteMode(false)}
                  className="text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                >
                  Back to file upload
                </button>
              </div>
              <textarea
                rows={7}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Paste your technical skills, projects, education, and experience..."
                className="w-full rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#FAFAFB] dark:bg-neutral-900 p-3.5 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-900/15"
              />
            </div>
          )}

          {/* Secondary actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {latestResume ? (
              <button
                type="button"
                onClick={handleUseSaved}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                Use My Resume
              </button>
            ) : (
              <span className="text-xs text-neutral-400">No saved resume yet</span>
            )}

            {!showPasteMode && (
              <button
                type="button"
                onClick={() => {
                  setSelectedFile(null);
                  setUseSavedResume(false);
                  setShowPasteMode(true);
                }}
                className="text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white underline underline-offset-4"
              >
                Paste text instead
              </button>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 p-3 text-xs text-red-700 dark:text-red-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => runAnalysis()}
            disabled={analyzing}
            className="w-full h-12 rounded-full bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-60"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing Technical Resume...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4" />
                Analyze Resume
              </>
            )}
          </button>

          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 text-center leading-relaxed">
            Scores are AI-estimated guidance based on your resume and target role — not official ATS scores.
          </p>
        </section>

        {/* Right Card: Analysis Results */}
        <section className="xl:col-span-7 bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
                Analysis Results
              </h2>
              {shownAnalysis && (
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  {shownAnalysis.targetDomain ? `${shownAnalysis.targetDomain} · ` : ''}
                  {shownAnalysis.targetRole} · {shownAnalysis.fileName || 'Uploaded Resume'}
                  {shownAnalysis.isDemo ? ' · Demo Sample' : ''}
                </p>
              )}
            </div>

            {shownAnalysis && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800 px-3 py-1 rounded-full">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Analysis Complete
              </span>
            )}
          </div>

          {analyzing ? (
            <div className="py-16 text-center space-y-3">
              <Loader2 className="w-9 h-9 animate-spin mx-auto text-neutral-800 dark:text-neutral-200" />
              <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
                Extracting languages, frameworks, tools, databases, cloud skills, and projects...
              </p>
              <p className="text-xs text-neutral-500">This usually takes a few seconds.</p>
            </div>
          ) : !shownAnalysis ? (
            <div className="py-16 text-center max-w-sm mx-auto space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-neutral-100 dark:bg-neutral-800 text-neutral-500 flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-neutral-900 dark:text-white">
                No analysis yet
              </h3>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                Upload a resume on the left and pick any technology domain and role to get a detailed evaluation.
              </p>
            </div>
          ) : (
            <>
              {/* Top Score Summary */}
              <div className="flex flex-col sm:flex-row items-center gap-6 pb-5 border-b border-neutral-100 dark:border-neutral-800">
                <CircularScoreChart
                  score={shownAnalysis.matchScore}
                  label="AI Match"
                  size={156}
                  accentColor={shownAnalysis.matchScore >= 70 ? '#16A34A' : '#F59E0B'}
                />

                <div className="flex-1 w-full space-y-2.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-neutral-600 dark:text-neutral-300">
                      <Code2 className="w-4 h-4 text-emerald-600" />
                      Technical Skills Score
                    </span>
                    <span className="font-bold text-neutral-950 dark:text-white tabular-nums">
                      {shownAnalysis.technicalSkillsScore ?? shownAnalysis.matchScore}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-neutral-600 dark:text-neutral-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Skills Matched
                    </span>
                    <span className="font-bold text-neutral-950 dark:text-white tabular-nums">
                      {shownAnalysis.matchedSkills.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-neutral-600 dark:text-neutral-300">
                      <AlertCircle className="w-4 h-4 text-amber-500" />
                      Missing Skills
                    </span>
                    <span className="font-bold text-neutral-950 dark:text-white tabular-nums">
                      {shownAnalysis.missingSkills.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-neutral-600 dark:text-neutral-300">
                      <GraduationCap className="w-4 h-4 text-emerald-600" />
                      Education Match
                    </span>
                    <span className="font-bold text-neutral-950 dark:text-white tabular-nums">
                      {shownAnalysis.educationScore}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-neutral-600 dark:text-neutral-300">
                      <Briefcase className="w-4 h-4 text-emerald-600" />
                      Experience Match
                    </span>
                    <span className="font-bold text-neutral-950 dark:text-white tabular-nums">
                      {shownAnalysis.experienceScore}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Summary */}
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-white mb-1.5">
                  Key Insights
                </h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {shownAnalysis.summary}
                </p>
              </div>

              {/* Categorized Extracted Tech Stack */}
              {extractedCategories.length > 0 && (
                <div className="space-y-3 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                  <h4 className="text-sm font-semibold text-neutral-900 dark:text-white">
                    Extracted Tech Stack
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {extractedCategories.map((cat) => (
                      <div key={cat.label} className="rounded-xl bg-neutral-50/80 dark:bg-neutral-900/40 border border-neutral-100 dark:border-neutral-800 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500 mb-1.5">
                          {cat.label}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {cat.items.map((item) => (
                            <span
                              key={item}
                              className="px-2 py-0.5 rounded-md bg-white dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700 text-[11.5px] font-medium text-neutral-800 dark:text-neutral-200"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Matched & Missing Skills */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <div>
                  <h4 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
                    Matched Skills ({shownAnalysis.matchedSkills.length})
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {shownAnalysis.matchedSkills.map((skill) => (
                      <span
                        key={skill}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 text-xs font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-2">
                    Missing Skills ({shownAnalysis.missingSkills.length})
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {shownAnalysis.missingSkills.map((skill) => (
                      <span
                        key={skill}
                        className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-xs font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Project Quality Suggestions */}
              {shownAnalysis.projectQualitySuggestions && shownAnalysis.projectQualitySuggestions.length > 0 && (
                <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800">
                  <h4 className="text-sm font-semibold text-neutral-900 dark:text-white mb-2">
                    Project Quality Suggestions
                  </h4>
                  <ul className="space-y-1.5 text-xs text-neutral-600 dark:text-neutral-300 list-disc pl-4">
                    {shownAnalysis.projectQualitySuggestions.map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Strengths & Weaknesses */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <div>
                  <h4 className="text-sm font-semibold text-neutral-900 dark:text-white mb-2">Strengths</h4>
                  <ul className="space-y-1.5 text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {shownAnalysis.strengths.map((s, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-neutral-900 dark:text-white mb-2">Areas to Strengthen</h4>
                  <ul className="space-y-1.5 text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {shownAnalysis.weaknesses.map((w, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Formatting & Keywords */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <div>
                  <h4 className="text-sm font-semibold text-neutral-900 dark:text-white mb-2">
                    Suggested Keywords
                  </h4>
                  <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {shownAnalysis.suggestedKeywords.length
                      ? shownAnalysis.suggestedKeywords.join(' · ')
                      : 'Already well covered.'}
                  </p>
                  {shownAnalysis.missingSections.length > 0 && (
                    <>
                      <h4 className="text-sm font-semibold text-neutral-900 dark:text-white mt-4 mb-1.5">
                        Missing Sections
                      </h4>
                      <p className="text-xs text-amber-700 dark:text-amber-300">
                        {shownAnalysis.missingSections.join(' · ')}
                      </p>
                    </>
                  )}
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-neutral-900 dark:text-white mb-2">
                    Formatting &amp; Improvement Steps
                  </h4>
                  <ul className="space-y-1.5 text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed list-disc pl-4">
                    {[...shownAnalysis.atsSuggestions, ...shownAnalysis.improvementSteps].slice(0, 6).map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Quick Compare Against Another Role */}
              <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800">
                <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
                  Compare against another {selectedDomain.shortName} role
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedDomain.roles
                    .filter((r) => r !== shownAnalysis.targetRole)
                    .slice(0, 5)
                    .map((role) => (
                      <button
                        key={role}
                        type="button"
                        disabled={analyzing}
                        onClick={() => {
                          setTargetRole(role);
                          runAnalysis(role, selectedDomain.name);
                        }}
                        className="px-3 py-1 rounded-full border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors disabled:opacity-50"
                      >
                        {role}
                      </button>
                    ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="flex-1 min-w-[180px] h-11 px-5 rounded-full bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                >
                  <Download className="w-4 h-4" />
                  Download Report
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/skills')}
                  className="h-11 px-5 rounded-full border border-neutral-200 dark:border-neutral-700 text-sm font-semibold text-neutral-900 dark:text-white hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center gap-2 transition-colors"
                >
                  Close Skill Gaps
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Analysis History */}
      {analyses.length > 0 && (
        <section className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <History className="w-4 h-4 text-neutral-500" />
            <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
              Saved Analysis History
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-100 dark:border-neutral-800 text-xs text-neutral-500">
                  <th className="pb-2.5 pr-4 font-medium">Target Role</th>
                  <th className="pb-2.5 pr-4 font-medium">Domain</th>
                  <th className="pb-2.5 pr-4 font-medium">File</th>
                  <th className="pb-2.5 pr-4 font-medium text-right">AI Match</th>
                  <th className="pb-2.5 pr-4 font-medium">Date</th>
                  <th className="pb-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {analyses.map((a) => (
                  <tr
                    key={a.id}
                    className={`hover:bg-neutral-50 dark:hover:bg-neutral-800/40 ${
                      shownAnalysis?.id === a.id ? 'bg-neutral-50/80 dark:bg-neutral-800/30' : ''
                    }`}
                  >
                    <td className="py-3 pr-4 font-medium text-neutral-900 dark:text-white">
                      {a.targetRole}
                    </td>
                    <td className="py-3 pr-4 text-neutral-500 dark:text-neutral-400 text-xs truncate max-w-[160px]">
                      {a.targetDomain || 'Tech'}
                    </td>
                    <td className="py-3 pr-4 text-neutral-500 dark:text-neutral-400 truncate max-w-[180px]">
                      {a.fileName || 'Resume'}
                    </td>
                    <td className="py-3 pr-4 text-right font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {a.matchScore}%
                    </td>
                    <td className="py-3 pr-4 text-neutral-500 dark:text-neutral-400 tabular-nums text-xs">
                      {new Date(a.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setActiveResult(a)}
                        className="text-xs font-semibold text-neutral-900 dark:text-white hover:underline mr-3"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (shownAnalysis?.id === a.id) setActiveResult(null);
                          removeAnalysisRecord(a.id);
                        }}
                        aria-label="Delete analysis"
                        className="text-neutral-400 hover:text-red-500 align-middle"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Lightbulb,
  Loader2,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../context/AppContext';
import { analyzeSkillGapApi } from '../services/aiService';
import { findDomainById, findDomainByRole, TECH_DOMAINS } from '../data/techDomains';
import { CircularScoreChart } from '../components/ui/CircularScoreChart';
import type { SkillLearningStatus, SkillRoadmap } from '../types';

export const SkillGapPage: React.FC = () => {
  const {
    profile,
    latestAnalysis,
    latestRoadmap,
    latestResume,
    addRoadmapRecord,
    patchRoadmapProgress,
    toast,
  } = useApp();

  const initialDomain = latestRoadmap?.targetDomain
    ? TECH_DOMAINS.find((d) => d.name === latestRoadmap.targetDomain || d.id === latestRoadmap.targetDomain) ??
      findDomainByRole(latestRoadmap.targetRole)
    : profile?.targetDomain
      ? TECH_DOMAINS.find((d) => d.name === profile.targetDomain || d.id === profile.targetDomain) ??
        findDomainByRole(profile.targetRole)
      : findDomainByRole(profile?.targetRole || latestAnalysis?.targetRole);

  const [domainId, setDomainId] = useState(initialDomain.id);
  const [targetRole, setTargetRole] = useState(
    latestRoadmap?.targetRole || profile?.targetRole || latestAnalysis?.targetRole || initialDomain.roles[0]
  );
  const [careerGoal, setCareerGoal] = useState('');
  const [experienceLevel, setExperienceLevel] = useState(profile?.experienceLevel || 'Entry-level');
  const [currentSkills, setCurrentSkills] = useState<string[]>(
    profile?.skills?.length ? profile.skills : latestAnalysis?.matchedSkills ?? []
  );
  const [skillInput, setSkillInput] = useState('');
  const [activeTab, setActiveTab] = useState<'gaps' | 'roadmap'>('gaps');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedSkill, setExpandedSkill] = useState<string | null>(null);
  const [activeRoadmap, setActiveRoadmap] = useState<SkillRoadmap | null>(latestRoadmap);

  const selectedDomain = findDomainById(domainId);
  const roadmap = activeRoadmap ?? latestRoadmap;

  const addSkill = () => {
    const cleaned = skillInput.trim();
    if (!cleaned) return;
    if (!currentSkills.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      setCurrentSkills((prev) => [...prev, cleaned].slice(0, 60));
    }
    setSkillInput('');
  };

  const importFromResume = () => {
    const extracted = Array.from(
      new Set([
        ...(latestAnalysis?.matchedSkills ?? []),
        ...(latestAnalysis?.programmingLanguages ?? []),
        ...(latestAnalysis?.frameworks ?? []),
        ...(latestAnalysis?.developerTools ?? []),
        ...(latestAnalysis?.databases ?? []),
        ...(latestAnalysis?.cloudTechnologies ?? []),
      ])
    );
    if (!extracted.length) {
      toast('Analyze a resume first to import technical skills automatically.', 'info');
      return;
    }
    const merged = Array.from(new Set([...currentSkills, ...extracted])).slice(0, 60);
    setCurrentSkills(merged);
    toast(`Imported ${extracted.length} skills from your latest resume analysis.`, 'success');
  };

  const handleAnalyze = async () => {
    setError(null);
    if (!targetRole.trim()) {
      setError('Please enter or select a target tech role.');
      return;
    }
    setLoading(true);
    try {
      const res = await analyzeSkillGapApi({
        targetDomain: selectedDomain.name,
        targetRole: targetRole.trim(),
        careerGoal: careerGoal.trim() || undefined,
        experienceLevel,
        currentSkills,
        resumeSummary: latestResume?.extractedText?.slice(0, 3500),
      });

      const initialStatuses: Record<string, SkillLearningStatus> = {};
      res.missingSkills.forEach((m) => {
        initialStatuses[m.name] = 'todo';
      });

      const saved = await addRoadmapRecord({
        targetDomain: res.targetDomain || selectedDomain.name,
        targetRole: res.targetRole,
        experienceLevel: res.experienceLevel,
        readinessScore: res.readinessScore,
        overallLevel: res.overallLevel,
        matchedSkills: res.matchedSkills,
        essentialSkills: res.essentialSkills,
        optionalSkills: res.optionalSkills,
        certifications: res.certifications,
        missingSkills: res.missingSkills,
        prioritySkills: res.prioritySkills,
        learningRoadmap: res.learningRoadmap,
        skillStatuses: initialStatuses,
      });

      setActiveRoadmap(saved);
      setExpandedSkill(saved.missingSkills[0]?.name ?? null);
      toast('Skill gap analysis & learning roadmap saved!', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate skill gap analysis.';
      setError(msg);
      toast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const updateSkillStatus = async (skillName: string, status: SkillLearningStatus) => {
    if (!roadmap) return;
    const nextStatuses = { ...roadmap.skillStatuses, [skillName]: status };
    const total = roadmap.matchedSkills.length + roadmap.missingSkills.length;
    const completedMissing = roadmap.missingSkills.filter((m) => nextStatuses[m.name] === 'completed').length;
    const newReadiness =
      total > 0 ? Math.min(100, Math.round(((roadmap.matchedSkills.length + completedMissing) / total) * 100)) : 0;

    setActiveRoadmap({ ...roadmap, skillStatuses: nextStatuses, readinessScore: newReadiness });
    await patchRoadmapProgress(roadmap.id, newReadiness, nextStatuses);
    toast(
      `Marked "${skillName}" as ${status === 'completed' ? 'Completed' : status === 'learning' ? 'Learning' : 'To Learn'}.`,
      'success'
    );
  };

  const completedCount = roadmap
    ? roadmap.missingSkills.filter((m) => roadmap.skillStatuses?.[m.name] === 'completed').length
    : 0;
  const learningCount = roadmap
    ? roadmap.missingSkills.filter((m) => roadmap.skillStatuses?.[m.name] === 'learning').length
    : 0;
  const todoCount = roadmap ? Math.max(0, roadmap.missingSkills.length - completedCount - learningCount) : 0;
  const totalMissing = roadmap?.missingSkills.length ?? 0;
  const progressPct = totalMissing > 0 ? Math.round((completedCount / totalMissing) * 100) : 0;

  const progressChartData = useMemo(
    () => [
      { label: 'Matched', count: roadmap?.matchedSkills.length ?? 0, color: '#16A34A' },
      { label: 'Completed', count: completedCount, color: '#059669' },
      { label: 'Learning', count: learningCount, color: '#2563EB' },
      { label: 'To Learn', count: todoCount, color: '#F59E0B' },
    ],
    [roadmap?.matchedSkills.length, completedCount, learningCount, todoCount]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-neutral-950 dark:text-white">
          Skill Gap &amp; Learning Plan
        </h1>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
          Identify missing technical skills, essential vs optional topics, verified docs, and a week-by-week roadmap for any tech role.
        </p>
      </div>

      {/* Input Card */}
      <section className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-4">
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white"
            >
              {TECH_DOMAINS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
              Target Tech Role
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                list="skill-roles-list"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="Select or type any tech role..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-900/15"
              />
              <datalist id="skill-roles-list">
                {selectedDomain.roles.map((r) => (
                  <option key={r} value={r} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
              Experience Level
            </label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value as typeof experienceLevel)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white"
            >
              <option value="Student">Student</option>
              <option value="Fresher">Fresher</option>
              <option value="Entry-level">Entry-level</option>
              <option value="Mid-level">Mid-level</option>
              <option value="Senior">Senior</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-8">
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
              Career Goal (Optional)
            </label>
            <input
              type="text"
              value={careerGoal}
              onChange={(e) => setCareerGoal(e.target.value)}
              placeholder="e.g. Crack campus placements in 3 months, pivot from QA to DevOps, build GenAI portfolio..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white"
            />
          </div>
          <div className="md:col-span-4">
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={loading}
              className="w-full h-[42px] px-5 rounded-full bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Building Roadmap...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Analyze Skill Gap
                </>
              )}
            </button>
          </div>
        </div>

        {/* Current Skills input */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Your Current Technical Skills ({currentSkills.length})
            </label>
            <button
              type="button"
              onClick={importFromResume}
              className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:underline"
            >
              Import tech stack from resume
            </button>
          </div>

          <div className="flex gap-2 mb-2.5">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkill();
                }
              }}
              placeholder="Add a language, framework, tool, or skill (e.g. Python, Docker, Kubernetes, Kotlin, SQL)..."
              className="flex-1 px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white"
            />
            <button
              type="button"
              onClick={addSkill}
              className="px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-sm font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center gap-1"
            >
              <Plus className="w-4 h-4" /> Add
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {currentSkills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-xs font-medium text-neutral-800 dark:text-neutral-200"
              >
                {skill}
                <button
                  type="button"
                  onClick={() => setCurrentSkills((prev) => prev.filter((s) => s !== skill))}
                  className="text-neutral-400 hover:text-red-500"
                  aria-label={`Remove ${skill}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>

        {error && (
          <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl px-3.5 py-2.5">
            {error}
          </p>
        )}
      </section>

      {!roadmap ? (
        <div className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-12 text-center">
          <BookOpen className="w-10 h-10 mx-auto text-neutral-400 mb-3" />
          <h3 className="text-base font-semibold text-neutral-900 dark:text-white">
            Generate your personalized tech learning plan
          </h3>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
            Select a domain and role above and click Analyze Skill Gap to get essential vs optional skills, verified documentation links, practice exercises, capstone ideas, and a weekly roadmap.
          </p>
        </div>
      ) : (
        <>
          {/* Overview Row with Readiness Gauge + Recharts Progress Bar */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section className="lg:col-span-6 bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 flex flex-col justify-between">
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <CircularScoreChart
                  score={roadmap.readinessScore}
                  label="Readiness"
                  size={156}
                  accentColor="#16A34A"
                  secondaryColor="#F59E0B"
                />
                <div className="flex-1 w-full space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-neutral-600 dark:text-neutral-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Matched Skills
                    </span>
                    <span className="font-bold text-neutral-950 dark:text-white tabular-nums">
                      {roadmap.matchedSkills.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-neutral-600 dark:text-neutral-300">
                      <AlertCircle className="w-4 h-4 text-amber-500" />
                      Missing Skills
                    </span>
                    <span className="font-bold text-neutral-950 dark:text-white tabular-nums">
                      {roadmap.missingSkills.length}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800">
                    <div className="flex justify-between text-xs text-neutral-500 mb-1.5">
                      <span>Completion ({completedCount}/{totalMissing})</span>
                      <span className="tabular-nums font-semibold">{progressPct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-neutral-500">
                      {roadmap.targetDomain ? `${roadmap.targetDomain} · ` : ''}{roadmap.targetRole}
                    </p>
                  </div>
                </div>
              </div>

              {roadmap.prioritySkills.length > 0 && (
                <div className="mt-5 flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100 text-xs font-medium">
                  <Lightbulb className="w-4 h-4 shrink-0 text-amber-500" />
                  <span>
                    Priority focus: <strong>{roadmap.prioritySkills.slice(0, 3).join(', ')}</strong>
                  </span>
                </div>
              )}
            </section>

            {/* Recharts Skill Distribution Chart */}
            <section className="lg:col-span-6 bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                  Learning Progress Breakdown
                </h2>
                <span className="text-[11px] text-neutral-400">Live tracker</span>
              </div>
              <div className="h-[175px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={progressChartData} margin={{ top: 8, right: 12, left: -24, bottom: 0 }}>
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: 'rgba(0,0,0,0.04)' }}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E5E7EB',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={44}>
                      {progressChartData.map((entry) => (
                        <Cell key={entry.label} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Essential vs Optional & Certifications */}
          {((roadmap.essentialSkills && roadmap.essentialSkills.length > 0) ||
            (roadmap.optionalSkills && roadmap.optionalSkills.length > 0) ||
            (roadmap.certifications && roadmap.certifications.length > 0)) && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-5">
                <h3 className="text-xs font-semibold text-neutral-900 dark:text-white mb-2.5">Essential Skills</h3>
                <div className="flex flex-wrap gap-1.5">
                  {(roadmap.essentialSkills ?? []).map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-lg bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-[11.5px] font-medium"
                    >
                      {s}
                    </span>
                  ))}
                  {!(roadmap.essentialSkills?.length) && <span className="text-xs text-neutral-400">Listed below</span>}
                </div>
              </div>

              <div className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-5">
                <h3 className="text-xs font-semibold text-neutral-900 dark:text-white mb-2.5">Optional / Bonus Skills</h3>
                <div className="flex flex-wrap gap-1.5">
                  {(roadmap.optionalSkills ?? []).map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 text-[11.5px] font-medium"
                    >
                      {s}
                    </span>
                  ))}
                  {!(roadmap.optionalSkills?.length) && <span className="text-xs text-neutral-400">None flagged</span>}
                </div>
              </div>

              <div className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-5">
                <h3 className="text-xs font-semibold text-neutral-900 dark:text-white flex items-center gap-1.5 mb-2.5">
                  <Award className="w-3.5 h-3.5 text-amber-500" />
                  Recommended Certifications
                </h3>
                <ul className="space-y-1 text-xs text-neutral-600 dark:text-neutral-300">
                  {(roadmap.certifications?.length ? roadmap.certifications : selectedDomain.certifications).map((cert) => (
                    <li key={cert} className="truncate">· {cert}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* View Switcher Tabs */}
          <div className="flex items-center gap-2 border-b border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setActiveTab('gaps')}
              className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
                activeTab === 'gaps'
                  ? 'border-neutral-950 dark:border-white text-neutral-950 dark:text-white'
                  : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
              }`}
            >
              Skill Gap Breakdown ({roadmap.missingSkills.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('roadmap')}
              className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
                activeTab === 'roadmap'
                  ? 'border-neutral-950 dark:border-white text-neutral-950 dark:text-white'
                  : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
              }`}
            >
              Learning Roadmap &amp; Plan ({roadmap.learningRoadmap.length} Weeks)
            </button>
          </div>

          {activeTab === 'gaps' ? (
            <section className="space-y-3">
              {roadmap.missingSkills.map((skill) => {
                const status = roadmap.skillStatuses?.[skill.name] ?? 'todo';
                const isOpen = expandedSkill === skill.name;
                return (
                  <div
                    key={skill.name}
                    className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl overflow-hidden"
                  >
                    <div className="p-5 flex flex-wrap items-center justify-between gap-4">
                      <button
                        type="button"
                        onClick={() => setExpandedSkill(isOpen ? null : skill.name)}
                        className="flex-1 min-w-[220px] text-left flex items-center gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-neutral-950 dark:text-white">
                              {skill.name}
                            </h3>
                            <span
                              className={`text-xs font-medium ${
                                skill.priority === 'High'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : skill.priority === 'Low'
                                    ? 'text-neutral-500'
                                    : 'text-blue-600 dark:text-blue-400'
                              }`}
                            >
                              · {skill.priority} priority
                            </span>
                            <span className="text-xs text-neutral-500 dark:text-neutral-400">
                              · {skill.isOptional ? 'Optional' : 'Essential'} · {skill.difficulty || skill.requiredLevel} · {skill.durationEstimate}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 line-clamp-1">
                            {skill.whatItIsUsedFor || skill.importance}
                          </p>
                        </div>
                        {isOpen ? (
                          <ChevronUp className="w-5 h-5 text-neutral-400 shrink-0 ml-auto" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-neutral-400 shrink-0 ml-auto" />
                        )}
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateSkillStatus(skill.name, status === 'learning' ? 'todo' : 'learning')}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                            status === 'learning'
                              ? 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/50 dark:border-blue-800 dark:text-blue-300'
                              : 'border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                          }`}
                        >
                          {status === 'learning' ? 'Learning' : 'Mark Learning'}
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSkillStatus(skill.name, status === 'completed' ? 'todo' : 'completed')}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                            status === 'completed'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 hover:opacity-90'
                          }`}
                        >
                          {status === 'completed' ? 'Completed' : 'Mark Completed'}
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="px-5 pb-5 pt-4 border-t border-neutral-100 dark:border-neutral-800 grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
                        <div className="space-y-3">
                          <div>
                            <h4 className="text-xs font-semibold text-neutral-500 mb-1">What it is used for</h4>
                            <p className="text-neutral-700 dark:text-neutral-300 text-xs leading-relaxed">
                              {skill.whatItIsUsedFor || skill.importance}
                            </p>
                          </div>
                          <div>
                            <h4 className="text-xs font-semibold text-neutral-500 mb-1">What to learn</h4>
                            <p className="text-neutral-700 dark:text-neutral-300 text-xs leading-relaxed">
                              {skill.whatToLearn}
                            </p>
                          </div>
                          {skill.topicsToLearn && skill.topicsToLearn.length > 0 && (
                            <div>
                              <h4 className="text-xs font-semibold text-neutral-500 mb-1">Key Topics</h4>
                              <ul className="list-disc pl-4 space-y-1 text-xs text-neutral-700 dark:text-neutral-300">
                                {skill.topicsToLearn.map((t, i) => (
                                  <li key={i}>{t}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {skill.practiceExercises && skill.practiceExercises.length > 0 && (
                            <div>
                              <h4 className="text-xs font-semibold text-neutral-500 mb-1">Practice Exercises</h4>
                              <ul className="list-disc pl-4 space-y-1 text-xs text-neutral-700 dark:text-neutral-300">
                                {skill.practiceExercises.map((ex, i) => (
                                  <li key={i}>{ex}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {skill.projects?.length > 0 && (
                            <div>
                              <h4 className="text-xs font-semibold text-neutral-500 mb-1">Mini Projects</h4>
                              <ul className="list-disc pl-4 space-y-1 text-xs text-neutral-700 dark:text-neutral-300">
                                {skill.projects.map((p, i) => (
                                  <li key={i}>{p}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {skill.majorProjects && skill.majorProjects.length > 0 && (
                            <div>
                              <h4 className="text-xs font-semibold text-neutral-500 mb-1">Major / Capstone Project</h4>
                              <ul className="list-disc pl-4 space-y-1 text-xs text-neutral-700 dark:text-neutral-300">
                                {skill.majorProjects.map((p, i) => (
                                  <li key={i}>{p}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>

                        <div className="space-y-3">
                          {skill.documentationUrl && (
                            <a
                              href={skill.documentationUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 text-xs font-semibold text-neutral-900 dark:text-white"
                            >
                              <span>Official Docs &amp; Reference Search</span>
                              <ExternalLink className="w-3.5 h-3.5 text-neutral-400" />
                            </a>
                          )}

                          {skill.courses?.length > 0 && (
                            <div>
                              <h4 className="text-xs font-semibold text-neutral-500 mb-1.5">Recommended Courses</h4>
                              <div className="space-y-1.5">
                                {skill.courses.map((c, i) => (
                                  <a
                                    key={i}
                                    href={c.searchUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-neutral-50 dark:bg-neutral-800/60 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-medium text-neutral-800 dark:text-neutral-200"
                                  >
                                    <span className="truncate">
                                      {c.title} · {c.provider}
                                      {c.costLabel ? ` (${c.costLabel})` : ''}
                                    </span>
                                    <ExternalLink className="w-3.5 h-3.5 shrink-0 text-neutral-400" />
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}

                          {skill.tutorials?.length > 0 && (
                            <div>
                              <h4 className="text-xs font-semibold text-neutral-500 mb-1.5">Tutorials (Search Links)</h4>
                              <div className="space-y-1.5">
                                {skill.tutorials.map((t, i) => (
                                  <a
                                    key={i}
                                    href={t.searchUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-neutral-50 dark:bg-neutral-800/60 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-medium text-neutral-800 dark:text-neutral-200"
                                  >
                                    <span className="truncate">{t.title} · {t.provider}</span>
                                    <ExternalLink className="w-3.5 h-3.5 shrink-0 text-neutral-400" />
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}

                          {skill.interviewQuestions?.length > 0 && (
                            <div>
                              <h4 className="text-xs font-semibold text-neutral-500 mb-1">Technical Interview Questions</h4>
                              <ul className="list-disc pl-4 space-y-1 text-xs text-neutral-700 dark:text-neutral-300">
                                {skill.interviewQuestions.map((q, i) => (
                                  <li key={i}>{q}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          ) : (
            <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {roadmap.learningRoadmap.map((week) => (
                <article
                  key={week.week}
                  className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-5 flex flex-col gap-3"
                >
                  <div>
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      Week {week.week}
                    </span>
                    <h3 className="text-sm font-bold text-neutral-950 dark:text-white mt-0.5">
                      {week.title}
                    </h3>
                  </div>

                  {week.skills.length > 0 && (
                    <p className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                      {week.skills.join(' · ')}
                    </p>
                  )}

                  <ul className="list-disc pl-4 space-y-1 text-xs text-neutral-600 dark:text-neutral-400 flex-1">
                    {week.tasks.map((task, idx) => (
                      <li key={idx}>{task}</li>
                    ))}
                  </ul>

                  {week.resources.length > 0 && (
                    <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800">
                      <p className="text-[11px] font-semibold text-neutral-500">Resources</p>
                      <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-0.5">
                        {week.resources.join(' · ')}
                      </p>
                    </div>
                  )}

                  {week.projects.length > 0 && (
                    <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800">
                      <p className="text-[11px] font-semibold text-neutral-500">Milestone Project</p>
                      <p className="text-xs text-neutral-800 dark:text-neutral-200 mt-0.5">
                        {week.projects[0]}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
};

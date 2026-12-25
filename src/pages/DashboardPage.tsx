import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileText,
  Flame,
  FolderKanban,
  GraduationCap,
  Lightbulb,
  RefreshCw,
  Star,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SAMPLE_JOB_LISTINGS } from '../data/demoData';
import { findDomainById, findDomainByRole, TECH_DOMAINS } from '../data/techDomains';
import { CircularScoreChart } from '../components/ui/CircularScoreChart';

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diff / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export const DashboardPage: React.FC = () => {
  const {
    user,
    profile,
    applications,
    analyses,
    roadmaps,
    savedJobs,
    latestAnalysis,
    latestRoadmap,
    dataLoading,
    updateUserProfileState,
    toast,
  } = useApp();
  const navigate = useNavigate();

  const [savingGoal, setSavingGoal] = useState(false);

  const fullName = profile?.fullName || user?.name || 'there';
  const firstName = fullName.split(' ')[0];

  const activeDomain = useMemo(() => {
    if (profile?.targetDomain) {
      return TECH_DOMAINS.find((d) => d.name === profile.targetDomain || d.id === profile.targetDomain) ?? findDomainByRole(profile.targetRole);
    }
    return findDomainByRole(profile?.targetRole || latestAnalysis?.targetRole);
  }, [profile?.targetDomain, profile?.targetRole, latestAnalysis?.targetRole]);

  const activeRole = profile?.targetRole || latestAnalysis?.targetRole || activeDomain.roles[0];

  const handleDomainChange = async (domainId: string) => {
    const nextDomain = findDomainById(domainId);
    if (!profile) return;
    setSavingGoal(true);
    try {
      await updateUserProfileState({
        ...profile,
        targetDomain: nextDomain.name,
        targetRole: nextDomain.roles[0],
      });
      toast(`Focus switched to ${nextDomain.shortName}.`, 'success');
    } catch {
      toast('Could not update target domain right now.', 'error');
    } finally {
      setSavingGoal(false);
    }
  };

  const handleRoleChange = async (nextRole: string) => {
    if (!profile) return;
    setSavingGoal(true);
    try {
      await updateUserProfileState({
        ...profile,
        targetDomain: activeDomain.name,
        targetRole: nextRole,
      });
      toast(`Target role updated to ${nextRole}.`, 'success');
    } catch {
      toast('Could not update target role right now.', 'error');
    } finally {
      setSavingGoal(false);
    }
  };

  const totalApplications = applications.length;
  const matchScore = latestAnalysis?.matchScore ?? 0;

  const missingList = latestRoadmap?.missingSkills ?? [];
  const completedSkillsCount = latestRoadmap
    ? missingList.filter((s) => latestRoadmap.skillStatuses?.[s.name] === 'completed').length
    : 0;
  const skillsToLearn = latestRoadmap
    ? missingList.filter((s) => (latestRoadmap.skillStatuses?.[s.name] ?? 'todo') !== 'completed').length
    : latestAnalysis?.missingSkills.length ?? 0;
  const learningProgress =
    latestRoadmap && missingList.length > 0
      ? Math.round((completedSkillsCount / missingList.length) * 100)
      : latestRoadmap?.readinessScore ?? 0;

  const domainJobsCount = SAMPLE_JOB_LISTINGS.filter(
    (j) => j.domainId === activeDomain.id || j.jobType === 'Full-time'
  ).length;
  const recommendedJobsCount = Math.max(domainJobsCount, SAMPLE_JOB_LISTINGS.length) + savedJobs.length;
  const internshipTemplatesCount = SAMPLE_JOB_LISTINGS.filter(
    (j) => j.jobType === 'Internship' || j.jobType === 'Placement'
  ).length;

  // Build real recent activity feed from user records
  const activityItems: Array<{
    id: string;
    icon: 'app' | 'resume' | 'skill' | 'saved';
    title: string;
    subtitle: string;
    time: string;
    route: string;
  }> = [
    ...applications.slice(0, 3).map((a) => ({
      id: `app_${a.id}`,
      icon: 'app' as const,
      title: a.jobTitle,
      subtitle: `${a.status} · ${a.company}`,
      time: a.updatedAt,
      route: '/applications',
    })),
    ...analyses.slice(0, 2).map((a) => ({
      id: `ana_${a.id}`,
      icon: 'resume' as const,
      title: 'Resume Analysis Completed',
      subtitle: `${a.targetRole} · ${a.matchScore}% match`,
      time: a.createdAt,
      route: '/resume',
    })),
    ...roadmaps.slice(0, 2).map((r) => ({
      id: `map_${r.id}`,
      icon: 'skill' as const,
      title: 'Skill Gap Report Ready',
      subtitle: `${r.targetRole} · ${r.readinessScore}% readiness`,
      time: r.updatedAt,
      route: '/skills',
    })),
    ...savedJobs.slice(0, 2).map((s) => ({
      id: `sav_${s.id}`,
      icon: 'saved' as const,
      title: `Saved: ${s.jobTitle}`,
      subtitle: s.company,
      time: s.savedAt,
      route: '/jobs',
    })),
  ]
    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    .slice(0, 4);

  const feedbackText = latestAnalysis
    ? latestAnalysis.matchScore >= 80
      ? 'Strong technical match! Your resume aligns closely with core requirements.'
      : latestAnalysis.matchScore >= 55
        ? 'Solid foundation. Closing the highlighted tech skill gaps will lift your readiness.'
        : 'Early match. Follow the Skill Gap roadmap to build core domain competencies.'
    : 'Upload your resume to get an AI-estimated match score across languages, frameworks, and projects.';

  const aiSuggestions = latestAnalysis?.improvementSteps?.length
    ? latestAnalysis.improvementSteps.slice(0, 3)
    : [
        activeDomain.careerTip,
        `Run a Skill Gap analysis for ${activeRole} to get a week-by-week learning roadmap.`,
        'Add your GitHub repositories and deployed project links under Profile.',
      ];

  if (dataLoading && !latestAnalysis && applications.length === 0) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 rounded-2xl bg-neutral-200/70 dark:bg-neutral-800/70" />
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-neutral-200/70 dark:bg-neutral-800/70" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 h-72 rounded-2xl bg-neutral-200/70 dark:bg-neutral-800/70" />
          <div className="lg:col-span-4 h-72 rounded-2xl bg-neutral-200/70 dark:bg-neutral-800/70" />
          <div className="lg:col-span-3 h-72 rounded-2xl bg-neutral-200/70 dark:bg-neutral-800/70" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {user?.isDemo && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/70 text-sm text-amber-900 dark:text-amber-100">
          <span>
            <strong>Demo Mode:</strong> You are viewing clearly labeled sample data stored locally in your browser.
          </span>
          <button
            onClick={() => navigate('/settings')}
            className="text-xs font-semibold underline underline-offset-4 hover:opacity-80"
          >
            Manage account
          </button>
        </div>
      )}

      {/* Header + Quick Domain & Target Role Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-[32px] font-bold tracking-tight text-neutral-950 dark:text-white leading-tight">
            Welcome Back, {firstName}!
          </h1>
          <p className="mt-1 text-[15px] text-neutral-500 dark:text-neutral-400">
            Build your skills. Find your dream tech career.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-2">
          <div className="flex items-center gap-2 px-2">
            <Compass className="w-4 h-4 text-neutral-500 shrink-0" />
            <select
              value={activeDomain.id}
              disabled={savingGoal || !profile}
              onChange={(e) => handleDomainChange(e.target.value)}
              aria-label="Target technology domain"
              className="bg-transparent text-xs sm:text-[13px] font-semibold text-neutral-900 dark:text-white focus:outline-none py-1 pr-2 max-w-[220px]"
            >
              {TECH_DOMAINS.map((d) => (
                <option key={d.id} value={d.id} className="text-neutral-900">
                  {d.shortName}
                </option>
              ))}
            </select>
          </div>
          <div className="hidden sm:block w-px h-6 bg-neutral-200 dark:bg-neutral-800" />
          <div className="px-2">
            <select
              value={activeDomain.roles.includes(activeRole) ? activeRole : activeDomain.roles[0]}
              disabled={savingGoal || !profile}
              onChange={(e) => handleRoleChange(e.target.value)}
              aria-label="Target tech role"
              className="bg-transparent text-xs sm:text-[13px] font-medium text-neutral-700 dark:text-neutral-200 focus:outline-none py-1 pr-2 max-w-[210px]"
            >
              {activeDomain.roles.map((role) => (
                <option key={role} value={role} className="text-neutral-900">
                  {role}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 6 KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <button
          onClick={() => navigate('/resume')}
          className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-4 flex flex-col items-center text-center hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
        >
          <div className="w-9 h-9 rounded-full bg-neutral-950 dark:bg-white text-amber-400 dark:text-amber-500 flex items-center justify-center mb-2">
            <Star className="w-[17px] h-[17px] fill-current" />
          </div>
          <span className="text-xl font-bold text-neutral-950 dark:text-white tabular-nums leading-none">
            {latestAnalysis ? `${matchScore}%` : '—'}
          </span>
          <span className="mt-1.5 text-[11.5px] font-medium text-neutral-500 dark:text-neutral-400">
            Resume Match
          </span>
        </button>

        <button
          onClick={() => navigate('/jobs')}
          className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-4 flex flex-col items-center text-center hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
        >
          <div className="w-9 h-9 rounded-full bg-orange-50 dark:bg-orange-950/40 text-orange-500 flex items-center justify-center mb-2">
            <Flame className="w-[18px] h-[18px] fill-current" />
          </div>
          <span className="text-xl font-bold text-neutral-950 dark:text-white tabular-nums leading-none">
            {recommendedJobsCount}
          </span>
          <span className="mt-1.5 text-[11.5px] font-medium text-neutral-500 dark:text-neutral-400">
            Tech Job Templates
          </span>
        </button>

        <button
          onClick={() => navigate('/jobs')}
          className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-4 flex flex-col items-center text-center hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
        >
          <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-2">
            <GraduationCap className="w-[18px] h-[18px]" />
          </div>
          <span className="text-xl font-bold text-neutral-950 dark:text-white tabular-nums leading-none">
            {internshipTemplatesCount}
          </span>
          <span className="mt-1.5 text-[11.5px] font-medium text-neutral-500 dark:text-neutral-400">
            Internships &amp; Campus
          </span>
        </button>

        <button
          onClick={() => navigate('/skills')}
          className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-4 flex flex-col items-center text-center hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
        >
          <div className="w-9 h-9 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 flex items-center justify-center mb-2">
            <RefreshCw className="w-[16px] h-[16px]" />
          </div>
          <span className="text-xl font-bold text-neutral-950 dark:text-white tabular-nums leading-none">
            {skillsToLearn}
          </span>
          <span className="mt-1.5 text-[11.5px] font-medium text-neutral-500 dark:text-neutral-400">
            Skills to Learn
          </span>
        </button>

        <button
          onClick={() => navigate('/skills')}
          className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-4 flex flex-col items-center text-center hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
        >
          <div className="w-9 h-9 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-2">
            <TrendingUp className="w-[17px] h-[17px]" />
          </div>
          <span className="text-xl font-bold text-neutral-950 dark:text-white tabular-nums leading-none">
            {latestRoadmap ? `${learningProgress}%` : '—'}
          </span>
          <span className="mt-1.5 text-[11.5px] font-medium text-neutral-500 dark:text-neutral-400">
            Learning Progress
          </span>
        </button>

        <button
          onClick={() => navigate('/applications')}
          className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-4 flex flex-col items-center text-center hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
        >
          <div className="w-9 h-9 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 flex items-center justify-center mb-2">
            <Briefcase className="w-[16px] h-[16px]" />
          </div>
          <span className="text-xl font-bold text-neutral-950 dark:text-white tabular-nums leading-none">
            {totalApplications}
          </span>
          <span className="mt-1.5 text-[11.5px] font-medium text-neutral-500 dark:text-neutral-400">
            Total Applications
          </span>
        </button>
      </div>

      {/* Main 3-Column Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Your Resume Match Card */}
        <section className="lg:col-span-5 bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-5">
              <div>
                <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
                  Your Resume Match
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {latestAnalysis?.targetRole || activeRole}
                </p>
              </div>
              {latestAnalysis?.isDemo && (
                <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                  Demo Sample
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              <CircularScoreChart
                score={matchScore}
                label="Match Score"
                size={156}
                accentColor={matchScore >= 70 ? '#16A34A' : matchScore >= 45 ? '#F59E0B' : '#94A3B8'}
              />

              <div className="flex-1 w-full space-y-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-neutral-600 dark:text-neutral-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    Skills Matched
                  </span>
                  <span className="font-semibold text-neutral-950 dark:text-white tabular-nums">
                    {latestAnalysis ? latestAnalysis.matchedSkills.length : 0}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-neutral-600 dark:text-neutral-300">
                    <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                    Missing Skills
                  </span>
                  <span className="font-semibold text-neutral-950 dark:text-white tabular-nums">
                    {latestAnalysis ? latestAnalysis.missingSkills.length : 0}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-neutral-600 dark:text-neutral-300">
                    <GraduationCap className="w-4 h-4 text-emerald-600 shrink-0" />
                    Education Match
                  </span>
                  <span className="font-semibold text-neutral-950 dark:text-white tabular-nums">
                    {latestAnalysis ? `${latestAnalysis.educationScore}%` : '—'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-neutral-600 dark:text-neutral-300">
                    <Briefcase className="w-4 h-4 text-emerald-600 shrink-0" />
                    Experience Match
                  </span>
                  <span className="font-semibold text-neutral-950 dark:text-white tabular-nums">
                    {latestAnalysis ? `${latestAnalysis.experienceScore}%` : '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 text-xs font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>{feedbackText}</span>
            </div>

            <button
              onClick={() => navigate('/resume')}
              className="w-full py-2.5 px-4 rounded-full border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-sm font-semibold text-neutral-900 dark:text-white flex items-center justify-center gap-2 transition-colors"
            >
              {latestAnalysis ? 'Open Resume Analyzer' : 'Analyze Your Resume'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Find Jobs with AI Card */}
        <section className="lg:col-span-4 bg-[#EEF3FA] dark:bg-[#171B26] border border-neutral-200/70 dark:border-neutral-800 rounded-2xl p-6 flex flex-col justify-between overflow-hidden relative">
          <div className="relative z-10 max-w-[240px]">
            <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
              Find Jobs with AI
            </h2>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              Search live tech jobs, internships, and placements across all 15 technology domains.
            </p>
            <button
              onClick={() => navigate('/jobs')}
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              Find Jobs Now
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-4 flex justify-end">
            <img
              src="/src/assets/images/ai_robot_helper_1798180747556.jpg"
              alt="Friendly AI career assistant robot working on a laptop"
              referrerPolicy="no-referrer"
              className="w-44 h-44 rounded-2xl object-cover border border-white/60 dark:border-white/10 shadow-sm"
            />
          </div>
        </section>

        {/* Recent Activity Card */}
        <section className="lg:col-span-3 bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
              Recent Activity
            </h2>
            <button
              onClick={() => navigate('/applications')}
              className="text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white flex items-center gap-1 whitespace-nowrap"
            >
              View All
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {activityItems.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-2">
              <div className="w-11 h-11 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 flex items-center justify-center mb-3">
                <FolderKanban className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
                No activity yet
              </p>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                Analyze a resume, run a skill gap check, or track a tech application to see updates here.
              </p>
            </div>
          ) : (
            <ul className="space-y-3.5 flex-1">
              {activityItems.map((item) => {
                const iconEl =
                  item.icon === 'app' ? (
                    <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <Briefcase className="w-4 h-4" />
                    </div>
                  ) : item.icon === 'resume' ? (
                    <div className="w-9 h-9 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                  ) : item.icon === 'skill' ? (
                    <div className="w-9 h-9 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                      <BarChart3 className="w-4 h-4" />
                    </div>
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                      <Star className="w-4 h-4" />
                    </div>
                  );

                return (
                  <li key={item.id}>
                    <button
                      onClick={() => navigate(item.route)}
                      className="w-full flex items-start gap-3 text-left p-2 -mx-2 rounded-xl hover:bg-neutral-50 dark:hover:bg-neutral-800/60 transition-colors"
                    >
                      {iconEl}
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-semibold text-neutral-900 dark:text-white truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                          {item.subtitle}
                        </p>
                        <p className="text-[11px] text-neutral-400 dark:text-neutral-500 mt-0.5">
                          {timeAgo(item.time)}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Bottom 2x2 Analytical Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Skill Gap Summary */}
        <section className="lg:col-span-5 bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                  Skill Gap Summary
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {activeDomain.shortName} · {activeRole}
                </p>
              </div>
              <button
                onClick={() => navigate('/skills')}
                className="text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white flex items-center gap-1"
              >
                Open Plan <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {latestRoadmap ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-medium text-neutral-600 dark:text-neutral-300">
                  <span>Roadmap Readiness</span>
                  <span className="tabular-nums font-semibold text-neutral-950 dark:text-white">
                    {latestRoadmap.readinessScore}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all"
                    style={{ width: `${Math.min(100, Math.max(0, latestRoadmap.readinessScore))}%` }}
                  />
                </div>
                <div className="pt-2 space-y-2">
                  {latestRoadmap.missingSkills.slice(0, 3).map((sk) => {
                    const st = latestRoadmap.skillStatuses?.[sk.name] ?? 'todo';
                    return (
                      <div
                        key={sk.name}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-neutral-100 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/40"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-neutral-900 dark:text-white truncate">{sk.name}</p>
                          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                            {sk.priority} priority · {sk.durationEstimate}
                          </p>
                        </div>
                        <span
                          className={`text-[11px] font-medium shrink-0 ${
                            st === 'completed'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : st === 'learning'
                                ? 'text-blue-600 dark:text-blue-400'
                                : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {st === 'completed' ? 'Completed' : st === 'learning' ? 'Learning' : 'To Learn'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Core skills commonly expected for {activeDomain.shortName} roles:
                </p>
                <div className="flex flex-wrap gap-2">
                  {activeDomain.coreSkills.slice(0, 8).map((skill) => (
                    <span
                      key={skill}
                      className="px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Recommended Courses (Verified Platform Links) */}
        <section className="lg:col-span-4 bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-neutral-500" />
              Recommended Courses
            </h2>
          </div>
          <ul className="space-y-2.5">
            {activeDomain.courses.slice(0, 4).map((course) => (
              <li key={course.title}>
                <a
                  href={course.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-neutral-100 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-neutral-900 dark:text-white truncate">
                      {course.title}
                    </p>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      {course.provider} · {course.costLabel}
                    </p>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        </section>

        {/* AI Career Suggestions */}
        <section className="lg:col-span-3 bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white flex items-center gap-2 mb-4">
              <Lightbulb className="w-4 h-4 text-amber-500" />
              AI Suggestions
            </h2>
            <ul className="space-y-3 text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {aiSuggestions.map((tip, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-neutral-900 dark:bg-white mt-1.5 shrink-0" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
          <button
            onClick={() => navigate('/assistant')}
            className="mt-5 w-full py-2 px-4 rounded-full bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5"
          >
            Ask AI Career Assistant
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>
      </div>

      {/* Recommended Technology Roles in Selected Domain */}
      <section className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
              Recommended Roles · {activeDomain.name}
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Select any role to switch your active target goal across Dashboard, Resume Analyzer, and Skill Gap.
            </p>
          </div>
          <button
            onClick={() => navigate('/jobs')}
            className="text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:underline flex items-center gap-1"
          >
            Explore jobs <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {activeDomain.roles.slice(0, 8).map((role) => {
            const isSelected = role === activeRole;
            return (
              <button
                key={role}
                onClick={() => handleRoleChange(role)}
                disabled={savingGoal}
                className={`text-left px-3.5 py-2.5 rounded-xl border text-[13px] font-medium transition-colors flex items-center justify-between gap-2 ${
                  isSelected
                    ? 'bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 border-neutral-900 dark:border-white'
                    : 'border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800/60'
                }`}
              >
                <span className="truncate">{role}</span>
                {isSelected && <CheckCircle2 className="w-4 h-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};

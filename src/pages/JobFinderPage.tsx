import React, { useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SAMPLE_JOB_LISTINGS } from '../data/demoData';
import { findDomainById, TECH_DOMAINS } from '../data/techDomains';
import { findJobsApi, matchJobApi, type FindJobsApiResponse } from '../services/aiService';
import type { JobListing, JobMatchResult } from '../types';

function computeLocalSkillOverlap(
  job: JobListing,
  userSkills: string[]
): { score: number; matched: string[]; missing: string[] } {
  if (!userSkills.length) return { score: 0, matched: [], missing: job.requiredSkills };
  const lower = userSkills.map((s) => s.toLowerCase());
  const matched: string[] = [];
  const missing: string[] = [];
  job.requiredSkills.forEach((req) => {
    const r = req.toLowerCase();
    const hit = lower.some((u) => u.includes(r) || r.includes(u));
    if (hit) matched.push(req);
    else missing.push(req);
  });
  const score = job.requiredSkills.length ? Math.round((matched.length / job.requiredSkills.length) * 100) : 0;
  return { score, matched, missing };
}

export const JobFinderPage: React.FC = () => {
  const {
    profile,
    latestAnalysis,
    latestResume,
    savedJobs,
    toggleSaveJob,
    addApplicationRecord,
    globalSearch,
    setGlobalSearch,
    toast,
  } = useApp();

  const [domainFilter, setDomainFilter] = useState('All');
  const [countryFilter, setCountryFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [langFilter, setLangFilter] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [typeTab, setTypeTab] = useState<'All' | 'Internship' | 'Full-time' | 'Part-time' | 'Placement' | 'Contract'>('All');
  const [workMode, setWorkMode] = useState<'All' | 'Remote' | 'Hybrid' | 'On-site'>('All');
  const [expFilter, setExpFilter] = useState<'All' | 'Freshers' | 'Entry-level' | 'Experienced'>('All');
  const [sortBy, setSortBy] = useState<'relevance' | 'title'>('relevance');

  const [selectedJob, setSelectedJob] = useState<JobListing>(SAMPLE_JOB_LISTINGS[0]);
  const [matchResults, setMatchResults] = useState<Record<string, JobMatchResult>>({});
  const [matchingId, setMatchingId] = useState<string | null>(null);

  // Live Google Search Grounded Job Finder
  const [liveSearching, setLiveSearching] = useState(false);
  const [liveResult, setLiveResult] = useState<FindJobsApiResponse | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);

  // Custom JD Match Modal
  const [customOpen, setCustomOpen] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customCompany, setCustomCompany] = useState('');
  const [customJD, setCustomJD] = useState('');
  const [customLoading, setCustomLoading] = useState(false);
  const [customMatch, setCustomMatch] = useState<JobMatchResult | null>(null);

  const candidateSkills = useMemo(() => {
    const merged = [
      ...(profile?.skills ?? []),
      ...(profile?.programmingLanguages ?? []),
      ...(profile?.frameworks ?? []),
      ...(profile?.tools ?? []),
      ...(profile?.databases ?? []),
      ...(profile?.cloudSkills ?? []),
      ...(latestAnalysis?.matchedSkills ?? []),
    ];
    return Array.from(new Set(merged));
  }, [profile, latestAnalysis?.matchedSkills]);

  const filteredJobs = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    const country = countryFilter.trim().toLowerCase();
    const state = stateFilter.trim().toLowerCase();
    const city = cityFilter.trim().toLowerCase();
    const lang = langFilter.trim().toLowerCase();
    const comp = companyFilter.trim().toLowerCase();

    return SAMPLE_JOB_LISTINGS.filter((j) => {
      if (domainFilter !== 'All' && j.domainId !== domainFilter) return false;
      if (typeTab !== 'All' && j.jobType !== typeTab) return false;
      if (workMode !== 'All' && j.workMode !== workMode) return false;
      if (expFilter !== 'All' && j.experienceLevel !== expFilter) return false;
      if (country && !(j.country || '').toLowerCase().includes(country) && !j.location.toLowerCase().includes(country)) {
        return false;
      }
      if (state && !(j.state || '').toLowerCase().includes(state) && !j.location.toLowerCase().includes(state)) {
        return false;
      }
      if (city && !(j.city || '').toLowerCase().includes(city) && !j.location.toLowerCase().includes(city)) {
        return false;
      }
      if (lang) {
        const stack = `${j.requiredSkills.join(' ')} ${j.preferredSkills.join(' ')} ${j.jobTitle} ${j.about}`.toLowerCase();
        if (!stack.includes(lang)) return false;
      }
      if (comp && !j.company.toLowerCase().includes(comp)) return false;
      if (q) {
        const hay = `${j.jobTitle} ${j.domainName || ''} ${j.company} ${j.location} ${j.requiredSkills.join(' ')} ${j.preferredSkills.join(' ')} ${j.about}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'title') return a.jobTitle.localeCompare(b.jobTitle);
      const scoreA = computeLocalSkillOverlap(a, candidateSkills).score;
      const scoreB = computeLocalSkillOverlap(b, candidateSkills).score;
      return scoreB - scoreA;
    });
  }, [globalSearch, domainFilter, countryFilter, stateFilter, cityFilter, langFilter, companyFilter, typeTab, workMode, expFilter, sortBy, candidateSkills]);

  const isSaved = (job: JobListing) =>
    savedJobs.some((s) => s.jobTitle === job.jobTitle && s.company === job.company);

  const handleLiveSearch = async () => {
    setLiveError(null);
    setLiveSearching(true);
    try {
      const domainName = domainFilter !== 'All' ? findDomainById(domainFilter).name : '';
      const res = await findJobsApi({
        query: globalSearch.trim() || profile?.targetRole || latestAnalysis?.targetRole || (domainName ? `${domainName} roles` : 'Software Engineer'),
        domain: domainName,
        location: countryFilter.trim() || profile?.preferredLocation || '',
        state: stateFilter.trim(),
        city: cityFilter.trim(),
        languageOrFramework: langFilter.trim(),
        company: companyFilter.trim(),
        jobType: typeTab,
        workMode,
        experienceLevel: expFilter,
        skills: candidateSkills.slice(0, 15),
      });
      setLiveResult(res);
      toast('Live tech job search results loaded.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to search live jobs right now.';
      setLiveError(msg);
      toast(msg, 'error');
    } finally {
      setLiveSearching(false);
    }
  };

  const handleAnalyzeMatch = async (job: JobListing) => {
    setMatchingId(job.id);
    try {
      const res = await matchJobApi({
        jobTitle: job.jobTitle,
        company: job.company,
        jobDescription: `${job.about}\nResponsibilities:\n${job.responsibilities.join('\n')}`,
        requiredSkills: [...job.requiredSkills, ...job.preferredSkills],
        userSkills: candidateSkills,
        education: profile?.education || profile?.degree,
        experienceLevel: profile?.experienceLevel,
        resumeText: latestResume?.extractedText?.slice(0, 5000),
      });
      setMatchResults((prev) => ({ ...prev, [job.id]: res }));
      toast('AI match evaluation updated!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not analyze job match.', 'error');
    } finally {
      setMatchingId(null);
    }
  };

  const handleCustomMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim() || !customJD.trim()) return;
    setCustomLoading(true);
    setCustomMatch(null);
    try {
      const res = await matchJobApi({
        jobTitle: customTitle.trim(),
        company: customCompany.trim() || 'Target Employer',
        jobDescription: customJD.trim(),
        requiredSkills: [],
        userSkills: candidateSkills,
        education: profile?.education,
        experienceLevel: profile?.experienceLevel,
        resumeText: latestResume?.extractedText?.slice(0, 5000),
      });
      setCustomMatch(res);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not evaluate job description.', 'error');
    } finally {
      setCustomLoading(false);
    }
  };

  const handleTrackApplication = async (job: JobListing) => {
    const overlap = computeLocalSkillOverlap(job, candidateSkills);
    await addApplicationRecord({
      jobTitle: job.jobTitle,
      company: job.company,
      location: `${job.location} · ${job.workMode}`,
      jobType: job.jobType,
      workMode: job.workMode,
      status: 'Saved',
      notes: 'Added from AI Job Finder. Open the external search link to verify live openings before applying.',
      externalURL: job.externalURL,
      matchScore: matchResults[job.id]?.matchScore ?? overlap.score,
    });
  };

  const activeOverlap = computeLocalSkillOverlap(selectedJob, candidateSkills);
  const activeAiMatch = matchResults[selectedJob.id];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-neutral-950 dark:text-white">
            AI Job Finder
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Search live technology jobs, internships, and campus placements across all 15 tech domains.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCustomOpen(true)}
            className="h-10 px-4 rounded-full border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#14161C] text-xs font-semibold text-neutral-900 dark:text-white hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
          >
            Match Custom JD
          </button>
          <button
            type="button"
            onClick={handleLiveSearch}
            disabled={liveSearching}
            className="h-10 px-5 rounded-full bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold inline-flex items-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-60"
          >
            {liveSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
            Search Live Web Jobs
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <section className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Role title or keyword..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#FAFAFB] dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white"
            />
          </div>

          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            aria-label="Filter by technology domain"
            className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#FAFAFB] dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white"
          >
            <option value="All">All 15 Tech Domains</option>
            {TECH_DOMAINS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.shortName}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
            placeholder="Language / framework (e.g. Python, React)..."
            className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#FAFAFB] dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white"
          />

          <input
            type="text"
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
            placeholder="Company filter..."
            className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#FAFAFB] dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            placeholder="Country (e.g. India, USA)..."
            className="px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#FAFAFB] dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white"
          />
          <input
            type="text"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            placeholder="State / Province..."
            className="px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#FAFAFB] dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white"
          />
          <input
            type="text"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            placeholder="City (e.g. Bengaluru)..."
            className="px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#FAFAFB] dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white"
          />
          <select
            value={workMode}
            onChange={(e) => setWorkMode(e.target.value as typeof workMode)}
            className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#FAFAFB] dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white"
          >
            <option value="All">Any work mode</option>
            <option value="Remote">Remote</option>
            <option value="Hybrid">Hybrid</option>
            <option value="On-site">On-site</option>
          </select>
          <select
            value={expFilter}
            onChange={(e) => setExpFilter(e.target.value as typeof expFilter)}
            className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#FAFAFB] dark:bg-neutral-900 text-sm text-neutral-900 dark:text-white"
          >
            <option value="All">Any experience</option>
            <option value="Freshers">Freshers / Students</option>
            <option value="Entry-level">Entry-level</option>
            <option value="Experienced">Experienced</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap gap-1.5" role="tablist">
            {([
              { value: 'All', label: 'All' },
              { value: 'Internship', label: 'Internship' },
              { value: 'Full-time', label: 'Full-time' },
              { value: 'Placement', label: 'Campus Placement' },
              { value: 'Part-time', label: 'Part-time' },
              { value: 'Contract', label: 'Contract' },
            ] as const).map((tab) => (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={typeTab === tab.value}
                onClick={() => setTypeTab(tab.value)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  typeTab === tab.value
                    ? 'bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort roles"
            className="text-xs font-medium text-neutral-600 dark:text-neutral-300 bg-transparent border border-neutral-200 dark:border-neutral-700 rounded-lg px-2.5 py-1.5"
          >
            <option value="relevance">Sort by: Skill Match</option>
            <option value="title">Sort by: Title (A–Z)</option>
          </select>
        </div>
      </section>

      {/* Live Google Search Grounded Results Panel */}
      {(liveResult || liveError) && (
        <section className="bg-white dark:bg-[#14161C] border border-emerald-200/80 dark:border-emerald-900 rounded-2xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white flex items-center gap-2">
                <Globe className="w-4 h-4 text-emerald-600" />
                Live Web Search Results
              </h2>
              {liveResult && (
                <p className="text-xs text-neutral-500 mt-0.5">
                  Grounded via Google Search for &ldquo;{liveResult.query}&rdquo; — always verify posting dates on the employer site.
                </p>
              )}
            </div>
            <button
              onClick={() => {
                setLiveResult(null);
                setLiveError(null);
              }}
              className="text-neutral-400 hover:text-neutral-700"
              aria-label="Close live results"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {liveError ? (
            <p className="text-sm text-red-600 dark:text-red-400">{liveError}</p>
          ) : (
            <>
              <div className="prose prose-sm dark:prose-invert max-w-none text-neutral-700 dark:text-neutral-200 leading-relaxed">
                <ReactMarkdown>{liveResult!.markdown}</ReactMarkdown>
              </div>

              {liveResult!.sources.length > 0 && (
                <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800">
                  <h3 className="text-xs font-semibold text-neutral-500 mb-2">Verified Search Sources</h3>
                  <div className="flex flex-wrap gap-2">
                    {liveResult!.sources.map((src) => (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-200 max-w-xs truncate"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate">{src.title}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-2">
                {liveResult!.searchLinks.map((lnk) => (
                  <a
                    key={lnk.url}
                    href={lnk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold hover:opacity-90"
                  >
                    {lnk.label}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {/* Honest Demo Notice Banner */}
      <div className="px-4 py-2.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-200/70 dark:border-amber-900/70 text-xs text-amber-900 dark:text-amber-100">
        <strong>Tech Role Templates (Sample Mode):</strong> Showing {filteredJobs.length} representative role templates across all 15 technology domains with direct LinkedIn / Indeed search links. Click <strong>Search Live Web Jobs</strong> above for real, grounded web listings.
      </div>

      {/* Main Split List + Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Job List */}
        <div className="lg:col-span-6 space-y-3">
          {filteredJobs.length === 0 ? (
            <div className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-10 text-center">
              <Briefcase className="w-8 h-8 mx-auto text-neutral-400 mb-2" />
              <p className="text-sm font-semibold text-neutral-900 dark:text-white">No templates match these filters</p>
              <p className="text-xs text-neutral-500 mt-1">Try broadening your filters or run Search Live Web Jobs.</p>
            </div>
          ) : (
            filteredJobs.map((job) => {
              const overlap = computeLocalSkillOverlap(job, candidateSkills);
              const score = matchResults[job.id]?.matchScore ?? overlap.score;
              const selected = selectedJob.id === job.id;
              const saved = isSaved(job);
              return (
                <article
                  key={job.id}
                  onClick={() => setSelectedJob(job)}
                  className={`bg-white dark:bg-[#14161C] rounded-2xl p-5 border cursor-pointer transition-all ${
                    selected
                      ? 'border-neutral-900 dark:border-white shadow-sm'
                      : 'border-neutral-200/80 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
                        {job.jobTitle.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-bold text-neutral-950 dark:text-white truncate">
                          {job.jobTitle}
                        </h3>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                          {job.domainName || job.company}
                        </p>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 flex items-center gap-1">
                          <MapPin className="w-3 h-3 shrink-0" />
                          {job.location} · {job.jobType} · {job.workMode}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {candidateSkills.length > 0 && (
                        <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {score}% match
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSaveJob({
                            jobTitle: job.jobTitle,
                            company: job.company,
                            location: job.location,
                            jobType: job.jobType,
                            workMode: job.workMode,
                            externalURL: job.externalURL,
                            matchScore: score,
                            isSample: job.isSample,
                          });
                        }}
                        aria-label={saved ? 'Remove saved job' : 'Save job'}
                        className="mt-2 p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500"
                      >
                        <Bookmark className={`w-4 h-4 ${saved ? 'fill-neutral-900 text-neutral-900 dark:fill-white dark:text-white' : ''}`} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Right Detail Panel */}
        <aside className="lg:col-span-6 lg:sticky lg:top-20 bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                Sample Role Template · {selectedJob.domainName || 'Technology'}
              </span>
              <h2 className="font-display text-xl font-bold text-neutral-950 dark:text-white mt-0.5">
                {selectedJob.jobTitle}
              </h2>
              <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
                {selectedJob.location} · {selectedJob.jobType} · {selectedJob.workMode}
              </p>
            </div>
            {candidateSkills.length > 0 && (
              <div className="text-right shrink-0">
                <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {activeAiMatch?.matchScore ?? activeOverlap.score}%
                </span>
                <p className="text-[11px] text-neutral-500">AI-est. match</p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={selectedJob.externalURL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-w-[160px] h-11 px-5 rounded-full bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90"
            >
              Search Openings
              <ExternalLink className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={() => handleTrackApplication(selectedJob)}
              className="h-11 px-4 rounded-full border border-neutral-200 dark:border-neutral-700 text-sm font-semibold text-neutral-900 dark:text-white hover:bg-neutral-50 dark:hover:bg-neutral-800 whitespace-nowrap"
            >
              Track in Applications
            </button>
            <button
              type="button"
              onClick={() => handleAnalyzeMatch(selectedJob)}
              disabled={matchingId === selectedJob.id}
              className="h-11 px-4 rounded-full border border-neutral-200 dark:border-neutral-700 text-sm font-semibold text-neutral-900 dark:text-white hover:bg-neutral-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
            >
              {matchingId === selectedJob.id ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              Analyze Match
            </button>
          </div>

          {activeAiMatch && (
            <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200/70 dark:border-emerald-900 p-4 space-y-2">
              <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                AI Match Assessment · {activeAiMatch.readinessVerdict} ({activeAiMatch.matchScore}%)
              </p>
              <ul className="space-y-1 text-xs text-emerald-900/90 dark:text-emerald-100/90">
                {activeAiMatch.reasons.map((r, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
              {activeAiMatch.improvementSuggestions.length > 0 && (
                <p className="text-xs text-neutral-700 dark:text-neutral-300 pt-1">
                  <strong>Next step:</strong> {activeAiMatch.improvementSuggestions[0]}
                </p>
              )}
            </div>
          )}

          <div>
            <h3 className="text-sm font-bold text-neutral-900 dark:text-white mb-1.5">About the Role</h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">{selectedJob.about}</p>
          </div>

          <div>
            <h3 className="text-sm font-bold text-neutral-900 dark:text-white mb-2">Typical Responsibilities</h3>
            <ul className="list-disc pl-4 space-y-1 text-sm text-neutral-600 dark:text-neutral-300">
              {selectedJob.responsibilities.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-neutral-100 dark:border-neutral-800">
            <div>
              <h4 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
                Skills You Have ({activeOverlap.matched.length})
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {activeOverlap.matched.map((s) => (
                  <span key={s} className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 text-xs font-medium">
                    {s}
                  </span>
                ))}
                {activeOverlap.matched.length === 0 && (
                  <span className="text-xs text-neutral-400">Add skills in Profile or Resume Analyzer</span>
                )}
              </div>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-2">
                Skills to Strengthen ({activeOverlap.missing.length})
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {activeOverlap.missing.map((s) => (
                  <span key={s} className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-xs font-medium">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <p className="text-[11px] text-neutral-400">
            {selectedJob.sourceLabel}. External links open in a new tab; applications are never submitted automatically.
          </p>
        </aside>
      </div>

      {/* Match Custom Job Description Modal */}
      {customOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#14161C] border border-neutral-200 dark:border-neutral-800 rounded-2xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
                Match Your Profile Against Any Tech Job Description
              </h3>
              <button onClick={() => setCustomOpen(false)} aria-label="Close modal" className="text-neutral-400 hover:text-neutral-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCustomMatch} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="Job Title"
                  className="px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
                />
                <input
                  type="text"
                  value={customCompany}
                  onChange={(e) => setCustomCompany(e.target.value)}
                  placeholder="Company (optional)"
                  className="px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
                />
              </div>
              <textarea
                required
                rows={6}
                value={customJD}
                onChange={(e) => setCustomJD(e.target.value)}
                placeholder="Paste the real job description here..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
              />
              <button
                type="submit"
                disabled={customLoading}
                className="w-full h-11 rounded-full bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {customLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                Analyze My Match
              </button>
            </form>

            {customMatch && (
              <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800 p-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-neutral-900 dark:text-white">{customMatch.readinessVerdict}</span>
                  <span className="text-lg font-bold text-emerald-600 tabular-nums">{customMatch.matchScore}%</span>
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-300">
                  <strong>Matching:</strong> {customMatch.matchingSkills.join(', ') || 'None detected'}
                </p>
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  <strong>Missing:</strong> {customMatch.missingSkills.join(', ') || 'None'}
                </p>
                <ul className="space-y-1 text-xs text-neutral-600 dark:text-neutral-300 pt-1">
                  {customMatch.improvementSuggestions.map((s, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

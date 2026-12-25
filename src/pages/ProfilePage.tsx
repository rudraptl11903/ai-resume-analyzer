import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Globe, Loader2, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ALL_TECH_ROLES, TECH_DOMAINS } from '../data/techDomains';
import type { ExperienceLevel, RemotePreference, UserProfile } from '../types';

const JOB_TYPE_OPTIONS = ['Internship', 'Full-time', 'Part-time', 'Placement', 'Contract'];

type ArrayField =
  | 'programmingLanguages'
  | 'frameworks'
  | 'tools'
  | 'databases'
  | 'cloudSkills'
  | 'certifications'
  | 'projects'
  | 'skills'
  | 'softSkills'
  | 'languages';

export const ProfilePage: React.FC = () => {
  const { user, profile, resumes, removeResumeRecord, updateUserProfileState, toast } = useApp();
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<UserProfile | null>(profile);
  const [inputs, setInputs] = useState<Record<ArrayField, string>>({
    programmingLanguages: '',
    frameworks: '',
    tools: '',
    databases: '',
    cloudSkills: '',
    certifications: '',
    projects: '',
    skills: '',
    softSkills: '',
    languages: '',
  });

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  if (!draft) {
    return (
      <div className="py-20 flex justify-center text-neutral-400">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  const addTag = (field: ArrayField) => {
    const cleaned = inputs[field].trim();
    if (!cleaned) return;
    const current = draft[field] ?? [];
    if (!current.some((item) => item.toLowerCase() === cleaned.toLowerCase())) {
      setDraft({ ...draft, [field]: [...current, cleaned] });
    }
    setInputs((prev) => ({ ...prev, [field]: '' }));
  };

  const removeTag = (field: ArrayField, val: string) => {
    const current = draft[field] ?? [];
    setDraft({ ...draft, [field]: current.filter((item) => item !== val) });
  };

  const toggleJobType = (type: string) => {
    const exists = draft.jobTypes.includes(type);
    setDraft({
      ...draft,
      jobTypes: exists ? draft.jobTypes.filter((t) => t !== type) : [...draft.jobTypes, type],
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.fullName.trim()) {
      toast('Full name is required.', 'error');
      return;
    }
    setSaving(true);
    try {
      await updateUserProfileState(draft);
      setEditing(false);
      toast('Tech career profile saved!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const avatarSrc = user?.photoURL || '/src/assets/images/demo_user_avatar_1798180744591.jpg';

  const techTagGroups: Array<{ key: ArrayField; label: string; placeholder: string }> = [
    { key: 'programmingLanguages', label: 'Programming Languages', placeholder: 'e.g. Python, TypeScript, Java, C++' },
    { key: 'frameworks', label: 'Frameworks & Libraries', placeholder: 'e.g. React, PyTorch, Spring Boot, Flutter' },
    { key: 'tools', label: 'Developer Tools', placeholder: 'e.g. Git, Postman, Jira, Figma, Wireshark' },
    { key: 'databases', label: 'Databases', placeholder: 'e.g. PostgreSQL, MongoDB, Redis, MySQL' },
    { key: 'cloudSkills', label: 'Cloud & DevOps', placeholder: 'e.g. AWS, Docker, Kubernetes, Terraform' },
    { key: 'certifications', label: 'Certifications', placeholder: 'e.g. CompTIA Security+, AWS SAA, CCNA' },
  ];

  const generalTagGroups: Array<{ key: ArrayField; label: string; placeholder: string }> = [
    { key: 'skills', label: 'Other Core / Technical Skills', placeholder: 'e.g. System Design, REST APIs, DSA' },
    { key: 'softSkills', label: 'Soft Skills', placeholder: 'e.g. Technical Writing, Collaboration' },
    { key: 'languages', label: 'Spoken Languages', placeholder: 'e.g. English, Hindi' },
  ];

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-neutral-950 dark:text-white">
            Profile
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Manage your tech stack, domain goals, links, projects, and education.
          </p>
        </div>

        <div className="flex gap-2">
          {!editing ? (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="h-10 px-5 rounded-full bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold hover:opacity-90"
            >
              Edit Profile
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setDraft(profile);
                  setEditing(false);
                }}
                className="h-10 px-4 rounded-full border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-10 px-5 rounded-full bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-60"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Changes
              </button>
            </>
          )}
        </div>
      </div>

      {/* Personal Information */}
      <section className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-4">
          <img
            src={avatarSrc}
            alt={draft.fullName}
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-full object-cover border border-neutral-200 dark:border-neutral-700"
          />
          <div>
            <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">{draft.fullName || 'Your Name'}</h2>
            <p className="text-sm text-neutral-500">{draft.headline || 'Add your technical headline'}</p>
            <p className="text-xs text-neutral-400 mt-0.5">{user?.isDemo ? 'Demo Mode account' : user?.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">Full Name</label>
            <input
              disabled={!editing}
              value={draft.fullName}
              onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm disabled:opacity-70"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">Phone Number</label>
            <input
              disabled={!editing}
              value={draft.phone || ''}
              onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
              placeholder="+1 (555) 000-0000"
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm disabled:opacity-70"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">Location</label>
            <input
              disabled={!editing}
              value={draft.location || ''}
              onChange={(e) => setDraft({ ...draft, location: e.target.value })}
              placeholder="City, State, Country"
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm disabled:opacity-70"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">Professional Headline</label>
            <input
              disabled={!editing}
              value={draft.headline || ''}
              onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
              placeholder="e.g. CS Student · React, Node.js & Cloud"
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm disabled:opacity-70"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">About Me</label>
          <textarea
            rows={3}
            disabled={!editing}
            value={draft.about || ''}
            onChange={(e) => setDraft({ ...draft, about: e.target.value })}
            placeholder="Share a concise overview of your technical background and career goals..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm disabled:opacity-70"
          />
        </div>

        {/* Links */}
        <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800">
          <h3 className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5 mb-3">
            <Globe className="w-3.5 h-3.5" />
            Technical &amp; Portfolio Links
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-neutral-500 mb-1">GitHub URL</label>
              <input
                type="url"
                disabled={!editing}
                value={draft.githubURL || ''}
                onChange={(e) => setDraft({ ...draft, githubURL: e.target.value })}
                placeholder="https://github.com/username"
                className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm disabled:opacity-70"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-neutral-500 mb-1">LinkedIn URL</label>
              <input
                type="url"
                disabled={!editing}
                value={draft.linkedinURL || ''}
                onChange={(e) => setDraft({ ...draft, linkedinURL: e.target.value })}
                placeholder="https://linkedin.com/in/username"
                className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm disabled:opacity-70"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-neutral-500 mb-1">Portfolio URL</label>
              <input
                type="url"
                disabled={!editing}
                value={draft.portfolioURL || ''}
                onChange={(e) => setDraft({ ...draft, portfolioURL: e.target.value })}
                placeholder="https://yourportfolio.dev"
                className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm disabled:opacity-70"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Technology Career Direction */}
      <section className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">Technology Career Direction</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">Current Domain</label>
            <select
              disabled={!editing}
              value={draft.currentDomain || ''}
              onChange={(e) => setDraft({ ...draft, currentDomain: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm disabled:opacity-70"
            >
              <option value="">Select current domain</option>
              {TECH_DOMAINS.map((d) => (
                <option key={d.id} value={d.name}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">Target Technology Domain</label>
            <select
              disabled={!editing}
              value={draft.targetDomain || ''}
              onChange={(e) => setDraft({ ...draft, targetDomain: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm disabled:opacity-70"
            >
              <option value="">Select target domain</option>
              {TECH_DOMAINS.map((d) => (
                <option key={d.id} value={d.name}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">Current Role</label>
            <input
              disabled={!editing}
              value={draft.currentRole || ''}
              onChange={(e) => setDraft({ ...draft, currentRole: e.target.value })}
              placeholder="e.g. Final Year CS Student"
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm disabled:opacity-70"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">Target Tech Role</label>
            <input
              disabled={!editing}
              list="profile-tech-roles"
              value={draft.targetRole || ''}
              onChange={(e) => setDraft({ ...draft, targetRole: e.target.value })}
              placeholder="e.g. DevOps Engineer, Android Developer"
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm disabled:opacity-70"
            />
            <datalist id="profile-tech-roles">
              {ALL_TECH_ROLES.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">Education</label>
            <input
              disabled={!editing}
              value={draft.education || ''}
              onChange={(e) => setDraft({ ...draft, education: e.target.value })}
              placeholder="University or program"
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm disabled:opacity-70"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">Degree</label>
            <input
              disabled={!editing}
              value={draft.degree || ''}
              onChange={(e) => setDraft({ ...draft, degree: e.target.value })}
              placeholder="e.g. B.Tech CS, MCA, B.Sc. IT"
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm disabled:opacity-70"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">Experience Level</label>
            <select
              disabled={!editing}
              value={draft.experienceLevel}
              onChange={(e) => setDraft({ ...draft, experienceLevel: e.target.value as ExperienceLevel })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm disabled:opacity-70"
            >
              {['Student', 'Fresher', 'Entry-level', 'Mid-level', 'Senior', 'Executive'].map((lv) => (
                <option key={lv} value={lv}>{lv}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">Work Mode Preference</label>
            <select
              disabled={!editing}
              value={draft.remotePreference}
              onChange={(e) => setDraft({ ...draft, remotePreference: e.target.value as RemotePreference })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm disabled:opacity-70"
            >
              {['Any', 'Remote', 'Hybrid', 'On-site'].map((rm) => (
                <option key={rm} value={rm}>{rm}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">Preferred Industries</label>
            <input
              disabled={!editing}
              value={draft.preferredIndustries || ''}
              onChange={(e) => setDraft({ ...draft, preferredIndustries: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm disabled:opacity-70"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">Preferred Job Location</label>
            <input
              disabled={!editing}
              value={draft.preferredLocation || ''}
              onChange={(e) => setDraft({ ...draft, preferredLocation: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm disabled:opacity-70"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-2">Opportunity Types</label>
          <div className="flex flex-wrap gap-2">
            {JOB_TYPE_OPTIONS.map((opt) => {
              const checked = draft.jobTypes.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={!editing}
                  onClick={() => toggleJobType(opt)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    checked
                      ? 'bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 border-transparent'
                      : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                  } disabled:opacity-80`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Technical Stack */}
      <section className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 space-y-5">
        <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">Technical Stack &amp; Certifications</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {techTagGroups.map(({ key, label, placeholder }) => {
            const values = draft[key] ?? [];
            return (
              <div key={key} className="space-y-2">
                <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400">{label}</label>
                {editing && (
                  <div className="flex gap-2">
                    <input
                      value={inputs[key]}
                      onChange={(e) => setInputs((prev) => ({ ...prev, [key]: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTag(key);
                        }
                      }}
                      placeholder={placeholder}
                      className="flex-1 px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => addTag(key)}
                      className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-semibold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {values.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-xs font-medium text-neutral-800 dark:text-neutral-200"
                    >
                      {item}
                      {editing && (
                        <button type="button" onClick={() => removeTag(key, item)} className="text-neutral-400 hover:text-red-500">
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </span>
                  ))}
                  {values.length === 0 && <span className="text-xs text-neutral-400">None added yet</span>}
                </div>
              </div>
            );
          })}
        </div>

        {/* Projects */}
        <div className="space-y-2 pt-3 border-t border-neutral-100 dark:border-neutral-800">
          <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400">Key Technical Projects</label>
          {editing && (
            <div className="flex gap-2">
              <input
                value={inputs.projects}
                onChange={(e) => setInputs((prev) => ({ ...prev, projects: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag('projects');
                  }
                }}
                placeholder="e.g. Kubernetes Microservices API with Prometheus Monitoring"
                className="flex-1 px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
              />
              <button
                type="button"
                onClick={() => addTag('projects')}
                className="px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          )}
          <ul className="space-y-1.5">
            {(draft.projects ?? []).map((proj) => (
              <li
                key={proj}
                className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-100 dark:border-neutral-800 text-xs sm:text-sm text-neutral-800 dark:text-neutral-200"
              >
                <span>{proj}</span>
                {editing && (
                  <button type="button" onClick={() => removeTag('projects', proj)} className="text-neutral-400 hover:text-red-500">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </li>
            ))}
            {(draft.projects ?? []).length === 0 && <p className="text-xs text-neutral-400">No projects listed yet.</p>}
          </ul>
        </div>
      </section>

      {/* General Skills & Languages */}
      <section className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 space-y-5">
        <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">Additional Skills &amp; Languages</h2>
        {generalTagGroups.map(({ key, label, placeholder }) => {
          const values = draft[key] ?? [];
          return (
            <div key={key} className="space-y-2">
              <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400">{label}</label>
              {editing && (
                <div className="flex gap-2">
                  <input
                    value={inputs[key]}
                    onChange={(e) => setInputs((prev) => ({ ...prev, [key]: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTag(key);
                      }
                    }}
                    placeholder={placeholder}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => addTag(key)}
                    className="px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-semibold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
              )}
              <div className="flex flex-wrap gap-1.5">
                {values.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-xs font-medium text-neutral-800 dark:text-neutral-200"
                  >
                    {item}
                    {editing && (
                      <button type="button" onClick={() => removeTag(key, item)} className="text-neutral-400 hover:text-red-500">
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </span>
                ))}
                {values.length === 0 && <span className="text-xs text-neutral-400">None added yet</span>}
              </div>
            </div>
          );
        })}
      </section>

      {/* Resumes */}
      <section className="bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">Uploaded Resumes</h2>
          <button
            type="button"
            onClick={() => navigate('/resume')}
            className="text-xs font-semibold text-neutral-900 dark:text-white hover:underline"
          >
            Upload / Analyze Resume
          </button>
        </div>

        {resumes.length === 0 ? (
          <p className="text-xs text-neutral-500 py-2">No resumes saved yet.</p>
        ) : (
          <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {resumes.map((r) => (
              <li key={r.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="w-4 h-4 text-neutral-500 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-neutral-900 dark:text-white truncate">{r.fileName}</p>
                    <p className="text-xs text-neutral-400">
                      {(r.sizeBytes / 1024).toFixed(0)} KB · {new Date(r.uploadedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeResumeRecord(r.id)}
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-red-500"
                  aria-label="Delete resume"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </form>
  );
};

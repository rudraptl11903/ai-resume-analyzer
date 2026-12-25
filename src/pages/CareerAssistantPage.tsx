import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Briefcase,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Loader2,
  Map,
  MessageSquare,
  PlayCircle,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { sendCareerChatApi } from '../services/aiService';
import * as store from '../services/storageService';
import type { ChatCard, ChatMessage, ChatSession } from '../types';

const SUGGESTED_PROMPTS = [
  'Give me a 4-week roadmap to become an AI or ML Engineer',
  'What skills am I missing for DevOps & Cloud Engineering?',
  'Compare Full Stack React/Node vs Java Spring Boot careers',
  'Recommend free Cybersecurity SOC Analyst labs & tutorials',
  'Suggest portfolio projects for Data Engineering or Android',
  'Prepare me for technical interviews (DSA + System Design)',
];

export const CareerAssistantPage: React.FC = () => {
  const { user, profile, settings, latestAnalysis, latestResume, latestRoadmap, savedJobs, toast } = useApp();
  const navigate = useNavigate();

  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingThread, setLoadingThread] = useState(false);
  const [contextAuthorized, setContextAuthorized] = useState(settings.shareContextWithAI);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setContextAuthorized(settings.shareContextWithAI);
  }, [settings.shareContextWithAI]);

  // Load sessions on mount
  useEffect(() => {
    if (!user) return;
    store
      .loadChatSessions(user)
      .then((list) => {
        setSessions(list);
        if (list.length > 0 && !activeSessionId) {
          setActiveSessionId(list[0].id);
        }
      })
      .catch(() => {});
  }, [user]);

  // Load messages for selected session
  useEffect(() => {
    if (!user || !activeSessionId) {
      setMessages([]);
      return;
    }
    setLoadingThread(true);
    store
      .loadChatMessages(user, activeSessionId)
      .then((msgs) => setMessages(msgs))
      .catch(() => {})
      .finally(() => setLoadingThread(false));
  }, [user, activeSessionId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleNewChat = async () => {
    if (!user) return;
    setActiveSessionId(null);
    setMessages([]);
    setInput('');
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (!user) return;
    await store.deleteChatSession(user, sessionId);
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    if (activeSessionId === sessionId) {
      setActiveSessionId(null);
      setMessages([]);
    }
    toast('Chat deleted.', 'info');
  };

  const handleSend = async (overrideText?: string, isRegenerate = false) => {
    if (!user || sending) return;
    const prompt = (overrideText ?? input).trim();
    if (!prompt) return;

    setSending(true);
    if (!isRegenerate) setInput('');

    try {
      let sid = activeSessionId;
      if (!sid) {
        const title = prompt.length > 48 ? `${prompt.slice(0, 48)}...` : prompt;
        const created = await store.createChatSession(user, title, contextAuthorized);
        setSessions((prev) => [created, ...prev]);
        setActiveSessionId(created.id);
        sid = created.id;
      }

      let workingHistory = messages;
      if (!isRegenerate) {
        const userMsg = await store.addChatMessage(user, sid, {
          role: 'user',
          message: prompt,
        });
        workingHistory = [...messages, userMsg];
        setMessages(workingHistory);
      } else {
        workingHistory = messages.filter((_, idx) => idx < messages.length - 1 || messages[idx].role === 'user');
      }

      const aiRes = await sendCareerChatApi({
        messages: workingHistory.slice(-16).map((m) => ({ role: m.role, message: m.message })),
        contextAuthorized,
        useWebSearch: true,
        userContext: contextAuthorized
          ? {
              targetDomain: profile?.targetDomain || latestAnalysis?.targetDomain,
              targetRole: profile?.targetRole || latestAnalysis?.targetRole,
              experienceLevel: profile?.experienceLevel,
              skills: Array.from(
                new Set([
                  ...(profile?.skills ?? []),
                  ...(profile?.programmingLanguages ?? []),
                  ...(profile?.frameworks ?? []),
                  ...(profile?.tools ?? []),
                  ...(profile?.databases ?? []),
                  ...(profile?.cloudSkills ?? []),
                  ...(latestAnalysis?.matchedSkills ?? []),
                ])
              ).slice(0, 50),
              missingSkills: latestRoadmap
                ? latestRoadmap.missingSkills.map((m) => m.name)
                : latestAnalysis?.missingSkills ?? [],
              resumeSummary: latestResume?.extractedText?.slice(0, 2200),
              savedJobTitles: savedJobs.slice(0, 10).map((j) => `${j.jobTitle} (${j.company})`),
            }
          : undefined,
      });

      const assistantMsg = await store.addChatMessage(user, sid, {
        role: 'assistant',
        message: aiRes.message,
        cards: aiRes.cards,
        sources: aiRes.sources,
      });

      setMessages((prev) => (isRegenerate ? [...prev.slice(0, -1), assistantMsg] : [...prev, assistantMsg]));
      await store.updateChatSession(user, sid, { contextAuthorized });
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Assistant request failed.', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleRegenerate = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUser) {
      handleSend(lastUser.message, true);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      toast('Could not copy text.', 'error');
    }
  };

  const renderCard = (card: ChatCard, idx: number) => {
    if (card.type === 'tutorial') {
      return (
        <div
          key={idx}
          className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#191C24] flex items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <PlayCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-neutral-900 dark:text-white truncate">{card.title}</p>
              <p className="text-[11px] text-neutral-500 mt-0.5">
                {card.provider || 'Tutorial'} · {card.description}
              </p>
            </div>
          </div>
          {card.url && (
            <a
              href={card.url}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-neutral-200 dark:border-neutral-700 text-[11px] font-semibold text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
            >
              Open Tutorial
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      );
    }

    if (card.type === 'project') {
      return (
        <div
          key={idx}
          className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#191C24] flex items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <Code2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-neutral-900 dark:text-white">
                {card.title}
                <span className="font-normal text-neutral-400 ml-1.5">· Project Blueprint</span>
              </p>
              <p className="text-[11px] text-neutral-500 mt-0.5">{card.description}</p>
            </div>
          </div>
          <button
            onClick={() => navigate('/skills')}
            className="shrink-0 px-3 py-1.5 rounded-full border border-neutral-200 dark:border-neutral-700 text-[11px] font-semibold text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
          >
            View Plan
          </button>
        </div>
      );
    }

    if (card.type === 'course') {
      return (
        <div
          key={idx}
          className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#191C24] flex items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <BookOpen className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-neutral-900 dark:text-white truncate">{card.title}</p>
              <p className="text-[11px] text-neutral-500 mt-0.5">
                {card.provider || 'Learning Resource'} · {card.description}
              </p>
            </div>
          </div>
          {card.url && (
            <a
              href={card.url}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-neutral-200 dark:border-neutral-700 text-[11px] font-semibold text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
            >
              Open Search
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      );
    }

    if (card.type === 'job') {
      return (
        <div
          key={idx}
          className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#191C24] flex items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <Briefcase className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-neutral-900 dark:text-white truncate">{card.title}</p>
              <p className="text-[11px] text-neutral-500 mt-0.5">
                {card.company ? `${card.company} · ` : ''}
                {card.description}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {card.url && (
              <a
                href={card.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-full bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 text-[11px] font-semibold whitespace-nowrap"
              >
                Search Jobs
              </a>
            )}
            <button
              onClick={() => navigate('/jobs')}
              className="px-3 py-1.5 rounded-full border border-neutral-200 dark:border-neutral-700 text-[11px] font-semibold text-neutral-800 dark:text-neutral-200 whitespace-nowrap"
            >
              View Finder
            </button>
          </div>
        </div>
      );
    }

    if (card.type === 'roadmap') {
      return (
        <div
          key={idx}
          className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#191C24] flex items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <Map className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-neutral-900 dark:text-white">{card.title}</p>
              <p className="text-[11px] text-neutral-500 mt-0.5">{card.description}</p>
            </div>
          </div>
          <button
            onClick={() => navigate('/skills')}
            className="shrink-0 px-3 py-1.5 rounded-full bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 text-[11px] font-semibold whitespace-nowrap"
          >
            Save Roadmap
          </button>
        </div>
      );
    }

    return (
      <div
        key={idx}
        className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#191C24] flex items-center justify-between gap-3"
      >
        <div className="flex items-start gap-2.5 min-w-0">
          <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-neutral-900 dark:text-white">
              {card.title}
              {card.priority ? <span className="font-normal text-amber-600 ml-1.5">· {card.priority} priority</span> : null}
            </p>
            <p className="text-[11px] text-neutral-500 mt-0.5">{card.description}</p>
          </div>
        </div>
        <button
          onClick={() => navigate('/skills')}
          className="shrink-0 px-3 py-1.5 rounded-full border border-neutral-200 dark:border-neutral-700 text-[11px] font-semibold text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
        >
          Add to Plan
        </button>
      </div>
    );
  };

  return (
    <div className="h-[calc(100vh-8.5rem)] min-h-[540px] flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-neutral-950 dark:text-white">
            AI Career Assistant
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Ask anything across all 15 tech domains — roadmaps, code stacks, projects, interviews, or live jobs.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white dark:bg-[#14161C] border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-300 cursor-pointer">
          <input
            type="checkbox"
            checked={contextAuthorized}
            onChange={(e) => setContextAuthorized(e.target.checked)}
            className="rounded accent-neutral-900"
          />
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          Share my profile &amp; resume context
        </label>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Session History Panel */}
        <aside className="hidden lg:flex lg:col-span-3 flex-col bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-3 overflow-hidden">
          <button
            type="button"
            onClick={handleNewChat}
            className="w-full h-10 px-4 rounded-xl bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold flex items-center justify-center gap-2 hover:opacity-90 mb-3 shrink-0"
          >
            <Plus className="w-4 h-4" />
            New Chat
          </button>

          <div className="flex-1 overflow-y-auto space-y-1">
            {sessions.length === 0 ? (
              <p className="text-xs text-neutral-400 text-center px-2 py-8">
                Your saved conversations appear here.
              </p>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.id}
                  className={`group flex items-center gap-1 rounded-xl px-2.5 py-2 cursor-pointer transition-colors ${
                    activeSessionId === s.id
                      ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-950 dark:text-white'
                      : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                  }`}
                  onClick={() => setActiveSessionId(s.id)}
                >
                  <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-xs font-medium truncate flex-1">{s.title}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteSession(s.id);
                    }}
                    aria-label="Delete chat session"
                    className="opacity-0 group-hover:opacity-100 text-neutral-400 hover:text-red-500 p-0.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Main Chat Area */}
        <section className="lg:col-span-9 flex flex-col bg-white dark:bg-[#14161C] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl overflow-hidden min-h-0">
          {/* Mobile new chat bar */}
          <div className="lg:hidden flex items-center justify-between px-4 py-2.5 border-b border-neutral-100 dark:border-neutral-800">
            <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">
              {sessions.find((s) => s.id === activeSessionId)?.title || 'New Conversation'}
            </span>
            <button
              onClick={handleNewChat}
              className="text-xs font-semibold text-neutral-900 dark:text-white inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> New
            </button>
          </div>

          {/* Scrollable Messages */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
            {loadingThread ? (
              <div className="flex items-center justify-center py-20 text-neutral-400">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : messages.length === 0 ? (
              <div className="max-w-xl mx-auto py-8 text-center space-y-5">
                <div className="w-12 h-12 rounded-2xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 flex items-center justify-center mx-auto">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
                    How can I help your career today?
                  </h2>
                  <p className="text-xs text-neutral-500 mt-1">
                    Get tailored advice on resumes, skill gaps, tutorials, portfolio projects, and interviews across every technology domain.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                  {SUGGESTED_PROMPTS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handleSend(p)}
                      className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 text-xs font-medium text-neutral-800 dark:text-neutral-200 text-left transition-colors"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, i) => (
                <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {m.role === 'user' ? (
                    <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 px-4 py-3 text-sm leading-relaxed">
                      {m.message}
                    </div>
                  ) : (
                    <div className="max-w-[90%] space-y-2.5">
                      <div className="rounded-2xl rounded-bl-sm bg-[#F6F7F9] dark:bg-neutral-900/90 border border-neutral-200/70 dark:border-neutral-800 px-4 py-3.5 text-sm text-neutral-800 dark:text-neutral-200 prose prose-sm dark:prose-invert max-w-none leading-relaxed">
                        <ReactMarkdown>{m.message}</ReactMarkdown>
                      </div>

                      {/* Interactive Structured Cards */}
                      {m.cards && m.cards.length > 0 && (
                        <div className="space-y-2">
                          {m.cards.map((c, cIdx) => renderCard(c, cIdx))}
                        </div>
                      )}

                      {/* Grounded Sources */}
                      {m.sources && m.sources.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {m.sources.slice(0, 5).map((src) => (
                            <a
                              key={src.url}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-neutral-200 dark:border-neutral-700 text-[11px] text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 max-w-[220px] truncate"
                            >
                              <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                              <span className="truncate">{src.title}</span>
                            </a>
                          ))}
                        </div>
                      )}

                      {/* Response actions */}
                      <div className="flex items-center gap-3 px-1">
                        <button
                          type="button"
                          onClick={() => handleCopy(m.id, m.message)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                        >
                          {copiedId === m.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          {copiedId === m.id ? 'Copied' : 'Copy'}
                        </button>
                        {i === messages.length - 1 && (
                          <button
                            type="button"
                            onClick={handleRegenerate}
                            disabled={sending}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Regenerate
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-neutral-500 px-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Thinking with career guidance...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 sm:p-4 border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything about jobs, skills, courses, or your career..."
              disabled={sending}
              className="flex-1 h-11 px-4 rounded-full bg-[#F3F4F6] dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-neutral-900/15"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Send message"
              className="w-11 h-11 rounded-full bg-[#0B0B0E] dark:bg-white text-white dark:text-neutral-950 flex items-center justify-center shrink-0 hover:opacity-90 transition-opacity disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};

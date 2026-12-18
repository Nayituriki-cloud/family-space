import { useState, type FormEvent } from 'react';
import { Send, ShieldCheck, Sparkles } from 'lucide-react';
import type { FamilyMember, FamilySpaceData } from '../types/family';
import { getRolePermissions } from '../utils/i18n';

interface AiAssistantViewProps {
  family: FamilySpaceData;
  currentMember: FamilyMember;
}

interface AssistantTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  modeLabel?: string;
}

const AI_MODES = [
  {
    id: 'organize_activities',
    label: 'Organize Family Activities',
    starter: 'Suggest a balanced weekend family schedule for Kigali, London, and Toronto branches.',
  },
  {
    id: 'development_plan',
    label: 'Family Development Plan',
    starter: 'Help us outline a 12-month family development roadmap covering housing, education, and values.',
  },
  {
    id: 'budget_plan',
    label: 'Prepare Family Budget',
    starter: 'Review our shared budget categories and suggest practical ways to strengthen our emergency savings.',
  },
  {
    id: 'household_tasks',
    label: 'Household Responsibilities',
    starter: 'Create a fair weekly household chore rotation for parents and children.',
  },
  {
    id: 'event_schedule',
    label: 'Event Schedule Builder',
    starter: 'Prepare a 3-day schedule for our August family reunion including elders and children.',
  },
  {
    id: 'communication_guidance',
    label: 'Communication Guidance',
    starter: 'Share respectful ways to keep cross-border relatives connected without overwhelming school nights.',
  },
  {
    id: 'professional_referral',
    label: 'Find Professional Services',
    starter: 'What types of licensed professionals should a family consult for elder care and education planning?',
  },
  {
    id: 'family_report',
    label: 'Generate Family Report',
    starter: 'Generate a concise quarterly family overview covering upcoming events, open tasks, and goals.',
  },
];

export function AiAssistantView({ family, currentMember }: AiAssistantViewProps) {
  const perms = getRolePermissions(currentMember.role, family.childProtectionEnabled);
  const [selectedMode, setSelectedMode] = useState(AI_MODES[0].id);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turns, setTurns] = useState<AssistantTurn[]>([
    {
      id: 'intro',
      role: 'assistant',
      modeLabel: 'Family AI Assistant',
      text: `Hello ${currentMember.name}. I can help organize activities, draft family development plans, prepare budgets, balance household duties, build event schedules, translate messages, and summarize family reports in ${family.primaryLanguage}. I respect family privacy boundaries and never make decisions on your behalf.`,
    },
  ]);

  const buildSanitizedContext = () => ({
    familyName: family.name,
    country: family.country,
    language: family.primaryLanguage,
    currency: family.currency,
    timezone: family.timezone,
    requesterRole: currentMember.role,
    memberCount: family.members.length,
    branches: family.branches.map((b) => ({ name: b.name, region: b.region })),
    openTasksCount: family.tasks.filter((t) => !t.completed).length,
    upcomingEvents: family.events.slice(0, 5).map((e) => ({ title: e.title, date: e.date })),
    budgetSummary: perms.canViewFullFinances
      ? family.budgetCategories
      : 'Restricted for current role',
    savingsGoals: family.savingsGoals.map((g) => ({
      title: g.title,
      progressPercent: Math.round((g.currentAmount / g.targetAmount) * 100),
    })),
  });

  const sendPrompt = async (textToSend: string, modeOverride?: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const modeObj = AI_MODES.find((m) => m.id === (modeOverride || selectedMode));
    const userTurn: AssistantTurn = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setTurns((prev) => [...prev, userTurn]);
    setPrompt('');
    setLoading(true);
    setError(null);

    try {
      const resp = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          mode: modeOverride || selectedMode,
          language: family.primaryLanguage,
          familyContext: buildSanitizedContext(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'AI Assistant could not respond right now.');
      }
      setTurns((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          modeLabel: modeObj?.label ?? 'Family AI',
          text: data.reply,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Assistant.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendPrompt(prompt);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
          Family AI Assistant
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Intelligent planning for schedules, budgets, development roadmaps, and family reports in{' '}
          {family.primaryLanguage}.
        </p>
      </div>

      <div className="px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
        <span>
          Privacy & Autonomy Guarantee: The assistant only sees authorized summary context—never private 1-on-1
          chats or restricted personal transactions—and never makes decisions on behalf of family members.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Mode & Quick Templates */}
        <aside className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 px-2">
            Planning Capabilities
          </h2>
          {AI_MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => {
                setSelectedMode(m.id);
                setPrompt(m.starter);
              }}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                selectedMode === m.id
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              {m.label}
            </button>
          ))}
        </aside>

        {/* Conversation Viewport */}
        <section className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col min-h-[540px]">
          <div className="flex-1 p-6 space-y-4 overflow-y-auto max-h-[460px]">
            {turns.map((turn) => (
              <div
                key={turn.id}
                className={`flex flex-col ${
                  turn.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                {turn.modeLabel && (
                  <span className="text-xs font-medium text-emerald-800 dark:text-emerald-400 mb-1 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> {turn.modeLabel}
                  </span>
                )}
                <div
                  className={`max-w-[85%] px-4 py-3 rounded-xl text-sm leading-relaxed whitespace-pre-wrap ${
                    turn.role === 'user'
                      ? 'bg-emerald-800 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {turn.text}
                </div>
              </div>
            ))}
            {loading && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Preparing thoughtful guidance for {family.name}...
              </p>
            )}
          </div>

          {error && (
            <div className="mx-6 mb-3 px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2"
          >
            <input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask Family AI to plan activities, budgets, schedules, or reports..."
              className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> Ask AI
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Plus,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { FamilyMember, FamilySpaceData, ProblemCase } from '../types/family';
import { formatDateByPreference, getRolePermissions } from '../utils/i18n';

interface ProblemSolverViewProps {
  family: FamilySpaceData;
  currentMember: FamilyMember;
  onUpdateFamily: (updated: FamilySpaceData) => void;
}

const EIGHT_STAGES = [
  { stage: 1, title: 'Identify a Problem', desc: 'Name the concern clearly without blame.' },
  { stage: 2, title: 'Understand the Situation', desc: 'Gather context, constraints, and schedules.' },
  { stage: 3, title: 'Listen Safely', desc: 'Each involved member shares their perspective calmly.' },
  { stage: 4, title: 'Explore Solutions', desc: 'Brainstorm respectful options for everyone.' },
  { stage: 5, title: 'Create Family Agreement', desc: 'Document clear shared commitments.' },
  { stage: 6, title: 'Implement Actions', desc: 'Assign practical follow-up steps.' },
  { stage: 7, title: 'Evaluate Progress', desc: 'Review whether the solution works in daily life.' },
  { stage: 8, title: 'Prevent Future Problems', desc: 'Set habits so the friction does not return.' },
] as const;

export function ProblemSolverView({
  family,
  currentMember,
  onUpdateFamily,
}: ProblemSolverViewProps) {
  const perms = getRolePermissions(currentMember.role, family.childProtectionEnabled);
  const [selectedCaseId, setSelectedCaseId] = useState<string>(family.problemCases[0]?.id ?? '');
  const [showNewCase, setShowNewCase] = useState(false);

  // New case state
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<ProblemCase['category']>('Communication');
  const [newSummary, setNewSummary] = useState('');
  const [newSafetyRisk, setNewSafetyRisk] = useState(false);

  // Perspective / solution / agreement inputs
  const [perspectiveInput, setPerspectiveInput] = useState('');
  const [solutionInput, setSolutionInput] = useState('');
  const [actionInput, setActionInput] = useState('');

  // AI mediation helper state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<{
    safetyConcernDetected: boolean;
    safetyGuidance: string;
    stageCoaching: string;
    suggestedSolutions: string[];
    recommendedProfessionalType: string;
  } | null>(null);

  if (!perms.canViewSensitiveCases) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 space-y-3">
        <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
          Family Problem Solver
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Private family problem-solving cases are protected for adult guardians, parents, and authorized
          advisors. If you ever feel unsafe, please speak with a trusted guardian or local support hotline.
        </p>
      </div>
    );
  }

  const activeCase =
    family.problemCases.find((c) => c.id === selectedCaseId) ?? family.problemCases[0];

  const updateCase = (updater: (c: ProblemCase) => ProblemCase) => {
    if (!activeCase) return;
    onUpdateFamily({
      ...family,
      problemCases: family.problemCases.map((c) =>
        c.id === activeCase.id
          ? { ...updater(c), updatedAt: new Date().toISOString().slice(0, 10) }
          : c,
      ),
    });
  };

  const handleCreateCase = (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSummary.trim()) return;
    const created: ProblemCase = {
      id: `case-${Date.now()}`,
      title: newTitle.trim(),
      category: newCategory,
      currentStage: 1,
      safetyFlagged: newSafetyRisk,
      safetyNote: newSafetyRisk
        ? 'Flagged for potential safety risk. Mediation is paused in favor of direct professional support.'
        : undefined,
      createdById: currentMember.id,
      involvedMemberIds: [currentMember.id],
      summary: newSummary.trim(),
      perspectives: [],
      possibleSolutions: [],
      familyAgreement: '',
      actionItems: [],
      evaluationNote: '',
      preventionPlan: '',
      status: newSafetyRisk ? 'Paused for Safety Support' : 'Active',
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onUpdateFamily({
      ...family,
      problemCases: [created, ...family.problemCases],
    });
    setSelectedCaseId(created.id);
    setNewTitle('');
    setNewSummary('');
    setNewSafetyRisk(false);
    setShowNewCase(false);
    setAiResult(null);
  };

  const handleAskAiGuide = async () => {
    if (!activeCase) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const resp = await fetch('/api/ai/problem-solver', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemCase: activeCase,
          language: family.primaryLanguage,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Unable to reach AI guide.');
      }
      setAiResult(data);
      if (data.safetyConcernDetected) {
        updateCase((c) => ({
          ...c,
          safetyFlagged: true,
          status: 'Paused for Safety Support',
          safetyNote: data.safetyGuidance,
        }));
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to analyze case.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            8-Stage Family Problem Solver
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Structured conflict resolution with safety screening, private case tracking, and professional referrals.
          </p>
        </div>
        <button
          onClick={() => setShowNewCase((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Open New Case
        </button>
      </div>

      {/* Safety Policy Notice */}
      <div className="px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <span>
          <strong>Safety First:</strong> Mediation is never forced where abuse, threats, coercion, or safety
          risks exist. Flag any safety concern to pause mediation immediately and view professional support
          referrals.
        </span>
      </div>

      {showNewCase && (
        <form
          onSubmit={handleCreateCase}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Create Private Problem-Solving Case
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Issue title"
              className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as ProblemCase['category'])}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="Communication">Communication</option>
              <option value="Finances">Finances</option>
              <option value="Household Duties">Household Duties</option>
              <option value="Parenting">Parenting</option>
              <option value="Extended Family">Extended Family</option>
            </select>
          </div>
          <textarea
            required
            rows={2}
            value={newSummary}
            onChange={(e) => setNewSummary(e.target.value)}
            placeholder="Stage 1 & 2: Describe the situation neutrally..."
            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <label className="flex items-center gap-2 text-xs text-red-700 dark:text-red-400 font-medium">
            <input
              type="checkbox"
              checked={newSafetyRisk}
              onChange={(e) => setNewSafetyRisk(e.target.checked)}
            />
            Safety Alert: This situation involves threats, intimidation, abuse, or immediate safety risk
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewCase(false)}
              className="px-3 py-1.5 text-xs text-slate-500 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-emerald-800 text-white text-xs font-medium cursor-pointer"
            >
              Create Case
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Case List */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
            <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 px-2">
              Tracked Cases ({family.problemCases.length})
            </h2>
            {family.problemCases.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  setSelectedCaseId(c.id);
                  setAiResult(null);
                }}
                className={`w-full text-left p-3 rounded-lg transition-colors cursor-pointer ${
                  activeCase?.id === c.id
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{c.category}</span>
                  <span className="font-mono-num">Stage {c.currentStage}/8</span>
                </div>
                <p className="text-sm font-semibold mt-1">{c.title}</p>
                <p
                  className={`text-xs mt-1 font-medium ${
                    c.safetyFlagged
                      ? 'text-red-600 dark:text-red-400'
                      : c.status === 'Resolved'
                        ? 'text-emerald-700'
                        : 'text-slate-500'
                  }`}
                >
                  {c.status} · Updated {formatDateByPreference(c.updatedAt, family.dateFormat)}
                </p>
              </button>
            ))}
          </div>

          {/* Professional Referrals */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Professional Support Referrals
            </h3>
            <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  Licensed Family Counselors & Mediators
                </p>
                <p>Recommended for recurring communication or parenting disagreements.</p>
              </div>
              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  Crisis & Domestic Safety Support
                </p>
                <p>Contact local emergency services or national crisis helplines whenever safety is at risk.</p>
              </div>
              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  Certified Financial Planners
                </p>
                <p>Support for debt restructuring, cross-border remittances, and family estates.</p>
              </div>
            </div>
          </div>
        </aside>

        {/* Active Case 8-Stage Workspace */}
        {activeCase && (
          <section className="lg:col-span-8 space-y-6">
            {activeCase.safetyFlagged ? (
              <div className="rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-6 space-y-3">
                <div className="flex items-center gap-2 text-red-700 dark:text-red-300 font-semibold">
                  <AlertTriangle className="w-5 h-5" />
                  Mediation Paused — Safety Support Recommended
                </div>
                <p className="text-sm text-red-900 dark:text-red-200 leading-relaxed">
                  {activeCase.safetyNote ||
                    'Because a safety concern was flagged, FAMILY SPACE has paused joint mediation. Please prioritize personal safety and connect with a qualified crisis professional or trusted local authority.'}
                </p>
                <button
                  onClick={() =>
                    updateCase((c) => ({ ...c, safetyFlagged: false, status: 'Active' }))
                  }
                  className="text-xs font-medium text-red-800 dark:text-red-300 underline cursor-pointer"
                >
                  Clear safety flag only if situation is verified safe
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <p className="text-xs text-emerald-800 dark:text-emerald-400 font-medium">
                      {activeCase.category} · Case Status: {activeCase.status}
                    </p>
                    <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
                      {activeCase.title}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                      {activeCase.summary}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        updateCase((c) => ({
                          ...c,
                          safetyFlagged: true,
                          status: 'Paused for Safety Support',
                        }))
                      }
                      className="px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-50 cursor-pointer"
                    >
                      Flag Safety Risk
                    </button>
                    <button
                      onClick={handleAskAiGuide}
                      disabled={aiLoading}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-medium disabled:opacity-50 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {aiLoading ? 'Reviewing...' : 'AI Stage Guide'}
                    </button>
                  </div>
                </div>

                {/* 8-Stage Progress Stepper */}
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
                    Select Current Stage (1–8)
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {EIGHT_STAGES.map((s) => {
                      const active = activeCase.currentStage === s.stage;
                      const done = activeCase.currentStage > s.stage;
                      return (
                        <button
                          key={s.stage}
                          onClick={() =>
                            updateCase((c) => ({
                              ...c,
                              currentStage: s.stage as ProblemCase['currentStage'],
                              status: s.stage === 8 ? 'Resolved' : 'Active',
                            }))
                          }
                          className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/40'
                              : done
                                ? 'border-emerald-200 dark:border-emerald-900/60 bg-slate-50 dark:bg-slate-900'
                                : 'border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          <p className="font-mono-num text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                            0{s.stage}.
                          </p>
                          <p className="text-xs font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                            {s.title}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {aiError && <p className="text-xs text-red-600">{aiError}</p>}

                {aiResult && (
                  <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-2.5 text-sm">
                    <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-300">
                      AI Reflection Coaching · Suggested Referral: {aiResult.recommendedProfessionalType}
                    </p>
                    <p className="text-slate-700 dark:text-slate-200">{aiResult.stageCoaching}</p>
                    {aiResult.suggestedSolutions?.length > 0 && (
                      <div className="pt-1 space-y-1">
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                          Constructive Options to Consider:
                        </p>
                        <ul className="list-disc pl-5 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                          {aiResult.suggestedSolutions.map((sol, i) => (
                            <li key={i}>{sol}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Stage 3: Safe Perspectives */}
                <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    03. Member Perspectives (Listen Safely)
                  </h3>
                  <div className="space-y-2">
                    {activeCase.perspectives.map((p, idx) => {
                      const mem = family.members.find((m) => m.id === p.memberId);
                      return (
                        <div
                          key={idx}
                          className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-xs space-y-1"
                        >
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {mem?.name ?? 'Family Member'}
                          </span>
                          <p className="text-slate-700 dark:text-slate-300">{p.statement}</p>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={perspectiveInput}
                      onChange={(e) => setPerspectiveInput(e.target.value)}
                      placeholder="Share your perspective calmly..."
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                    <button
                      onClick={() => {
                        if (!perspectiveInput.trim()) return;
                        updateCase((c) => ({
                          ...c,
                          perspectives: [
                            ...c.perspectives,
                            {
                              memberId: currentMember.id,
                              statement: perspectiveInput.trim(),
                              createdAt: new Date().toISOString().slice(0, 10),
                            },
                          ],
                        }));
                        setPerspectiveInput('');
                      }}
                      className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer"
                    >
                      Add Perspective
                    </button>
                  </div>
                </div>

                {/* Stage 4 & 5: Solutions & Family Agreement */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border-t border-slate-100 dark:border-slate-800 pt-5">
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      04. Possible Solutions
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                      {activeCase.possibleSolutions.map((sol, idx) => (
                        <li key={idx} className="p-2 rounded bg-slate-50 dark:bg-slate-800/50">
                          {sol}
                        </li>
                      ))}
                    </ul>
                    <div className="flex gap-2">
                      <input
                        value={solutionInput}
                        onChange={(e) => setSolutionInput(e.target.value)}
                        placeholder="Propose a solution..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                      <button
                        onClick={() => {
                          if (!solutionInput.trim()) return;
                          updateCase((c) => ({
                            ...c,
                            possibleSolutions: [...c.possibleSolutions, solutionInput.trim()],
                          }));
                          setSolutionInput('');
                        }}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      05. Family Agreement
                    </h3>
                    <textarea
                      rows={3}
                      value={activeCase.familyAgreement}
                      onChange={(e) =>
                        updateCase((c) => ({ ...c, familyAgreement: e.target.value }))
                      }
                      placeholder="Write the shared family agreement..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                  </div>
                </div>

                {/* Stage 6, 7, 8: Actions, Evaluation & Prevention */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border-t border-slate-100 dark:border-slate-800 pt-5">
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      06. Agreed Action Steps
                    </h3>
                    <div className="space-y-2">
                      {activeCase.actionItems.map((act) => (
                        <button
                          key={act.id}
                          onClick={() =>
                            updateCase((c) => ({
                              ...c,
                              actionItems: c.actionItems.map((a) =>
                                a.id === act.id ? { ...a, done: !a.done } : a,
                              ),
                            }))
                          }
                          className="flex items-center gap-2 text-left text-xs w-full cursor-pointer"
                        >
                          {act.done ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span className={act.done ? 'line-through text-slate-400' : ''}>
                            {act.text}
                          </span>
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        value={actionInput}
                        onChange={(e) => setActionInput(e.target.value)}
                        placeholder="Add agreed action..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                      <button
                        onClick={() => {
                          if (!actionInput.trim()) return;
                          updateCase((c) => ({
                            ...c,
                            actionItems: [
                              ...c.actionItems,
                              { id: `act-${Date.now()}`, text: actionInput.trim(), done: false },
                            ],
                          }));
                          setActionInput('');
                        }}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
                        07. Evaluation & 08. Prevention Plan
                      </h3>
                      <textarea
                        rows={2}
                        value={activeCase.evaluationNote}
                        onChange={(e) =>
                          updateCase((c) => ({ ...c, evaluationNote: e.target.value }))
                        }
                        placeholder="Progress evaluation notes..."
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs mb-2"
                      />
                      <textarea
                        rows={2}
                        value={activeCase.preventionPlan}
                        onChange={(e) =>
                          updateCase((c) => ({ ...c, preventionPlan: e.target.value }))
                        }
                        placeholder="How will we prevent this in the future?"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

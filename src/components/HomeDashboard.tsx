import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  FileText,
  Globe2,
  Languages,
  ArrowRight,
  Lock,
} from 'lucide-react';
import type { FamilyMember, FamilySpaceData, NavSection } from '../types/family';
import { HERO_BANNER_IMAGE } from '../data/seedFamily';
import {
  formatCurrency,
  formatDateByPreference,
  formatLocalTimeInZone,
  getLocalizedLabels,
  getRolePermissions,
} from '../utils/i18n';
import { Avatar } from './Avatar';

interface HomeDashboardProps {
  family: FamilySpaceData;
  currentMember: FamilyMember;
  onlineMemberIds: string[];
  onNavigate: (section: NavSection) => void;
  onToggleTask: (taskId: string) => void;
  onTranslateText: (text: string, targetLang: string) => Promise<{ detectedLanguage: string; translatedText: string }>;
}

export function HomeDashboard({
  family,
  currentMember,
  onlineMemberIds,
  onNavigate,
  onToggleTask,
  onTranslateText,
}: HomeDashboardProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [translatedAnnouncements, setTranslatedAnnouncements] = useState<
    Record<string, { detectedLanguage: string; translatedText: string }>
  >({});
  const [translatingId, setTranslatingId] = useState<string | null>(null);
  const [translateError, setTranslateError] = useState<string | null>(null);

  const labels = getLocalizedLabels(family.primaryLanguage);
  const perms = getRolePermissions(currentMember.role, family.childProtectionEnabled);

  const openTasks = family.tasks.filter((t) => !t.completed);
  const totalAllocated = family.budgetCategories.reduce((sum, c) => sum + c.allocated, 0);
  const totalSpent = family.budgetCategories.reduce((sum, c) => sum + c.spent, 0);
  const remainingBudget = totalAllocated - totalSpent;

  const uniqueTimeZones = Array.from(
    new Map(
      family.members.map((m) => [m.timezone, { city: m.city, country: m.country, timezone: m.timezone }]),
    ).values(),
  ).slice(0, 4);

  const visibleDocuments = family.documents.filter(
    (doc) => !doc.restrictedToAdults || perms.canAccessPrivateAdultDocs,
  );

  const handleTranslateAnnouncement = async (id: string, title: string, body: string) => {
    setTranslatingId(id);
    setTranslateError(null);
    try {
      const result = await onTranslateText(`${title}\n\n${body}`, family.primaryLanguage);
      setTranslatedAnnouncements((prev) => ({ ...prev, [id]: result }));
    } catch (err) {
      setTranslateError(err instanceof Error ? err.message : 'Translation failed.');
    } finally {
      setTranslatingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Welcome Editorial Banner */}
      <section className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-white">
        {!heroImgFailed ? (
          <img
            src={HERO_BANNER_IMAGE}
            alt="Multigenerational family gathered around dining table"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="w-full h-64 md:h-72 object-cover"
          />
        ) : (
          <div className="w-full h-64 md:h-72 bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-800" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/20" />
        <div className="absolute inset-0 p-6 md:p-8 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-200">
            <span>
              {family.name} · {family.structure} · {family.country}
            </span>
            <span className="font-mono-num">
              Invite Code: {family.inviteCode}
            </span>
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h1 className="font-display text-2xl md:text-4xl font-semibold tracking-tight text-balance">
                {labels.welcome}
              </h1>
              <p className="mt-2 text-sm md:text-base text-slate-200 max-w-xl">
                {labels.subtitle}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                onClick={() => onNavigate('communication')}
                className="px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Family Chat
              </button>
              <button
                onClick={() => onNavigate('ai-assistant')}
                className="px-4 py-2.5 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ask Family AI
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Connected Families Worldwide — Live Time Zones Strip */}
      <section className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-200">
          <Globe2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
          <span>Connected families worldwide</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
          {uniqueTimeZones.map((tz) => (
            <div key={tz.timezone} className="flex items-center gap-2">
              <span className="font-medium text-slate-900 dark:text-slate-100">{tz.city}</span>
              <span className="text-slate-400">·</span>
              <span>{tz.country}</span>
              <span className="font-mono-num text-emerald-800 dark:text-emerald-300 font-medium">
                {formatLocalTimeInZone(tz.timezone)}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 4-Column KPI Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => onNavigate('my-family')}
          className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Family Members</p>
          <p className="mt-2 font-mono-num text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {family.members.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {family.branches.length} branches · {onlineMemberIds.length || 1} active now
          </p>
        </button>

        <button
          onClick={() => onNavigate('family-activities')}
          className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Open Family Tasks</p>
          <p className="mt-2 font-mono-num text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {openTasks.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {family.tasks.filter((t) => t.completed).length} completed this week
          </p>
        </button>

        <button
          onClick={() => onNavigate('family-finance')}
          className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {perms.canViewFullFinances ? 'Monthly Budget Remaining' : 'Education & Savings'}
          </p>
          <p className="mt-2 font-mono-num text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {perms.canViewFullFinances
              ? formatCurrency(remainingBudget, family.currency)
              : `${family.savingsGoals.length} Goals`}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {perms.canViewFullFinances
              ? `${formatCurrency(totalSpent, family.currency)} of ${formatCurrency(totalAllocated, family.currency)} used`
              : 'Protected view for your role'}
          </p>
        </button>

        <button
          onClick={() => onNavigate('family-activities')}
          className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Upcoming Events</p>
          <p className="mt-2 font-mono-num text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {family.events.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Next: {family.events[0] ? formatDateByPreference(family.events[0].date, family.dateFormat) : 'None scheduled'}
          </p>
        </button>
      </section>

      {/* Main Two-Column Dashboard Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Announcements, Tasks, Upcoming Calendar */}
        <div className="lg:col-span-7 space-y-6">
          {/* Family Announcements */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Family Announcements
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Updates across households with instant AI translation
                </p>
              </div>
              <button
                onClick={() => onNavigate('communication')}
                className="text-xs font-medium text-emerald-800 dark:text-emerald-400 hover:underline flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Post announcement <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {translateError && (
              <p className="mt-3 text-xs text-red-600 dark:text-red-400">{translateError}</p>
            )}

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {family.announcements.map((ann) => {
                const author = family.members.find((m) => m.id === ann.authorId);
                const translated = translatedAnnouncements[ann.id];
                return (
                  <article key={ann.id} className="py-4 first:pt-4 last:pb-0">
                    <div className="flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        {ann.category} · {author?.name ?? 'Family Member'} · {ann.sourceLanguage} ·{' '}
                        <span className="font-mono-num">
                          {formatDateByPreference(ann.createdAt.slice(0, 10), family.dateFormat)}
                        </span>
                      </span>
                      <button
                        onClick={() => handleTranslateAnnouncement(ann.id, ann.title, ann.body)}
                        disabled={translatingId === ann.id}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-400 hover:text-emerald-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Languages className="w-3.5 h-3.5" />
                        {translatingId === ann.id
                          ? 'Translating...'
                          : `Translate to ${family.primaryLanguage}`}
                      </button>
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                      {ann.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {ann.body}
                    </p>
                    {translated && (
                      <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200">
                        <p className="text-xs font-medium text-emerald-800 dark:text-emerald-400 mb-1">
                          Translated from {translated.detectedLanguage} to {family.primaryLanguage}
                        </p>
                        <p className="whitespace-pre-line">{translated.translatedText}</p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>

          {/* Priority Family Tasks */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Shared Responsibilities & Tasks
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Click any item to mark completed across family members
                </p>
              </div>
              <button
                onClick={() => onNavigate('family-activities')}
                className="text-xs font-medium text-emerald-800 dark:text-emerald-400 hover:underline flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Manage all <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {family.tasks.slice(0, 5).map((task) => {
                const assignee = family.members.find((m) => m.id === task.assigneeId);
                return (
                  <div
                    key={task.id}
                    className="py-3 flex items-center justify-between gap-4"
                  >
                    <button
                      onClick={() => onToggleTask(task.id)}
                      className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      {task.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-400 hover:text-emerald-700 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium ${
                            task.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {assignee?.name ?? 'Unassigned'} · {task.category} · {task.recurrence}
                        </p>
                      </div>
                    </button>
                    <span
                      className={`font-mono-num text-xs shrink-0 ${
                        task.priority === 'urgent'
                          ? 'text-red-600 dark:text-red-400 font-medium'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {formatDateByPreference(task.dueDate, family.dateFormat)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 5 Columns: Upcoming Events, Family Goals, Important Docs, Members Strip */}
        <div className="lg:col-span-5 space-y-6">
          {/* Shared Calendar Snapshot */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Upcoming Calendar
                </h2>
              </div>
              <button
                onClick={() => onNavigate('family-activities')}
                className="text-xs font-medium text-emerald-800 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Full schedule
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {family.events.slice(0, 4).map((evt) => (
                <div key={evt.id} className="py-3 first:pt-3 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{evt.category}</span>
                    <span className="font-mono-num">
                      {formatDateByPreference(evt.date, family.dateFormat)} · {evt.time}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {evt.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{evt.location}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Family Savings & Development Goals */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Family Goals
              </h2>
              <button
                onClick={() => onNavigate('family-finance')}
                className="text-xs font-medium text-emerald-800 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                View goals
              </button>
            </div>
            <div className="mt-4 space-y-4">
              {family.savingsGoals.map((goal) => {
                const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
                return (
                  <div key={goal.id}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate pr-3">
                        {goal.title}
                      </span>
                      <span className="font-mono-num text-xs text-slate-600 dark:text-slate-400 shrink-0">
                        {pct}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-700 dark:bg-emerald-500 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="mt-1 font-mono-num text-xs text-slate-500 dark:text-slate-400">
                      {perms.canViewFullFinances
                        ? `${formatCurrency(goal.currentAmount, family.currency)} of ${formatCurrency(goal.targetAmount, family.currency)}`
                        : `Target date: ${formatDateByPreference(goal.deadline, family.dateFormat)}`}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Important Family Documents */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Family Documents
                </h2>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">Role-protected</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleDocuments.map((doc) => (
                <div key={doc.id} className="py-3 first:pt-3 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {doc.title}
                    </p>
                    {doc.restrictedToAdults && (
                      <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {doc.category} · Updated {formatDateByPreference(doc.updatedAt, family.dateFormat)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Family Members Quick Strip */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Active Members
              </h2>
              <button
                onClick={() => onNavigate('my-family')}
                className="text-xs font-medium text-emerald-800 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Directory
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {family.members.slice(0, 6).map((m) => (
                <div key={m.id} className="flex items-center gap-3 py-1">
                  <Avatar
                    name={m.name}
                    src={m.avatarUrl}
                    size="sm"
                    online={onlineMemberIds.includes(m.id) || m.id === currentMember.id}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {m.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {m.city} · {m.language}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

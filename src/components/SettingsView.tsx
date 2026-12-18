import { useState } from 'react';
import { Download, Globe, Moon, RotateCcw, Shield, Sun } from 'lucide-react';
import type { DateFormatOption, FamilyMember, FamilySpaceData } from '../types/family';
import {
  CURRENCIES,
  GLOBAL_COUNTRIES,
  INTERNATIONAL_LANGUAGES,
  TIMEZONES,
  getRolePermissions,
} from '../utils/i18n';

interface SettingsViewProps {
  family: FamilySpaceData;
  currentMember: FamilyMember;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onUpdateFamily: (updated: FamilySpaceData) => void;
  onResetFamily: () => Promise<void>;
}

export function SettingsView({
  family,
  currentMember,
  darkMode,
  onToggleDarkMode,
  onUpdateFamily,
  onResetFamily,
}: SettingsViewProps) {
  const perms = getRolePermissions(currentMember.role, family.childProtectionEnabled);
  const [notice, setNotice] = useState<string | null>(null);

  const handleExportAllData = () => {
    const blob = new Blob([JSON.stringify(family, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${family.name.toLowerCase().replace(/\s+/g, '-')}-full-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Complete Family Space archive exported as JSON.');
  };

  const handleReset = async () => {
    await onResetFamily();
    setNotice('Family Space restored to initial sample state.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Settings, International System & Security
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Configure global country, language, currency, time zones, child protection, data export, and plans.
          </p>
        </div>
        <button
          onClick={onToggleDarkMode}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium cursor-pointer"
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          {darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        </button>
      </div>

      {notice && (
        <div className="px-4 py-3 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-900 dark:text-emerald-200">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* International Family System */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-emerald-700" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              International Family System
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Primary Country / Territory
              </label>
              <select
                disabled={!perms.canManageFamilySettings}
                value={family.country}
                onChange={(e) => onUpdateFamily({ ...family, country: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm disabled:opacity-60"
              >
                {GLOBAL_COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Interface & Translation Language
              </label>
              <select
                value={family.primaryLanguage}
                onChange={(e) => onUpdateFamily({ ...family, primaryLanguage: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                {INTERNATIONAL_LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Household Currency
              </label>
              <select
                disabled={!perms.canManageFamilySettings}
                value={family.currency}
                onChange={(e) => onUpdateFamily({ ...family, currency: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm disabled:opacity-60"
              >
                {CURRENCIES.map((cur) => (
                  <option key={cur.code} value={cur.code}>
                    {cur.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Primary Time Zone
              </label>
              <select
                disabled={!perms.canManageFamilySettings}
                value={family.timezone}
                onChange={(e) => onUpdateFamily({ ...family, timezone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm disabled:opacity-60"
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Country Date Format
              </label>
              <select
                value={family.dateFormat}
                onChange={(e) =>
                  onUpdateFamily({ ...family, dateFormat: e.target.value as DateFormatOption })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-num"
              >
                <option value="DD/MM/YYYY">DD/MM/YYYY (International / Europe / Africa)</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY (North America)</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD (ISO Global Standard)</option>
              </select>
            </div>
          </div>
        </section>

        {/* Security, Child Protection & Data Governance */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-700" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Security, Privacy & Child Protection
            </h2>
          </div>

          <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                disabled={!perms.canManageFamilySettings}
                checked={family.childProtectionEnabled}
                onChange={(e) =>
                  onUpdateFamily({ ...family, childProtectionEnabled: e.target.checked })
                }
                className="mt-0.5"
              />
              <span>
                <strong className="text-slate-900 dark:text-slate-100">
                  Enforce Child Protection & Age-Appropriate Access
                </strong>
                <br />
                Hides private adult finances, sensitive problem-solver cases, and non-child-safe discussion
                rooms from Young Members.
              </span>
            </label>

            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 space-y-1">
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                Administrator Privacy Boundary
              </p>
              <p>
                Family Owners and Administrators manage invitations and shared settings, but never gain
                automatic access to other members’ private 1-on-1 messages or private financial items.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-3">
            <button
              onClick={handleExportAllData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export All Family Data (JSON)
            </button>
            {perms.canManageFamilySettings && (
              <button
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Space to Default
              </button>
            )}
          </div>
        </section>
      </div>

      {/* Plans & Ecosystem Overview */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Family Space Plans & Storage Tiers
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Active plan: <span className="font-semibold text-emerald-800 dark:text-emerald-400">{family.subscriptionTier}</span>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(
            [
              {
                tier: 'Free Family',
                audience: 'For nuclear & newly formed households',
                price: '$0 / month',
                limits: 'Up to 12 members · 5 GB memory archive · Real-time chat & shared calendar',
              },
              {
                tier: 'Premium Family',
                audience: 'For multi-branch & diaspora families',
                price: '$9 / month',
                limits: 'Unlimited members · 100 GB archive · AI translation, planning & financial reports',
              },
              {
                tier: 'Extended Heritage',
                audience: 'For multi-generational clans & advisors',
                price: '$19 / month',
                limits: '500 GB heritage vault · Priority professional referral & institutional tools',
              },
            ] as const
          ).map((plan) => {
            const active = family.subscriptionTier === plan.tier;
            return (
              <div
                key={plan.tier}
                className={`p-5 rounded-xl border flex flex-col justify-between gap-4 ${
                  active
                    ? 'border-emerald-700 bg-emerald-50/40 dark:bg-emerald-950/20'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="space-y-1.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{plan.audience}</p>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {plan.tier}
                  </h3>
                  <p className="font-mono-num text-lg font-semibold text-emerald-800 dark:text-emerald-400">
                    {plan.price}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 pt-1">{plan.limits}</p>
                </div>
                <button
                  disabled={!perms.canManageFamilySettings || active}
                  onClick={() => onUpdateFamily({ ...family, subscriptionTier: plan.tier })}
                  className="w-full py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-50 cursor-pointer"
                >
                  {active ? 'Current Plan' : 'Select Plan'}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { Download, Plus, ShieldAlert, ShieldCheck, Users } from 'lucide-react';
import type { FamilyMember, FamilySpaceData } from '../types/family';
import { GLOBAL_COUNTRIES, ROLE_LABELS, getRolePermissions } from '../utils/i18n';
import { Avatar } from './Avatar';

interface FamilyTreeViewProps {
  family: FamilySpaceData;
  currentMember: FamilyMember;
  onUpdateFamily: (updated: FamilySpaceData) => void;
}

export function FamilyTreeView({
  family,
  currentMember,
  onUpdateFamily,
}: FamilyTreeViewProps) {
  const [selectedBranchId, setSelectedBranchId] = useState<string>('all');
  const [selectedMemberId, setSelectedMemberId] = useState<string>(family.members[0]?.id ?? '');
  const [showAddForm, setShowAddForm] = useState(false);
  const [consentNotice, setConsentNotice] = useState<string | null>(null);

  const perms = getRolePermissions(currentMember.role, family.childProtectionEnabled);

  // Add Relative form state
  const [relName, setRelName] = useState('');
  const [relTitle, setRelTitle] = useState('');
  const [relParentId, setRelParentId] = useState('');
  const [relSpouseId, setRelSpouseId] = useState('');
  const [relCountry, setRelCountry] = useState(family.country);
  const [relBirthYear, setRelBirthYear] = useState('1990');
  const [relBio, setRelBio] = useState('');
  const [relConsent, setRelConsent] = useState(true);

  const filteredMembers =
    selectedBranchId === 'all'
      ? family.members
      : family.members.filter((m) => m.branchId === selectedBranchId);

  // Compute generations cleanly from parent links + birthYear
  const elders = filteredMembers.filter(
    (m) => m.parentIds.length === 0 && m.birthYear < 1975,
  );
  const adults = filteredMembers.filter(
    (m) => !elders.some((e) => e.id === m.id) && m.birthYear < 2005,
  );
  const youth = filteredMembers.filter((m) => m.birthYear >= 2005);

  const selectedMember =
    family.members.find((m) => m.id === selectedMemberId) ?? family.members[0];

  const handleToggleConsent = (memberId: string) => {
    if (memberId !== currentMember.id && !perms.canManageFamilySettings) return;
    onUpdateFamily({
      ...family,
      members: family.members.map((m) =>
        m.id === memberId
          ? { ...m, consentToShareLivingDetails: !m.consentToShareLivingDetails }
          : m,
      ),
    });
  };

  const handleAddRelative = (e: FormEvent) => {
    e.preventDefault();
    if (!relName.trim()) return;
    const newId = `mem-${Date.now()}`;
    const newMember: FamilyMember = {
      id: newId,
      name: relName.trim(),
      role: Number(relBirthYear) > 2008 ? 'young' : 'adult',
      relationship: relTitle.trim() || 'Relative',
      branchId:
        selectedBranchId !== 'all'
          ? selectedBranchId
          : family.branches[0]?.id ?? 'branch-default',
      country: relCountry,
      city: relCountry,
      timezone: family.timezone,
      language: family.primaryLanguage,
      birthYear: Number(relBirthYear) || 1990,
      consentToShareLivingDetails: relConsent,
      childProtectionRestricted: Number(relBirthYear) > 2008,
      parentIds: relParentId ? [relParentId] : [],
      spouseId: relSpouseId || undefined,
      bio: relBio.trim() || undefined,
    };

    const nextMembers = family.members.map((m) =>
      m.id === relSpouseId ? { ...m, spouseId: newId } : m,
    );
    nextMembers.push(newMember);
    onUpdateFamily({ ...family, members: nextMembers });
    setSelectedMemberId(newId);
    setRelName('');
    setRelTitle('');
    setRelBio('');
    setShowAddForm(false);
  };

  const handleExportTree = () => {
    if (!perms.canExportTreeWithConsent) {
      setConsentNotice('Your current role cannot export external family tree records.');
      return;
    }

    const sanitizedTree = {
      familyName: family.name,
      exportedAt: new Date().toISOString(),
      privacyNote:
        'Living members without explicit sharing consent are anonymized to protect privacy.',
      branches: family.branches,
      members: family.members.map((m) =>
        m.consentToShareLivingDetails
          ? {
              id: m.id,
              name: m.name,
              relationship: m.relationship,
              birthYear: m.birthYear,
              country: m.country,
              parentIds: m.parentIds,
              spouseId: m.spouseId,
              bio: m.bio,
            }
          : {
              id: m.id,
              name: 'Private Living Relative (Consent Required)',
              relationship: m.relationship,
              parentIds: m.parentIds,
            },
      ),
    };

    const blob = new Blob([JSON.stringify(sanitizedTree, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${family.name.toLowerCase().replace(/\s+/g, '-')}-family-tree.json`;
    link.click();
    URL.revokeObjectURL(url);
    setConsentNotice(
      'Exported family tree JSON. Living relatives without sharing consent were automatically anonymized.',
    );
  };

  const renderGenerationBand = (title: string, members: FamilyMember[]) => {
    if (members.length === 0) return null;
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {title}
          </h3>
          <span className="font-mono-num text-xs text-slate-400">{members.length}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {members.map((member) => {
            const isSelected = selectedMember?.id === member.id;
            const spouse = family.members.find((m) => m.id === member.spouseId);
            return (
              <button
                key={member.id}
                onClick={() => setSelectedMemberId(member.id)}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/30'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Avatar name={member.name} src={member.avatarUrl} size="md" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {member.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {member.relationship}
                    </p>
                  </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>{member.country}</span>
                  <span className="font-mono-num">b. {member.birthYear}</span>
                </div>
                {spouse && (
                  <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-400 truncate">
                    Partner: {spouse.name}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Family Tree & Generations
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Explore multi-generational ancestry, branches, and heritage records with living-member consent controls.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {perms.canInviteMembers && (
            <button
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Relative
            </button>
          )}
          <button
            onClick={handleExportTree}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Family Tree
          </button>
        </div>
      </div>

      {consentNotice && (
        <div className="px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-300">
          {consentNotice}
        </div>
      )}

      {/* Branch Filter */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg w-fit">
        <button
          onClick={() => setSelectedBranchId('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
            selectedBranchId === 'all'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          All Branches ({family.members.length})
        </button>
        {family.branches.map((branch) => (
          <button
            key={branch.id}
            onClick={() => setSelectedBranchId(branch.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              selectedBranchId === branch.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {branch.name}
          </button>
        ))}
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAddRelative}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Add Ancestor, Parent, Sibling, or Child
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              required
              value={relName}
              onChange={(e) => setRelName(e.target.value)}
              placeholder="Full Name"
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <input
              value={relTitle}
              onChange={(e) => setRelTitle(e.target.value)}
              placeholder="Relationship (e.g., Maternal Aunt)"
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <input
              type="number"
              value={relBirthYear}
              onChange={(e) => setRelBirthYear(e.target.value)}
              placeholder="Birth Year"
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-num"
            />
            <select
              value={relParentId}
              onChange={(e) => setRelParentId(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="">Parent Link (Optional)</option>
              {family.members.map((m) => (
                <option key={m.id} value={m.id}>
                  Child of {m.name}
                </option>
              ))}
            </select>
            <select
              value={relSpouseId}
              onChange={(e) => setRelSpouseId(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="">Spouse / Partner Link (Optional)</option>
              {family.members.map((m) => (
                <option key={m.id} value={m.id}>
                  Partner of {m.name}
                </option>
              ))}
            </select>
            <select
              value={relCountry}
              onChange={(e) => setRelCountry(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              {GLOBAL_COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <textarea
            value={relBio}
            onChange={(e) => setRelBio(e.target.value)}
            rows={2}
            placeholder="Family heritage note or biography..."
            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={relConsent}
                onChange={(e) => setRelConsent(e.target.checked)}
              />
              Member consents to share personal details in exported family trees
            </label>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
            >
              Add to Family Tree
            </button>
          </div>
        </form>
      )}

      {/* Main Split: Generational Tree Canvas + Selected Profile Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          {renderGenerationBand('Generation 1 · Grandparents & Ancestral Elders', elders)}
          {renderGenerationBand('Generation 2 · Parents, Guardians & Extended Adults', adults)}
          {renderGenerationBand('Generation 3 · Children & Young Members', youth)}
        </div>

        {/* Profile & Heritage Inspector */}
        {selectedMember && (
          <aside className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <div className="flex items-center gap-4">
              <Avatar name={selectedMember.name} src={selectedMember.avatarUrl} size="xl" />
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {selectedMember.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedMember.relationship} · {ROLE_LABELS[selectedMember.role]}
                </p>
              </div>
            </div>

            <div className="space-y-2 text-sm border-t border-slate-100 dark:border-slate-800 pt-4">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Location</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {selectedMember.city}, {selectedMember.country}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Birth Year</span>
                <span className="font-mono-num font-medium text-slate-900 dark:text-slate-100">
                  {selectedMember.birthYear}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Primary Language</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {selectedMember.language}
                </span>
              </div>
            </div>

            {selectedMember.bio && (
              <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Heritage & Story
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {selectedMember.bio}
                </p>
              </div>
            )}

            {/* Connections */}
            <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" /> Family Connections
              </h3>
              {selectedMember.parentIds.length > 0 && (
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Parents:{' '}
                  {selectedMember.parentIds
                    .map((pid) => family.members.find((m) => m.id === pid)?.name)
                    .filter(Boolean)
                    .join(', ')}
                </p>
              )}
              {selectedMember.spouseId && (
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Spouse / Partner:{' '}
                  {family.members.find((m) => m.id === selectedMember.spouseId)?.name}
                </p>
              )}
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Children:{' '}
                {family.members
                  .filter((m) => m.parentIds.includes(selectedMember.id))
                  .map((c) => c.name)
                  .join(', ') || 'None recorded'}
              </p>
            </div>

            {/* Consent & Privacy Guard */}
            <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  {selectedMember.consentToShareLivingDetails ? (
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-amber-600" />
                  )}
                  Living Details Export Consent
                </span>
                <button
                  onClick={() => handleToggleConsent(selectedMember.id)}
                  disabled={
                    selectedMember.id !== currentMember.id && !perms.canManageFamilySettings
                  }
                  className="text-xs font-medium text-emerald-800 dark:text-emerald-400 hover:underline disabled:opacity-40 cursor-pointer"
                >
                  {selectedMember.consentToShareLivingDetails ? 'Enabled' : 'Restricted'}
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Personal details of living relatives are never exported without explicit consent.
              </p>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

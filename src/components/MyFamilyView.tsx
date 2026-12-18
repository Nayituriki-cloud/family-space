import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Circle,
  Copy,
  Check,
  Plus,
  UserPlus,
  GitBranch,
  HeartHandshake,
  ShieldCheck,
} from 'lucide-react';
import type {
  FamilyBranch,
  FamilyMember,
  FamilyRole,
  FamilySpaceData,
  FamilyStructure,
} from '../types/family';
import {
  CURRENCIES,
  GLOBAL_COUNTRIES,
  INTERNATIONAL_LANGUAGES,
  ROLE_LABELS,
  TIMEZONES,
  getRolePermissions,
} from '../utils/i18n';
import { Avatar } from './Avatar';

interface MyFamilyViewProps {
  family: FamilySpaceData;
  allFamilies: FamilySpaceData[];
  currentMember: FamilyMember;
  onlineMemberIds: string[];
  onUpdateFamily: (updated: FamilySpaceData) => void;
  onCreateFamily: (payload: {
    name: string;
    country: string;
    primaryLanguage: string;
    currency: string;
    timezone: string;
    structure: FamilyStructure;
    founderName: string;
  }) => Promise<void>;
  onJoinFamily: (payload: {
    inviteCode: string;
    memberName: string;
    relationship: string;
    country: string;
    language: string;
    timezone: string;
    role: FamilyRole;
  }) => Promise<void>;
  onSwitchFamily: (familyId: string) => void;
}

type FamilyTab = 'members' | 'branches' | 'formation' | 'register';

export function MyFamilyView({
  family,
  allFamilies,
  currentMember,
  onlineMemberIds,
  onUpdateFamily,
  onCreateFamily,
  onJoinFamily,
  onSwitchFamily,
}: MyFamilyViewProps) {
  const [activeTab, setActiveTab] = useState<FamilyTab>('members');
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [showBranchForm, setShowBranchForm] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const perms = getRolePermissions(currentMember.role, family.childProtectionEnabled);

  // Add Member Form
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<FamilyRole>('adult');
  const [newRelationship, setNewRelationship] = useState('');
  const [newBranchId, setNewBranchId] = useState(family.branches[0]?.id ?? '');
  const [newCountry, setNewCountry] = useState(family.country);
  const [newCity, setNewCity] = useState('');
  const [newTimezone, setNewTimezone] = useState(family.timezone);
  const [newLanguage, setNewLanguage] = useState(family.primaryLanguage);
  const [newBirthYear, setNewBirthYear] = useState('1994');

  // Add Branch Form
  const [branchName, setBranchName] = useState('');
  const [branchRegion, setBranchRegion] = useState('');
  const [branchPrivacy, setBranchPrivacy] = useState<FamilyBranch['privacyLevel']>('extended-family');
  const [branchDesc, setBranchDesc] = useState('');

  // Create New Family Space Form
  const [createName, setCreateName] = useState('');
  const [createFounder, setCreateFounder] = useState('');
  const [createStructure, setCreateStructure] = useState<FamilyStructure>('Newly Formed Family');
  const [createCountry, setCreateCountry] = useState('Rwanda');
  const [createLang, setCreateLang] = useState('English');
  const [createCurrency, setCreateCurrency] = useState('USD');
  const [createTz, setCreateTz] = useState('Africa/Kigali');

  // Join Existing Family Form
  const [joinCode, setJoinCode] = useState('');
  const [joinName, setJoinName] = useState('');
  const [joinRel, setJoinRel] = useState('Cousin');
  const [joinCountry, setJoinCountry] = useState('United Kingdom');
  const [joinLang, setJoinLang] = useState('English');

  const handleCopyInvite = () => {
    navigator.clipboard?.writeText(family.inviteCode).catch(() => {});
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 1800);
  };

  const handleAddMember = (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const member: FamilyMember = {
      id: `mem-${Date.now()}`,
      name: newName.trim(),
      role: newRole,
      relationship: newRelationship.trim() || ROLE_LABELS[newRole],
      branchId: newBranchId || family.branches[0]?.id || 'branch-default',
      country: newCountry,
      city: newCity.trim() || newCountry,
      timezone: newTimezone,
      language: newLanguage,
      birthYear: Number(newBirthYear) || 1995,
      consentToShareLivingDetails: newRole !== 'young',
      childProtectionRestricted: newRole === 'young',
      parentIds: [],
    };
    const updatedRooms = family.rooms.map((room) =>
      room.type === 'group'
        ? { ...room, participantIds: [...room.participantIds, member.id] }
        : room,
    );
    onUpdateFamily({
      ...family,
      members: [...family.members, member],
      rooms: updatedRooms,
    });
    setNewName('');
    setNewRelationship('');
    setNewCity('');
    setShowInviteForm(false);
    setStatusMsg(`${member.name} has been added to ${family.name}.`);
  };

  const handleRoleChange = (memberId: string, role: FamilyRole) => {
    if (!perms.canManageFamilySettings) return;
    onUpdateFamily({
      ...family,
      members: family.members.map((m) =>
        m.id === memberId ? { ...m, role, childProtectionRestricted: role === 'young' } : m,
      ),
    });
  };

  const handleAddBranch = (e: FormEvent) => {
    e.preventDefault();
    if (!branchName.trim()) return;
    const newBranch: FamilyBranch = {
      id: `branch-${Date.now()}`,
      name: branchName.trim(),
      region: branchRegion.trim() || 'Global',
      privacyLevel: branchPrivacy,
      leadMemberId: currentMember.id,
      description: branchDesc.trim() || 'Connected family branch.',
    };
    onUpdateFamily({
      ...family,
      branches: [...family.branches, newBranch],
    });
    setBranchName('');
    setBranchRegion('');
    setBranchDesc('');
    setShowBranchForm(false);
  };

  const handleToggleMilestone = (id: string) => {
    onUpdateFamily({
      ...family,
      formationMilestones: family.formationMilestones.map((m) =>
        m.id === id ? { ...m, completed: !m.completed } : m,
      ),
    });
  };

  const handleCreateSpaceSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await onCreateFamily({
        name: createName,
        founderName: createFounder,
        structure: createStructure,
        country: createCountry,
        primaryLanguage: createLang,
        currency: createCurrency,
        timezone: createTz,
      });
      setCreateName('');
      setCreateFounder('');
      setStatusMsg('New private family space created and activated.');
      setActiveTab('members');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create family space.');
    }
  };

  const handleJoinSpaceSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await onJoinFamily({
        inviteCode: joinCode,
        memberName: joinName,
        relationship: joinRel,
        country: joinCountry,
        language: joinLang,
        timezone: family.timezone,
        role: 'invited_relative',
      });
      setJoinCode('');
      setJoinName('');
      setStatusMsg('Joined family space successfully.');
      setActiveTab('members');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to join family space.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Section Header + Segmented Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            My Family & Registration
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {family.name} · {family.structure} · Invite Code{' '}
            <span className="font-mono-num font-medium text-slate-900 dark:text-slate-200">
              {family.inviteCode}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleCopyInvite}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedInvite ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedInvite ? 'Copied Invite Code' : 'Copy Invite Code'}
          </button>
          {perms.canInviteMembers && (
            <button
              onClick={() => {
                setActiveTab('members');
                setShowInviteForm((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Register Member
            </button>
          )}
        </div>
      </div>

      {/* Segmented Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
        {(
          [
            { id: 'members', label: 'Members & Roles' },
            { id: 'branches', label: 'Family Branches' },
            { id: 'formation', label: 'Family Formation & Roadmap' },
            { id: 'register', label: 'Create / Join Space' },
          ] as { id: FamilyTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {statusMsg && (
        <div className="px-4 py-3 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-900 dark:text-emerald-200">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="px-4 py-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* TAB 1: Members & Roles */}
      {activeTab === 'members' && (
        <div className="space-y-6">
          {showInviteForm && perms.canInviteMembers && (
            <form
              onSubmit={handleAddMember}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Register or Invite Family Member
                </h2>
                <button
                  type="button"
                  onClick={() => setShowInviteForm(false)}
                  className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g., Sarah Uwase"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Relationship
                  </label>
                  <input
                    value={newRelationship}
                    onChange={(e) => setNewRelationship(e.target.value)}
                    placeholder="e.g., Sister, Cousin, Guardian"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Role & Permissions
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as FamilyRole)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {Object.entries(ROLE_LABELS).map(([roleKey, label]) => (
                      <option key={roleKey} value={roleKey}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Country
                  </label>
                  <select
                    value={newCountry}
                    onChange={(e) => setNewCountry(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {GLOBAL_COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    City & Branch
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={newCity}
                      onChange={(e) => setNewCity(e.target.value)}
                      placeholder="City"
                      className="w-1/2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                    <select
                      value={newBranchId}
                      onChange={(e) => setNewBranchId(e.target.value)}
                      className="w-1/2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    >
                      {family.branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Language & Birth Year
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={newLanguage}
                      onChange={(e) => setNewLanguage(e.target.value)}
                      className="w-2/3 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    >
                      {INTERNATIONAL_LANGUAGES.map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={newBirthYear}
                      onChange={(e) => setNewBirthYear(e.target.value)}
                      className="w-1/3 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-num"
                    />
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-slate-500">
                  Timezone:
                  <select
                    value={newTimezone}
                    onChange={(e) => setNewTimezone(e.target.value)}
                    className="ml-2 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </span>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                >
                  Save Member
                </button>
              </div>
            </form>
          )}

          {/* Members Directory Table */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 px-5">Member</th>
                    <th className="py-3.5 px-4">Relationship & Branch</th>
                    <th className="py-3.5 px-4">Location & Language</th>
                    <th className="py-3.5 px-4">Role & Permissions</th>
                    <th className="py-3.5 px-5 text-right">Protection / Consent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {family.members.map((member) => {
                    const branch = family.branches.find((b) => b.id === member.branchId);
                    return (
                      <tr
                        key={member.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <Avatar
                              name={member.name}
                              src={member.avatarUrl}
                              size="md"
                              online={onlineMemberIds.includes(member.id) || member.id === currentMember.id}
                            />
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-slate-100">
                                {member.name}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                                Born {member.birthYear}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="text-slate-800 dark:text-slate-200">{member.relationship}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {branch?.name ?? 'Primary'}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="text-slate-800 dark:text-slate-200">
                            {member.city}, {member.country}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {member.language} · {member.timezone}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          {perms.canManageFamilySettings && member.role !== 'owner' ? (
                            <select
                              value={member.role}
                              onChange={(e) => handleRoleChange(member.id, e.target.value as FamilyRole)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium"
                            >
                              {Object.entries(ROLE_LABELS).map(([k, label]) => (
                                <option key={k} value={k}>
                                  {label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                              {ROLE_LABELS[member.role]}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-right text-xs text-slate-600 dark:text-slate-400">
                          {member.childProtectionRestricted ? (
                            <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                              <ShieldCheck className="w-3.5 h-3.5" /> Child Protection On
                            </span>
                          ) : member.consentToShareLivingDetails ? (
                            <span>Tree Export Consent Given</span>
                          ) : (
                            <span>Private Details Restricted</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Family Branches */}
      {activeTab === 'branches' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Manage multiple family branches across countries with tailored privacy boundaries.
            </p>
            {perms.canManageFamilySettings && (
              <button
                onClick={() => setShowBranchForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Branch
              </button>
            )}
          </div>

          {showBranchForm && (
            <form
              onSubmit={handleAddBranch}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid grid-cols-1 md:grid-cols-4 gap-4"
            >
              <input
                required
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                placeholder="Branch name (e.g., Nairobi Branch)"
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
              <input
                value={branchRegion}
                onChange={(e) => setBranchRegion(e.target.value)}
                placeholder="Region / Country"
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
              <select
                value={branchPrivacy}
                onChange={(e) => setBranchPrivacy(e.target.value as FamilyBranch['privacyLevel'])}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="private">Private Household Only</option>
                <option value="branch-only">Branch Members Only</option>
                <option value="extended-family">Extended Family Visible</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
              >
                Create Branch
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {family.branches.map((branch) => {
              const count = family.members.filter((m) => m.branchId === branch.id).length;
              const lead = family.members.find((m) => m.id === branch.leadMemberId);
              return (
                <div
                  key={branch.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-400">
                      <GitBranch className="w-4 h-4 shrink-0" />
                      <span className="text-xs font-medium">{branch.region}</span>
                    </div>
                    <span className="font-mono-num text-xs text-slate-500">{count} members</span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {branch.name}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {branch.description}
                  </p>
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Lead: {lead?.name ?? 'Assigned'}</span>
                    <span>Privacy: {branch.privacyLevel}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: Family Formation & Development Roadmap */}
      {activeTab === 'formation' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-start gap-3">
              <HeartHandshake className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Family Formation & Development Roadmap
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Structured guidance for couple planning, marriage preparation, household establishment,
                  financial foundation, and parenting readiness.
                </p>
                <p className="mt-2 text-xs text-amber-800 dark:text-amber-300 font-medium">
                  Educational Information Notice: This module provides educational planning guides only and does
                  not provide legal determinations regarding marriage or family status.
                </p>
              </div>
            </div>

            <div className="mt-6 divide-y divide-slate-100 dark:divide-slate-800">
              {family.formationMilestones.map((item) => (
                <div key={item.id} className="py-4 flex items-start justify-between gap-4">
                  <button
                    onClick={() => handleToggleMilestone(item.id)}
                    className="flex items-start gap-3 text-left flex-1 cursor-pointer"
                  >
                    {item.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="text-xs font-medium text-emerald-800 dark:text-emerald-400">
                        {item.phase}
                      </p>
                      <h3
                        className={`text-sm font-semibold mt-0.5 ${
                          item.completed
                            ? 'text-slate-500 line-through'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                        {item.guidance}
                      </p>
                    </div>
                  </button>
                  <span className="text-xs font-medium text-slate-500 shrink-0">
                    {item.completed ? 'Completed' : 'Planned'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Global Registration (Create / Join / Switch Family Spaces) */}
      {activeTab === 'register' && (
        <div className="space-y-6">
          {/* Existing Registered Family Spaces */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Your Connected Family Spaces
            </h2>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              {allFamilies.map((fam) => (
                <div
                  key={fam.id}
                  className={`p-4 rounded-lg border flex items-center justify-between gap-4 ${
                    fam.id === family.id
                      ? 'border-emerald-700 bg-emerald-50/40 dark:bg-emerald-950/20'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {fam.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {fam.structure} · {fam.country} · {fam.members.length} members
                    </p>
                  </div>
                  <button
                    onClick={() => onSwitchFamily(fam.id)}
                    disabled={fam.id === family.id}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 disabled:opacity-40 cursor-pointer"
                  >
                    {fam.id === family.id ? 'Active' : 'Switch'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Create New Family Space */}
            <form
              onSubmit={handleCreateSpaceSubmit}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
            >
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Create a New Private Family Space
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Supports existing families, newly formed couples, single parents, and international households.
              </p>
              <div className="space-y-3">
                <input
                  required
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="Family Space Name (e.g., Karekezi Household)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <input
                  required
                  value={createFounder}
                  onChange={(e) => setCreateFounder(e.target.value)}
                  placeholder="Your Full Name (Family Owner)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <select
                  value={createStructure}
                  onChange={(e) => setCreateStructure(e.target.value as FamilyStructure)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  <option value="Existing Family">Existing Family</option>
                  <option value="Newly Formed Family">Newly Formed Family</option>
                  <option value="Married Couple">Married Couple</option>
                  <option value="Single Parent Household">Single Parent Household</option>
                  <option value="Extended Multi-Generation Family">Extended Multi-Generation Family</option>
                  <option value="Cross-Border Diaspora Family">Cross-Border Diaspora Family</option>
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={createCountry}
                    onChange={(e) => setCreateCountry(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {GLOBAL_COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={createLang}
                    onChange={(e) => setCreateLang(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {INTERNATIONAL_LANGUAGES.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                  <select
                    value={createCurrency}
                    onChange={(e) => setCreateCurrency(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {CURRENCIES.map((cur) => (
                      <option key={cur.code} value={cur.code}>
                        {cur.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={createTz}
                    onChange={(e) => setCreateTz(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-sm font-medium cursor-pointer"
              >
                Create Family Space
              </button>
            </form>

            {/* Join Existing Family Space */}
            <form
              onSubmit={handleJoinSpaceSubmit}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
            >
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Join an Existing Family Space
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enter an invitation code shared by a Family Owner or Administrator (try{' '}
                <span className="font-mono-num">{family.inviteCode}</span>).
              </p>
              <div className="space-y-3">
                <input
                  required
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  placeholder="Family Invite Code (e.g., FS-UMUTUZO-2026)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-num"
                />
                <input
                  required
                  value={joinName}
                  onChange={(e) => setJoinName(e.target.value)}
                  placeholder="Your Full Name"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <input
                  value={joinRel}
                  onChange={(e) => setJoinRel(e.target.value)}
                  placeholder="Relationship (e.g., Cousin, Uncle, Spouse)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={joinCountry}
                    onChange={(e) => setJoinCountry(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {GLOBAL_COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={joinLang}
                    onChange={(e) => setJoinLang(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {INTERNATIONAL_LANGUAGES.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium hover:opacity-90 cursor-pointer"
              >
                Join Family with Invite Code
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

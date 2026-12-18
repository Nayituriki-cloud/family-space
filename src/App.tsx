import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bot,
  CalendarCheck,
  GitFork,
  HeartHandshake,
  Home,
  Images,
  Menu,
  MessageSquare,
  Scale,
  Settings,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { SEED_FAMILY_SPACES } from './data/seedFamily';
import type {
  ChatMessage,
  FamilyAnnouncement,
  FamilyRole,
  FamilySpaceData,
  FamilyStructure,
  NavSection,
} from './types/family';
import { ROLE_LABELS, getLocalizedLabels } from './utils/i18n';
import { Avatar } from './components/Avatar';
import { HomeDashboard } from './components/HomeDashboard';
import { MyFamilyView } from './components/MyFamilyView';
import { FamilyTreeView } from './components/FamilyTreeView';
import { CommunicationView } from './components/CommunicationView';
import { FamilyActivitiesView } from './components/FamilyActivitiesView';
import { FamilyFinanceView } from './components/FamilyFinanceView';
import { ProblemSolverView } from './components/ProblemSolverView';
import { FamilyMemoriesView } from './components/FamilyMemoriesView';
import { AiAssistantView } from './components/AiAssistantView';
import { SettingsView } from './components/SettingsView';

const STORAGE_KEY = 'family_space_local_backup_v1';

export default function App() {
  const [families, setFamilies] = useState<FamilySpaceData[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as FamilySpaceData[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return SEED_FAMILY_SPACES;
  });

  const [activeFamilyId, setActiveFamilyId] = useState<string>(families[0].id);
  const activeFamily =
    families.find((f) => f.id === activeFamilyId) ?? families[0];

  const [currentMemberId, setCurrentMemberId] = useState<string>(
    activeFamily.members[0]?.id ?? '',
  );
  const currentMember =
    activeFamily.members.find((m) => m.id === currentMemberId) ??
    activeFamily.members[0];

  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [onlineMemberIds, setOnlineMemberIds] = useState<string[]>([]);
  const [activeCallInfo, setActiveCallInfo] = useState<{
    active: boolean;
    roomName: string;
    starterName: string;
  } | null>(null);

  const wsRef = useRef<WebSocket | null>(null);

  // Sync localStorage backup whenever families update
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(families));
    } catch {
      // Ignore quota errors
    }
  }, [families]);

  // Apply .dark class to <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Load authoritative family list from backend server on mount
  useEffect(() => {
    let cancelled = false;
    fetch('/api/families')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.families?.length > 0) {
          setFamilies(data.families);
        }
      })
      .catch(() => {
        // Offline / localStorage fallback remains active
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Connect real-time WebSocket for active family room
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          type: 'room:join',
          familyId: activeFamily.id,
          memberId: currentMember?.id ?? '',
        }),
      );
    };

    ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data) as {
          type: string;
          onlineMemberIds?: string[];
          message?: ChatMessage;
          announcement?: FamilyAnnouncement;
          family?: FamilySpaceData;
          callState?: { active: boolean; roomName: string; starterName: string };
        };

        if (payload.type === 'presence:update' && payload.onlineMemberIds) {
          setOnlineMemberIds(payload.onlineMemberIds);
        } else if (payload.type === 'chat:message' && payload.message) {
          setFamilies((prev) =>
            prev.map((fam) => {
              if (fam.id !== activeFamily.id) return fam;
              if (fam.messages.some((m) => m.id === payload.message!.id)) return fam;
              return { ...fam, messages: [...fam.messages, payload.message!] };
            }),
          );
        } else if (payload.type === 'announcement:created' && payload.announcement) {
          setFamilies((prev) =>
            prev.map((fam) => {
              if (fam.id !== activeFamily.id) return fam;
              if (fam.announcements.some((a) => a.id === payload.announcement!.id)) return fam;
              return { ...fam, announcements: [payload.announcement!, ...fam.announcements] };
            }),
          );
        } else if (payload.type === 'state:updated' && payload.family) {
          setFamilies((prev) =>
            prev.map((fam) => (fam.id === payload.family!.id ? payload.family! : fam)),
          );
        } else if (payload.type === 'call:status' && payload.callState) {
          setActiveCallInfo(payload.callState);
        }
      } catch {
        // Ignore malformed socket frames
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [activeFamily.id, currentMember?.id]);

  const handleUpdateFamily = useCallback((updated: FamilySpaceData) => {
    setFamilies((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'state:sync', family: updated }));
    } else {
      fetch(`/api/families/${updated.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      }).catch(() => {});
    }
  }, []);

  const handleSendMessage = useCallback(
    (msg: ChatMessage) => {
      setFamilies((prev) =>
        prev.map((f) =>
          f.id === activeFamily.id && !f.messages.some((m) => m.id === msg.id)
            ? { ...f, messages: [...f.messages, msg] }
            : f,
        ),
      );
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({ type: 'chat:send', familyId: activeFamily.id, message: msg }),
        );
      }
    },
    [activeFamily.id],
  );

  const handleSendAnnouncement = useCallback(
    (ann: FamilyAnnouncement) => {
      setFamilies((prev) =>
        prev.map((f) =>
          f.id === activeFamily.id && !f.announcements.some((a) => a.id === ann.id)
            ? { ...f, announcements: [ann, ...f.announcements] }
            : f,
        ),
      );
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: 'announcement:create',
            familyId: activeFamily.id,
            announcement: ann,
          }),
        );
      }
    },
    [activeFamily.id],
  );

  const handleBroadcastCall = useCallback(
    (callState: { active: boolean; roomName: string; starterName: string }) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: 'call:status',
            familyId: activeFamily.id,
            callState,
          }),
        );
      }
    },
    [activeFamily.id],
  );

  const handleToggleTask = useCallback(
    (taskId: string) => {
      handleUpdateFamily({
        ...activeFamily,
        tasks: activeFamily.tasks.map((t) =>
          t.id === taskId ? { ...t, completed: !t.completed } : t,
        ),
      });
    },
    [activeFamily, handleUpdateFamily],
  );

  const handleTranslateText = async (text: string, targetLanguage: string) => {
    const resp = await fetch('/api/ai/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, targetLanguage }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data.error || 'Translation unavailable.');
    }
    return data as { detectedLanguage: string; translatedText: string };
  };

  const handleCreateFamily = async (payload: {
    name: string;
    country: string;
    primaryLanguage: string;
    currency: string;
    timezone: string;
    structure: FamilyStructure;
    founderName: string;
  }) => {
    const resp = await fetch('/api/families', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || 'Could not create family space.');
    const created = data.family as FamilySpaceData;
    setFamilies((prev) => [...prev, created]);
    setActiveFamilyId(created.id);
    setCurrentMemberId(created.members[0]?.id ?? '');
  };

  const handleJoinFamily = async (payload: {
    inviteCode: string;
    memberName: string;
    relationship: string;
    country: string;
    language: string;
    timezone: string;
    role: FamilyRole;
  }) => {
    const resp = await fetch('/api/families/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || 'Could not join family space.');
    const joined = data.family as FamilySpaceData;
    setFamilies((prev) => prev.map((f) => (f.id === joined.id ? joined : f)));
    setActiveFamilyId(joined.id);
    setCurrentMemberId(data.memberId);
  };

  const handleResetFamily = async () => {
    const resp = await fetch(`/api/families/${activeFamily.id}/reset`, { method: 'POST' });
    if (resp.ok) {
      const data = await resp.json();
      setFamilies((prev) => prev.map((f) => (f.id === activeFamily.id ? data.family : f)));
    }
  };

  const labels = getLocalizedLabels(activeFamily.primaryLanguage);

  const navItems: { id: NavSection; label: string; icon: typeof Home }[] = [
    { id: 'home', label: labels.home, icon: Home },
    { id: 'my-family', label: labels.myFamily, icon: Users },
    { id: 'family-tree', label: labels.familyTree, icon: GitFork },
    { id: 'communication', label: labels.communication, icon: MessageSquare },
    { id: 'family-activities', label: labels.familyActivities, icon: CalendarCheck },
    { id: 'family-finance', label: labels.familyFinance, icon: Wallet },
    { id: 'problem-solver', label: labels.problemSolver, icon: Scale },
    { id: 'family-memories', label: labels.familyMemories, icon: Images },
    { id: 'ai-assistant', label: labels.aiAssistant, icon: Bot },
    { id: 'settings', label: labels.settings, icon: Settings },
  ];

  const activeNavLabel = navItems.find((n) => n.id === activeSection)?.label ?? 'Home';

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar (256px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 justify-between">
        <div>
          <div className="h-16 px-6 flex items-center border-b border-slate-200 dark:border-slate-800">
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              FAMILY SPACE
            </span>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveSection(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <HeartHandshake className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span className="truncate">{activeFamily.name}</span>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Founded by Nayituriki Emmanuel
          </p>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white dark:bg-slate-900 h-full border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between p-4">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
                <span className="font-display text-lg font-bold">FAMILY SPACE</span>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-slate-500 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveSection(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                        activeSection === item.id
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <p className="text-xs text-slate-400">Founded by Nayituriki Emmanuel</p>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean 3-Zone Top Header Bar */}
        <header className="h-16 px-4 md:px-8 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-6 shrink-0">
          {/* Zone 1: Mobile Menu + Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="font-medium text-slate-500 dark:text-slate-400 hidden sm:inline">
                {activeFamily.name}
              </span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeNavLabel}
              </span>
            </div>
          </div>

          {/* Zone 2: Active Role / Member Switcher (for testing & household profiles) */}
          <div className="hidden md:flex items-center gap-2.5">
            {currentMember && (
              <Avatar name={currentMember.name} src={currentMember.avatarUrl} size="sm" />
            )}
            <select
              aria-label="Switch active family member profile"
              value={currentMember?.id ?? ''}
              onChange={(e) => setCurrentMemberId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-700 dark:text-slate-200 max-w-[230px]"
            >
              {activeFamily.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({ROLE_LABELS[m.role]})
                </option>
              ))}
            </select>
          </div>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              onClick={() => setActiveSection('my-family')}
              className="px-4 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Invite Family
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 md:p-8 max-w-[1280px] w-full mx-auto">
          {activeSection === 'home' && currentMember && (
            <HomeDashboard
              family={activeFamily}
              currentMember={currentMember}
              onlineMemberIds={onlineMemberIds}
              onNavigate={setActiveSection}
              onToggleTask={handleToggleTask}
              onTranslateText={handleTranslateText}
            />
          )}

          {activeSection === 'my-family' && currentMember && (
            <MyFamilyView
              family={activeFamily}
              allFamilies={families}
              currentMember={currentMember}
              onlineMemberIds={onlineMemberIds}
              onUpdateFamily={handleUpdateFamily}
              onCreateFamily={handleCreateFamily}
              onJoinFamily={handleJoinFamily}
              onSwitchFamily={(id) => {
                setActiveFamilyId(id);
                const next = families.find((f) => f.id === id);
                if (next?.members[0]) setCurrentMemberId(next.members[0].id);
              }}
            />
          )}

          {activeSection === 'family-tree' && currentMember && (
            <FamilyTreeView
              family={activeFamily}
              currentMember={currentMember}
              onUpdateFamily={handleUpdateFamily}
            />
          )}

          {activeSection === 'communication' && currentMember && (
            <CommunicationView
              family={activeFamily}
              currentMember={currentMember}
              onlineMemberIds={onlineMemberIds}
              activeCallInfo={activeCallInfo}
              onSendMessage={handleSendMessage}
              onSendAnnouncement={handleSendAnnouncement}
              onUpdateFamily={handleUpdateFamily}
              onBroadcastCall={handleBroadcastCall}
              onTranslateText={handleTranslateText}
            />
          )}

          {activeSection === 'family-activities' && currentMember && (
            <FamilyActivitiesView
              family={activeFamily}
              currentMember={currentMember}
              onUpdateFamily={handleUpdateFamily}
              onToggleTask={handleToggleTask}
            />
          )}

          {activeSection === 'family-finance' && currentMember && (
            <FamilyFinanceView
              family={activeFamily}
              currentMember={currentMember}
              onUpdateFamily={handleUpdateFamily}
            />
          )}

          {activeSection === 'problem-solver' && currentMember && (
            <ProblemSolverView
              family={activeFamily}
              currentMember={currentMember}
              onUpdateFamily={handleUpdateFamily}
            />
          )}

          {activeSection === 'family-memories' && currentMember && (
            <FamilyMemoriesView
              family={activeFamily}
              currentMember={currentMember}
              onUpdateFamily={handleUpdateFamily}
            />
          )}

          {activeSection === 'ai-assistant' && currentMember && (
            <AiAssistantView family={activeFamily} currentMember={currentMember} />
          )}

          {activeSection === 'settings' && currentMember && (
            <SettingsView
              family={activeFamily}
              currentMember={currentMember}
              darkMode={darkMode}
              onToggleDarkMode={() => setDarkMode((d) => !d)}
              onUpdateFamily={handleUpdateFamily}
              onResetFamily={handleResetFamily}
            />
          )}
        </main>
      </div>
    </div>
  );
}

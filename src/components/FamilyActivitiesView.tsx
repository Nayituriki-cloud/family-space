import { useState, type FormEvent } from 'react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  GraduationCap,
  HeartPulse,
  Home as HomeIcon,
  Plus,
  Wrench,
} from 'lucide-react';
import type {
  CalendarEvent,
  EducationRecord,
  FamilyMember,
  FamilySpaceData,
  FamilyTask,
  HealthRecord,
  MaintenanceRequest,
  PropertyRecord,
} from '../types/family';
import { formatCurrency, formatDateByPreference, getRolePermissions } from '../utils/i18n';

interface FamilyActivitiesViewProps {
  family: FamilySpaceData;
  currentMember: FamilyMember;
  onUpdateFamily: (updated: FamilySpaceData) => void;
  onToggleTask: (taskId: string) => void;
}

type ActivityTab = 'calendar' | 'tasks' | 'house' | 'education' | 'health';

export function FamilyActivitiesView({
  family,
  currentMember,
  onUpdateFamily,
  onToggleTask,
}: FamilyActivitiesViewProps) {
  const [tab, setTab] = useState<ActivityTab>('calendar');
  const perms = getRolePermissions(currentMember.role, family.childProtectionEnabled);

  // Calendar event state
  const [evtTitle, setEvtTitle] = useState('');
  const [evtDate, setEvtDate] = useState('2026-12-28');
  const [evtTime, setEvtTime] = useState('17:00');
  const [evtCategory, setEvtCategory] = useState<CalendarEvent['category']>('Reunion');
  const [evtLocation, setEvtLocation] = useState('');

  // Task state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskAssignee, setTaskAssignee] = useState(currentMember.id);
  const [taskDue, setTaskDue] = useState('2026-12-23');
  const [taskRecurrence, setTaskRecurrence] = useState<FamilyTask['recurrence']>('Weekly');
  const [taskPriority, setTaskPriority] = useState<FamilyTask['priority']>('normal');

  // House & Maintenance state
  const [propName, setPropName] = useState('');
  const [propAddress, setPropAddress] = useState('');
  const [propCost, setPropCost] = useState('0');
  const [maintTitle, setMaintTitle] = useState('');
  const [maintPropId, setMaintPropId] = useState(family.properties[0]?.id ?? '');

  // Health state
  const [healthTitle, setHealthTitle] = useState('');
  const [healthMemberId, setHealthMemberId] = useState(currentMember.id);
  const [healthType, setHealthType] = useState<HealthRecord['type']>('Appointment');
  const [healthSchedule, setHealthSchedule] = useState('');
  const [healthProvider, setHealthProvider] = useState('');

  const handleAddEvent = (e: FormEvent) => {
    e.preventDefault();
    if (!evtTitle.trim()) return;
    const newEvt: CalendarEvent = {
      id: `evt-${Date.now()}`,
      title: evtTitle.trim(),
      date: evtDate,
      time: evtTime,
      category: evtCategory,
      location: evtLocation.trim() || 'Family Home',
      organizerId: currentMember.id,
      attendeeIds: family.members.map((m) => m.id),
    };
    onUpdateFamily({ ...family, events: [...family.events, newEvt] });
    setEvtTitle('');
    setEvtLocation('');
  };

  const handleAddTask = (e: FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const newTask: FamilyTask = {
      id: `task-${Date.now()}`,
      title: taskTitle.trim(),
      assigneeId: taskAssignee,
      category: 'Household',
      dueDate: taskDue,
      completed: false,
      priority: taskPriority,
      recurrence: taskRecurrence,
    };
    onUpdateFamily({ ...family, tasks: [newTask, ...family.tasks] });
    setTaskTitle('');
  };

  const handleAddProperty = (e: FormEvent) => {
    e.preventDefault();
    if (!propName.trim()) return;
    const newProp: PropertyRecord = {
      id: `prop-${Date.now()}`,
      name: propName.trim(),
      type: 'House',
      address: propAddress.trim() || family.country,
      country: family.country,
      monthlyRentOrMortgage: Number(propCost) || 0,
      utilitiesStatus: 'Scheduled',
      occupantIds: [currentMember.id],
      inventoryCount: 15,
      improvementPlan: 'Quarterly maintenance review.',
    };
    onUpdateFamily({ ...family, properties: [...family.properties, newProp] });
    setPropName('');
    setPropAddress('');
  };

  const handleAddMaintenance = (e: FormEvent) => {
    e.preventDefault();
    if (!maintTitle.trim()) return;
    const req: MaintenanceRequest = {
      id: `maint-${Date.now()}`,
      propertyId: maintPropId || family.properties[0]?.id || '',
      title: maintTitle.trim(),
      reportedById: currentMember.id,
      status: 'Open',
      priority: 'Medium',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    onUpdateFamily({
      ...family,
      maintenanceRequests: [req, ...family.maintenanceRequests],
    });
    setMaintTitle('');
  };

  const handleCycleMaintenance = (id: string) => {
    const nextMap: Record<MaintenanceRequest['status'], MaintenanceRequest['status']> = {
      Open: 'In Progress',
      'In Progress': 'Resolved',
      Resolved: 'Open',
    };
    onUpdateFamily({
      ...family,
      maintenanceRequests: family.maintenanceRequests.map((m) =>
        m.id === id ? { ...m, status: nextMap[m.status] } : m,
      ),
    });
  };

  const handleToggleHomework = (eduId: string) => {
    onUpdateFamily({
      ...family,
      educationRecords: family.educationRecords.map((r: EducationRecord) =>
        r.id === eduId ? { ...r, homeworkCompleted: !r.homeworkCompleted } : r,
      ),
    });
  };

  const handleAddHealth = (e: FormEvent) => {
    e.preventDefault();
    if (!healthTitle.trim()) return;
    const rec: HealthRecord = {
      id: `health-${Date.now()}`,
      memberId: healthMemberId,
      type: healthType,
      title: healthTitle.trim(),
      schedule: healthSchedule.trim() || 'Upcoming',
      providerName: healthProvider.trim() || 'Family Clinic',
      notes: 'Added via Family Health & Wellbeing scheduler.',
    };
    onUpdateFamily({ ...family, healthRecords: [rec, ...family.healthRecords] });
    setHealthTitle('');
    setHealthSchedule('');
    setHealthProvider('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
          Family Activities, Home, Education & Health
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Organize shared calendars, chores, properties, children’s schooling, and family wellbeing in one place.
        </p>
      </div>

      {/* Sub-Module Segmented Navigation */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
        {(
          [
            { id: 'calendar', label: 'Shared Calendar', icon: Calendar },
            { id: 'tasks', label: 'Tasks & Chores', icon: CheckCircle2 },
            { id: 'house', label: 'House & Property', icon: HomeIcon },
            { id: 'education', label: 'Education & Child Dev', icon: GraduationCap },
            { id: 'health', label: 'Health & Wellbeing', icon: HeartPulse },
          ] as { id: ActivityTab; label: string; icon: typeof Calendar }[]
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === item.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Shared Calendar */}
      {tab === 'calendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 divide-y divide-slate-100 dark:divide-slate-800">
            {family.events.map((evt) => (
              <div key={evt.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-emerald-800 dark:text-emerald-400 font-medium">
                    {evt.category} · {evt.location}
                  </p>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {evt.title}
                  </h3>
                  {evt.notes && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{evt.notes}</p>
                  )}
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <p className="font-mono-num text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {formatDateByPreference(evt.date, family.dateFormat)}
                  </p>
                  <p className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                    {evt.time} ({family.timezone})
                  </p>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddEvent}
            className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3"
          >
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Schedule Family Event
            </h2>
            <input
              required
              value={evtTitle}
              onChange={(e) => setEvtTitle(e.target.value)}
              placeholder="Event title"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={evtDate}
                onChange={(e) => setEvtDate(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-num"
              />
              <input
                type="time"
                value={evtTime}
                onChange={(e) => setEvtTime(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-num"
              />
            </div>
            <select
              value={evtCategory}
              onChange={(e) => setEvtCategory(e.target.value as CalendarEvent['category'])}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="Reunion">Reunion</option>
              <option value="Birthday">Birthday</option>
              <option value="School">School</option>
              <option value="Medical">Medical</option>
              <option value="Trip">Family Trip</option>
              <option value="Cultural">Cultural Celebration</option>
            </select>
            <input
              value={evtLocation}
              onChange={(e) => setEvtLocation(e.target.value)}
              placeholder="Location or Video Room"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
            >
              Add to Shared Calendar
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: Tasks & Responsibilities */}
      {tab === 'tasks' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 divide-y divide-slate-100 dark:divide-slate-800">
            {family.tasks.map((task) => {
              const assignee = family.members.find((m) => m.id === task.assigneeId);
              return (
                <div key={task.id} className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                  <button
                    onClick={() => onToggleTask(task.id)}
                    className="flex items-start gap-3 text-left flex-1 cursor-pointer"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p
                        className={`text-sm font-medium ${
                          task.completed
                            ? 'line-through text-slate-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {assignee?.name ?? 'Assigned'} · {task.recurrence} · Priority: {task.priority}
                      </p>
                    </div>
                  </button>
                  <span className="font-mono-num text-xs text-slate-500 shrink-0">
                    {formatDateByPreference(task.dueDate, family.dateFormat)}
                  </span>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleAddTask}
            className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3"
          >
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Assign Duty or Task
            </h2>
            <input
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Describe responsibility..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <select
              value={taskAssignee}
              onChange={(e) => setTaskAssignee(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              {family.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={taskDue}
                onChange={(e) => setTaskDue(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-num"
              />
              <select
                value={taskRecurrence}
                onChange={(e) => setTaskRecurrence(e.target.value as FamilyTask['recurrence'])}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="Once">Once</option>
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
              </select>
            </div>
            <select
              value={taskPriority}
              onChange={(e) => setTaskPriority(e.target.value as FamilyTask['priority'])}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="normal">Normal Priority</option>
              <option value="important">Important</option>
              <option value="urgent">Urgent</option>
            </select>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
            >
              Create Task
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: House & Property Management */}
      {tab === 'house' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {family.properties.map((prop) => (
              <div
                key={prop.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3"
              >
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {prop.type} · {prop.country}
                  </span>
                  <span className="font-medium text-emerald-800 dark:text-emerald-400">
                    Utilities: {prop.utilitiesStatus}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {prop.name}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">{prop.address}</p>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="font-mono-num text-slate-700 dark:text-slate-300">
                    Inventory: {prop.inventoryCount} tracked items
                  </span>
                  {perms.canViewFullFinances && (
                    <span className="font-mono-num text-slate-700 dark:text-slate-300">
                      Monthly: {formatCurrency(prop.monthlyRentOrMortgage, family.currency)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Improvement plan: {prop.improvementPlan}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <div className="flex items-center gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                <Wrench className="w-4 h-4 text-emerald-700" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Maintenance Requests
                </h2>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {family.maintenanceRequests.map((req) => {
                  const prop = family.properties.find((p) => p.id === req.propertyId);
                  return (
                    <div key={req.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {req.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {prop?.name ?? 'Residence'} · Priority: {req.priority} ·{' '}
                          {formatDateByPreference(req.createdAt, family.dateFormat)}
                        </p>
                      </div>
                      <button
                        onClick={() => handleCycleMaintenance(req.id)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {req.status}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <form
                onSubmit={handleAddMaintenance}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
              >
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Log Maintenance Request
                </h3>
                <select
                  value={maintPropId}
                  onChange={(e) => setMaintPropId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  {family.properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <input
                  required
                  value={maintTitle}
                  onChange={(e) => setMaintTitle(e.target.value)}
                  placeholder="Describe repair or check needed"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-2 rounded-lg bg-emerald-800 text-white text-xs font-medium cursor-pointer"
                >
                  Submit Request
                </button>
              </form>

              {perms.canAccessPrivateAdultDocs && (
                <form
                  onSubmit={handleAddProperty}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
                >
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5" /> Register House or Apartment
                  </h3>
                  <input
                    required
                    value={propName}
                    onChange={(e) => setPropName(e.target.value)}
                    placeholder="Property name"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={propAddress}
                      onChange={(e) => setPropAddress(e.target.value)}
                      placeholder="Address"
                      className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                    <input
                      type="number"
                      value={propCost}
                      onChange={(e) => setPropCost(e.target.value)}
                      placeholder="Monthly rent/cost"
                      className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-num"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer"
                  >
                    Register Property
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Education & Child Development */}
      {tab === 'education' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {family.educationRecords.map((rec) => {
            const student = family.members.find((m) => m.id === rec.studentId);
            return (
              <div
                key={rec.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-emerald-800 dark:text-emerald-400">
                      {rec.schoolName} · {rec.gradeOrLevel}
                    </p>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {student?.name ?? 'Student'}
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">{rec.scheduleSummary}</p>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => handleToggleHomework(rec.id)}
                    className="flex items-center gap-2.5 text-left cursor-pointer"
                  >
                    {rec.homeworkCompleted ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span
                      className={`text-sm font-medium ${
                        rec.homeworkCompleted ? 'line-through text-slate-400' : ''
                      }`}
                    >
                      Homework: {rec.homeworkTitle}
                    </span>
                  </button>
                  <p className="text-xs text-slate-500 mt-1 ml-6 font-mono-num">
                    Due {formatDateByPreference(rec.homeworkDue, family.dateFormat)}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
                  <p className="text-slate-700 dark:text-slate-300">
                    <span className="font-semibold">Family Learning Activity:</span> {rec.learningActivity}
                  </p>
                  {!perms.isChildProtected && (
                    <p className="text-slate-500 dark:text-slate-400">
                      <span className="font-semibold">Parent-Teacher Note:</span> {rec.parentTeacherNote}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 5: Health & Wellbeing */}
      {tab === 'health' && (
        <div className="space-y-5">
          <div className="px-4 py-3 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200">
            Wellbeing Notice: FAMILY SPACE helps families organize appointments, medication reminders, and
            emergency contacts. It does not provide medical diagnoses or replace professional healthcare services.
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 divide-y divide-slate-100 dark:divide-slate-800">
              {family.healthRecords.map((rec) => {
                const person = family.members.find((m) => m.id === rec.memberId);
                return (
                  <div key={rec.id} className="py-4 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        {rec.type} · {person?.name ?? 'Family Member'}
                      </span>
                      <span className="font-mono-num">{rec.schedule}</span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {rec.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Provider: {rec.providerName} — {rec.notes}
                    </p>
                    {rec.emergencyContact && (
                      <p className="text-xs text-emerald-800 dark:text-emerald-400 font-medium">
                        Emergency Contact: {rec.emergencyContact}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleAddHealth}
              className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3"
            >
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Add Wellness Reminder
              </h2>
              <select
                value={healthMemberId}
                onChange={(e) => setHealthMemberId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                {family.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <select
                value={healthType}
                onChange={(e) => setHealthType(e.target.value as HealthRecord['type'])}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="Appointment">Medical Appointment</option>
                <option value="Medication">Medication Reminder</option>
                <option value="Elderly Care">Elderly Care Plan</option>
                <option value="Fitness">Family Fitness Activity</option>
              </select>
              <input
                required
                value={healthTitle}
                onChange={(e) => setHealthTitle(e.target.value)}
                placeholder="Reminder or checkup title"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
              <input
                value={healthSchedule}
                onChange={(e) => setHealthSchedule(e.target.value)}
                placeholder="Date & time (e.g., 2027-01-12 09:00)"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
              <input
                value={healthProvider}
                onChange={(e) => setHealthProvider(e.target.value)}
                placeholder="Clinic or provider name"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
              >
                Save Wellness Reminder
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

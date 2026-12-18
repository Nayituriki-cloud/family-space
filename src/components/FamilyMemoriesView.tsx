import { useState, type ChangeEvent, type FormEvent } from 'react';
import { CalendarHeart, Check, Plus } from 'lucide-react';
import type { FamilyMember, FamilyMemory, FamilySpaceData } from '../types/family';
import { formatDateByPreference } from '../utils/i18n';

interface FamilyMemoriesViewProps {
  family: FamilySpaceData;
  currentMember: FamilyMember;
  onUpdateFamily: (updated: FamilySpaceData) => void;
}

const EVENT_FILTERS: Array<'All' | FamilyMemory['eventType']> = [
  'All',
  'Reunion',
  'Graduation',
  'Birthday',
  'Wedding',
  'Anniversary',
  'Cultural',
  'Trip',
];

export function FamilyMemoriesView({
  family,
  currentMember,
  onUpdateFamily,
}: FamilyMemoriesViewProps) {
  const [filterType, setFilterType] = useState<'All' | FamilyMemory['eventType']>('All');
  const [viewMode, setViewMode] = useState<'gallery' | 'timeline'>('gallery');
  const [showAddForm, setShowAddForm] = useState(false);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2026-12-17');
  const [eventType, setEventType] = useState<FamilyMemory['eventType']>('Reunion');
  const [location, setLocation] = useState('');
  const [story, setStory] = useState('');
  const [uploadedImage, setUploadedImage] = useState<string | undefined>(undefined);

  const filtered =
    filterType === 'All'
      ? family.memories
      : family.memories.filter((m) => m.eventType === filterType);

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        setUploadedImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateMemory = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !story.trim()) return;
    const newMem: FamilyMemory = {
      id: `memry-${Date.now()}`,
      title: title.trim(),
      date,
      eventType,
      location: location.trim() || family.country,
      story: story.trim(),
      imageUrl: uploadedImage,
      authorId: currentMember.id,
      rsvpAcceptedIds: [currentMember.id],
    };
    onUpdateFamily({
      ...family,
      memories: [newMem, ...family.memories],
    });
    setTitle('');
    setLocation('');
    setStory('');
    setUploadedImage(undefined);
    setShowAddForm(false);
  };

  const handleToggleRsvp = (memoryId: string) => {
    onUpdateFamily({
      ...family,
      memories: family.memories.map((m) => {
        if (m.id !== memoryId) return m;
        const already = m.rsvpAcceptedIds.includes(currentMember.id);
        return {
          ...m,
          rsvpAcceptedIds: already
            ? m.rsvpAcceptedIds.filter((id) => id !== currentMember.id)
            : [...m.rsvpAcceptedIds, currentMember.id],
        };
      }),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Family Events & Memories
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Preserve birthdays, weddings, graduations, reunions, cultural celebrations, and family history timelines.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              onClick={() => setViewMode('gallery')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'gallery'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Gallery
            </button>
            <button
              onClick={() => setViewMode('timeline')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'timeline'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              History Timeline
            </button>
          </div>
          <button
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Memory / Event
          </button>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg w-fit">
        {EVENT_FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilterType(f)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              filterType === f
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {showAddForm && (
        <form
          onSubmit={handleCreateMemory}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Preserve a Memory or Send Event Invitation
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Milestone or event title"
              className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value as FamilyMemory['eventType'])}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="Reunion">Family Reunion</option>
              <option value="Birthday">Birthday</option>
              <option value="Wedding">Wedding</option>
              <option value="Anniversary">Anniversary</option>
              <option value="Graduation">Graduation</option>
              <option value="Cultural">Cultural Celebration</option>
              <option value="Trip">Family Trip</option>
            </select>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-num"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location (City, Country)"
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
          </div>
          <textarea
            required
            rows={3}
            value={story}
            onChange={(e) => setStory(e.target.value)}
            placeholder="Write the story behind this memory or invitation details..."
            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 text-xs text-slate-500 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-emerald-800 text-white text-xs font-medium cursor-pointer"
            >
              Save to Family Archive
            </button>
          </div>
        </form>
      )}

      {viewMode === 'gallery' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((mem) => {
            const author = family.members.find((m) => m.id === mem.authorId);
            const rsvped = mem.rsvpAcceptedIds.includes(currentMember.id);
            return (
              <article
                key={mem.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {mem.imageUrl ? (
                    <img
                      src={mem.imageUrl}
                      alt={mem.title}
                      referrerPolicy="no-referrer"
                      className="w-full aspect-[4/3] object-cover"
                    />
                  ) : (
                    <div className="w-full aspect-[4/3] bg-gradient-to-br from-emerald-900/10 via-slate-100 to-slate-200 dark:from-emerald-900/30 dark:via-slate-800 dark:to-slate-900 p-6 flex flex-col justify-between">
                      <CalendarHeart className="w-6 h-6 text-emerald-800 dark:text-emerald-400" />
                      <p className="font-display text-lg font-semibold text-slate-800 dark:text-slate-100">
                        {mem.eventType} Archive
                      </p>
                    </div>
                  )}
                  <div className="p-5 space-y-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {mem.eventType} · {mem.location} ·{' '}
                      <span className="font-mono-num">
                        {formatDateByPreference(mem.date, family.dateFormat)}
                      </span>
                    </p>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {mem.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {mem.story}
                    </p>
                  </div>
                </div>
                <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-500">By {author?.name ?? 'Family'}</span>
                  <button
                    onClick={() => handleToggleRsvp(mem.id)}
                    className={`inline-flex items-center gap-1 font-medium cursor-pointer ${
                      rsvped
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-600 dark:text-slate-300 hover:text-emerald-700'
                    }`}
                  >
                    {rsvped && <Check className="w-3.5 h-3.5" />}
                    {rsvped
                      ? `Attending / Cherished (${mem.rsvpAcceptedIds.length})`
                      : `RSVP / Join (${mem.rsvpAcceptedIds.length})`}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 divide-y divide-slate-100 dark:divide-slate-800">
          {[...filtered]
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((mem) => (
              <div key={mem.id} className="py-5 first:pt-0 last:pb-0 grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-3">
                  <p className="font-mono-num text-sm font-semibold text-emerald-800 dark:text-emerald-400">
                    {formatDateByPreference(mem.date, family.dateFormat)}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {mem.eventType} · {mem.location}
                  </p>
                </div>
                <div className="md:col-span-9 space-y-1.5">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {mem.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {mem.story}
                  </p>
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

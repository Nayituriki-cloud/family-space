import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Languages,
  Lock,
  Megaphone,
  Mic,
  MicOff,
  PhoneOff,
  Plus,
  Send,
  ShieldCheck,
  Square,
  Video,
  VideoOff,
} from 'lucide-react';
import type {
  ChatMessage,
  ChatRoom,
  FamilyAnnouncement,
  FamilyMember,
  FamilySpaceData,
} from '../types/family';
import { getRolePermissions } from '../utils/i18n';
import { Avatar } from './Avatar';

interface CommunicationViewProps {
  family: FamilySpaceData;
  currentMember: FamilyMember;
  onlineMemberIds: string[];
  activeCallInfo: { active: boolean; roomName: string; starterName: string } | null;
  onSendMessage: (msg: ChatMessage) => void;
  onSendAnnouncement: (ann: FamilyAnnouncement) => void;
  onUpdateFamily: (updated: FamilySpaceData) => void;
  onBroadcastCall: (callState: { active: boolean; roomName: string; starterName: string }) => void;
  onTranslateText: (
    text: string,
    targetLang: string,
  ) => Promise<{ detectedLanguage: string; translatedText: string }>;
}

export function CommunicationView({
  family,
  currentMember,
  onlineMemberIds,
  activeCallInfo,
  onSendMessage,
  onSendAnnouncement,
  onUpdateFamily,
  onBroadcastCall,
  onTranslateText,
}: CommunicationViewProps) {
  const perms = getRolePermissions(currentMember.role, family.childProtectionEnabled);

  // Privacy & Child Protection filter:
  // 1. Direct rooms are ONLY visible to actual participants (even admins cannot view others' DMs)
  // 2. Young members with child protection enabled only access childSafe rooms
  const accessibleRooms = family.rooms.filter((room) => {
    if (room.type === 'direct') {
      return room.participantIds.includes(currentMember.id);
    }
    if (perms.isChildProtected && !room.childSafe) {
      return false;
    }
    return true;
  });

  const [selectedRoomId, setSelectedRoomId] = useState<string>(
    accessibleRooms[0]?.id ?? family.rooms[0]?.id ?? '',
  );
  const [messageText, setMessageText] = useState('');
  const [translatingMsgId, setTranslatingMsgId] = useState<string | null>(null);
  const [msgTranslations, setMsgTranslations] = useState<
    Record<string, { detectedLanguage: string; translatedText: string }>
  >({});
  const [chatError, setChatError] = useState<string | null>(null);

  // Voice recording
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  // Video call state
  const [videoCallOpen, setVideoCallOpen] = useState(false);
  const [camEnabled, setCamEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const [videoError, setVideoError] = useState<string | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  // Announcement & Room creator
  const [showAnnouncementForm, setShowAnnouncementForm] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annCategory, setAnnCategory] = useState<FamilyAnnouncement['category']>('Household');
  const [showNewDm, setShowNewDm] = useState(false);
  const [dmTargetId, setDmTargetId] = useState('');

  const activeRoom =
    accessibleRooms.find((r) => r.id === selectedRoomId) ?? accessibleRooms[0];
  const roomMessages = activeRoom
    ? family.messages.filter((m) => m.roomId === activeRoom.id)
    : [];

  useEffect(() => {
    if (activeRoom && activeRoom.id !== selectedRoomId) {
      setSelectedRoomId(activeRoom.id);
    }
  }, [activeRoom, selectedRoomId]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handleSendText = (e: FormEvent) => {
    e.preventDefault();
    if (!messageText.trim() || !activeRoom) return;
    const msg: ChatMessage = {
      id: `msg-${Date.now()}`,
      roomId: activeRoom.id,
      senderId: currentMember.id,
      text: messageText.trim(),
      sourceLanguage: currentMember.language || family.primaryLanguage,
      createdAt: new Date().toISOString(),
    };
    onSendMessage(msg);
    setMessageText('');
  };

  const handleTranslateMessage = async (msg: ChatMessage) => {
    setTranslatingMsgId(msg.id);
    setChatError(null);
    try {
      const res = await onTranslateText(msg.text, family.primaryLanguage);
      setMsgTranslations((prev) => ({ ...prev, [msg.id]: res }));
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to translate message.');
    } finally {
      setTranslatingMsgId(null);
    }
  };

  const startVoiceRecording = async () => {
    setChatError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setChatError('Voice recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string' && activeRoom) {
            onSendMessage({
              id: `msg-${Date.now()}`,
              roomId: activeRoom.id,
              senderId: currentMember.id,
              text: `Voice message (${recordingSec}s)`,
              sourceLanguage: currentMember.language,
              createdAt: new Date().toISOString(),
              audioDataUrl: reader.result,
              audioDurationSec: recordingSec || 1,
            });
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordingSec(0);
      timerRef.current = window.setInterval(() => {
        setRecordingSec((s) => s + 1);
      }, 1000);
    } catch {
      setChatError('Microphone permission is required to record a voice message.');
    }
  };

  const stopVoiceRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  };

  const startVideoCall = async () => {
    setVideoCallOpen(true);
    setVideoError(null);
    onBroadcastCall({
      active: true,
      roomName: activeRoom?.name || 'Family Video Room',
      starterName: currentMember.name,
    });
    if (!navigator.mediaDevices?.getUserMedia) {
      setVideoError('Camera preview unavailable in this browser environment.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
    } catch {
      setVideoError(
        'Camera or microphone access was not granted. You remain connected to the room signaling channel.',
      );
    }
  };

  const endVideoCall = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    setVideoCallOpen(false);
    onBroadcastCall({
      active: false,
      roomName: activeRoom?.name || 'Family Video Room',
      starterName: currentMember.name,
    });
  };

  const toggleCam = () => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setCamEnabled(track.enabled);
    }
  };

  const toggleMic = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setMicEnabled(track.enabled);
    }
  };

  const handleCreateAnnouncement = (e: FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    onSendAnnouncement({
      id: `ann-${Date.now()}`,
      title: annTitle.trim(),
      body: annBody.trim(),
      authorId: currentMember.id,
      createdAt: new Date().toISOString(),
      category: annCategory,
      sourceLanguage: currentMember.language,
    });
    setAnnTitle('');
    setAnnBody('');
    setShowAnnouncementForm(false);
  };

  const handleStartPrivateDm = () => {
    if (!dmTargetId) return;
    const target = family.members.find((m) => m.id === dmTargetId);
    if (!target) return;
    const existing = family.rooms.find(
      (r) =>
        r.type === 'direct' &&
        r.participantIds.includes(currentMember.id) &&
        r.participantIds.includes(dmTargetId),
    );
    if (existing) {
      setSelectedRoomId(existing.id);
      setShowNewDm(false);
      return;
    }
    const newRoom: ChatRoom = {
      id: `dm-${Date.now()}`,
      name: `${currentMember.name.split(' ')[0]} & ${target.name.split(' ')[0]}`,
      type: 'direct',
      description: 'Private 1-on-1 encrypted conversation. Visible only to participants.',
      participantIds: [currentMember.id, dmTargetId],
      childSafe: true,
    };
    onUpdateFamily({ ...family, rooms: [...family.rooms, newRoom] });
    setSelectedRoomId(newRoom.id);
    setShowNewDm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Family Communication
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Real-time family chat, voice notes, video calls, and AI-powered translation into{' '}
            {family.primaryLanguage}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {perms.canModerateRooms && (
            <button
              onClick={() => setShowAnnouncementForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              <Megaphone className="w-3.5 h-3.5" /> Post Announcement
            </button>
          )}
          <button
            onClick={videoCallOpen ? endVideoCall : startVideoCall}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
          >
            <Video className="w-3.5 h-3.5" />
            {videoCallOpen ? 'Leave Video Call' : 'Start Family Video Call'}
          </button>
        </div>
      </div>

      {/* Live Video Call Banner from another member */}
      {activeCallInfo?.active && !videoCallOpen && (
        <div className="px-5 py-3.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-between gap-4">
          <div className="text-sm text-emerald-950 dark:text-emerald-100">
            <span className="font-semibold">{activeCallInfo.starterName}</span> started a video call in{' '}
            <span className="font-semibold">{activeCallInfo.roomName}</span>.
          </div>
          <button
            onClick={startVideoCall}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-800 text-white text-xs font-medium cursor-pointer"
          >
            Join Call
          </button>
        </div>
      )}

      {/* Video Call Stage */}
      {videoCallOpen && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold">
                {activeRoom?.name ?? 'Family Video Room'}
              </h2>
              <p className="text-xs text-slate-400">
                Connected as {currentMember.name} · {family.members.length} family members invited
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={toggleMic}
                className="p-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer"
                title="Toggle Microphone"
              >
                {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4 text-red-400" />}
              </button>
              <button
                onClick={toggleCam}
                className="p-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer"
                title="Toggle Camera"
              >
                {camEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4 text-red-400" />}
              </button>
              <button
                onClick={endVideoCall}
                className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PhoneOff className="w-3.5 h-3.5" /> End Call
              </button>
            </div>
          </div>

          {videoError && <p className="text-xs text-amber-300">{videoError}</p>}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative rounded-lg overflow-hidden bg-slate-900 aspect-video flex items-center justify-center border border-slate-800">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/60 text-xs">
                {currentMember.name} (You)
              </span>
            </div>
            {family.members
              .filter((m) => m.id !== currentMember.id)
              .slice(0, 2)
              .map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg bg-slate-900 aspect-video flex flex-col items-center justify-center border border-slate-800 gap-2"
                >
                  <Avatar name={m.name} src={m.avatarUrl} size="lg" />
                  <p className="text-xs font-medium text-slate-300">{m.name}</p>
                  <p className="text-xs text-slate-500">
                    {onlineMemberIds.includes(m.id) ? 'Ready in room' : `${m.city} · Invited`}
                  </p>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Announcement Composer */}
      {showAnnouncementForm && (
        <form
          onSubmit={handleCreateAnnouncement}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
        >
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Broadcast Family Announcement
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              required
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Announcement title"
              className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <select
              value={annCategory}
              onChange={(e) => setAnnCategory(e.target.value as FamilyAnnouncement['category'])}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="Household">Household</option>
              <option value="Celebration">Celebration</option>
              <option value="Travel">Travel</option>
              <option value="Education">Education</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>
          <textarea
            required
            rows={2}
            value={annBody}
            onChange={(e) => setAnnBody(e.target.value)}
            placeholder="Write your announcement in any language — relatives can translate it with one click..."
            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAnnouncementForm(false)}
              className="px-3 py-1.5 text-xs text-slate-500 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-emerald-800 text-white text-xs font-medium cursor-pointer"
            >
              Publish to Dashboard
            </button>
          </div>
        </form>
      )}

      {/* Main Split: Rooms Sidebar + Real-Time Chat Viewport */}
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden min-h-[540px]">
        {/* Left Rooms List */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Rooms & Private Chats
            </h2>
            <button
              onClick={() => setShowNewDm((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> New DM
            </button>
          </div>

          {showNewDm && (
            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2">
              <select
                value={dmTargetId}
                onChange={(e) => setDmTargetId(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              >
                <option value="">Select family member...</option>
                {family.members
                  .filter((m) => m.id !== currentMember.id)
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
              </select>
              <button
                onClick={handleStartPrivateDm}
                className="w-full py-1.5 rounded bg-emerald-800 text-white text-xs font-medium cursor-pointer"
              >
                Open Private Chat
              </button>
            </div>
          )}

          <div className="space-y-1">
            {accessibleRooms.map((room) => {
              const isActive = activeRoom?.id === room.id;
              return (
                <button
                  key={room.id}
                  onClick={() => setSelectedRoomId(room.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium truncate">{room.name}</span>
                    {room.type === 'direct' && <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {room.type === 'direct'
                      ? 'Private 1-on-1 · Participants only'
                      : `${room.participantIds.length} members`}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
            <p className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" /> Privacy & Child Protection
            </p>
            <p>
              Private 1-on-1 conversations are visible solely to their participants. Admins cannot inspect
              private DMs.
            </p>
          </div>
        </aside>

        {/* Right Messages Area */}
        <section className="lg:col-span-8 flex flex-col justify-between">
          {activeRoom ? (
            <>
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {activeRoom.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activeRoom.description}
                  </p>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                  Target: {family.primaryLanguage}
                </span>
              </div>

              {chatError && (
                <div className="mx-6 mt-3 px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
                  {chatError}
                </div>
              )}

              <div className="flex-1 p-6 space-y-4 overflow-y-auto max-h-[420px]">
                {roomMessages.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
                    No messages yet in {activeRoom.name}. Send the first note below.
                  </p>
                ) : (
                  roomMessages.map((msg) => {
                    const sender = family.members.find((m) => m.id === msg.senderId);
                    const isSelf = msg.senderId === currentMember.id;
                    const tr = msgTranslations[msg.id];
                    return (
                      <div
                        key={msg.id}
                        className={`flex items-start gap-3 ${isSelf ? 'flex-row-reverse text-right' : ''}`}
                      >
                        <Avatar
                          name={sender?.name ?? 'Member'}
                          src={sender?.avatarUrl}
                          size="sm"
                        />
                        <div className={`max-w-[78%] space-y-1 ${isSelf ? 'items-end' : ''}`}>
                          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {sender?.name ?? 'Member'}
                            </span>
                            <span>·</span>
                            <span>{msg.sourceLanguage}</span>
                          </div>
                          <div
                            className={`px-4 py-2.5 rounded-xl text-sm leading-relaxed text-left ${
                              isSelf
                                ? 'bg-emerald-800 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {msg.audioDataUrl ? (
                              <div className="space-y-1.5">
                                <p className="text-xs opacity-90">{msg.text}</p>
                                <audio controls src={msg.audioDataUrl} className="h-8 max-w-full" />
                              </div>
                            ) : (
                              <p>{msg.text}</p>
                            )}
                            {tr && (
                              <div
                                className={`mt-2 pt-2 border-t text-xs ${
                                  isSelf
                                    ? 'border-emerald-700 text-emerald-100'
                                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                <span className="font-medium">
                                  {tr.detectedLanguage} → {family.primaryLanguage}:
                                </span>{' '}
                                {tr.translatedText}
                              </div>
                            )}
                          </div>
                          {!msg.audioDataUrl && (
                            <button
                              onClick={() => handleTranslateMessage(msg)}
                              disabled={translatingMsgId === msg.id}
                              className="inline-flex items-center gap-1 text-xs text-emerald-800 dark:text-emerald-400 hover:underline cursor-pointer"
                            >
                              <Languages className="w-3 h-3" />
                              {translatingMsgId === msg.id
                                ? 'Translating...'
                                : `Translate to ${family.primaryLanguage}`}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSendText}
                className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2"
              >
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={startVoiceRecording}
                    title="Record voice message"
                    className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Mic className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopVoiceRecording}
                    className="px-3 py-2 rounded-lg bg-red-600 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5" /> Stop ({recordingSec}s)
                  </button>
                )}

                <input
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder={`Message ${activeRoom.name} in any language...`}
                  className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Send
                </button>
              </form>
            </>
          ) : (
            <div className="p-8 text-sm text-slate-500">No accessible chat rooms for this profile.</div>
          )}
        </section>
      </div>
    </div>
  );
}

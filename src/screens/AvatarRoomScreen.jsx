import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  RefreshCw,
  Copy,
  Check,
  Lock,
  KeyRound,
  Video,
  Link2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { AVATAR_PRESETS, ALL_AVATARS, findAvatarById } from '../constants/avatars';
import AnimatedAvatar from '../components/avatars/AnimatedAvatar';
import StepProgress from '../components/StepProgress';
import { generateRoomId, sanitizeRoomInput, buildInviteUrl } from '../utils/roomId';
import { hashPasscode } from '../utils/crypto';
import { getApiUrl } from '../utils/endpoints';

export default function AvatarRoomScreen({
  profile,
  onChangeProfile,
  media,
  invitedRoomId,
  onBack,
  onEnterRoom,
}) {
  const [filterTab, setFilterTab] = useState('all'); // all | male | female
  const [roomMode, setRoomMode] = useState(invitedRoomId ? 'join' : 'auto'); // auto | secret | join
  const [autoRoomId, setAutoRoomId] = useState(() => generateRoomId('meet'));
  const [secretRoomSlug, setSecretRoomSlug] = useState(() => generateRoomId('private'));
  const [secretPasscode, setSecretPasscode] = useState('');
  const [joinRoomInput, setJoinRoomInput] = useState(invitedRoomId || '');
  const [joinPasscode, setJoinPasscode] = useState('');
  const [joinRoomLocked, setJoinRoomLocked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  const selectedAvatar = findAvatarById(profile.avatarId);
  const visibleAvatars =
    filterTab === 'all' ? ALL_AVATARS : AVATAR_PRESETS[filterTab];

  useEffect(() => {
    const cleanId = sanitizeRoomInput(joinRoomInput);
    if (roomMode !== 'join' || cleanId.length < 4) {
      setJoinRoomLocked(false);
      return;
    }
    let cancelled = false;
    fetch(getApiUrl(`/api/room-check?roomId=${encodeURIComponent(cleanId)}`))
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) {
          setJoinRoomLocked(Boolean(data.locked));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [joinRoomInput, roomMode]);

  function handleSelectAvatar(preset) {
    onChangeProfile({
      ...profile,
      avatarId: preset.id,
      avatarGender: preset.gender,
    });
  }

  function activeRoomId() {
    if (roomMode === 'auto') return autoRoomId;
    if (roomMode === 'secret') return sanitizeRoomInput(secretRoomSlug);
    return sanitizeRoomInput(joinRoomInput);
  }

  async function handleCopyLink() {
    const id = activeRoomId();
    if (!id) return;
    try {
      await navigator.clipboard.writeText(buildInviteUrl(id));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  }

  async function handleStartCall(e) {
    e.preventDefault();
    setError('');
    const roomId = activeRoomId();
    if (roomId.length < 4) {
      setError('Please enter a meeting ID with at least 4 characters.');
      return;
    }

    setIsJoining(true);
    try {
      const rawPass = roomMode === 'secret' ? secretPasscode : roomMode === 'join' ? joinPasscode : '';
      const passcodeHash = rawPass ? await hashPasscode(rawPass) : '';
      await onEnterRoom({
        roomId,
        passcodeHash,
        isSecret: roomMode === 'secret' || Boolean(passcodeHash),
      });
    } catch (err) {
      setError(err?.message || 'Could not join the meeting.');
    } finally {
      setIsJoining(false);
    }
  }

  return (
    <div className="min-h-screen app-bg text-slate-100">
      <header className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-medium text-slate-300 hover:text-white transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back
        </button>
        <StepProgress currentStep="avatar" />
        <div className="w-14" />
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6 animate-screen-enter">
        {/* Avatar Picker: 12 Round Male & Female Avatars (4 per row) */}
        <section className="glass-card rounded-3xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                Step 3 of 4
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold text-white mt-0.5">
                Choose Your Avatar
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                Pick a male or female avatar. This shows cleanly when your camera is off.
              </p>
            </div>

            <div className="inline-flex p-1 rounded-2xl bg-black/40 border border-white/10 self-start">
              {[
                { id: 'all', label: 'All (12)' },
                { id: 'male', label: 'Male (6)' },
                { id: 'female', label: 'Female (6)' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setFilterTab(tab.id);
                    if (tab.id !== 'all' && selectedAvatar.gender !== tab.id) {
                      handleSelectAvatar(AVATAR_PRESETS[tab.id][0]);
                    }
                  }}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    filterTab === tab.id
                      ? 'bg-gradient-to-r from-violet-600 to-sky-500 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-7 items-center">
            {/* Selected Round Avatar Preview */}
            <div className="lg:col-span-4 flex flex-col items-center justify-center p-6 rounded-3xl bg-black/30 border border-white/[0.08]">
              <AnimatedAvatar
                avatarId={selectedAvatar.id}
                audioLevel={media.audioLevel}
                size="lg"
                showSpeakingBadge
              />
              <div className="mt-4 text-center">
                <div className="text-lg font-bold text-white">
                  {profile.displayName}{' '}
                  <span className="text-slate-500 font-normal">·</span>{' '}
                  <span className="text-sky-300">{selectedAvatar.name}</span>
                </div>
                <div className="text-xs text-slate-400 mt-0.5 capitalize">
                  {selectedAvatar.gender} Avatar Selected
                </div>
              </div>
            </div>

            {/* 4-Column Round Avatar Grid (12 Total) */}
            <div className="lg:col-span-8 grid grid-cols-3 sm:grid-cols-4 gap-4">
              {visibleAvatars.map((preset) => {
                const isSelected = profile.avatarId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectAvatar(preset)}
                    className={`group flex flex-col items-center p-2.5 rounded-2xl transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-violet-500/15 ring-2 ring-violet-400'
                        : 'hover:bg-white/[0.05]'
                    }`}
                  >
                    <div
                      className={`w-20 h-20 sm:w-22 sm:h-22 rounded-full overflow-hidden border-2 transition-transform duration-200 group-hover:scale-105 ${
                        isSelected
                          ? 'border-sky-400 shadow-lg shadow-sky-500/30'
                          : 'border-white/15'
                      }`}
                    >
                      <img
                        src={preset.image}
                        alt={preset.name}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <span
                      className={`mt-2 text-xs font-semibold ${
                        isSelected ? 'text-white' : 'text-slate-300'
                      }`}
                    >
                      {preset.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom Meeting Link / Private Room Setup */}
        <section className="glass-card rounded-3xl p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg font-bold text-white">Start or Join Your Video Call</h2>
              <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                100% secure — no recordings, no chat saved, room auto-deletes when you leave.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 p-1 rounded-2xl bg-black/40 border border-white/10">
              <button
                type="button"
                onClick={() => setRoomMode('auto')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  roomMode === 'auto'
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Auto-Generate ID
              </button>
              <button
                type="button"
                onClick={() => setRoomMode('secret')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  roomMode === 'secret'
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Create Private Room
              </button>
              <button
                type="button"
                onClick={() => setRoomMode('join')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  roomMode === 'join'
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Join Room ID
              </button>
            </div>
          </div>

          <form onSubmit={handleStartCall} className="space-y-4">
            {roomMode === 'auto' && (
              <div className="grid sm:grid-cols-12 gap-3 items-center">
                <div className="sm:col-span-8 flex items-center gap-2 px-4 py-3 rounded-xl bg-black/40 border border-white/10">
                  <span className="text-xs text-slate-400 shrink-0">Meeting ID:</span>
                  <code className="font-mono text-sm sm:text-base font-bold text-sky-300 flex-1 truncate">
                    {autoRoomId}
                  </code>
                  <button
                    type="button"
                    onClick={() => setAutoRoomId(generateRoomId('meet'))}
                    title="Generate new ID"
                    className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 transition cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white transition cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied!' : 'Copy Link'}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={isJoining}
                  className="sm:col-span-4 py-3.5 px-5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-105 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition cursor-pointer"
                >
                  <Video className="w-4 h-4" />
                  {isJoining ? 'Connecting...' : 'Start Video Call'}
                </button>
              </div>
            )}

            {roomMode === 'secret' && (
              <div className="grid sm:grid-cols-12 gap-3">
                <div className="sm:col-span-5">
                  <label className="block text-xs text-slate-300 mb-1.5">Room Name</label>
                  <div className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10">
                    <Lock className="w-4 h-4 text-violet-300 shrink-0" />
                    <input
                      type="text"
                      value={secretRoomSlug}
                      onChange={(e) => setSecretRoomSlug(e.target.value)}
                      placeholder="my-private-room"
                      className="w-full bg-transparent text-sm text-white font-mono focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setSecretRoomSlug(generateRoomId('private'))}
                      className="text-slate-400 hover:text-white cursor-pointer"
                      title="New random name"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="sm:col-span-4">
                  <label className="block text-xs text-slate-300 mb-1.5">
                    Password <span className="text-slate-500">(optional)</span>
                  </label>
                  <div className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10">
                    <KeyRound className="w-4 h-4 text-sky-300 shrink-0" />
                    <input
                      type="password"
                      value={secretPasscode}
                      onChange={(e) => setSecretPasscode(e.target.value)}
                      placeholder="Add a password..."
                      className="w-full bg-transparent text-sm text-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="sm:col-span-3 flex items-end gap-2">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="p-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-white transition cursor-pointer"
                    title="Copy invite link"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                  <button
                    type="submit"
                    disabled={isJoining}
                    className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 hover:brightness-110 text-white font-bold text-sm flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Lock className="w-4 h-4" />
                    {isJoining ? 'Starting...' : 'Create'}
                  </button>
                </div>
              </div>
            )}

            {roomMode === 'join' && (
              <div className="grid sm:grid-cols-12 gap-3">
                <div className={joinRoomLocked ? 'sm:col-span-5' : 'sm:col-span-8'}>
                  <label className="block text-xs text-slate-300 mb-1.5">
                    Meeting ID or Invite Link
                  </label>
                  <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10">
                    <Link2 className="w-4 h-4 text-sky-300 shrink-0" />
                    <input
                      type="text"
                      value={joinRoomInput}
                      onChange={(e) => setJoinRoomInput(e.target.value)}
                      placeholder="Paste link or enter meeting ID..."
                      className="w-full bg-transparent text-sm text-white font-mono focus:outline-none"
                    />
                  </div>
                </div>

                {joinRoomLocked && (
                  <div className="sm:col-span-4">
                    <label className="block text-xs text-amber-300 mb-1.5">
                      Password Required
                    </label>
                    <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-black/40 border border-amber-400/50">
                      <KeyRound className="w-4 h-4 text-amber-300 shrink-0" />
                      <input
                        type="password"
                        value={joinPasscode}
                        onChange={(e) => setJoinPasscode(e.target.value)}
                        placeholder="Enter room password"
                        className="w-full bg-transparent text-sm text-white focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div className={joinRoomLocked ? 'sm:col-span-3 flex items-end' : 'sm:col-span-4 flex items-end'}>
                  <button
                    type="submit"
                    disabled={isJoining}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-105 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Video className="w-4 h-4" />
                    {isJoining ? 'Joining...' : 'Join Call'}
                  </button>
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-400/30 text-xs text-rose-200 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </form>
        </section>
      </main>
    </div>
  );
}

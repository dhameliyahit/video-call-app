import React, { useState, useRef, useEffect } from 'react';
import {
  Copy,
  Check,
  Lock,
  ShieldCheck,
  Columns2,
  Maximize2,
  Clock,
  UserPlus,
} from 'lucide-react';
import AnimatedAvatar from '../components/avatars/AnimatedAvatar';
import CallControls from '../components/call/CallControls';
import ChatDrawer from '../components/call/ChatDrawer';
import FloatingReactions from '../components/call/FloatingReactions';
import { buildInviteUrl } from '../utils/roomId';

function formatTimer(seconds) {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

/**
 * Self-contained video element that always attaches srcObject on mount
 * and whenever the stream changes, preventing blank video across layout transitions.
 */
function StreamVideo({ stream, muted = false, mirrored = false, hidden = false }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.srcObject = stream || null;
    if (stream) {
      el.play().catch(() => {});
    }
  }, [stream]);

  return (
    <video
      ref={videoRef}
      autoPlay
      muted={muted}
      playsInline
      className={`w-full h-full object-cover ${mirrored ? 'scale-x-[-1]' : ''} ${
        hidden ? 'opacity-0 pointer-events-none absolute inset-0' : 'block'
      }`}
    />
  );
}

export default function CallScreen({ profile, media, rtc, onEndCall }) {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [layoutMode, setLayoutMode] = useState('split'); // split | focus
  const [unreadCount, setUnreadCount] = useState(0);
  const [copied, setCopied] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const lastSeenMsgCountRef = useRef(0);

  // Live meeting duration timer
  useEffect(() => {
    const id = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (isChatOpen) {
      setUnreadCount(0);
      lastSeenMsgCountRef.current = rtc.messages.length;
    } else if (rtc.messages.length > lastSeenMsgCountRef.current) {
      const diff = rtc.messages.length - lastSeenMsgCountRef.current;
      setUnreadCount((prev) => prev + diff);
      lastSeenMsgCountRef.current = rtc.messages.length;
    }
  }, [rtc.messages.length, isChatOpen]);

  const hasCamTrack = Boolean(media.stream?.getVideoTracks()?.length);
  const hasMicTrack = Boolean(media.stream?.getAudioTracks()?.length);
  const showLocalAvatar = rtc.avatarMode || !media.isCamOn || !hasCamTrack;

  const remoteHasLiveVideoTrack = Boolean(
    rtc.remoteStream?.getVideoTracks()?.some((t) => t.readyState === 'live')
  );
  const showRemoteAvatar =
    !rtc.remotePeer ||
    rtc.remoteAvatarState.avatarMode ||
    !rtc.remoteAvatarState.camEnabled ||
    !remoteHasLiveVideoTrack;

  async function handleCopyInvite() {
    if (!rtc.roomInfo.roomId) return;
    try {
      await navigator.clipboard.writeText(buildInviteUrl(rtc.roomInfo.roomId));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  }

  function handleToggleAvatarMode() {
    const next = !rtc.avatarMode;
    rtc.setAvatarMode(next);
    if (hasCamTrack) {
      media.stream.getVideoTracks().forEach((track) => {
        track.enabled = !next && media.isCamOn;
      });
    }
  }

  function handleToggleCam() {
    const nextCam = media.toggleCam();
    if (nextCam && rtc.avatarMode) {
      rtc.setAvatarMode(false);
    }
  }

  const isConnected = rtc.connectionState === 'connected';

  return (
    <div className="h-screen w-screen overflow-hidden app-bg text-slate-100 flex flex-col">
      {/* Top Meeting Bar */}
      <header className="px-4 sm:px-6 py-3 border-b border-white/[0.08] bg-[#090C18]/85 backdrop-blur-xl flex items-center justify-between gap-3 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.05] border border-white/10">
            <span
              className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
              }`}
            />
            <span className="text-xs font-medium text-slate-200">
              {isConnected ? 'Connected' : rtc.remotePeer ? 'Connecting...' : 'Waiting for guest'}
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs text-slate-300 font-mono">
            <Clock className="w-3.5 h-3.5 text-sky-300" />
            <span>{formatTimer(elapsedSec)}</span>
          </div>

          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-400/10 border border-emerald-400/20 text-emerald-300 text-xs font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Private · Nothing Saved</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {rtc.remotePeer && (
            <button
              type="button"
              onClick={() => setLayoutMode((m) => (m === 'split' ? 'focus' : 'split'))}
              title="Switch meeting layout"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-slate-200 transition cursor-pointer"
            >
              {layoutMode === 'split' ? (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  Focus View
                </>
              ) : (
                <>
                  <Columns2 className="w-3.5 h-3.5" />
                  Side by Side
                </>
              )}
            </button>
          )}

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/40 border border-white/10">
            {rtc.roomInfo.isLocked && <Lock className="w-3.5 h-3.5 text-violet-300" />}
            <code className="font-mono text-xs text-sky-300 truncate max-w-24 sm:max-w-none">
              {rtc.roomInfo.roomId}
            </code>
          </div>

          <button
            type="button"
            onClick={handleCopyInvite}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 hover:brightness-110 text-white text-xs font-semibold transition cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{copied ? 'Link Copied!' : 'Copy Link'}</span>
          </button>
        </div>
      </header>

      {/* Main Meeting Stage + Chat */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        <div className="flex-1 relative flex items-center justify-center p-3 sm:p-5 pb-24">
          <FloatingReactions reactions={rtc.reactions} />

          {/* Waiting for Guest View */}
          {!rtc.remotePeer ? (
            <div className="w-full h-full max-w-5xl grid md:grid-cols-12 gap-5 items-center">
              {/* Your Preview Card */}
              <div className="md:col-span-7 h-72 sm:h-[420px] relative rounded-3xl overflow-hidden glass-card flex items-center justify-center">
                <StreamVideo
                  stream={media.stream}
                  muted
                  mirrored
                  hidden={showLocalAvatar}
                />
                {showLocalAvatar && (
                  <div className="flex flex-col items-center relative z-10">
                    <AnimatedAvatar
                      avatarId={profile.avatarId}
                      audioLevel={media.audioLevel}
                      size="lg"
                      showSpeakingBadge
                    />
                    <span className="mt-3 text-sm font-semibold text-white">
                      {profile.displayName}
                    </span>
                  </div>
                )}
                <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-black/55 backdrop-blur border border-white/10 text-xs font-medium text-white z-10">
                  You {rtc.avatarMode ? '(Avatar)' : ''}
                </div>
              </div>

              {/* Invite Card */}
              <div className="md:col-span-5 glass-card rounded-3xl p-6 sm:p-7 text-center md:text-left">
                <div className="w-11 h-11 rounded-2xl bg-sky-500/15 border border-sky-400/25 text-sky-300 flex items-center justify-center mx-auto md:mx-0 mb-4">
                  <UserPlus className="w-5 h-5" />
                </div>
                <h2 className="text-xl font-bold text-white">Waiting for your guest</h2>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  Send this meeting link to the person you want to talk with. They can join in one click without signing up.
                </p>

                <div className="mt-4 p-3 rounded-xl bg-black/40 border border-white/10 flex items-center justify-between gap-2">
                  <code className="font-mono text-xs text-sky-300 truncate">
                    {rtc.roomInfo.roomId}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied!' : 'Copy Invite'}
                  </button>
                </div>
              </div>
            </div>
          ) : layoutMode === 'split' ? (
            /* Side-by-Side 2-Person Meeting Grid */
            <div className="w-full h-full max-w-6xl grid md:grid-cols-2 gap-4 items-stretch">
              {/* Remote Participant */}
              <div className="relative rounded-3xl overflow-hidden glass-card flex items-center justify-center min-h-[240px]">
                <StreamVideo stream={rtc.remoteStream} hidden={showRemoteAvatar} />
                {showRemoteAvatar && (
                  <div className="flex flex-col items-center justify-center p-6 relative z-10">
                    <AnimatedAvatar
                      avatarId={rtc.remotePeer.avatarId}
                      audioLevel={rtc.remoteAvatarState.audioLevel}
                      size="lg"
                      showSpeakingBadge
                    />
                    <div className="mt-3 text-lg font-bold text-white">
                      {rtc.remotePeer.displayName}
                    </div>
                  </div>
                )}
                <div className="absolute bottom-3.5 left-3.5 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur border border-white/10 text-xs font-medium text-white z-10">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span>{rtc.remotePeer.displayName}</span>
                </div>
              </div>

              {/* Local Participant */}
              <div className="relative rounded-3xl overflow-hidden glass-card flex items-center justify-center min-h-[240px]">
                <StreamVideo
                  stream={media.stream}
                  muted
                  mirrored
                  hidden={showLocalAvatar}
                />
                {showLocalAvatar && (
                  <div className="flex flex-col items-center justify-center p-6 relative z-10">
                    <AnimatedAvatar
                      avatarId={profile.avatarId}
                      audioLevel={media.audioLevel}
                      size="lg"
                      showSpeakingBadge
                    />
                    <div className="mt-3 text-lg font-bold text-white">
                      {profile.displayName}
                    </div>
                  </div>
                )}
                <div className="absolute bottom-3.5 left-3.5 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur border border-white/10 text-xs font-medium text-white z-10">
                  <span>You {rtc.avatarMode ? '(Avatar)' : ''}</span>
                </div>
              </div>
            </div>
          ) : (
            /* Focus View with Floating Corner PiP */
            <div className="relative w-full h-full max-w-5xl rounded-3xl overflow-hidden glass-card flex items-center justify-center">
              <StreamVideo stream={rtc.remoteStream} hidden={showRemoteAvatar} />
              {showRemoteAvatar && (
                <div className="flex flex-col items-center justify-center p-6 relative z-10">
                  <AnimatedAvatar
                    avatarId={rtc.remotePeer.avatarId}
                    audioLevel={rtc.remoteAvatarState.audioLevel}
                    size="full"
                    showSpeakingBadge
                  />
                  <div className="mt-4 text-xl font-bold text-white">
                    {rtc.remotePeer.displayName}
                  </div>
                </div>
              )}

              <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur border border-white/10 text-xs font-medium text-white z-10">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>{rtc.remotePeer.displayName}</span>
              </div>

              {/* Local PiP */}
              <div className="absolute bottom-4 right-4 w-36 sm:w-52 aspect-video rounded-2xl overflow-hidden bg-slate-950 border border-white/20 shadow-2xl flex items-center justify-center z-10">
                <StreamVideo
                  stream={media.stream}
                  muted
                  mirrored
                  hidden={showLocalAvatar}
                />
                {showLocalAvatar && (
                  <AnimatedAvatar
                    avatarId={profile.avatarId}
                    audioLevel={media.audioLevel}
                    size="sm"
                  />
                )}
                <div className="absolute bottom-1.5 left-2 px-2 py-0.5 rounded bg-black/70 text-[10px] font-medium text-slate-200 z-10">
                  You
                </div>
              </div>
            </div>
          )}

          {/* Bottom Floating Controls */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 max-w-[96vw]">
            <CallControls
              isMicOn={media.isMicOn}
              isCamOn={media.isCamOn}
              hasMicTrack={hasMicTrack}
              hasCamTrack={hasCamTrack}
              avatarMode={rtc.avatarMode}
              isScreenSharing={rtc.isScreenSharing}
              isChatOpen={isChatOpen}
              unreadCount={unreadCount}
              onToggleMic={media.toggleMic}
              onToggleCam={handleToggleCam}
              onToggleAvatarMode={handleToggleAvatarMode}
              onToggleScreenShare={rtc.toggleScreenShare}
              onToggleChat={() => setIsChatOpen((o) => !o)}
              onSendReaction={rtc.sendReaction}
              onEndCall={onEndCall}
            />
          </div>
        </div>

        {/* Meeting Chat Drawer */}
        <ChatDrawer
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          messages={rtc.messages}
          isDataChannelOpen={rtc.isDataChannelOpen}
          isRemoteTyping={rtc.isRemoteTyping}
          remoteName={rtc.remotePeer?.displayName}
          onSendMessage={rtc.sendChatMessage}
          onTyping={rtc.sendTyping}
          onClearChat={rtc.clearChat}
        />
      </div>
    </div>
  );
}

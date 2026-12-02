import React, { useState } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Sparkles,
  MonitorUp,
  MessageSquare,
  PhoneOff,
  Smile,
} from 'lucide-react';

const REACTION_CHOICES = ['❤️', '😂', '🔥', '👏', '🎉'];

export default function CallControls({
  isMicOn,
  isCamOn,
  hasMicTrack,
  hasCamTrack,
  avatarMode,
  isScreenSharing,
  isChatOpen,
  unreadCount,
  onToggleMic,
  onToggleCam,
  onToggleAvatarMode,
  onToggleScreenShare,
  onToggleChat,
  onSendReaction,
  onEndCall,
}) {
  const [showReactions, setShowReactions] = useState(false);

  return (
    <div className="relative flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 px-3.5 py-2.5 rounded-2xl bg-[#101528]/90 backdrop-blur-2xl border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
      {showReactions && (
        <div className="absolute -top-14 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#131930] border border-white/15 shadow-2xl animate-msg-pop">
          {REACTION_CHOICES.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => {
                onSendReaction(emoji);
                setShowReactions(false);
              }}
              className="text-xl hover:scale-125 transition cursor-pointer px-1"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {/* Mic */}
      <button
        type="button"
        disabled={!hasMicTrack}
        onClick={onToggleMic}
        title={hasMicTrack ? (isMicOn ? 'Mute mic' : 'Unmute mic') : 'No microphone'}
        className={`px-3 py-2.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition cursor-pointer disabled:opacity-40 ${
          isMicOn
            ? 'bg-white/[0.06] border-white/10 text-white hover:bg-white/[0.12]'
            : 'bg-rose-500/20 border-rose-400/40 text-rose-200'
        }`}
      >
        {isMicOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
        <span className="hidden md:inline">{isMicOn ? 'Mic' : 'Muted'}</span>
      </button>

      {/* Camera */}
      <button
        type="button"
        disabled={!hasCamTrack}
        onClick={onToggleCam}
        title={hasCamTrack ? (isCamOn ? 'Turn off camera' : 'Turn on camera') : 'No camera'}
        className={`px-3 py-2.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition cursor-pointer disabled:opacity-40 ${
          isCamOn
            ? 'bg-white/[0.06] border-white/10 text-white hover:bg-white/[0.12]'
            : 'bg-rose-500/20 border-rose-400/40 text-rose-200'
        }`}
      >
        {isCamOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
        <span className="hidden md:inline">{isCamOn ? 'Camera' : 'Cam Off'}</span>
      </button>

      {/* Avatar Toggle */}
      <button
        type="button"
        onClick={onToggleAvatarMode}
        title="Show Avatar instead of Camera"
        className={`px-3 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
          avatarMode
            ? 'bg-gradient-to-r from-violet-600 to-sky-500 border-violet-300/40 text-white shadow-md shadow-violet-600/25'
            : 'bg-white/[0.06] border-white/10 text-slate-200 hover:bg-white/[0.12]'
        }`}
      >
        <Sparkles className="w-4 h-4" />
        <span className="hidden sm:inline">{avatarMode ? 'Avatar On' : 'Avatar'}</span>
      </button>

      {/* Screen Share */}
      <button
        type="button"
        onClick={onToggleScreenShare}
        title="Share your screen"
        className={`px-3 py-2.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${
          isScreenSharing
            ? 'bg-sky-500 border-sky-300 text-slate-950 font-semibold'
            : 'bg-white/[0.06] border-white/10 text-slate-200 hover:bg-white/[0.12]'
        }`}
      >
        <MonitorUp className="w-4 h-4" />
        <span className="hidden lg:inline">{isScreenSharing ? 'Sharing' : 'Share'}</span>
      </button>

      {/* Reactions */}
      <button
        type="button"
        onClick={() => setShowReactions((s) => !s)}
        title="Send reaction"
        className="p-2.5 rounded-xl bg-white/[0.06] border border-white/10 text-slate-200 hover:bg-white/[0.12] transition cursor-pointer"
      >
        <Smile className="w-4 h-4" />
      </button>

      {/* Chat */}
      <button
        type="button"
        onClick={onToggleChat}
        title="Open meeting chat"
        className={`relative px-3 py-2.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${
          isChatOpen
            ? 'bg-violet-600 border-violet-400 text-white'
            : 'bg-white/[0.06] border-white/10 text-slate-200 hover:bg-white/[0.12]'
        }`}
      >
        <MessageSquare className="w-4 h-4" />
        <span className="hidden sm:inline">Chat</span>
        {unreadCount > 0 && !isChatOpen && (
          <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Leave Meeting */}
      <button
        type="button"
        onClick={onEndCall}
        title="Leave meeting and clear everything"
        className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-lg shadow-rose-600/25 transition cursor-pointer"
      >
        <PhoneOff className="w-4 h-4" />
        <span>Leave</span>
      </button>
    </div>
  );
}

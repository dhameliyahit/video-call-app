import React from 'react';
import { findAvatarById } from '../../constants/avatars';

/**
 * Circular 3D AI portrait avatar with smooth idle motion and
 * real-time voice-reactive speaking aura & equalizer ring.
 */
export default function AnimatedAvatar({
  avatarId,
  audioLevel = 0,
  isSpeaking = false,
  size = 'md',
  className = '',
  showSpeakingBadge = false,
}) {
  const avatar = findAvatarById(avatarId);
  const clampedLevel = Math.max(0, Math.min(1, audioLevel));
  const speaking = isSpeaking || clampedLevel > 0.08;

  const sizeClasses = {
    xs: 'w-11 h-11',
    sm: 'w-16 h-16',
    md: 'w-24 h-24 sm:w-28 sm:h-28',
    lg: 'w-40 h-40 sm:w-48 sm:h-48',
    full: 'w-52 h-52 sm:w-64 sm:h-64',
  }[size] || 'w-28 h-28';

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${sizeClasses} ${className}`}
    >
      {/* Ambient Voice Aura */}
      <div
        className="absolute inset-0 rounded-full blur-xl transition-transform duration-150 animate-aura-pulse pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${avatar.aura}88 0%, transparent 72%)`,
          transform: `scale(${1 + clampedLevel * 0.25})`,
        }}
      />

      {/* Animated Speaking Ring */}
      <div
        className="absolute inset-0 rounded-full border-2 transition-all duration-150 pointer-events-none"
        style={{
          borderColor: speaking ? avatar.aura : 'rgba(255,255,255,0.16)',
          boxShadow: speaking ? `0 0 26px ${avatar.aura}88` : '0 10px 30px rgba(0,0,0,0.45)',
          transform: `scale(${1 + clampedLevel * 0.06})`,
        }}
      />

      {/* Circular 3D AI Avatar Portrait */}
      <div
        className="relative w-full h-full rounded-full overflow-hidden bg-slate-900 transition-transform duration-150"
        style={{
          transform: speaking ? `scale(${1 + clampedLevel * 0.035})` : 'scale(1)',
        }}
      >
        <img
          src={avatar.image}
          alt={avatar.name}
          className="w-full h-full object-cover object-top animate-avatar-float"
          loading="eager"
        />
      </div>

      {showSpeakingBadge && speaking && (
        <span className="absolute -bottom-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-400 text-slate-950 shadow-lg">
          Speaking
        </span>
      )}
    </div>
  );
}

import React from 'react';

export default function FloatingReactions({ reactions }) {
  if (!reactions.length) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-30">
      {reactions.map((item) => (
        <div
          key={item.id}
          className="absolute bottom-24 flex flex-col items-center animate-reaction-rise"
          style={{ left: `${item.left}%` }}
        >
          <span className="text-4xl drop-shadow-lg">{item.emoji}</span>
          <span className="mt-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-950/75 text-slate-200 border border-white/10">
            {item.senderName}
          </span>
        </div>
      ))}
    </div>
  );
}

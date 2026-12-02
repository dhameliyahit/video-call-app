import React from 'react';
import { ShieldCheck, Lock, UserCheck, Trash2 } from 'lucide-react';

const ITEMS = [
  { icon: Trash2, label: 'Nothing Saved', color: 'text-emerald-300' },
  { icon: Lock, label: 'Private Call', color: 'text-sky-300' },
  { icon: UserCheck, label: 'No Sign-Up', color: 'text-violet-300' },
  { icon: ShieldCheck, label: 'Auto-Deleted After Call', color: 'text-amber-300' },
];

export default function PrivacyBadges({ compact = false }) {
  return (
    <div className={`flex flex-wrap items-center justify-center lg:justify-start gap-2 ${compact ? '' : 'mt-6'}`}>
      {ITEMS.map(({ icon: Icon, label, color }) => (
        <span
          key={label}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-white/[0.04] border border-white/[0.08] text-slate-200 backdrop-blur-sm"
        >
          <Icon className={`w-3.5 h-3.5 ${color}`} />
          {label}
        </span>
      ))}
    </div>
  );
}

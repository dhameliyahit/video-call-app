import React from 'react';
import { Check } from 'lucide-react';

const STEPS = [
  { id: 'landing', label: 'Your Name' },
  { id: 'permissions', label: 'Camera & Mic' },
  { id: 'avatar', label: 'Avatar & Link' },
  { id: 'call', label: 'Meeting' },
];

export default function StepProgress({ currentStep }) {
  const activeIdx = STEPS.findIndex((s) => s.id === currentStep);

  return (
    <nav
      aria-label="Setup steps"
      className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] backdrop-blur-md"
    >
      {STEPS.map((step, idx) => {
        const done = idx < activeIdx;
        const active = idx === activeIdx;
        return (
          <React.Fragment key={step.id}>
            <div className="flex items-center gap-1.5">
              <span
                className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center transition-all duration-300 ${
                  done
                    ? 'bg-emerald-400 text-slate-950'
                    : active
                      ? 'bg-gradient-to-br from-violet-500 to-sky-500 text-white shadow-sm shadow-violet-500/40'
                      : 'bg-white/[0.07] text-slate-400'
                }`}
              >
                {done ? <Check className="w-3 h-3 stroke-[3]" /> : idx + 1}
              </span>
              <span
                className={`text-xs font-medium hidden md:inline transition-colors ${
                  active ? 'text-white' : done ? 'text-emerald-300' : 'text-slate-500'
                }`}
              >
                {step.label}
              </span>
            </div>
            {idx < STEPS.length - 1 && (
              <div
                className={`h-[2px] w-3 sm:w-5 rounded-full transition-colors duration-300 ${
                  done ? 'bg-emerald-400/70' : 'bg-white/10'
                }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}

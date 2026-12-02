import React from 'react';
import { ShieldCheck, Trash2, RotateCcw } from 'lucide-react';

export default function SessionEndedScreen({ onStartNew }) {
  return (
    <div className="min-h-screen app-bg text-slate-100 flex items-center justify-center px-4">
      <div className="max-w-md w-full glass-card rounded-3xl p-8 text-center animate-screen-enter">
        <div className="w-16 h-16 rounded-2xl bg-emerald-400/15 border border-emerald-400/30 text-emerald-300 flex items-center justify-center mx-auto mb-5">
          <ShieldCheck className="w-8 h-8" />
        </div>

        <h1 className="text-2xl font-bold text-white">Meeting Ended</h1>
        <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
          Your camera and microphone are off, all chat messages have been cleared, and the meeting link has been deleted.
        </p>

        <div className="mt-6 p-3.5 rounded-2xl bg-black/35 border border-white/[0.08] flex items-center justify-center gap-2 text-xs text-emerald-300 font-medium">
          <Trash2 className="w-4 h-4" />
          <span>Nothing was saved anywhere</span>
        </div>

        <button
          type="button"
          onClick={onStartNew}
          className="mt-6 w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-sky-500 hover:brightness-110 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-violet-600/25 transition cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Start Another Meeting
        </button>
      </div>
    </div>
  );
}

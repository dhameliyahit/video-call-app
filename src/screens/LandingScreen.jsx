import React, { useState } from 'react';
import {
  Video,
  ArrowRight,
  Lock,
  MessageCircle,
  Trash2,
  ShieldCheck,
  Link2,
} from 'lucide-react';
import PrivacyBadges from '../components/PrivacyBadges';
import StepProgress from '../components/StepProgress';

export default function LandingScreen({
  profile,
  onChangeProfile,
  invitedRoomId,
  onContinue,
}) {
  const [nameError, setNameError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    const cleaned = profile.displayName.trim();
    if (cleaned.length < 2) {
      setNameError('Please enter your name (at least 2 letters).');
      return;
    }
    onChangeProfile({ ...profile, displayName: cleaned });
    onContinue();
  }

  return (
    <div className="min-h-screen app-bg text-slate-100">
      {/* Header */}
      <header className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-500 via-indigo-500 to-sky-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <Video className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight text-white">ZeroMeet</span>
        </div>
        <StepProgress currentStep="landing" />
      </header>

      {/* Main Section */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-16 animate-screen-enter">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 text-center lg:text-left">
            {invitedRoomId && (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-200 text-xs font-medium mb-4">
                <Link2 className="w-3.5 h-3.5 text-sky-300" />
                Invited to room:{' '}
                <code className="font-mono font-bold text-white">{invitedRoomId}</code>
              </div>
            )}

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-400/10 border border-emerald-400/25 text-emerald-300 text-xs font-semibold mb-4">
              <ShieldCheck className="w-4 h-4" />
              100% Secure · We Do Not Store Any Data
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight leading-[1.09] text-white">
              Professional Video Calls.{' '}
              <span className="bg-gradient-to-r from-violet-300 via-sky-300 to-emerald-300 bg-clip-text text-transparent">
                Completely Private.
              </span>
            </h1>

            <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-xl mx-auto lg:mx-0 leading-relaxed">
              Meet face-to-face or with your chosen avatar in seconds. No sign-up required, nothing is recorded, and all messages and room details are deleted automatically when your call ends.
            </p>

            <PrivacyBadges />
          </div>

          {/* Right Form Card */}
          <div className="lg:col-span-5 animate-card-in">
            <form onSubmit={handleSubmit} className="glass-card rounded-3xl p-6 sm:p-8">
              <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                Step 1 of 4
              </span>
              <h2 className="text-2xl font-bold text-white mt-1">Start a Private Call</h2>
              <p className="text-sm text-slate-400 mt-1 mb-6">
                Enter your name to begin. Nothing is saved to any database.
              </p>

              <div className="space-y-4">
                <div>
                  <label htmlFor="display-name" className="block text-sm font-medium text-slate-200 mb-2">
                    Your Name
                  </label>
                  <input
                    id="display-name"
                    type="text"
                    maxLength={28}
                    value={profile.displayName}
                    onChange={(e) => {
                      setNameError('');
                      onChangeProfile({ ...profile, displayName: e.target.value });
                    }}
                    placeholder="Type your name..."
                    className="w-full px-4 py-3.5 rounded-xl bg-black/40 border border-white/10 text-base text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition"
                    autoFocus
                  />
                  {nameError && <p className="mt-2 text-xs text-rose-400">{nameError}</p>}
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-sky-500 hover:brightness-110 active:scale-[0.99] text-white font-semibold flex items-center justify-center gap-2 shadow-lg shadow-violet-600/25 transition-all cursor-pointer"
                >
                  Next: Allow Camera & Mic
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Simple Trust Guarantees */}
        <section className="mt-20 pt-12 border-t border-white/[0.08]">
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Why Your Calls Stay Private
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Built in simple, clear steps with zero data storage.
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-5">
            <div className="glass-card rounded-2xl p-6 hover:-translate-y-1 transition-transform duration-300">
              <div className="w-10 h-10 rounded-xl bg-violet-500/15 text-violet-300 flex items-center justify-center mb-4">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-white">Direct Private Calls</h3>
              <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">
                Your video and audio connect directly between you and your guest—never recorded or stored.
              </p>
            </div>

            <div className="glass-card rounded-2xl p-6 hover:-translate-y-1 transition-transform duration-300">
              <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-300 flex items-center justify-center mb-4">
                <MessageCircle className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-white">Smooth Live Chat</h3>
              <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">
                Send messages and reactions cleanly during your meeting. Chat clears automatically on exit.
              </p>
            </div>

            <div className="glass-card rounded-2xl p-6 hover:-translate-y-1 transition-transform duration-300">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-300 flex items-center justify-center mb-4">
                <Trash2 className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-white">Zero Data Stored</h3>
              <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">
                No sign-ups, no history logs, and your room is deleted the moment your call ends.
              </p>
            </div>
          </div>

          <footer className="mt-12 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>ZeroMeet · Secure video calls with nothing stored.</span>
            </div>
            <span>All session data deletes automatically when you hang up</span>
          </footer>
        </section>
      </main>
    </div>
  );
}

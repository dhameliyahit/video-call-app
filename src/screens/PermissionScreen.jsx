import React, { useEffect, useRef } from 'react';
import {
  Camera,
  Mic,
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
  VideoOff,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import StepProgress from '../components/StepProgress';

export default function PermissionScreen({ media, onBack, onContinue }) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && media.stream) {
      videoRef.current.srcObject = media.stream;
    }
  }, [media.stream]);

  const hasLiveCamera = Boolean(media.stream?.getVideoTracks()?.length);
  const hasLiveMic = Boolean(media.stream?.getAudioTracks()?.length);
  const canProceed =
    media.permissionState === 'granted' ||
    media.permissionState === 'audio-only';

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
        <StepProgress currentStep="permissions" />
        <div className="w-14" />
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 animate-screen-enter">
        <div className="glass-card rounded-3xl p-6 sm:p-8">
          <div className="text-center max-w-xl mx-auto mb-7">
            <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
              Step 2 of 4
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
              Check Your Camera & Mic
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Allow camera and microphone access so your call works smoothly. You can mute or switch to your avatar anytime during the call.
            </p>
          </div>

          <div className="grid md:grid-cols-12 gap-6 items-center">
            {/* Live Preview Frame */}
            <div className="md:col-span-7">
              <div className="relative aspect-video rounded-2xl overflow-hidden bg-black/50 border border-white/10 flex items-center justify-center shadow-inner">
                {hasLiveCamera ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                ) : (
                  <div className="text-center px-6">
                    <div className="w-14 h-14 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-center mx-auto mb-3 text-slate-400">
                      <VideoOff className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-semibold text-slate-200">
                      {media.permissionState === 'audio-only'
                        ? 'Microphone On (No Camera)'
                        : 'Camera Preview'}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Tap “Allow Camera & Mic” to preview your video and voice.
                    </p>
                  </div>
                )}

                {hasLiveMic && (
                  <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2.5 bg-slate-950/80 backdrop-blur-md px-3.5 py-2 rounded-xl border border-white/10">
                    <Mic className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-400 to-sky-400 transition-all duration-75 rounded-full"
                        style={{ width: `${Math.max(5, Math.round(media.audioLevel * 100))}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-emerald-300">Mic Ready</span>
                  </div>
                )}
              </div>

              {(media.devices.cameras.length > 0 || media.devices.mics.length > 0) && (
                <div className="grid sm:grid-cols-2 gap-3 mt-3">
                  {media.devices.cameras.length > 0 && (
                    <select
                      value={media.selectedCamera}
                      onChange={(e) => {
                        const camId = e.target.value;
                        media.setSelectedCamera(camId);
                        media.requestMedia({
                          video: true,
                          audio: true,
                          cameraId: camId,
                          micId: media.selectedMic,
                        });
                      }}
                      className="px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-violet-500"
                    >
                      {media.devices.cameras.map((cam, i) => (
                        <option key={cam.deviceId} value={cam.deviceId}>
                          {cam.label || `Camera ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  )}

                  {media.devices.mics.length > 0 && (
                    <select
                      value={media.selectedMic}
                      onChange={(e) => {
                        const micId = e.target.value;
                        media.setSelectedMic(micId);
                        media.requestMedia({
                          video: hasLiveCamera,
                          audio: true,
                          cameraId: media.selectedCamera,
                          micId,
                        });
                      }}
                      className="px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-violet-500"
                    >
                      {media.devices.mics.map((mic, i) => (
                        <option key={mic.deviceId} value={mic.deviceId}>
                          {mic.label || `Microphone ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}
            </div>

            {/* Action Column */}
            <div className="md:col-span-5 space-y-4">
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-2 text-xs">
                <div className="flex items-center gap-2 text-emerald-300 font-semibold">
                  <ShieldCheck className="w-4 h-4" />
                  100% Secure · Nothing Stored
                </div>
                <p className="text-slate-400 leading-relaxed">
                  We never record or save your video, voice, or personal info. When your call ends, everything turns off and clears automatically.
                </p>
              </div>

              {media.errorMessage && (
                <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
                  <span>{media.errorMessage}</span>
                </div>
              )}

              {canProceed && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/30 text-xs text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {media.permissionState === 'granted'
                      ? 'Camera and microphone look great!'
                      : 'Microphone is ready!'}
                  </span>
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => media.requestMedia({ video: true, audio: true })}
                  disabled={media.permissionState === 'requesting'}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:brightness-110 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-violet-600/20 transition-all cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  {media.permissionState === 'requesting'
                    ? 'Asking Browser...'
                    : media.permissionState === 'granted'
                      ? 'Test Again'
                      : 'Allow Camera & Mic'}
                </button>

                <button
                  type="button"
                  disabled={!canProceed}
                  onClick={onContinue}
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-105 disabled:opacity-35 disabled:cursor-not-allowed text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  Next: Pick Your Avatar
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

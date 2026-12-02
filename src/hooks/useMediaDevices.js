import { useState, useRef, useEffect, useCallback } from 'react';

/**
 * Manages camera/mic permissions, device selection, real-time Web Audio mic meter,
 * and instant hardware track cleanup when a call finishes.
 */
export function useMediaDevices() {
  const [stream, setStream] = useState(null);
  const [permissionState, setPermissionState] = useState('idle'); // idle | requesting | granted | audio-only | avatar-only | denied
  const [errorMessage, setErrorMessage] = useState('');
  const [devices, setDevices] = useState({ cameras: [], mics: [] });
  const [selectedCamera, setSelectedCamera] = useState('');
  const [selectedMic, setSelectedMic] = useState('');
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(true);
  const [audioLevel, setAudioLevel] = useState(0);

  const streamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const rafRef = useRef(null);

  const stopAudioMeter = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const startAudioMeter = useCallback(
    (mediaStream) => {
      stopAudioMeter();
      const audioTracks = mediaStream?.getAudioTracks() || [];
      if (!audioTracks.length) return;

      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(mediaStream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.65;
        source.connect(analyser);

        const data = new Uint8Array(analyser.frequencyBinCount);
        audioCtxRef.current = ctx;

        const tick = () => {
          const track = streamRef.current?.getAudioTracks()?.[0];
          if (!track || !track.enabled) {
            setAudioLevel(0);
          } else {
            analyser.getByteFrequencyData(data);
            let sum = 0;
            for (let i = 0; i < data.length; i += 1) sum += data[i];
            const avg = sum / data.length;
            setAudioLevel(Math.min(1, avg / 65));
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        // Ignore if AudioContext blocked
      }
    },
    [stopAudioMeter]
  );

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const cameras = list.filter((d) => d.kind === 'videoinput');
      const mics = list.filter((d) => d.kind === 'audioinput');
      setDevices({ cameras, mics });
      if (cameras[0] && !selectedCamera) setSelectedCamera(cameras[0].deviceId);
      if (mics[0] && !selectedMic) setSelectedMic(mics[0].deviceId);
    } catch {
      // Ignore enumeration errors
    }
  }, [selectedCamera, selectedMic]);

  const stopAllMedia = useCallback(() => {
    stopAudioMeter();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setStream(null);
    setPermissionState('idle');
    setErrorMessage('');
  }, [stopAudioMeter]);

  const requestMedia = useCallback(
    async ({ video = true, audio = true, cameraId, micId } = {}) => {
      setPermissionState('requesting');
      setErrorMessage('');

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        setPermissionState('denied');
        setIsCamOn(false);
        setIsMicOn(false);
        setErrorMessage('Camera & Mic access requires HTTPS or localhost.');
        return { mode: 'denied', stream: null };
      }

      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: video
            ? {
                deviceId: cameraId ? { exact: cameraId } : undefined,
                width: { ideal: 1280 },
                height: { ideal: 720 },
                facingMode: 'user',
              }
            : false,
          audio: audio
            ? {
                deviceId: micId ? { exact: micId } : undefined,
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
              }
            : false,
        });

        streamRef.current = mediaStream;
        setStream(mediaStream);
        setIsCamOn(mediaStream.getVideoTracks().length > 0);
        setIsMicOn(mediaStream.getAudioTracks().length > 0);
        setPermissionState(video ? 'granted' : 'audio-only');
        startAudioMeter(mediaStream);
        await refreshDevices();
        return { mode: video ? 'granted' : 'audio-only', stream: mediaStream };
      } catch (err) {
        // Automatic fallback to audio-only if camera is missing/blocked
        if (video && audio) {
          try {
            const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
            streamRef.current = audioStream;
            setStream(audioStream);
            setIsCamOn(false);
            setIsMicOn(true);
            setPermissionState('audio-only');
            setErrorMessage('Camera unavailable — switched to Microphone + Animated Avatar mode.');
            startAudioMeter(audioStream);
            await refreshDevices();
            return { mode: 'audio-only', stream: audioStream };
          } catch {
            // Fall through to avatar-only
          }
        }

        setPermissionState('denied');
        setIsCamOn(false);
        setIsMicOn(false);
        setErrorMessage(
          err?.name === 'NotAllowedError'
            ? 'Camera or microphone permission was denied. Please allow access in your browser settings and try again.'
            : 'No camera or microphone was detected. Please connect a device and try again.'
        );
        return { mode: 'denied', stream: null };
      }
    },
    [refreshDevices, startAudioMeter]
  );

  const toggleMic = useCallback(() => {
    const tracks = streamRef.current?.getAudioTracks() || [];
    if (!tracks.length) return false;
    const next = !tracks[0].enabled;
    tracks.forEach((t) => {
      t.enabled = next;
    });
    setIsMicOn(next);
    return next;
  }, []);

  const toggleCam = useCallback(() => {
    const tracks = streamRef.current?.getVideoTracks() || [];
    if (!tracks.length) return false;
    const next = !tracks[0].enabled;
    tracks.forEach((t) => {
      t.enabled = next;
    });
    setIsCamOn(next);
    return next;
  }, []);

  useEffect(() => {
    return () => {
      stopAllMedia();
    };
  }, [stopAllMedia]);

  return {
    stream,
    permissionState,
    errorMessage,
    devices,
    selectedCamera,
    selectedMic,
    setSelectedCamera,
    setSelectedMic,
    isMicOn,
    isCamOn,
    audioLevel,
    requestMedia,
    toggleMic,
    toggleCam,
    stopAllMedia,
  };
}

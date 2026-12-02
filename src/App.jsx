import React, { useState, useEffect } from 'react';
import { AVATAR_PRESETS } from './constants/avatars';
import { sanitizeRoomInput } from './utils/roomId';
import { useMediaDevices } from './hooks/useMediaDevices';
import { useWebRTC } from './hooks/useWebRTC';
import LandingScreen from './screens/LandingScreen';
import PermissionScreen from './screens/PermissionScreen';
import AvatarRoomScreen from './screens/AvatarRoomScreen';
import CallScreen from './screens/CallScreen';
import SessionEndedScreen from './screens/SessionEndedScreen';

const INITIAL_PROFILE = {
  displayName: '',
  avatarId: AVATAR_PRESETS.male[0].id,
  avatarGender: 'male',
};

export default function App() {
  const [step, setStep] = useState('landing'); // landing | permissions | avatar | call | ended
  const [profile, setProfile] = useState(INITIAL_PROFILE);
  const [invitedRoomId, setInvitedRoomId] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const room = sanitizeRoomInput(params.get('room') || '');
    if (room.length >= 4) {
      setInvitedRoomId(room);
    }
  }, []);

  const media = useMediaDevices();
  const rtc = useWebRTC({
    profile,
    localStream: media.stream,
    isCamOn: media.isCamOn,
    isMicOn: media.isMicOn,
    audioLevel: media.audioLevel,
  });

  async function handleEnterRoom({ roomId, passcodeHash }) {
    rtc.setAvatarMode(!media.isCamOn);
    await rtc.joinRoom({ roomId, passcodeHash });
    setStep('call');
  }

  function handleEndCall() {
    rtc.leaveCall();
    media.stopAllMedia();
    setInvitedRoomId('');
    if (window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    setStep('ended');
  }

  function handleStartNew() {
    setProfile(INITIAL_PROFILE);
    setStep('landing');
  }

  if (step === 'landing') {
    return (
      <LandingScreen
        profile={profile}
        onChangeProfile={setProfile}
        invitedRoomId={invitedRoomId}
        onContinue={() => setStep('permissions')}
      />
    );
  }

  if (step === 'permissions') {
    return (
      <PermissionScreen
        media={media}
        onBack={() => setStep('landing')}
        onContinue={() => setStep('avatar')}
      />
    );
  }

  if (step === 'avatar') {
    return (
      <AvatarRoomScreen
        profile={profile}
        onChangeProfile={setProfile}
        media={media}
        invitedRoomId={invitedRoomId}
        onBack={() => setStep('permissions')}
        onEnterRoom={handleEnterRoom}
      />
    );
  }

  if (step === 'call') {
    return (
      <CallScreen
        profile={profile}
        media={media}
        rtc={rtc}
        onEndCall={handleEndCall}
      />
    );
  }

  return <SessionEndedScreen onStartNew={handleStartNew} />;
}

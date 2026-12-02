import { useState, useRef, useEffect, useCallback } from 'react';
import { RTC_CONFIG } from '../constants/rtcConfig';

/**
 * Coordinates ephemeral WebSocket signaling, P2P WebRTC media/screen tracks,
 * DTLS-encrypted RTCDataChannel chat, reactions, and live avatar-sync state.
 */
export function useWebRTC({ profile, localStream, isCamOn, isMicOn, audioLevel }) {
  const [connectionState, setConnectionState] = useState('idle'); // idle | joining | waiting | connecting | connected | error
  const [errorMessage, setErrorMessage] = useState('');
  const [roomInfo, setRoomInfo] = useState({ roomId: '', isLocked: false });
  const [remotePeer, setRemotePeer] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [remoteAvatarState, setRemoteAvatarState] = useState({
    avatarMode: false,
    audioLevel: 0,
    camEnabled: true,
    micEnabled: true,
  });
  const [messages, setMessages] = useState([]);
  const [isRemoteTyping, setIsRemoteTyping] = useState(false);
  const [reactions, setReactions] = useState([]);
  const [isDataChannelOpen, setIsDataChannelOpen] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [avatarMode, setAvatarMode] = useState(false);

  const wsRef = useRef(null);
  const pcRef = useRef(null);
  const dcRef = useRef(null);
  const remotePeerIdRef = useRef(null);
  const pendingIceRef = useRef([]);
  const localStreamRef = useRef(localStream);
  const screenTrackRef = useRef(null);
  const typingTimerRef = useRef(null);
  const avatarModeRef = useRef(avatarMode);
  const isCamOnRef = useRef(isCamOn);
  const isMicOnRef = useRef(isMicOn);
  const audioLevelRef = useRef(audioLevel);

  useEffect(() => {
    localStreamRef.current = localStream;
  }, [localStream]);

  useEffect(() => {
    avatarModeRef.current = avatarMode;
    isCamOnRef.current = isCamOn;
    isMicOnRef.current = isMicOn;
    audioLevelRef.current = audioLevel;
  }, [avatarMode, isCamOn, isMicOn, audioLevel]);

  const pushReaction = useCallback((emoji, senderName) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const left = 18 + Math.floor(Math.random() * 64);
    setReactions((prev) => [...prev.slice(-14), { id, emoji, senderName, left }]);
    setTimeout(() => {
      setReactions((prev) => prev.filter((r) => r.id !== id));
    }, 2500);
  }, []);

  const sendDataPayload = useCallback((payload) => {
    const dc = dcRef.current;
    if (dc && dc.readyState === 'open') {
      dc.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  const cleanupPeerConnection = useCallback(() => {
    if (screenTrackRef.current) {
      screenTrackRef.current.stop();
      screenTrackRef.current = null;
    }
    setIsScreenSharing(false);

    if (dcRef.current) {
      try {
        dcRef.current.close();
      } catch {}
      dcRef.current = null;
    }
    setIsDataChannelOpen(false);

    if (pcRef.current) {
      try {
        pcRef.current.close();
      } catch {}
      pcRef.current = null;
    }
    pendingIceRef.current = [];
    remotePeerIdRef.current = null;
    setRemoteStream(null);
    setRemoteAvatarState({
      avatarMode: false,
      audioLevel: 0,
      camEnabled: true,
      micEnabled: true,
    });
    setIsRemoteTyping(false);
  }, []);

  const setupDataChannel = useCallback(
    (channel) => {
      dcRef.current = channel;
      channel.onopen = () => {
        setIsDataChannelOpen(true);
        // Immediately sync local avatar mode when channel opens
        channel.send(
          JSON.stringify({
            kind: 'avatar-state',
            avatarMode: avatarModeRef.current,
            audioLevel: 0,
            camEnabled: isCamOnRef.current,
            micEnabled: isMicOnRef.current,
          })
        );
      };
      channel.onclose = () => {
        setIsDataChannelOpen(false);
      };
      channel.onmessage = (event) => {
        let data;
        try {
          data = JSON.parse(event.data);
        } catch {
          return;
        }

        if (data.kind === 'chat') {
          setMessages((prev) => [
            ...prev,
            {
              id: data.id || `${Date.now()}-${Math.random()}`,
              sender: 'remote',
              senderName: data.senderName || 'Peer',
              text: data.text,
              ts: data.ts || Date.now(),
            },
          ]);
          setIsRemoteTyping(false);
        } else if (data.kind === 'typing') {
          setIsRemoteTyping(Boolean(data.isTyping));
          clearTimeout(typingTimerRef.current);
          if (data.isTyping) {
            typingTimerRef.current = setTimeout(() => setIsRemoteTyping(false), 2600);
          }
        } else if (data.kind === 'reaction') {
          pushReaction(data.emoji, data.senderName || 'Peer');
        } else if (data.kind === 'avatar-state') {
          setRemoteAvatarState({
            avatarMode: Boolean(data.avatarMode),
            audioLevel: Number(data.audioLevel || 0),
            camEnabled: Boolean(data.camEnabled),
            micEnabled: Boolean(data.micEnabled),
          });
        }
      };
    },
    [pushReaction]
  );

  const createPeerConnection = useCallback(
    (targetPeerId) => {
      cleanupPeerConnection();
      remotePeerIdRef.current = targetPeerId;

      const pc = new RTCPeerConnection(RTC_CONFIG);
      pcRef.current = pc;

      const inbound = new MediaStream();
      setRemoteStream(inbound);

      // Attach local audio/video tracks if available
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current);
        });
      }

      pc.ontrack = (event) => {
        if (event.track && !inbound.getTracks().some((t) => t.id === event.track.id)) {
          inbound.addTrack(event.track);
        }
        event.streams[0]?.getTracks().forEach((track) => {
          if (!inbound.getTracks().some((t) => t.id === track.id)) {
            inbound.addTrack(track);
          }
        });
        // Force React state refresh for MediaStream consumers
        setRemoteStream(new MediaStream(inbound.getTracks()));
      };

      pc.onicecandidate = (event) => {
        if (event.candidate && wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({
              type: 'ice-candidate',
              targetPeerId,
              candidate: event.candidate,
            })
          );
        }
      };

      pc.onconnectionstatechange = () => {
        const st = pc.connectionState;
        if (st === 'connected') {
          setConnectionState('connected');
        } else if (st === 'connecting') {
          setConnectionState('connecting');
        } else if (st === 'failed') {
          setConnectionState('waiting');
        }
      };

      pc.ondatachannel = (event) => {
        setupDataChannel(event.channel);
      };

      return pc;
    },
    [cleanupPeerConnection, setupDataChannel]
  );

  const flushPendingIce = useCallback(async (pc) => {
    while (pendingIceRef.current.length > 0) {
      const candidate = pendingIceRef.current.shift();
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // Ignore stale candidates
      }
    }
  }, []);

  const joinRoom = useCallback(
    ({ roomId, passcodeHash }) =>
      new Promise((resolve, reject) => {
        setErrorMessage('');
        setConnectionState('joining');
        setMessages([]);
        setRemotePeer(null);
        cleanupPeerConnection();

        if (wsRef.current) {
          try {
            wsRef.current.close();
          } catch {}
        }

        const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${wsProto}//${window.location.host}/ws`);
        wsRef.current = ws;

        let settled = false;

        ws.onopen = () => {
          ws.send(
            JSON.stringify({
              type: 'join',
              roomId,
              passcodeHash,
              profile: {
                displayName: profile.displayName,
                avatarId: profile.avatarId,
                avatarGender: profile.avatarGender,
              },
            })
          );
        };

        ws.onerror = () => {
          if (!settled) {
            settled = true;
            setConnectionState('error');
            reject(new Error('Could not connect to signaling server.'));
          }
        };

        ws.onmessage = async (event) => {
          let msg;
          try {
            msg = JSON.parse(event.data);
          } catch {
            return;
          }

          if (msg.type === 'error') {
            setErrorMessage(msg.message);
            if (!settled) {
              settled = true;
              setConnectionState('idle');
              ws.close();
              reject(new Error(msg.message));
            }
            return;
          }

          if (msg.type === 'joined') {
            setRoomInfo({ roomId: msg.roomId, isLocked: Boolean(msg.isLocked) });
            if (!settled) {
              settled = true;
              resolve(msg);
            }

            if (msg.peers && msg.peers.length > 0) {
              const peer = msg.peers[0];
              setRemotePeer(peer);
              setConnectionState('connecting');

              const pc = createPeerConnection(peer.peerId);
              const channel = pc.createDataChannel('zeromeet-p2p', { ordered: true });
              setupDataChannel(channel);

              const offer = await pc.createOffer({
                offerToReceiveAudio: true,
                offerToReceiveVideo: true,
              });
              await pc.setLocalDescription(offer);
              ws.send(
                JSON.stringify({
                  type: 'offer',
                  targetPeerId: peer.peerId,
                  sdp: pc.localDescription,
                })
              );
            } else {
              setConnectionState('waiting');
            }
            return;
          }

          if (msg.type === 'peer-joined') {
            setRemotePeer(msg.peer);
            setConnectionState('connecting');
            createPeerConnection(msg.peer.peerId);
            return;
          }

          if (msg.type === 'offer') {
            const pc = pcRef.current || createPeerConnection(msg.fromPeerId);
            await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
            await flushPendingIce(pc);
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            ws.send(
              JSON.stringify({
                type: 'answer',
                targetPeerId: msg.fromPeerId,
                sdp: pc.localDescription,
              })
            );
            return;
          }

          if (msg.type === 'answer') {
            const pc = pcRef.current;
            if (!pc) return;
            await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
            await flushPendingIce(pc);
            return;
          }

          if (msg.type === 'ice-candidate') {
            const pc = pcRef.current;
            if (!pc) return;
            if (pc.remoteDescription) {
              try {
                await pc.addIceCandidate(new RTCIceCandidate(msg.candidate));
              } catch {}
            } else {
              pendingIceRef.current.push(msg.candidate);
            }
            return;
          }

          if (msg.type === 'peer-left') {
            setRemotePeer(null);
            cleanupPeerConnection();
            setConnectionState('waiting');
          }
        };

        ws.onclose = () => {
          if (!settled) {
            settled = true;
            reject(new Error('Signaling connection closed.'));
          }
        };
      }),
    [cleanupPeerConnection, createPeerConnection, flushPendingIce, profile, setupDataChannel]
  );

  // Sync avatarMode / cam / mic switches immediately over DataChannel
  useEffect(() => {
    if (!isDataChannelOpen) return;
    sendDataPayload({
      kind: 'avatar-state',
      avatarMode,
      audioLevel: Number(audioLevelRef.current.toFixed(2)),
      camEnabled: isCamOn,
      micEnabled: isMicOn,
    });
  }, [avatarMode, isCamOn, isMicOn, isDataChannelOpen, sendDataPayload]);

  // Periodically sync speaking level when DataChannel is open
  useEffect(() => {
    if (!isDataChannelOpen) return;
    const id = setInterval(() => {
      sendDataPayload({
        kind: 'avatar-state',
        avatarMode: avatarModeRef.current,
        audioLevel: Number(audioLevelRef.current.toFixed(2)),
        camEnabled: isCamOnRef.current,
        micEnabled: isMicOnRef.current,
      });
    }, 140);
    return () => clearInterval(id);
  }, [isDataChannelOpen, sendDataPayload]);

  const sendChatMessage = useCallback(
    (text) => {
      const cleaned = text.trim();
      if (!cleaned) return false;
      const msg = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'local',
        senderName: profile.displayName,
        text: cleaned,
        ts: Date.now(),
      };
      const sent = sendDataPayload({
        kind: 'chat',
        id: msg.id,
        senderName: msg.senderName,
        text: msg.text,
        ts: msg.ts,
      });
      if (sent) {
        setMessages((prev) => [...prev, msg]);
      }
      return sent;
    },
    [profile.displayName, sendDataPayload]
  );

  const sendTyping = useCallback(
    (isTyping) => {
      sendDataPayload({ kind: 'typing', isTyping });
    },
    [sendDataPayload]
  );

  const sendReaction = useCallback(
    (emoji) => {
      pushReaction(emoji, profile.displayName);
      sendDataPayload({ kind: 'reaction', emoji, senderName: profile.displayName });
    },
    [profile.displayName, pushReaction, sendDataPayload]
  );

  const clearChat = useCallback(() => {
    setMessages([]);
  }, []);

  const toggleScreenShare = useCallback(async () => {
    const pc = pcRef.current;
    if (!pc) return;

    if (isScreenSharing && screenTrackRef.current) {
      screenTrackRef.current.stop();
      screenTrackRef.current = null;
      const camTrack = localStreamRef.current?.getVideoTracks()?.[0] || null;
      const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
      if (sender && camTrack) {
        await sender.replaceTrack(camTrack);
      }
      setIsScreenSharing(false);
      return;
    }

    if (!navigator.mediaDevices?.getDisplayMedia) return;
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const screenTrack = displayStream.getVideoTracks()[0];
      if (!screenTrack) return;

      screenTrackRef.current = screenTrack;
      const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
      if (sender) {
        await sender.replaceTrack(screenTrack);
      } else {
        pc.addTrack(screenTrack, displayStream);
      }
      setIsScreenSharing(true);

      screenTrack.onended = async () => {
        screenTrackRef.current = null;
        const camTrack = localStreamRef.current?.getVideoTracks()?.[0] || null;
        const s = pcRef.current?.getSenders().find((item) => item.track?.kind === 'video');
        if (s && camTrack) {
          await s.replaceTrack(camTrack);
        }
        setIsScreenSharing(false);
      };
    } catch {
      // User cancelled screen picker
    }
  }, [isScreenSharing]);

  const leaveCall = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'leave' }));
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {}
      wsRef.current = null;
    }
    cleanupPeerConnection();
    setMessages([]);
    setReactions([]);
    setRemotePeer(null);
    setRoomInfo({ roomId: '', isLocked: false });
    setConnectionState('idle');
    setErrorMessage('');
  }, [cleanupPeerConnection]);

  useEffect(() => {
    return () => {
      leaveCall();
    };
  }, [leaveCall]);

  return {
    connectionState,
    errorMessage,
    roomInfo,
    remotePeer,
    remoteStream,
    remoteAvatarState,
    messages,
    isRemoteTyping,
    reactions,
    isDataChannelOpen,
    isScreenSharing,
    avatarMode,
    setAvatarMode,
    joinRoom,
    sendChatMessage,
    sendTyping,
    sendReaction,
    clearChat,
    toggleScreenShare,
    leaveCall,
  };
}

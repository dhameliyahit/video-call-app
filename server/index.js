import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { createEphemeralStore } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');
const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || '0.0.0.0';
const MAX_PEERS_PER_ROOM = 2; // Optimized 1-on-1 P2P WebRTC

const store = createEphemeralStore();
// Active WebSocket handles only; removed immediately on disconnect
const peerSockets = new Map();

function sanitizeRoomId(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '').slice(0, 48);
}

function sanitizeText(raw, maxLen = 32) {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, maxLen);
}

function sendJson(ws, payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastToRoom(roomId, payload, excludePeerId = null) {
  const peers = store.getPeersInRoom(roomId);
  for (const peer of peers) {
    if (peer.peer_id === excludePeerId) continue;
    const targetWs = peerSockets.get(peer.peer_id);
    sendJson(targetWs, payload);
  }
}

function removePeerAndNotify(peerId) {
  peerSockets.delete(peerId);
  const removed = store.removePeer(peerId);
  if (!removed) return;

  if (!removed.roomDeleted) {
    broadcastToRoom(removed.roomId, {
      type: 'peer-left',
      peerId,
      roomDeleted: false,
    });
  }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host}`);
  const corsOrigin = process.env.CORS_ORIGIN || '*';

  if (url.pathname.startsWith('/api/')) {
    res.setHeader('Access-Control-Allow-Origin', corsOrigin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }
  }

  if (url.pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        mode: 'ephemeral-sqlite-purge',
        ...store.getStats(),
      })
    );
    return;
  }

  if (url.pathname === '/api/room-check') {
    const roomId = sanitizeRoomId(url.searchParams.get('roomId') || '');
    const room = roomId ? store.getRoom(roomId) : null;
    const peers = room ? store.getPeersInRoom(roomId) : [];
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        exists: Boolean(room),
        locked: Boolean(room?.passcode_hash),
        full: peers.length >= MAX_PEERS_PER_ROOM,
      })
    );
    return;
  }

  // Serve built static bundle when running in production mode
  if (fs.existsSync(DIST_DIR)) {
    const reqPath = url.pathname === '/' ? '/index.html' : url.pathname;
    const candidate = path.normalize(path.join(DIST_DIR, reqPath));
    const filePath = candidate.startsWith(DIST_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()
      ? candidate
      : path.join(DIST_DIR, 'index.html');

    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  const peerId = crypto.randomUUID();
  ws.isAlive = true;
  ws.peerId = peerId;

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      sendJson(ws, { type: 'error', code: 'BAD_JSON', message: 'Invalid signaling message.' });
      return;
    }

    switch (msg.type) {
      case 'join': {
        const roomId = sanitizeRoomId(msg.roomId);
        if (roomId.length < 4) {
          sendJson(ws, {
            type: 'error',
            code: 'INVALID_ROOM',
            message: 'Room ID must be at least 4 characters.',
          });
          return;
        }

        // Remove from any prior room first to keep state clean
        removePeerAndNotify(peerId);

        const existingRoom = store.getRoom(roomId);
        const passcodeHash = sanitizeText(msg.passcodeHash || '', 128) || null;

        if (existingRoom?.passcode_hash && existingRoom.passcode_hash !== passcodeHash) {
          sendJson(ws, {
            type: 'error',
            code: 'INVALID_PASSCODE',
            message: 'This secret room requires a valid passcode.',
          });
          return;
        }

        const currentPeers = existingRoom ? store.getPeersInRoom(roomId) : [];
        if (currentPeers.length >= MAX_PEERS_PER_ROOM) {
          sendJson(ws, {
            type: 'error',
            code: 'ROOM_FULL',
            message: 'This room already has 2 participants.',
          });
          return;
        }

        const { room } = store.ensureRoom(roomId, passcodeHash);

        const displayName = sanitizeText(msg.profile?.displayName, 28) || 'Guest';
        const statusTag = sanitizeText(msg.profile?.statusTag, 40) || '';
        const avatarId = sanitizeText(msg.profile?.avatarId, 24) || 'm-nova';
        const avatarGender = msg.profile?.avatarGender === 'female' ? 'female' : 'male';

        peerSockets.set(peerId, ws);
        store.addPeer({
          peerId,
          roomId,
          displayName,
          statusTag,
          avatarId,
          avatarGender,
        });

        const peers = store
          .getPeersInRoom(roomId)
          .filter((p) => p.peer_id !== peerId)
          .map((p) => ({
            peerId: p.peer_id,
            displayName: p.display_name,
            statusTag: p.status_tag,
            avatarId: p.avatar_id,
            avatarGender: p.avatar_gender,
          }));

        sendJson(ws, {
          type: 'joined',
          peerId,
          roomId,
          isLocked: Boolean(room.passcode_hash),
          peers,
        });

        broadcastToRoom(
          roomId,
          {
            type: 'peer-joined',
            peer: {
              peerId,
              displayName,
              statusTag,
              avatarId,
              avatarGender,
            },
          },
          peerId
        );
        break;
      }

      case 'offer':
      case 'answer':
      case 'ice-candidate': {
        const targetWs = peerSockets.get(msg.targetPeerId);
        if (!targetWs) return;
        sendJson(targetWs, {
          type: msg.type,
          fromPeerId: peerId,
          sdp: msg.sdp,
          candidate: msg.candidate,
        });
        break;
      }

      case 'leave': {
        removePeerAndNotify(peerId);
        break;
      }

      default:
        break;
    }
  });

  ws.on('close', () => {
    removePeerAndNotify(peerId);
  });

  ws.on('error', () => {
    removePeerAndNotify(peerId);
  });
});

// Keep-alive sweep + expired SQLite room purge every 30s
const sweepInterval = setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) {
      removePeerAndNotify(ws.peerId);
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
  store.purgeExpired();
}, 30_000);

function shutdown() {
  clearInterval(sweepInterval);
  wss.close();
  store.close();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

server.listen(PORT, HOST, () => {
  console.log(`[ZeroMeet Signaling] RAM-optimized ephemeral server listening on http://${HOST}:${PORT}`);
});

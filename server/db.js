import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '.ephemeral.db');

const ROOM_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours max lifetime safety cap

/**
 * RAM-optimized ephemeral SQLite store for active room/peer coordination only.
 * Zero chat messages, zero media, and zero user accounts are ever stored.
 * Rooms and peer records are immediately deleted as soon as a video call ends.
 */
export function createEphemeralStore() {
  const db = new DatabaseSync(DB_PATH);

  // Minimize RAM footprint and automatically reclaim space on row deletion
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA temp_store = MEMORY;
    PRAGMA cache_size = -2000;
    PRAGMA auto_vacuum = FULL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS active_rooms (
      room_id TEXT PRIMARY KEY,
      passcode_hash TEXT,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS active_peers (
      peer_id TEXT PRIMARY KEY,
      room_id TEXT NOT NULL,
      display_name TEXT NOT NULL,
      status_tag TEXT NOT NULL DEFAULT '',
      avatar_id TEXT NOT NULL,
      avatar_gender TEXT NOT NULL,
      joined_at INTEGER NOT NULL,
      FOREIGN KEY (room_id) REFERENCES active_rooms(room_id) ON DELETE CASCADE
    );

    -- Clean any orphaned records from previous server shutdown
    DELETE FROM active_peers;
    DELETE FROM active_rooms;
  `);

  const stmtGetRoom = db.prepare(
    'SELECT room_id, passcode_hash, created_at, expires_at FROM active_rooms WHERE room_id = ?'
  );
  const stmtInsertRoom = db.prepare(
    'INSERT INTO active_rooms (room_id, passcode_hash, created_at, expires_at) VALUES (?, ?, ?, ?)'
  );
  const stmtTouchRoom = db.prepare(
    'UPDATE active_rooms SET expires_at = ? WHERE room_id = ?'
  );
  const stmtDeleteRoom = db.prepare(
    'DELETE FROM active_rooms WHERE room_id = ?'
  );
  const stmtInsertPeer = db.prepare(
    `INSERT INTO active_peers
      (peer_id, room_id, display_name, status_tag, avatar_id, avatar_gender, joined_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  const stmtGetPeer = db.prepare(
    'SELECT peer_id, room_id FROM active_peers WHERE peer_id = ?'
  );
  const stmtGetRoomPeers = db.prepare(
    `SELECT peer_id, display_name, status_tag, avatar_id, avatar_gender, joined_at
     FROM active_peers
     WHERE room_id = ?
     ORDER BY joined_at ASC`
  );
  const stmtDeletePeer = db.prepare(
    'DELETE FROM active_peers WHERE peer_id = ?'
  );
  const stmtCountRoomPeers = db.prepare(
    'SELECT COUNT(*) AS cnt FROM active_peers WHERE room_id = ?'
  );
  const stmtPurgeExpired = db.prepare(
    'DELETE FROM active_rooms WHERE expires_at < ?'
  );
  const stmtStats = db.prepare(
    `SELECT
      (SELECT COUNT(*) FROM active_rooms) AS rooms,
      (SELECT COUNT(*) FROM active_peers) AS peers`
  );

  return {
    getRoom(roomId) {
      return stmtGetRoom.get(roomId) || null;
    },

    ensureRoom(roomId, passcodeHash = null) {
      const now = Date.now();
      const existing = stmtGetRoom.get(roomId);
      if (existing) {
        stmtTouchRoom.run(now + ROOM_TTL_MS, roomId);
        return { room: existing, created: false };
      }
      stmtInsertRoom.run(roomId, passcodeHash || null, now, now + ROOM_TTL_MS);
      return { room: stmtGetRoom.get(roomId), created: true };
    },

    getPeersInRoom(roomId) {
      return stmtGetRoomPeers.all(roomId);
    },

    addPeer({ peerId, roomId, displayName, statusTag, avatarId, avatarGender }) {
      stmtInsertPeer.run(
        peerId,
        roomId,
        displayName,
        statusTag || '',
        avatarId,
        avatarGender,
        Date.now()
      );
    },

    removePeer(peerId) {
      const existing = stmtGetPeer.get(peerId);
      if (!existing) return null;

      stmtDeletePeer.run(peerId);
      const { cnt } = stmtCountRoomPeers.get(existing.room_id);
      let roomDeleted = false;

      // Delete the room immediately once all participants leave
      if (cnt === 0) {
        stmtDeleteRoom.run(existing.room_id);
        roomDeleted = true;
      }

      return {
        roomId: existing.room_id,
        remainingCount: cnt,
        roomDeleted,
      };
    },

    purgeExpired() {
      const info = stmtPurgeExpired.run(Date.now());
      return info.changes;
    },

    getStats() {
      const row = stmtStats.get();
      return {
        activeRooms: row?.rooms ?? 0,
        activePeers: row?.peers ?? 0,
      };
    },

    close() {
      db.exec('DELETE FROM active_peers; DELETE FROM active_rooms;');
      db.close();
    },
  };
}

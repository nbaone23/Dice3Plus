import Peer, { DataConnection } from 'peerjs';
import {
  generateRoomCode,
  OnlineWireMessage,
  roomCodeToPeerId,
} from './onlineProtocol';

export type OnlineRole = 'HOST' | 'GUEST';

export type ConnectionStatus =
  | 'IDLE'
  | 'CREATING_ROOM'
  | 'WAITING_FOR_GUEST'
  | 'JOINING_ROOM'
  | 'CONNECTED'
  | 'DISCONNECTED'
  | 'ERROR';

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

export interface PeerSessionCallbacks {
  onStatusChange: (
    status: ConnectionStatus,
    info?: { roomCode?: string; errorMessage?: string }
  ) => void;
  onMessage: (msg: OnlineWireMessage) => void;
}

export class PeerRoomSession {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private callbacks: PeerSessionCallbacks;
  public role: OnlineRole | null = null;
  public roomCode: string = '';
  private joinTimeoutId: number | null = null;

  constructor(callbacks: PeerSessionCallbacks) {
    this.callbacks = callbacks;
  }

  public startHost(retryCount = 0): void {
    this.destroy();
    this.role = 'HOST';
    this.roomCode = generateRoomCode();
    this.callbacks.onStatusChange('CREATING_ROOM', { roomCode: this.roomCode });

    const peer = new Peer(roomCodeToPeerId(this.roomCode), {
      config: { iceServers: ICE_SERVERS },
    });
    this.peer = peer;

    peer.on('open', () => {
      if (this.peer !== peer) return;
      this.callbacks.onStatusChange('WAITING_FOR_GUEST', {
        roomCode: this.roomCode,
      });
    });

    peer.on('connection', (incomingConn) => {
      if (this.peer !== peer) return;
      // Reject extra connections if already playing with 1 guest
      if (this.conn && this.conn.open) {
        incomingConn.close();
        return;
      }
      this.bindConnection(incomingConn);
    });

    peer.on('error', (err: Error & { type?: string }) => {
      if (this.peer !== peer) return;
      if (err.type === 'unavailable-id' && retryCount < 4) {
        this.startHost(retryCount + 1);
        return;
      }
      this.callbacks.onStatusChange('ERROR', {
        roomCode: this.roomCode,
        errorMessage: '建立房間連線失敗，請檢查網絡後再試一次。',
      });
    });
  }

  public joinRoom(rawCode: string, guestName: string): void {
    const cleanCode = rawCode.trim();
    if (!cleanCode) return;

    this.destroy();
    this.role = 'GUEST';
    this.roomCode = cleanCode;
    this.callbacks.onStatusChange('JOINING_ROOM', { roomCode: cleanCode });

    const peer = new Peer({
      config: { iceServers: ICE_SERVERS },
    });
    this.peer = peer;

    this.joinTimeoutId = window.setTimeout(() => {
      if (this.peer === peer && (!this.conn || !this.conn.open)) {
        this.callbacks.onStatusChange('ERROR', {
          roomCode: cleanCode,
          errorMessage:
            '連線逾時或搵唔到呢個房號，請確認房主已開房並保持頁面開啟。',
        });
      }
    }, 12000);

    peer.on('open', () => {
      if (this.peer !== peer) return;
      const conn = peer.connect(roomCodeToPeerId(cleanCode), {
        reliable: true,
      });
      this.bindConnection(conn, () => {
        this.send({ type: 'GUEST_HELLO', guestName });
      });
    });

    peer.on('error', (err: Error & { type?: string }) => {
      if (this.peer !== peer) return;
      this.clearJoinTimer();
      const msg =
        err.type === 'peer-unavailable'
          ? `搵唔到房號「${cleanCode}」，請確認房號無誤且房主仍在房間等候中。`
          : '無法連接到好友房間，請檢查網絡後重試。';
      this.callbacks.onStatusChange('ERROR', {
        roomCode: cleanCode,
        errorMessage: msg,
      });
    });
  }

  private bindConnection(conn: DataConnection, onOpenExtra?: () => void): void {
    this.conn = conn;

    conn.on('open', () => {
      if (this.conn !== conn) return;
      this.clearJoinTimer();
      this.callbacks.onStatusChange('CONNECTED', { roomCode: this.roomCode });
      onOpenExtra?.();
    });

    conn.on('data', (raw) => {
      if (this.conn !== conn) return;
      if (raw && typeof raw === 'object' && 'type' in raw) {
        this.callbacks.onMessage(raw as OnlineWireMessage);
      }
    });

    conn.on('close', () => {
      if (this.conn !== conn) return;
      this.clearJoinTimer();
      this.callbacks.onStatusChange('DISCONNECTED', {
        roomCode: this.roomCode,
        errorMessage: '對手已離開房間或連線中斷。',
      });
    });

    conn.on('error', () => {
      if (this.conn !== conn) return;
      this.clearJoinTimer();
      this.callbacks.onStatusChange('DISCONNECTED', {
        roomCode: this.roomCode,
        errorMessage: '連線發生異常中斷。',
      });
    });
  }

  public send(msg: OnlineWireMessage): void {
    if (this.conn && this.conn.open) {
      this.conn.send(msg);
    }
  }

  private clearJoinTimer(): void {
    if (this.joinTimeoutId !== null) {
      window.clearTimeout(this.joinTimeoutId);
      this.joinTimeoutId = null;
    }
  }

  public destroy(): void {
    this.clearJoinTimer();
    if (this.conn) {
      try {
        this.conn.close();
      } catch {
        // Ignore
      }
      this.conn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // Ignore
      }
      this.peer = null;
    }
    this.role = null;
  }
}

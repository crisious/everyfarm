// Serverless Multi-User Networking for GitHub Pages:
// 1) WebRTC PeerJS (Host/Join across the internet with zero backend server)
// 2) BroadcastChannel (Instant local multi-tab multiplayer even offline)

class LeafMultiplayer {
  constructor(localId, onMessage, onStatus) {
    this.localId = localId;
    this.onMessage = onMessage;
    this.onStatus = onStatus;
    this.role = 'solo';
    this.roomCode = null;
    this.peer = null;
    this.hostConn = null;
    this.clientConns = new Map();
    this.peerToPlayerId = new Map();

    // Instant local multi-tab sync via BroadcastChannel
    this.bc = typeof BroadcastChannel !== 'undefined'
      ? new BroadcastChannel('leaf-island-online-v1')
      : null;
    if (this.bc) {
      this.bc.onmessage = (ev) => {
        const msg = ev.data;
        if (msg && msg.senderId !== this.localId) {
          this.onMessage(msg);
        }
      };
    }
  }

  generateCode() {
    const num = Math.floor(1000 + Math.random() * 9000);
    return `LEAF-${num}`;
  }

  peerIdForCode(code) {
    return `leafisland-ac-${code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '')}`;
  }

  hostIsland() {
    if (typeof Peer === 'undefined') {
      this.onStatus('PeerJS 라이브러리를 불러오지 못해 로컬 멀티탭 모드로 동작 중입니다.');
      return null;
    }
    this.disconnect();
    const code = this.generateCode();
    const peerId = this.peerIdForCode(code);
    this.roomCode = code;
    this.role = 'host';
    this.onStatus(`섬 개방 준비 중... (${code})`);

    this.peer = new Peer(peerId);
    this.peer.on('open', () => {
      this.onStatus(`내 섬 개방 완료! 초대 코드: ${code}`);
    });
    this.peer.on('connection', (conn) => {
      this.setupHostClient(conn);
    });
    this.peer.on('error', (err) => {
      this.onStatus(`연결 안내: ${err.type || err.message} (로컬 멀티탭은 계속 동작합니다)`);
    });
    return code;
  }

  setupHostClient(conn) {
    conn.on('open', () => {
      this.clientConns.set(conn.peer, conn);
      this.onMessage({ type: 'peer_connected', peerId: conn.peer });
    });
    conn.on('data', (data) => {
      if (!data) return;
      if (data.id && data.id !== this.localId) {
        this.peerToPlayerId.set(conn.peer, data.id);
      }
      this.onMessage(data);
      // Relay to all other connected friends on this island
      for (const [pid, other] of this.clientConns.entries()) {
        if (pid !== conn.peer && other.open) {
          other.send(data);
        }
      }
    });
    conn.on('close', () => {
      this.clientConns.delete(conn.peer);
      const playerId = this.peerToPlayerId.get(conn.peer) || conn.peer;
      this.peerToPlayerId.delete(conn.peer);
      this.onMessage({ type: 'leave', id: playerId });
      this.broadcast({ type: 'leave', id: playerId });
    });
  }

  joinIsland(code) {
    if (typeof Peer === 'undefined') {
      this.onStatus('오프라인 상태입니다. 인터넷에 연결되면 코드로 원격 친구 섬에 접속할 수 있어요!');
      return;
    }
    this.disconnect();
    const clean = code.trim().toUpperCase();
    const targetPeerId = this.peerIdForCode(clean);
    this.roomCode = clean;
    this.role = 'client';
    this.onStatus(`${clean} 섬으로 비행 중...`);

    this.peer = new Peer();
    this.peer.on('open', () => {
      const conn = this.peer.connect(targetPeerId, { reliable: true });
      this.hostConn = conn;
      conn.on('open', () => {
        this.onStatus(`${clean} 섬에 도착했어요! 친구들과 함께 놀아보세요!`);
        this.onMessage({ type: 'connected_to_host' });
      });
      conn.on('data', (data) => {
        if (data && data.senderId !== this.localId) {
          this.onMessage(data);
        }
      });
      conn.on('close', () => {
        this.onStatus('호스트와의 연결이 종료되어 솔로 모드로 돌아왔습니다.');
        this.role = 'solo';
        this.onMessage({ type: 'disconnected' });
      });
    });
    this.peer.on('error', (err) => {
      this.onStatus(`섬 연결 실패 (${err.type || err.message}) - 코드를 다시 확인해 주세요.`);
    });
  }

  broadcast(payload) {
    const msg = { ...payload, senderId: this.localId };
    if (this.bc) {
      this.bc.postMessage(msg);
    }
    if (this.role === 'host') {
      for (const conn of this.clientConns.values()) {
        if (conn.open) conn.send(msg);
      }
    } else if (this.role === 'client' && this.hostConn && this.hostConn.open) {
      this.hostConn.send(msg);
    }
  }

  disconnect() {
    if (this.hostConn) {
      try { this.hostConn.close(); } catch (_) {}
      this.hostConn = null;
    }
    for (const conn of this.clientConns.values()) {
      try { conn.close(); } catch (_) {}
    }
    this.clientConns.clear();
    if (this.peer) {
      try { this.peer.destroy(); } catch (_) {}
      this.peer = null;
    }
    this.role = 'solo';
    this.roomCode = null;
  }
}

window.LeafMultiplayer = LeafMultiplayer;

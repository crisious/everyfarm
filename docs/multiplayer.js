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
    this.connOwner = new Map();
    // 방장이 나갔는지 알아보기 (PLAN_FRIENDS.md 4): 방장의 번호 · 마지막으로 받은 시각 · 방장이 새 빌드인가 · 자리 비움
    this.hostPlayerId = null;
    this.hostSeenAt = 0;
    this.hostBeats = false;
    this.hostAway = false;
    this.away = false;
    this.nameOf = null;        // 게임이 넣어 주는 함수: 지금의 닉네임
    this.beatTimer = null;
    this.ended = false;

    // Instant local multi-tab sync via BroadcastChannel
    this.bc = typeof BroadcastChannel !== 'undefined'
      ? new BroadcastChannel('leaf-island-online-v1')
      : null;
    if (this.bc) {
      this.bc.onmessage = (ev) => {
        const msg = ev.data;
        if (msg && typeof msg === 'object' && msg.senderId !== this.localId) {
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
    this.ended = false;
    this.startBeat();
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
      // 인사(위에서 게임이 보낸 첫 소식) 바로 뒤에 살아 있다는 신호를 한 번 보낸다: 새 손님이 곧바로 방장을 지켜볼 수 있다.
      if (this.role === 'host') this.broadcast(this.beatMsg());
    });
    conn.on('data', (data) => {
      if (!data || typeof data !== 'object') return;
      // 이 연결의 사람은 처음 밝힌 보낸 사람으로 정한다. 카드와 도장은 그 사람의 이름표로 온 것만 받아 넘긴다
      // (남의 이름으로 보내지 못하게. 그 밖의 소식은 예전과 똑같이 넘긴다).
      if (!this.connOwner.has(conn.peer) && typeof data.senderId === 'string' && data.senderId !== this.localId) this.connOwner.set(conn.peer, data.senderId);
      // 방장(나)의 이름표를 단 소식은 손님에게서 올 수 없다: 받지도 넘기지도 않는다 (방장인 척 "나갔다"고 해서 다른 손님의 방을 끝내지 못하게).
      if (data.senderId === this.localId || data.id === this.localId) return;
      if ((data.type === 'card' || data.type === 'praise') && (data.id !== this.connOwner.get(conn.peer) || data.senderId !== data.id)) return;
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
      this.connOwner.delete(conn.peer);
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
    this.ended = false;
    this.onStatus(`${clean} 섬으로 비행 중...`);

    const peer = new Peer();
    this.peer = peer;
    peer.on('open', () => {
      if (this.peer !== peer) return;
      const conn = peer.connect(targetPeerId, { reliable: true });
      this.hostConn = conn;
      conn.on('open', () => {
        if (this.hostConn !== conn) return;
        this.hostSeenAt = Date.now();
        this.startBeat();
        this.onStatus(`${clean} 섬에 도착했어요! 친구들과 함께 놀아보세요!`);
        this.onMessage({ type: 'connected_to_host' });
      });
      conn.on('data', (data) => {
        if (this.hostConn !== conn) return;
        this.hostSeenAt = Date.now();
        if (!data || typeof data !== 'object') return;
        // 방장은 연결이 열리는 자리에서 인사를 보내므로, 이 연결로 온 첫 소식의 보낸 사람이 방장이다.
        if (this.hostPlayerId === null && typeof data.senderId === 'string' && data.senderId !== this.localId) this.hostPlayerId = data.senderId;
        if (data.senderId === this.hostPlayerId && data.type === 'heartbeat' && data.hb) {
          this.hostBeats = true;
          this.hostAway = data.away === true;
        } else if (data.senderId === this.hostPlayerId && data.type !== 'leave') this.hostAway = false;
        if (data.senderId !== this.localId) this.onMessage(data);
        // 방장이 스스로 나갔다고 알린 것: 기다리지 않고 방을 끝낸다.
        if (data.type === 'leave' && data.id === this.hostPlayerId && data.senderId === this.hostPlayerId) this.endRoom('host_left');
      });
      conn.on('close', () => { if (this.hostConn === conn) this.endRoom('host_closed'); });
    });
    peer.on('error', (err) => {
      if (this.peer !== peer) return;
      // 들어가지 못했으면 혼자 모드로 돌아가 다시 해 볼 수 있게 한다 (이미 들어온 방은 연결이 정한다).
      const inRoom = !!(this.hostConn && this.hostConn.open);
      this.onStatus(`섬 연결 실패 (${err.type || err.message}) - 코드를 다시 확인해 주세요.`);
      if (!inRoom) this.disconnect();
    });
  }

  /** 방에 있는 동안 2초마다 살아 있다는 신호를 보내고(그리기와 무관하게), 손님이면 방장이 조용한지 본다. */
  startBeat() {
    this.stopBeat();
    this.beatTimer = setInterval(() => this.beat(Date.now()), LeafMultiplayer.BEAT_MS);
  }

  stopBeat() {
    if (this.beatTimer) { clearInterval(this.beatTimer); this.beatTimer = null; }
  }

  beatMsg() {
    const msg = { type: 'heartbeat', id: this.localId, hb: 1, away: this.away };
    const name = typeof this.nameOf === 'function' ? this.nameOf() : null;
    if (typeof name === 'string' && name) msg.name = name;
    return msg;
  }

  beat(now) {
    if (this.role === 'solo') return;
    this.broadcast(this.beatMsg());
    if (this.role === 'client' && this.hostConn && this.hostConn.open
      && LeafMultiplayer.hostQuiet(now, this.hostSeenAt, this.hostBeats, this.hostAway)) this.endRoom('host_quiet');
  }

  /** 화면이 가려졌거나(자리 비움) 돌아왔다: 곧바로 한 번 알린다. */
  setAway(away) {
    away = !!away;
    if (this.away === away) return;
    this.away = away;
    if (this.role !== 'solo') this.broadcast(this.beatMsg());
  }

  /** 방이 끝났다 (방장이 나감 · 닫음 · 끊김): 연결을 정리하고 게임에 한 번만 알린다. */
  endRoom(why) {
    if (this.role !== 'client' || this.ended) return;
    this.ended = true;
    this.disconnect();
    this.onMessage({ type: 'disconnected', why });
  }

  /** 내가 나간다: 방의 모두에게 알리고 조금 뒤 연결을 닫는다. 돌려주는 값은 나가기 전의 역할. */
  leave() {
    const was = this.role;
    if (was === 'solo') return was;
    this.ended = true;
    this.broadcast({ type: 'leave', id: this.localId });
    this.stopBeat();
    const peer = this.peer, hostConn = this.hostConn, conns = Array.from(this.clientConns.values());
    this.peer = null; this.hostConn = null; this.clientConns = new Map(); this.peerToPlayerId = new Map(); this.connOwner = new Map();
    this.role = 'solo'; this.roomCode = null;
    this.hostPlayerId = null; this.hostBeats = false; this.hostAway = false;
    setTimeout(() => {
      try { if (hostConn) hostConn.close(); } catch (_) {}
      for (const c of conns) { try { c.close(); } catch (_) {} }
      try { if (peer) peer.destroy(); } catch (_) {}
    }, LeafMultiplayer.LEAVE_FLUSH_MS);
    return was;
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
    this.stopBeat();
    this.hostPlayerId = null; this.hostBeats = false; this.hostAway = false; this.hostSeenAt = 0;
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

// 살아 있다는 신호의 간격 · 조용함 한도 · 자리 비움 한도 · 나갈 때 소식이 나갈 틈 (PLAN_FRIENDS.md 4.4)
LeafMultiplayer.BEAT_MS = 2000;
LeafMultiplayer.QUIET_MS = 10000;
LeafMultiplayer.AWAY_MS = 60000;
LeafMultiplayer.LEAVE_FLUSH_MS = 300;
/**
 * 방장이 끊긴 것으로 볼 만큼 조용한가. `beats` = 방장이 살아 있다는 신호를 보낸 적이 있는가(새 빌드의 방장).
 * 예전 빌드의 방장은 집 안에 있으면 조용하므로 지켜보지 않는다. 자리를 비운다고 알린 방장은 더 오래 기다린다.
 */
LeafMultiplayer.hostQuiet = function (now, seenAt, beats, away) {
  if (!beats || !(seenAt > 0)) return false;
  return now - seenAt > (away ? LeafMultiplayer.AWAY_MS : LeafMultiplayer.QUIET_MS);
};

if (typeof window !== 'undefined') window.LeafMultiplayer = LeafMultiplayer;
if (typeof module !== 'undefined' && module.exports) module.exports = LeafMultiplayer;

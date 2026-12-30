/* Live connection between devices: a small MQTT client, encryption, and rooms. */
const enc = new TextEncoder(), dec = new TextDecoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const randomCode = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => LETTERS[x % LETTERS.length]).join('');
const publicId = async token => 'p' + hex(await sha('pub|' + token)).slice(0, 10);

class Relay {
  constructor(url, topicBase, onData, onStatus) {
    Object.assign(this, { url, topicBase, onData, onStatus, ready: false, wait: 1000, dead: false });
    this.open();
  }
  open() {
    clearTimeout(this.retry);
    if (this.dead) return;
    let ws;
    try { ws = new WebSocket(this.url, 'mqtt'); } catch { return this.again(); }
    this.ws = ws; ws.binaryType = 'arraybuffer';
    this.buf = new Uint8Array(0);
    this.guard = setTimeout(() => this.drop(ws), 10000);
    ws.onopen = () => {
      const id = enc.encode('dt' + randomCode(14));
      ws.send(this.packet(0x10, [0, 4, 77, 81, 84, 84, 4, 2, 0, 40, 0, id.length, ...id]));
    };
    ws.onmessage = e => { if (this.ws === ws) this.feed(new Uint8Array(e.data)); };
    ws.onclose = ws.onerror = () => this.drop(ws);
  }
  drop(ws) {
    if (this.ws !== ws) return;
    this.ws = null; clearTimeout(this.guard); clearInterval(this.beat);
    try { ws.close(); } catch {}
    if (this.ready) { this.ready = false; this.onStatus(); }
    this.again();
  }
  again() {
    if (this.dead) return;
    clearTimeout(this.retry);
    this.retry = setTimeout(() => this.open(), this.wait);
    this.wait = Math.min(this.wait * 1.8, 15000);
  }
  packet(type, body) {
    const len = []; let n = body.length;
    do { let b = n % 128; n = n >> 7; len.push(n ? b | 128 : b); } while (n);
    const out = new Uint8Array(1 + len.length + body.length);
    out[0] = type; out.set(len, 1); out.set(body, 1 + len.length);
    return out;
  }
  feed(chunk) {
    this.heard = Date.now();
    const all = new Uint8Array(this.buf.length + chunk.length);
    all.set(this.buf); all.set(chunk, this.buf.length); this.buf = all;
    for (;;) {
      const b = this.buf; let len = 0, shift = 0, i = 1, done = false;
      while (i < b.length && i < 6) { len += (b[i] & 127) << shift; shift += 7; if (!(b[i++] & 128)) { done = true; break; } }
      if (!done || b.length < i + len) return;
      const body = b.slice(i, i + len), type = b[0] >> 4, qos = (b[0] >> 1) & 3;
      this.buf = b.slice(i + len);
      if (type === 2) {
        if (body[1] !== 0) return this.drop(this.ws);
        clearTimeout(this.guard); this.wait = 1000;
        const t = enc.encode(this.topicBase + '/+');
        this.ws.send(this.packet(0x82, [0, 1, t.length >> 8, t.length & 255, ...t, 0]));
        const ws = this.ws;
        this.beat = setInterval(() => {
          if (Date.now() - this.heard > 50000) return this.drop(ws);
          this.ping();
        }, 20000);
      } else if (type === 9) { this.ready = true; this.onStatus(); }
      else if (type === 3) {
        const tl = (body[0] << 8) | body[1];
        const topic = dec.decode(body.subarray(2, 2 + tl));
        this.onData(topic.slice(this.topicBase.length + 1), body.slice(2 + tl + (qos ? 2 : 0)));
      }
    }
  }
  ping() { if (this.ws && this.ws.readyState === 1) this.ws.send(new Uint8Array([0xC0, 0])); }
  send(chan, data) {
    if (!this.ready || this.ws.readyState !== 1) return;
    const t = enc.encode(this.topicBase + '/' + chan), body = new Uint8Array(2 + t.length + data.length);
    body[0] = t.length >> 8; body[1] = t.length & 255; body.set(t, 2); body.set(data, 2 + t.length);
    this.ws.send(this.packet(0x30, body));
  }
  // Phones freeze sockets while locked. Check the line as soon as the page is visible again.
  wake() {
    if (this.dead) return;
    this.wait = 1000;
    if (!this.ws) return this.open();
    if (!this.ready) return;
    const ws = this.ws, t = Date.now(); this.ping();
    setTimeout(() => { if (this.heard < t) this.drop(ws); }, 4000);
  }
  close() { this.dead = true; clearTimeout(this.retry); clearInterval(this.beat); const w = this.ws; this.ws = null; try { w && w.close(); } catch {} }
}

/* Channels: h = players to host, a = admin to host, s = host to everyone, x = host to admin.
   a and x use the admin key, so players cannot read the admin's pick. */
class Room {
  static async open(code, secret, onMessage, onStatus = () => {}) {
    const r = new Room();
    r.seen = new Set(); r.onMessage = onMessage;
    const base = 'dtsam1/' + hex(await sha('topic|' + code)).slice(0, 24);
    r.roomKey = await r.key('room|' + code);
    r.adminKey = secret ? await r.key('admin|' + code + '|' + secret) : null;
    const got = (chan, data) => r.receive(chan, data);
    r.relays = CONFIG.relays.map(u => new Relay(u, base, got, () => onStatus(r.online())));
    if (typeof BroadcastChannel !== 'undefined') {
      r.local = new BroadcastChannel(base);
      r.local.onmessage = e => r.receive(e.data[0], e.data[1]);
    }
    if (typeof document !== 'undefined') {
      r.wake = () => { if (!document.hidden) r.relays.forEach(x => x.wake()); };
      document.addEventListener('visibilitychange', r.wake);
      addEventListener('online', r.wake);
    }
    return r;
  }
  async key(s) { return crypto.subtle.importKey('raw', await sha(s), 'AES-GCM', false, ['encrypt', 'decrypt']); }
  async setSecret(code, secret) { this.adminKey = await this.key('admin|' + code + '|' + secret); }
  online() { return this.relays.filter(r => r.ready).length; }
  keyFor(chan) { return chan === 'a' || chan === 'x' ? this.adminKey : this.roomKey; }
  async send(chan, obj) {
    const key = this.keyFor(chan); if (!key) return;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj))));
    const data = new Uint8Array(12 + body.length); data.set(iv); data.set(body, 12);
    if (this.local) this.local.postMessage([chan, data]);
    this.relays.forEach(r => r.send(chan, data));
    this.seen.add(hex(iv));
  }
  async receive(chan, data) {
    const id = hex(data.subarray(0, 12));
    if (this.seen.has(id)) return;
    this.seen.add(id);
    if (this.seen.size > 800) this.seen.delete(this.seen.values().next().value);
    const key = this.keyFor(chan); if (!key) return;
    let obj;
    try { obj = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.subarray(0, 12) }, key, data.subarray(12)))); } catch { return; }
    if (obj && typeof obj === 'object') this.onMessage(chan, obj);
  }
  close() {
    this.relays.forEach(r => r.close()); if (this.local) this.local.close();
    if (this.wake) { document.removeEventListener('visibilitychange', this.wake); removeEventListener('online', this.wake); }
  }
}

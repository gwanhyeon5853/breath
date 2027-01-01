/* BREATH film — a small MP4 writer: one H.264 video track and one AAC audio track, the index (moov) before the data (so it starts playing
 * at once when it is streamed), samples interleaved in half-second chunks. It takes what WebCodecs' VideoEncoder and AudioEncoder give:
 *
 *   MP4.mux({
 *     video: { width, height, timescale, avcC, colr: { primaries, transfer, matrix, full }, samples: [{ data, dur, key }] },
 *     audio: { sampleRate, channels, asc, delay, length, bitrate, samples: [{ data, dur }] },   // delay: encoder priming in samples (an edit list skips it), length: samples of sound
 *   }) → Uint8Array
 */
(function () {
  'use strict';
  const ascii = (s) => Array.from(s, (c) => c.charCodeAt(0) & 255);

  /* a growable byte writer */
  class W {
    constructor() { this.a = new Uint8Array(1 << 16); this.n = 0; }
    need(k) { if (this.n + k <= this.a.length) return; let m = this.a.length * 2; while (m < this.n + k) m *= 2; const b = new Uint8Array(m); b.set(this.a.subarray(0, this.n)); this.a = b; }
    u8(v) { this.need(1); this.a[this.n++] = v & 255; return this; }
    u16(v) { this.need(2); this.a[this.n++] = (v >>> 8) & 255; this.a[this.n++] = v & 255; return this; }
    u24(v) { this.need(3); this.a[this.n++] = (v >>> 16) & 255; this.a[this.n++] = (v >>> 8) & 255; this.a[this.n++] = v & 255; return this; }
    u32(v) { this.need(4); v = v >>> 0; this.a[this.n++] = v >>> 24; this.a[this.n++] = (v >>> 16) & 255; this.a[this.n++] = (v >>> 8) & 255; this.a[this.n++] = v & 255; return this; }
    i32(v) { return this.u32(v | 0); }
    bytes(b) { b = b instanceof Uint8Array ? b : new Uint8Array(b); this.need(b.length); this.a.set(b, this.n); this.n += b.length; return this; }
    str(s) { return this.bytes(ascii(s)); }
    zeros(k) { this.need(k); this.a.fill(0, this.n, this.n + k); this.n += k; return this; }
    out() { return this.a.slice(0, this.n); }
  }
  /* box(type, fill) — fill(w) writes the payload */
  const box = (type, fill) => { const w = new W(); w.u32(0).str(type); fill(w); const b = w.out(); const n = b.length; b[0] = n >>> 24; b[1] = (n >>> 16) & 255; b[2] = (n >>> 8) & 255; b[3] = n & 255; return b; };
  const full = (type, version, flags, fill) => box(type, (w) => { w.u8(version).u24(flags); fill(w); });
  const MATRIX = [0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000];

  function mvhd(dur, next) {
    return full('mvhd', 0, 0, (w) => { w.u32(0).u32(0).u32(1000).u32(dur).u32(0x00010000).u16(0x0100).zeros(10); MATRIX.forEach((m) => w.u32(m)); w.zeros(24).u32(next); });
  }
  function tkhd(id, dur, vid, width, height) {
    return full('tkhd', 0, 3, (w) => {
      w.u32(0).u32(0).u32(id).u32(0).u32(dur).zeros(8).u16(0).u16(vid ? 0 : 1).u16(vid ? 0 : 0x0100).u16(0);
      MATRIX.forEach((m) => w.u32(m)); w.u32(vid ? width * 65536 : 0).u32(vid ? height * 65536 : 0);
    });
  }
  const mdhd = (ts, dur) => full('mdhd', 0, 0, (w) => w.u32(0).u32(0).u32(ts).u32(dur).u16(0x55C4).u16(0));    // language 'und'
  const hdlr = (type, name) => full('hdlr', 0, 0, (w) => w.u32(0).str(type).zeros(12).str(name).u8(0));
  const dinf = () => box('dinf', (w) => w.bytes(full('dref', 0, 0, (d) => d.u32(1).bytes(full('url ', 0, 1, () => {})))));

  /* the sample tables: sizes, durations, key frames, and where each chunk is in the file */
  function stbl(entry, t) {
    const parts = [full('stsd', 0, 0, (w) => w.u32(1).bytes(entry))];
    /* stts: runs of equal durations */
    const runs = []; t.samples.forEach((s) => { const last = runs[runs.length - 1]; if (last && last[1] === s.dur) last[0]++; else runs.push([1, s.dur]); });
    parts.push(full('stts', 0, 0, (w) => { w.u32(runs.length); runs.forEach(([n, d]) => w.u32(n).u32(d)); }));
    if (t.video) { const keys = []; t.samples.forEach((s, i) => { if (s.key) keys.push(i + 1); }); parts.push(full('stss', 0, 0, (w) => { w.u32(keys.length); keys.forEach((k) => w.u32(k)); })); }
    /* stsc: runs of chunks with the same number of samples */
    const sc = []; t.chunks.forEach((c, i) => { const last = sc[sc.length - 1]; if (!last || last[1] !== c.count) sc.push([i + 1, c.count]); });
    parts.push(full('stsc', 0, 0, (w) => { w.u32(sc.length); sc.forEach(([first, n]) => w.u32(first).u32(n).u32(1)); }));
    parts.push(full('stsz', 0, 0, (w) => { w.u32(0).u32(t.samples.length); t.samples.forEach((s) => w.u32(s.data.byteLength)); }));
    parts.push(full('stco', 0, 0, (w) => { w.u32(t.chunks.length); t.chunks.forEach((c) => w.u32(c.offset)); }));
    return box('stbl', (w) => parts.forEach((p) => w.bytes(p)));
  }

  function avc1(v) {
    return box('avc1', (w) => {
      w.zeros(6).u16(1).u16(0).u16(0).zeros(12).u16(v.width).u16(v.height).u32(0x00480000).u32(0x00480000).u32(0).u16(1);
      const name = ascii('BREATH film H.264').slice(0, 31); w.u8(name.length).bytes(name).zeros(31 - name.length);
      w.u16(0x0018).u16(0xFFFF);
      w.bytes(box('avcC', (b) => b.bytes(v.avcC)));
      if (v.colr) w.bytes(box('colr', (b) => b.str('nclx').u16(v.colr.primaries).u16(v.colr.transfer).u16(v.colr.matrix).u8(v.colr.full ? 0x80 : 0)));
      w.bytes(box('pasp', (b) => b.u32(1).u32(1)));
    });
  }
  /* an MPEG-4 descriptor: tag, size (one byte is enough here), body */
  const desc = (tag, body) => { if (body.length > 127) { const n = body.length; return [tag, 0x80 | ((n >>> 21) & 127), 0x80 | ((n >>> 14) & 127), 0x80 | ((n >>> 7) & 127), n & 127, ...body]; } return [tag, body.length, ...body]; };
  function mp4a(a) {
    const maxRate = a.maxBitrate || a.bitrate || 192000, avg = a.bitrate || 192000;
    const dcd = [0x40, 0x15, 0, 0x18, 0, (maxRate >>> 24) & 255, (maxRate >>> 16) & 255, (maxRate >>> 8) & 255, maxRate & 255, (avg >>> 24) & 255, (avg >>> 16) & 255, (avg >>> 8) & 255, avg & 255, ...desc(0x05, Array.from(a.asc))];
    const es = desc(0x03, [0, 2, 0, ...desc(0x04, dcd), ...desc(0x06, [0x02])]);
    return box('mp4a', (w) => {
      w.zeros(6).u16(1).zeros(8).u16(a.channels).u16(16).u16(0).u16(0).u32(a.sampleRate * 65536);
      w.bytes(full('esds', 0, 0, (b) => b.bytes(es)));
    });
  }

  function mux(o) {
    const V = o.video, A = o.audio;
    const tracks = [];
    if (V) tracks.push({ id: 1, video: true, ts: V.timescale, samples: V.samples, chunks: [] });
    if (A) tracks.push({ id: tracks.length + 1, video: false, ts: A.sampleRate, samples: A.samples, chunks: [] });
    /* decode times, then the interleaving: every half second of video, then the same half second of audio */
    tracks.forEach((t) => { let d = 0; t.samples.forEach((s) => { s.dts = d; d += s.dur; }); t.dur = d; });
    const order = [];
    const step = 0.5;
    const end = Math.max(...tracks.map((t) => t.dur / t.ts));
    const idx = tracks.map(() => 0);
    for (let w = step; w < end + step; w += step) {
      tracks.forEach((t, k) => {
        const first = idx[k]; while (idx[k] < t.samples.length && t.samples[idx[k]].dts / t.ts < w) idx[k]++;
        if (idx[k] > first) order.push({ t, first, count: idx[k] - first });
      });
    }
    const ftyp = box('ftyp', (w) => w.str('isom').u32(512).str('isom').str('iso2').str('avc1').str('mp41'));
    const movieDur = (t) => Math.round((t.dur / t.ts) * 1000);
    /* the audio that is heard: without the encoder's priming at the start and its padding at the end */
    const audible = (t) => { const d = t.dur - (A.delay || 0); return A.length ? Math.min(d, A.length) : d; };
    const build = () => {
      const traks = tracks.map((t) => {
        const edts = !t.video && A.delay ? box('edts', (w) => w.bytes(full('elst', 0, 0, (e) => e.u32(1).u32(Math.round((audible(t) / t.ts) * 1000)).i32(A.delay).u16(1).u16(0)))) : null;
        const entry = t.video ? avc1(V) : mp4a(A);
        const minf = box('minf', (w) => { w.bytes(t.video ? full('vmhd', 0, 1, (m) => m.u16(0).zeros(6)) : full('smhd', 0, 0, (m) => m.u16(0).u16(0))); w.bytes(dinf()); w.bytes(stbl(entry, t)); });
        const mdia = box('mdia', (w) => { w.bytes(mdhd(t.ts, t.dur)); w.bytes(hdlr(t.video ? 'vide' : 'soun', t.video ? 'VideoHandler' : 'SoundHandler')); w.bytes(minf); });
        const tdur = t.video ? movieDur(t) : Math.round((audible(t) / t.ts) * 1000);
        return box('trak', (w) => { w.bytes(tkhd(t.id, tdur, t.video, V ? V.width : 0, V ? V.height : 0)); if (edts) w.bytes(edts); w.bytes(mdia); });
      });
      const longest = Math.max(...tracks.map((t) => (t.video ? movieDur(t) : Math.round((audible(t) / t.ts) * 1000))));
      return box('moov', (w) => { w.bytes(mvhd(longest, tracks.length + 1)); traks.forEach((b) => w.bytes(b)); });
    };
    /* the chunk offsets do not change the size of the index: write it once to measure, then again with the real offsets */
    tracks.forEach((t) => { t.chunks = []; });
    order.forEach((c) => c.t.chunks.push({ count: c.count, offset: 0 }));
    let moov = build();
    let total = 0; order.forEach((c) => { for (let i = 0; i < c.count; i++) total += c.t.samples[c.first + i].data.byteLength; });
    const mdatStart = ftyp.length + moov.length + 8;
    tracks.forEach((t) => { t.chunks = []; });
    let off = mdatStart;
    order.forEach((c) => { c.t.chunks.push({ count: c.count, offset: off }); for (let i = 0; i < c.count; i++) off += c.t.samples[c.first + i].data.byteLength; });
    moov = build();
    if (ftyp.length + moov.length + 8 !== mdatStart) throw new Error('index size changed');
    if (8 + total > 0xFFFFFFFF) throw new Error('too big for a 32-bit mdat');
    const outLen = mdatStart + total, out = new Uint8Array(outLen);
    out.set(ftyp, 0); out.set(moov, ftyp.length);
    const mh = mdatStart - 8, sz = 8 + total;
    out[mh] = sz >>> 24; out[mh + 1] = (sz >>> 16) & 255; out[mh + 2] = (sz >>> 8) & 255; out[mh + 3] = sz & 255; out.set(ascii('mdat'), mh + 4);
    let p = mdatStart;
    order.forEach((c) => { for (let i = 0; i < c.count; i++) { const d = c.t.samples[c.first + i].data; out.set(d instanceof Uint8Array ? d : new Uint8Array(d), p); p += d.byteLength; } });
    return out;
  }

  window.MP4 = { mux };
})();

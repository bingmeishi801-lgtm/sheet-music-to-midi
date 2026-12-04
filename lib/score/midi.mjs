// Standard MIDI File type 1, with fixed right/left track and channel order.
const ppq = 480;
export const bpm = 90;
const u32 = n => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
function vlq(value) {
  let n = Math.max(0, Math.min(0xfffffff, value));
  const out = [n & 127];
  while ((n >>>= 7)) out.unshift((n & 127) | 128);
  return out;
}
const ascii = name => [...new TextEncoder().encode(name)];
const chunk = (name, bytes) => [...ascii(name), ...u32(bytes.length), ...bytes];
export function encodeMidi(notes, endBeat) {
  if (!notes.length) throw new Error('empty_score');
  const tracks = ['right', 'left'].map((hand, channel) => {
    const name = ascii(channel ? 'Left hand' : 'Right hand');
    const bytes = [0, 0xff, 3, name.length, ...name];
    if (!channel) bytes.push(0, 0xff, 0x51, 3, ...u32(Math.round(60e6 / bpm)).slice(1));
    bytes.push(0, 0xc0 | channel, 0);
    const events = notes.filter(n => n.hand === hand).flatMap(n => {
      const start = Math.round(n.start * ppq);
      return [{ at: start, pitch: n.pitch, on: true }, { at: Math.max(start + 1, Math.round((n.start + n.duration) * ppq)), pitch: n.pitch, on: false }];
    }).sort((a, b) => a.at - b.at || Number(a.on) - Number(b.on));
    let previous = 0;
    for (const e of events) {
      bytes.push(...vlq(e.at - previous), (e.on ? 0x90 : 0x80) | channel, e.pitch, e.on ? 72 : 0);
      previous = e.at;
    }
    bytes.push(...vlq(Math.round(endBeat * ppq) - previous), 0xff, 0x2f, 0);
    return chunk('MTrk', bytes);
  });
  return Uint8Array.from([...chunk('MThd', [0, 1, 0, 2, ppq >> 8, ppq & 255]), ...tracks[0], ...tracks[1]]);
}

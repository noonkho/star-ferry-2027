import { describe, expect, it } from 'vitest';
import { check, seal, secrets, unseal } from '../src/net.js';
import { packet, publishPacket, readPackets } from '../src/mqtt.js';
const m = (x) => ({ id: 'a', who: 'joanne', at: 1.79e12, k: 'heart', ...x });
describe('secret messages', () => {
  it('only the same key can read', async () => {
    const a = await secrets('k'.repeat(24)), b = await secrets('q'.repeat(24)), d = await seal(a.aes, { hi: '新年快樂' });
    expect(await unseal(a.aes, d)).toEqual({ hi: '新年快樂' }); expect(await unseal(b.aes, d)).toBe(null); expect(a.topic).not.toBe(b.topic); expect(a.topic).not.toContain('kkk');
    d[20] ^= 1; expect(await unseal(a.aes, d)).toBe(null);
  });
  it('refuses unknown forms', () => {
    expect(check(m(), 'noon')).toBeTruthy(); expect(check(m({ k: 'fire', x: 0.5, y: 0.2, seed: 7 }), 'noon')).toBeTruthy();
    for (const x of [null, 5, m({ who: 'noon' }), m({ who: 'x' }), m({ k: 'run' }), m({ at: 'now' }), m({ id: 1 }), m({ k: 'fire', x: 2, y: 0, seed: 1 }), m({ k: 'fire', x: NaN, y: 0, seed: 1 })]) expect(check(x, 'noon')).toBe(null);
  });
});
it('reads mqtt packets cut at any place', () => {
  const p = [publishPacket('t/1', new Uint8Array(200).fill(7)), packet(0xd0, []), publishPacket('t/1', new Uint8Array([1]))], all = new Uint8Array(p.flatMap((x) => [...x]));
  for (let cut = 0; cut <= all.length; cut += 3) { const got = [], put = (t, b) => got.push([t, b.length]), left = readPackets(all.slice(0, cut), put); expect(readPackets(new Uint8Array([...left, ...all.slice(cut)]), put).length).toBe(0); expect(got).toEqual([[0x30, 205], [0xd0, 0], [0x30, 6]]); }
});

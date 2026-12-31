// Numbered pictures, so that a person can say "D05 is wrong". node tools/review.mjs [codes, for example D05,B02]   Result: review/
import { mkdirSync, writeFileSync } from 'node:fs'; import { launchChromium, openLab } from './browser.mjs'; import { geo } from '../src/world/map.js';
const eye = (lat, lon, y, lat2, lon2, y2, f) => { const a = geo(lat, lon), b = geo(lat2, lon2); return { free: { p: [a[0], y, a[1]], l: [b[0], y2, b[1]], f } }; };
const D = (code, name, t) => ({ code, name, t }), V = (code, name, t, view, me = 'noon', yaw = 0) => ({ code, name, t, view, me, yaw });
const B = (code, name, ...e) => ({ code, name, t: code === 'B10' ? 200 : -30, wide: true, ...eye(...e) });
export const LIST = [
  D('A01', '碼頭等開船', -70), D('A02', '離開尖沙咀', -48), D('A03', '船上面望中環', -37), D('A04', '兩個人', -22), D('A05', '望灣仔', -13), D('A06', '倒數', -4.95), D('A07', 'Welcome 2027', 3),
  D('D01', '無人機升空', 12.6), D('D02', '許總、呂總 2026 初相識', 17), D('D03', '同一個 2026 飛上去', 20), D('D04', '2026 踏入', 23), D('D05', '時光門', 27), D('D06', '爆開', 30.6), D('D07', '2027', 35), D('D08', '同一個 2027 飛落去', 38.4), D('D09', 'Noon 與 Joanne 攜手 2027', 43), D('D10', '2027 新年快樂', 51), D('D11', '每一年都同你一齊過', 59), D('D12', '有你真好', 67), D('D13', '快D病好', 75), D('D14', '天星小輪', 83), D('D15', '你哋兩個', 92), D('D16', '心', 100), D('D17', '心縮細', 103), D('D18', '我愛你 Joanne', 108), D('D19', '飛走', 113.2),
  D('F01', '第一個煙花', 117), D('F02', '洋紫荊', 122.7), D('F03', '蝴蝶', 128.3), D('F04', '心', 133.6), D('F05', '笑臉', 146.6), D('F06', '終章', 162), D('F07', '最後嘅心', 172.4),
  D('E01', '埋岸 1', 177), D('E02', '埋岸 2', 184), D('E03', '泊好', 192), D('E04', '到咗中環', 198),
  V('V01', '第三身 倒數', -5, 'third'), V('V02', '第三身 無人機', 42, 'third'), V('V03', '第三身 煙花', 134, 'third'), V('V04', '第三身 泊好', 196, 'third'), V('V05', 'Noon 對眼 倒數', -5, 'first'), V('V06', 'Noon 望 Joanne', -20, 'first', 'noon', 1.35), V('V07', 'Joanne 對眼 無人機', 106, 'first', 'joanne'), V('V08', 'Joanne 望 Noon', 60, 'first', 'joanne', -1.35), V('V09', 'Joanne 對眼 煙花', 134, 'first', 'joanne'), V('V10', 'Noon 對眼 泊好', 196, 'first'),
  ...[['W01', '電腦 倒數', -5], ['W02', '電腦 攜手 2026', 17], ['W03', '電腦 2027', 35], ['W04', '電腦 你哋兩個', 74], ['W05', '電腦 快D病好', 91], ['W06', '電腦 我愛你', 106], ['W07', '電腦 煙花', 134], ['W08', '電腦 泊好', 190]].map(([code, name, t]) => ({ code, name, t, wide: true })),
  B('B01', '全景 (好似你張相)', 22.2921, 114.1702, 9, 22.2850, 114.1590, 110, 40), B('B02', '上環 信德中心 中遠', 22.2925, 114.1560, 30, 22.2872, 114.1520, 85, 34), B('B03', '中環 IFC 中環中心', 22.2925, 114.1625, 20, 22.2850, 114.1572, 170, 44), B('B04', '摩天輪 怡和大廈', 22.2895, 114.1625, 20, 22.2850, 114.1612, 60, 40), B('B05', '滙豐 中銀 長江', 22.2895, 114.1650, 30, 22.2795, 114.1605, 160, 36), B('B06', '金鐘 政府總部', 22.2895, 114.1670, 30, 22.2795, 114.1650, 90, 36), B('B07', '灣仔 會展 中環廣場', 22.2905, 114.1725, 30, 22.2805, 114.1735, 130, 42), B('B08', '尖沙咀 鐘樓 文化中心', 22.2895, 114.1700, 25, 22.2945, 114.1705, 50, 40), B('B09', '西九龍 ICC', 22.2935, 114.1620, 25, 22.3030, 114.1605, 210, 46), B('B10', '中環七號碼頭', 22.2885, 114.1637, 16, 22.28705, 114.1614, 14, 26),
];
if (process.argv[1].endsWith('review.mjs')) {
  const only = process.argv[2]?.split(','), list = LIST.filter((s) => !only || only.some((o) => s.code.startsWith(o))); mkdirSync('review', { recursive: true });
  const b = await launchChromium(); const run = async (items, w, h, k) => {
    if (!items.length) return; const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: k }); p.on('pageerror', (e) => console.log('PAGEERROR', e.message)); await openLab(p);
    for (const s of items) {
      const d = await p.evaluate(async (s) => {
        await document.fonts.load('40px "Ferry Pixel"'); const r = world.rig; r.free = s.free || null; r.view = s.view || 'film'; r.me = s.me || 'noon'; r.yaw = r.pitch = 0; window.shot(s.t); r.yaw = s.yaw || 0; r.drag = !!s.yaw; world.render(s.t, 5, 0.016); world.render(s.t, 5, 0.016);
        const c = document.getElementById('c'), o = document.createElement('canvas'), q = c.width < c.height ? c.width / 390 : c.width / 1000, H = Math.round(34 * q); o.width = c.width; o.height = c.height + H; const g = o.getContext('2d'); g.fillStyle = '#f6ecd2'; g.fillRect(0, 0, o.width, H); g.drawImage(c, 0, H);
        if (s.t >= 0 && s.t < 7 && !s.view) { g.textAlign = 'center'; g.fillStyle = '#fff6d8'; g.shadowColor = '#ff9a3c'; g.shadowBlur = 20 * q; g.font = `${62 * q}px "Ferry Pixel"`; g.fillText('Welcome', c.width / 2, H + 200 * q); g.fillStyle = '#ffe2ec'; g.shadowColor = '#ff2f6e'; g.font = `${96 * q}px "Ferry Pixel"`; g.fillText('2027!', c.width / 2, H + 290 * q); g.shadowBlur = 0; g.textAlign = 'left'; }
        g.fillStyle = '#c8323c'; g.font = `bold ${22 * q}px system-ui`; g.fillText(s.code, 10 * q, 25 * q); g.fillStyle = '#2a2018'; g.font = `${17 * q}px system-ui`; g.fillText(s.name, 62 * q, 24 * q); return o.toDataURL('image/jpeg', 0.9);
      }, s); writeFileSync(`review/${s.code}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
    } await p.close();
  };
  await Promise.all([run(list.filter((s) => !s.wide), 390, 844, 2), run(list.filter((s) => s.wide), 1200, 640, 1)]); await b.close(); console.log(list.length, 'pictures in review/');
}

import { defineConfig } from 'vite';
import { MQTT, NOSTR } from './src/net.js';

// Security rule for the published page: only our own files, and only these message servers.
const hosts = [...MQTT, ...NOSTR].map((u) => new URL(u).origin).join(' ');
const CSP = `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self' ${hosts}; base-uri 'none'; form-action 'none'`;
export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900, modulePreload: { polyfill: false } },
  plugins: [{ name: 'csp', apply: 'build', transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }] }],
});

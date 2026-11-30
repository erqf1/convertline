// Farben der Oberfläche (hell/dunkel) und die Akzentfarbe als CSS-Variablen.
import { parseHex, luminance } from './color.js';
import { hueOf, smokeUrl } from './smoke.js';

const LIGHT = {
  bg: '#f3f4f7', panel: '#ffffff', panel2: '#f2f3f6', line: '#e2e5eb', text: '#1b1f27', muted: '#6b7280', hover: 'rgba(0,0,0,0.05)',
  canvasBg: '#e3e6ec', danger: '#dc2626', shadow: '0 12px 32px -12px rgba(20,24,40,0.28), 0 2px 6px rgba(20,24,40,0.08)',
};
const DARK = {
  bg: '#14161b', panel: '#1b1e25', panel2: '#232731', line: '#2d323d', text: '#e8eaf0', muted: '#9aa1b2', hover: 'rgba(255,255,255,0.06)',
  canvasBg: '#101216', danger: '#f87171', shadow: '0 16px 40px -12px rgba(0,0,0,0.65), 0 2px 8px rgba(0,0,0,0.35)',
};
// Stil Acryl: Flächen durchscheinend über dem Rauch, Aufklappendes fast deckend (--popup)
const ACRYL_DARK = {
  bg: '#1f2023', panel: 'rgba(255,255,255,0.055)', panel2: 'rgba(255,255,255,0.08)', line: 'rgba(255,255,255,0.11)',
  text: '#f0f1f4', muted: '#adb0b9', hover: 'rgba(255,255,255,0.08)', canvasBg: 'rgba(0,0,0,0.26)', popup: 'rgba(40,41,46,0.94)',
};
const ACRYL_LIGHT = {
  bg: '#eaeaed', panel: 'rgba(255,255,255,0.46)', panel2: 'rgba(255,255,255,0.62)', line: 'rgba(0,0,0,0.10)',
  text: '#17181c', muted: '#5b5c66', hover: 'rgba(0,0,0,0.05)', canvasBg: 'rgba(255,255,255,0.34)', popup: 'rgba(248,248,250,0.95)',
};
// Windows 11 (Fluent): Mica unten, Inhalt auf eigener Ebene, Grau-Werte wie in den Windows-Apps
const FLUENT_DARK = {
  bg: '#202020', panel: 'transparent', panel2: 'rgba(255,255,255,0.0605)', line: 'rgba(255,255,255,0.0837)', text: '#ffffff', muted: 'rgba(255,255,255,0.7)',
  hover: 'rgba(255,255,255,0.0605)', canvasBg: 'rgba(255,255,255,0.035)', popup: '#2c2c2c', danger: '#ff99a4', shadow: '0 8px 16px rgba(0,0,0,0.26)',
  barBg: 'rgba(32,32,32,0.86)', sideBg: 'transparent', headBg: 'transparent', card: 'rgba(255,255,255,0.0512)', strong: 'rgba(255,255,255,0.5442)',
};
const FLUENT_LIGHT = {
  bg: '#f3f3f3', panel: 'transparent', panel2: 'rgba(255,255,255,0.7)', line: 'rgba(0,0,0,0.0803)', text: 'rgba(0,0,0,0.8956)', muted: 'rgba(0,0,0,0.6063)',
  hover: 'rgba(0,0,0,0.0373)', canvasBg: 'rgba(255,255,255,0.5)', popup: '#f9f9f9', danger: '#c42b1c', shadow: '0 8px 16px rgba(0,0,0,0.14)',
  barBg: 'rgba(249,249,249,0.86)', sideBg: 'transparent', headBg: 'transparent', card: 'rgba(255,255,255,0.7)', strong: 'rgba(0,0,0,0.4458)',
};
// GNOME (libadwaita): Seitenleiste grau, Inhalt in der Ansichtsfarbe, Karten für Listen
const ADW_DARK = {
  bg: '#1e1e1e', panel: '#2e2e32', panel2: 'rgba(255,255,255,0.08)', line: 'rgba(255,255,255,0.09)', text: '#ffffff', muted: 'rgba(255,255,255,0.68)',
  hover: 'rgba(255,255,255,0.07)', canvasBg: '#1e1e1e', popup: '#383838', danger: '#ff7b63', shadow: '0 2px 8px rgba(0,0,0,0.36), 0 0 0 1px rgba(0,0,0,0.5)',
  barBg: '#2e2e32', sideBg: '#2e2e32', headBg: '#2e2e32', card: 'rgba(255,255,255,0.08)', strong: 'rgba(255,255,255,0.5)',
};
const ADW_LIGHT = {
  bg: '#fafafb', panel: '#ebebed', panel2: 'rgba(0,0,6,0.05)', line: 'rgba(0,0,6,0.1)', text: 'rgba(0,0,6,0.8)', muted: 'rgba(0,0,6,0.55)',
  hover: 'rgba(0,0,6,0.05)', canvasBg: '#ffffff', popup: '#ffffff', danger: '#c01c28', shadow: '0 2px 8px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,6,0.1)',
  barBg: '#ffffff', sideBg: '#ebebed', headBg: '#ffffff', card: '#ffffff', strong: 'rgba(0,0,6,0.4)',
};

/** Aussehen auflösen: Automatisch = Windows 11 unter Windows, GNOME unter Linux, sonst Klassisch */
export function skinOf(look, platform) {
  if (['fluent', 'adwaita', 'standard', 'acryl'].includes(look)) return look;
  return platform === 'win32' ? 'fluent' : platform === 'linux' ? 'adwaita' : 'standard';
}
const hex = (c) => `#${[c.r, c.g, c.b].map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`;
const mix = (c, to, k) => ({ r: c.r + (to - c.r) * k, g: c.g + (to - c.g) * k, b: c.b + (to - c.b) * k });
// Akzent lesbar machen: im Hellen abdunkeln, im Dunkeln aufhellen (wie Windows mit Akzent hell/dunkel)
function readableAccent(a, dark) {
  let c = a;
  for (let i = 0; i < 12; i++) {
    const l = luminance(c);
    if (dark ? l >= 0.62 : l <= 0.42) break;
    c = mix(c, dark ? 255 : 0, 0.1);
  }
  return c;
}

export const ACCENTS = ['#0ea5e9', '#8b5cf6', '#ec4899', '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#6366f1', '#64748b'];

export function applyTheme(accent, dark, look = 'standard') {
  const acryl = look === 'acryl';
  const native = look === 'fluent' || look === 'adwaita';
  const skin = look === 'fluent' ? (dark ? FLUENT_DARK : FLUENT_LIGHT) : look === 'adwaita' ? (dark ? ADW_DARK : ADW_LIGHT) : {};
  const v = { ...(dark ? DARK : LIGHT), ...(acryl ? (dark ? ACRYL_DARK : ACRYL_LIGHT) : {}), ...skin };
  v.popup = v.popup || v.panel;
  v.barBg = v.barBg || v.panel;
  v.sideBg = v.sideBg || v.panel;
  v.headBg = v.headBg || v.panel;
  v.card = v.card || v.panel;
  v.strong = v.strong || v.muted;
  let a = parseHex(accent) || parseHex('#0ea5e9');
  if (native) a = readableAccent(a, dark);
  v.accent = native ? hex(a) : accent;
  v.accentText = luminance(a) > 0.62 ? '#111827' : '#ffffff';
  v.accentSoft = `rgba(${a.r},${a.g},${a.b},${dark ? 0.22 : 0.14})`;
  const root = document.documentElement;
  root.dataset.theme = dark ? 'dark' : 'light';
  root.dataset.look = acryl ? 'acryl' : native ? look : 'standard';
  root.style.setProperty('--smoke', acryl ? `url("${smokeUrl(hueOf(accent), dark)}")` : 'none');
  const names = { bg: '--bg', panel: '--panel', panel2: '--panel2', line: '--line', text: '--text', muted: '--muted', hover: '--hover', canvasBg: '--canvas-bg', popup: '--popup', danger: '--danger', shadow: '--shadow', accent: '--accent', accentText: '--accent-text', accentSoft: '--accent-soft', barBg: '--bar-bg', sideBg: '--side-bg', headBg: '--head-bg', card: '--card', strong: '--strong' };
  for (const [k, css] of Object.entries(names)) root.style.setProperty(css, v[k]);
  root.style.colorScheme = dark ? 'dark' : 'light';
  return v;
}

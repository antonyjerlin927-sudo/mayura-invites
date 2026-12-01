/* ============================================================
   Mayura Invites · invitation.js
   Theme buttons → template gallery → invitation editor
   (SVG-based editor with drag / rotate / resize, undo-redo,
   PNG + PDF export — fully self-contained, no dependencies)
   ============================================================ */
(function () {
'use strict';

/* ============================ helpers ============================ */
const $  = (id) => document.getElementById(id);
const fx = (n) => Math.round(n * 100) / 100;
const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const SVGNS = 'http://www.w3.org/2000/svg';
const XLINKNS = 'http://www.w3.org/1999/xlink';
let __uid = 0;
const uid = () => 'u' + (++__uid);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const GOLD  = '#d4af37';
const LEAF  = '#5e8c61';
const INKD  = '#3a3145';

/* ============================ fonts ============================ */
const FONTS = [
  { n: 'Elegant Serif',   s: 'Didot, "Bodoni MT", "Playfair Display", Georgia, serif' },
  { n: 'Classic Serif',   s: 'Georgia, "Times New Roman", serif' },
  { n: 'Formal Serif',    s: '"Times New Roman", Times, serif' },
  { n: 'Romantic Script', s: '"Brush Script MT", "Segoe Script", "Apple Chancery", cursive' },
  { n: 'Modern Sans',     s: '"Trebuchet MS", "Segoe UI", Verdana, sans-serif' },
  { n: 'Clean Sans',      s: 'Arial, Helvetica, sans-serif' },
  { n: 'Typewriter',      s: '"Courier New", Courier, monospace' },
  { n: 'Handwritten',     s: '"Comic Sans MS", "Segoe Print", cursive' },
  { n: 'Bold Display',    s: 'Impact, "Arial Black", sans-serif' }
];
const F_ELEGANT = FONTS[0].s, F_CLASSIC = FONTS[1].s, F_SCRIPT = FONTS[3].s,
      F_SANS = FONTS[4].s, F_CLEAN = FONTS[5].s;

/* ============================ themes ============================ */
/* pal: bg, bgAlt, primary, accent, text, textSoft, leaf, fontName, fontBody, dark */
const THEMES = {
  'royal-gold': {
    name: 'Royal Gold', glyph: '✦',
    desc: 'Deep maroon silk with heraldic gold — for grand celebrations.',
    glow: 'rgba(212,175,55,.28)', edge: '#d4af37',
    pal: { bg: '#2a1015', bgAlt: '#3a1a20', primary: '#d4af37', accent: '#f0d98c',
           text: '#f7ecd7', textSoft: '#d8b98c', leaf: '#7d9b5e',
           fontName: F_SCRIPT, fontBody: F_CLASSIC, dark: true,
           presets: ['#2a1015', '#3a1a20', '#1c0a10', '#4b2418', '#101c33', '#000000'] }
  },
  'floral-romance': {
    name: 'Floral Romance', glyph: '❀',
    desc: 'Blush roses and soft petals for love stories.',
    glow: 'rgba(224,138,164,.26)', edge: '#e79ab2',
    pal: { bg: '#fff1f4', bgAlt: '#ffe3ea', primary: '#c2527c', accent: '#e79ab2',
           text: '#5c3a44', textSoft: '#8a6470', leaf: '#7ba05b',
           fontName: F_SCRIPT, fontBody: F_ELEGANT, dark: false,
           presets: ['#fff1f4', '#ffe3ea', '#fdf6ec', '#fde7ef', '#f9dfe5', '#ffffff'] }
  },
  'minimal-elegance': {
    name: 'Minimal Elegance', glyph: '♡',
    desc: 'Quiet luxury — clean lines, muted tones, nothing extra.',
    glow: 'rgba(176,164,128,.24)', edge: '#c9b98a',
    pal: { bg: '#fbfaf8', bgAlt: '#f1efe9', primary: '#8c7853', accent: '#c9b98a',
           text: '#2e2b26', textSoft: '#6f6a60', leaf: '#9aa98d',
           fontName: F_ELEGANT, fontBody: F_CLEAN, dark: false,
           presets: ['#fbfaf8', '#f1efe9', '#ffffff', '#e8e5de', '#efe9df', '#f7f3ea'] }
  },
  'traditional': {
    name: 'Traditional', glyph: '✧',
    desc: 'Festive reds and golds with mandala heritage motifs.',
    glow: 'rgba(221,138,47,.26)', edge: '#dd8a2f',
    pal: { bg: '#fff6e0', bgAlt: '#ffeccd', primary: '#a72633', accent: '#dd8a2f',
           text: '#4a2418', textSoft: '#7d5a3c', leaf: '#6f9b5e',
           fontName: F_SCRIPT, fontBody: F_CLASSIC, dark: false,
           presets: ['#fff6e0', '#ffeccd', '#fdebd2', '#fff9ec', '#fce8cf', '#fffdf6'] }
  },
  'royal': {
    name: 'Royal', glyph: '♛',
    desc: 'Sapphire blue and antique gold — regal and timeless.',
    glow: 'rgba(201,162,39,.24)', edge: '#c9a227',
    pal: { bg: '#101c33', bgAlt: '#182746', primary: '#c9a227', accent: '#e7cf7f',
           text: '#eef2fb', textSoft: '#b9c4dc', leaf: '#5e7d9b',
           fontName: F_ELEGANT, fontBody: F_CLASSIC, dark: true,
           presets: ['#101c33', '#182746', '#0a1322', '#1f2f55', '#0c0c10', '#2a1015'] }
  },
  'floral': {
    name: 'Floral', glyph: '✾',
    desc: 'A fresh garden of greens and pink blossoms.',
    glow: 'rgba(217,130,165,.24)', edge: '#d982a5',
    pal: { bg: '#f6faf3', bgAlt: '#eaf4e6', primary: '#3e6b4f', accent: '#d982a5',
           text: '#2f3d33', textSoft: '#5f7565', leaf: '#5e8c61',
           fontName: F_SCRIPT, fontBody: F_SANS, dark: false,
           presets: ['#f6faf3', '#eaf4e6', '#ffffff', '#f2f8ee', '#e7f0e2', '#fdf3f6'] }
  },
  'classic': {
    name: 'Classic', glyph: '⚜',
    desc: 'Ivory, burgundy and muted gold — the enduring choice.',
    glow: 'rgba(185,138,62,.24)', edge: '#b98a3e',
    pal: { bg: '#faf5ea', bgAlt: '#f3ead8', primary: '#6d1a2d', accent: '#b98a3e',
           text: '#33221c', textSoft: '#6e5a50', leaf: '#8a8a5e',
           fontName: F_ELEGANT, fontBody: F_CLASSIC, dark: false,
           presets: ['#faf5ea', '#f3ead8', '#ffffff', '#f7efe0', '#efe6d4', '#f5eee2'] }
  },
  'modern': {
    name: 'Modern', glyph: '◈',
    desc: 'Crisp geometry, charcoal and a shot of teal.',
    glow: 'rgba(20,184,166,.24)', edge: '#14b8a6',
    pal: { bg: '#f4f5f7', bgAlt: '#e8ebee', primary: '#0f766e', accent: '#f59e0b',
           text: '#1f2937', textSoft: '#64748b', leaf: '#6b9b8f',
           fontName: F_SANS, fontBody: F_CLEAN, dark: false,
           presets: ['#f4f5f7', '#e8ebee', '#ffffff', '#eef4f3', '#e5f0ef', '#f7f7f9'] }
  },
  'pastel': {
    name: 'Pastel', glyph: '🌷',
    desc: 'Whisper-soft lavender, peach and mint dreams.',
    glow: 'rgba(183,156,216,.26)', edge: '#b79cd8',
    pal: { bg: '#f4effa', bgAlt: '#ece4f5', primary: '#8f6fc1', accent: '#f2b8a0',
           text: '#4a3f5c', textSoft: '#83779a', leaf: '#9fbf9a',
           fontName: F_SCRIPT, fontBody: F_CLEAN, dark: false,
           presets: ['#f4effa', '#ece4f5', '#ffffff', '#fdeee6', '#eaf4ee', '#f6f0fb'] }
  },
  'luxury': {
    name: 'Luxury', glyph: '♆',
    desc: 'Onyx black with gleaming champagne gold.',
    glow: 'rgba(217,196,106,.26)', edge: '#d9c46a',
    pal: { bg: '#0c0c10', bgAlt: '#16151c', primary: '#d9c46a', accent: '#2e6e5a',
           text: '#f3eeda', textSoft: '#b9b190', leaf: '#4a7a5e',
           fontName: F_ELEGANT, fontBody: F_CLEAN, dark: true,
           presets: ['#0c0c10', '#16151c', '#000000', '#1a1710', '#101c33', '#1c0a10'] }
  }
};

const STYLE_KEYS = ['royal-gold', 'floral-romance', 'minimal-elegance', 'traditional'];
const GENERAL_KEYS = ['royal', 'floral', 'classic', 'modern', 'pastel', 'luxury'];

/* ============================ svg drawing helpers ============================ */
function leafEl(cx, cy, len, wid, rot, color, op) {
  return '<g transform="rotate(' + rot + ' ' + cx + ' ' + cy + ')">' +
    '<line x1="' + fx(cx) + '" y1="' + fx(cy - len / 2) + '" x2="' + fx(cx) + '" y2="' + fx(cy + len / 2) +
    '" stroke="' + color + '" stroke-width="1.5"/>' +
    '<ellipse cx="' + fx(cx) + '" cy="' + fx(cy) + '" rx="' + fx(wid) + '" ry="' + fx(len / 2) +
    '" fill="' + color + '" opacity="' + (op == null ? 0.85 : op) + '"/></g>';
}

function petalFlower(cx, cy, r, color, op) {
  let s = '<g' + (op != null ? ' opacity="' + op + '"' : '') + '>';
  for (let i = 0; i < 5; i++) {
    const a = (i * 72) * Math.PI / 180;
    s += '<circle cx="' + fx(cx + Math.cos(a) * r * 0.52) + '" cy="' + fx(cy + Math.sin(a) * r * 0.52) +
         '" r="' + fx(r * 0.42) + '" fill="' + color + '" opacity="0.72"/>';
  }
  for (let i = 0; i < 5; i++) {
    const a = (i * 72 + 36) * Math.PI / 180;
    s += '<circle cx="' + fx(cx + Math.cos(a) * r * 0.28) + '" cy="' + fx(cy + Math.sin(a) * r * 0.28) +
         '" r="' + fx(r * 0.3) + '" fill="' + color + '" opacity="0.95"/>';
  }
  s += '<circle cx="' + fx(cx) + '" cy="' + fx(cy) + '" r="' + fx(r * 0.28) + '" fill="#ffffff" opacity="0.5"/>';
  s += '<circle cx="' + fx(cx) + '" cy="' + fx(cy) + '" r="' + fx(r * 0.13) + '" fill="' + color + '"/>';
  return s + '</g>';
}

function daisy(cx, cy, r, color) {
  let s = '<g>';
  for (let i = 0; i < 8; i++) {
    s += '<ellipse cx="' + cx + '" cy="' + fx(cy - r * 0.6) + '" rx="' + fx(r * 0.2) + '" ry="' + fx(r * 0.52) +
         '" fill="' + color + '" transform="rotate(' + (i * 45) + ' ' + cx + ' ' + cy + ')"/>';
  }
  s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + fx(r * 0.3) + '" fill="#e9b93d"/></g>';
  return s;
}

function flowerCluster(cx, cy, s, rose, accent, leafC) {
  leafC = leafC || LEAF;
  return '<g>' +
    leafEl(cx - s * 0.95, cy + s * 0.5, s * 0.95, s * 0.3, -35, leafC) +
    leafEl(cx + s * 0.85, cy + s * 0.55, s * 0.85, s * 0.28, 30, leafC) +
    leafEl(cx - s * 0.1, cy + s * 0.9, s * 0.7, s * 0.26, 80, leafC) +
    petalFlower(cx, cy, s, rose) +
    petalFlower(cx - s * 1.2, cy + s * 0.4, s * 0.42, accent || rose, 0.92) +
    petalFlower(cx + s * 1.15, cy + s * 0.42, s * 0.38, accent || rose, 0.92) +
    '</g>';
}

function cornerFlourish(c, acc, leafC) {
  let s = '<g fill="none" stroke="' + c + '">' +
    '<path d="M 8,170 Q 40,60 170,8" stroke-width="2"/>' +
    '<path d="M 8,132 Q 30,52 132,8" stroke-width="1.1" opacity="0.7"/></g>';
  s += leafEl(42, 100, 44, 14, -42, leafC || LEAF) + leafEl(91, 52, 38, 12, -48, leafC || LEAF);
  s += petalFlower(24, 24, 16, acc || c);
  s += '<circle cx="152" cy="152" r="4" fill="' + c + '"/>';
  return s;
}

function fourCorners(inner) {
  return '<g>' + inner + '</g>' +
    '<g transform="translate(750 0) scale(-1 1)">' + inner + '</g>' +
    '<g transform="translate(0 1050) scale(1 -1)">' + inner + '</g>' +
    '<g transform="translate(750 1050) scale(-1 -1)">' + inner + '</g>';
}

function mandala(cx, cy, r, c, acc) {
  let s = '<g fill="none" stroke="' + c + '">' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" stroke-width="2.4"/>' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + fx(r * 0.8) + '" stroke-width="1.1" stroke-dasharray="3 5" opacity="0.9"/>' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + fx(r * 0.55) + '" stroke-width="1.6"/>';
  for (let i = 0; i < 12; i++) {
    const a = i * 30, rad = a * Math.PI / 180;
    const px = cx + Math.cos(rad) * r * 0.9, py = cy + Math.sin(rad) * r * 0.9;
    s += '<ellipse cx="' + fx(px) + '" cy="' + fx(py) + '" rx="' + fx(r * 0.07) + '" ry="' + fx(r * 0.14) +
         '" stroke-width="1.1" fill="' + (acc || c) + '" fill-opacity="0.5" transform="rotate(' + (a + 90) + ' ' + fx(px) + ' ' + fx(py) + ')"/>';
  }
  s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + fx(r * 0.12) + '" fill="' + c + '" stroke="none"/></g>';
  return s;
}

function doubleFrame(m1, m2, c1, c2) {
  return '<rect x="' + m1 + '" y="' + m1 + '" width="' + (750 - 2 * m1) + '" height="' + (1050 - 2 * m1) +
    '" fill="none" stroke="' + c1 + '" stroke-width="3"/>' +
    '<rect x="' + m2 + '" y="' + m2 + '" width="' + (750 - 2 * m2) + '" height="' + (1050 - 2 * m2) +
    '" fill="none" stroke="' + c2 + '" stroke-width="1.3"/>';
}

function divider(cx, y, w, c) {
  return '<line x1="' + (cx - w / 2) + '" y1="' + y + '" x2="' + (cx - w / 2 + 20) + '" y2="' + y + '" stroke="' + c + '" stroke-width="1.4"/>' +
    '<line x1="' + (cx + w / 2 - 20) + '" y1="' + y + '" x2="' + (cx + w / 2) + '" y2="' + y + '" stroke="' + c + '" stroke-width="1.4"/>' +
    '<rect x="' + (cx - 5) + '" y="' + (y - 5) + '" width="10" height="10" fill="none" stroke="' + c +
    '" stroke-width="1.4" transform="rotate(45 ' + cx + ' ' + y + ')"/>';
}

function diamondMotif(cx, cy, s, c, acc) {
  return '<g transform="translate(' + cx + ' ' + cy + ')">' +
    '<rect x="' + (-s) + '" y="' + (-s) + '" width="' + (2 * s) + '" height="' + (2 * s) +
    '" fill="none" stroke="' + c + '" stroke-width="2" transform="rotate(45)"/>' +
    '<rect x="' + fx(-s * 0.72) + '" y="' + fx(-s * 0.72) + '" width="' + fx(1.44 * s) + '" height="' + fx(1.44 * s) +
    '" fill="none" stroke="' + (acc || c) + '" stroke-width="1.1" transform="rotate(45)"/>' +
    '<circle r="' + fx(s * 0.3) + '" fill="none" stroke="' + c + '" stroke-width="1.4"/>' +
    '<circle r="' + fx(s * 0.1) + '" fill="' + c + '"/></g>';
}

function archTop(c, acc) {
  return '<g fill="none">' +
    '<path d="M 96,330 L 96,196 Q 375,30 654,196 L 654,330" stroke="' + c + '" stroke-width="2.6"/>' +
    '<path d="M 118,330 L 118,208 Q 375,56 632,208 L 632,330" stroke="' + (acc || c) + '" stroke-width="1.1" stroke-dasharray="4 6"/></g>' +
    '<circle cx="375" cy="150" r="44" fill="none" stroke="' + c + '" stroke-width="2"/>' +
    '<text x="375" y="167" text-anchor="middle" font-family="Georgia, serif" font-size="44" fill="' + c + '">M</text>';
}

function bandDeco(y, c, acc) {
  return '<rect x="104" y="' + y + '" width="542" height="180" fill="' + acc + '" fill-opacity="0.15"/>' +
    '<line x1="104" y1="' + y + '" x2="646" y2="' + y + '" stroke="' + c + '" stroke-width="1.6"/>' +
    '<line x1="104" y1="' + (y + 180) + '" x2="646" y2="' + (y + 180) + '" stroke="' + c + '" stroke-width="1.6"/>' +
    '<line x1="120" y1="' + (y + 12) + '" x2="630" y2="' + (y + 12) + '" stroke="' + acc + '" stroke-width="0.8" opacity="0.8"/>';
}

function sparkleAt(cx, cy, sz, c) {
  const k = sz * 0.22;
  return '<path d="M ' + cx + ',' + (cy - sz) + ' L ' + (cx + k) + ',' + (cy - k) + ' L ' + (cx + sz) + ',' + cy +
    ' L ' + (cx + k) + ',' + (cy + k) + ' L ' + cx + ',' + (cy + sz) + ' L ' + (cx - k) + ',' + (cy + k) +
    ' L ' + (cx - sz) + ',' + cy + ' L ' + (cx - k) + ',' + (cy - k) + ' Z" fill="' + c + '"/>';
}

function starPoints(r) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const ang = (-90 + i * 36) * Math.PI / 180;
    const rr = i % 2 === 0 ? r : r * 0.45;
    pts.push(fx(Math.cos(ang) * rr) + ',' + fx(Math.sin(ang) * rr));
  }
  return pts.join(' ');
}

/* ============================ text rendering (shared with templates) ============================ */
let __measureCtx = null;
function measureCtx() {
  if (!__measureCtx) __measureCtx = document.createElement('canvas').getContext('2d');
  return __measureCtx;
}
function measureLines(e) {
  const ctx = measureCtx();
  try { ctx.letterSpacing = (e.ls || 0) + 'px'; } catch (err) { /* older browsers */ }
  ctx.font = (e.italic ? 'italic ' : '') + (e.bold ? '700 ' : '400 ') + e.size + 'px ' + e.font;
  let w = 0;
  (e.lines && e.lines.length ? e.lines : ['']).forEach(function (ln) {
    w = Math.max(w, ctx.measureText(ln || ' ').width);
  });
  try { ctx.letterSpacing = '0px'; } catch (err) { /* ignore */ }
  return w;
}

/* inner markup of a text element (centered on 0,0 by the caller's transform) */
function textInnerMarkup(e) {
  const lines = (e.lines && e.lines.length) ? e.lines : [' '];
  const n = lines.length;
  const lh = e.size * (e.lh || 1.15);
  const maxW = measureLines(e);
  const anchor = e.align === 'left' ? 'start' : (e.align === 'right' ? 'end' : 'middle');
  const x = e.align === 'left' ? -maxW / 2 : (e.align === 'right' ? maxW / 2 : 0);
  const y0 = -((n - 1) * lh) / 2 + e.size * 0.35;
  let s = '<text font-family="' + esc(e.font) + '" font-size="' + e.size + '" font-weight="' +
    (e.bold ? '700' : '400') + '" font-style="' + (e.italic ? 'italic' : 'normal') + '" fill="' + (e.color || '#333') +
    '" letter-spacing="' + (e.ls || 0) + '" text-anchor="' + anchor + '"' +
    (e.opacity != null && e.opacity < 1 ? ' opacity="' + e.opacity + '"' : '') + '>';
  lines.forEach(function (ln, i) {
    s += '<tspan x="' + fx(x) + '" y="' + fx(y0 + i * lh) + '">' + esc(ln === '' ? ' ' : ln) + '</tspan>';
  });
  return s + '</text>';
}

/* ============================ graphics / stickers library ============================ */
function heartPath(c, op) {
  return '<path d="M 0,30 C -34,4 -38,-14 -26,-26 C -17,-35 -4,-31 0,-20 C 4,-31 17,-35 26,-26 C 38,-14 34,4 0,30 Z" fill="' + c + '"' +
    (op != null ? ' opacity="' + op + '"' : '') + '/>';
}

const GRAPHICS = {
  /* ---- flowers ---- */
  rose: { n: 'Rose', cat: 'flowers', box: 110, svg: function (c) { return petalFlower(0, 0, 34, c); } },
  daisy: { n: 'Daisy', cat: 'flowers', box: 110, svg: function (c) { return daisy(0, 0, 36, c); } },
  tulip: { n: 'Tulip', cat: 'flowers', box: 120, svg: function (c) {
    return '<g>' +
      '<path d="M 0,58 L 0,16" stroke="' + LEAF + '" stroke-width="3" fill="none"/>' +
      '<path d="M 0,50 C -18,42 -26,26 -24,12 C -12,28 -6,36 0,44 Z" fill="' + LEAF + '"/>' +
      '<path d="M 0,50 C 18,42 26,26 24,12 C 12,28 6,36 0,44 Z" fill="' + LEAF + '" opacity="0.85"/>' +
      '<path d="M -20,-34 C -24,-4 -14,14 0,14 C 14,14 24,-4 20,-34 C 12,-22 8,-24 5,-32 C 2,-22 -2,-22 -5,-32 C -8,-24 -12,-22 -20,-34 Z" fill="' + c + '"/>' +
      '</g>'; } },
  bouquet: { n: 'Bouquet', cat: 'flowers', box: 130, svg: function (c) {
    return '<g>' +
      leafEl(-24, 14, 26, 9, -50, LEAF) + leafEl(24, 14, 26, 9, 50, LEAF) + leafEl(0, 26, 26, 9, 95, LEAF) +
      petalFlower(-18, -10, 20, c) + petalFlower(19, -8, 18, GOLD) + petalFlower(0, 12, 20, c) +
      '</g>'; } },
  leafBranch: { n: 'Leaf branch', cat: 'flowers', box: 130, svg: function (c) {
    let s = '<path d="M -44,40 Q 10,10 44,-42" fill="none" stroke="' + c + '" stroke-width="2.4"/>';
    [[-28, 24, -60], [-10, 13, -45], [8, 1, -40], [24, -12, -30], [36, -27, -20]].forEach(function (p) {
      s += leafEl(p[0], p[1], 24, 8, p[2], c);
    });
    return s; } },
  eucalyptus: { n: 'Eucalyptus', cat: 'flowers', box: 130, svg: function (c) {
    let s = '<path d="M 0,48 C 2,20 2,-20 0,-48" fill="none" stroke="' + c + '" stroke-width="2"/>';
    [[-11, 30, 9], [11, 22, 10], [-12, 12, 11], [12, 2, 12], [-11, -8, 12], [11, -18, 11], [-9, -28, 10], [8, -38, 8]].forEach(function (p) {
      s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '" fill="' + c + '" opacity="0.75"/>';
    });
    return s; } },
  floralCorner: { n: 'Floral corner', cat: 'flowers', box: 210, svg: function (c) {
    return '<g>' +
      '<path d="M 8,96 Q 32,36 96,8" fill="none" stroke="' + LEAF + '" stroke-width="2.4"/>' +
      leafEl(36, 58, 26, 9, -40, LEAF) + leafEl(60, 34, 24, 8, -50, LEAF) +
      petalFlower(18, 18, 16, c) + petalFlower(66, 66, 9, c, 0.85) +
      '<circle cx="96" cy="8" r="4" fill="' + c + '"/><circle cx="8" cy="96" r="4" fill="' + c + '"/>' +
      '</g>'; } },

  /* ---- love ---- */
  heart: { n: 'Heart', cat: 'love', box: 110, svg: function (c) { return heartPath(c); } },
  heartPair: { n: 'Two hearts', cat: 'love', box: 130, svg: function (c) {
    return '<g transform="translate(-12 -2) rotate(-14) scale(0.82)">' + heartPath(c) + '</g>' +
      '<g transform="translate(14 6) rotate(12) scale(0.62)">' + heartPath(GOLD) + '</g>'; } },
  rings: { n: 'Wedding rings', cat: 'love', box: 110, svg: function (c) {
    return '<g>' +
      '<circle cx="-11" cy="2" r="19" fill="none" stroke="' + c + '" stroke-width="5"/>' +
      '<circle cx="11" cy="-2" r="19" fill="none" stroke="' + GOLD + '" stroke-width="5"/>' +
      '<path d="M 11,-28 L 17,-20 L 11,-12 L 5,-20 Z" fill="' + GOLD + '"/></g>'; } },
  heartSparkle: { n: 'Heart & sparkles', cat: 'love', box: 120, svg: function (c) {
    return '<g transform="scale(0.8)">' + heartPath(c) + '</g>' +
      sparkleAt(-30, -26, 8, c) + sparkleAt(32, 16, 6, GOLD) + sparkleAt(24, -30, 5, c); } },

  /* ---- celebration ---- */
  balloons: { n: 'Balloons', cat: 'celebration', box: 130, svg: function (c) {
    return '<g>' +
      '<ellipse cx="-24" cy="-16" rx="17" ry="20" fill="' + c + '" opacity="0.9"/>' +
      '<ellipse cx="22" cy="-20" rx="15" ry="18" fill="' + GOLD + '" opacity="0.85"/>' +
      '<ellipse cx="-2" cy="0" rx="18" ry="21" fill="' + c + '" opacity="0.65"/>' +
      '<path d="M -2,21 l -4,7 h 8 Z" fill="' + c + '"/>' +
      '<path d="M -24,4 C -20,26 -10,38 0,48" fill="none" stroke="#8a8a8a" stroke-width="1"/>' +
      '<path d="M 22,-2 C 18,20 -6,38 0,48" fill="none" stroke="#8a8a8a" stroke-width="1"/>' +
      '<path d="M -2,28 C 0,36 0,42 0,48" fill="none" stroke="#8a8a8a" stroke-width="1"/></g>'; } },
  gift: { n: 'Gift box', cat: 'celebration', box: 110, svg: function (c) {
    return '<g>' +
      '<rect x="-24" y="-10" width="48" height="34" rx="2" fill="' + c + '"/>' +
      '<rect x="-28" y="-18" width="56" height="10" rx="2" fill="' + c + '" opacity="0.85"/>' +
      '<rect x="-3" y="-18" width="6" height="42" fill="#ffffff" opacity="0.55"/>' +
      '<circle cx="-8" cy="-24" r="5" fill="none" stroke="' + c + '" stroke-width="2.5"/>' +
      '<circle cx="8" cy="-24" r="5" fill="none" stroke="' + c + '" stroke-width="2.5"/></g>'; } },
  candle: { n: 'Candle', cat: 'celebration', box: 100, svg: function (c) {
    return '<g>' +
      '<rect x="-10" y="-6" width="20" height="42" rx="3" fill="' + c + '"/>' +
      '<line x1="0" y1="-8" x2="0" y2="-14" stroke="#8a8a8a" stroke-width="1.5"/>' +
      '<ellipse cx="0" cy="-22" rx="6" ry="10" fill="' + GOLD + '"/>' +
      '<ellipse cx="0" cy="-20" rx="3" ry="6" fill="#e2762f"/></g>'; } },
  cake: { n: 'Celebration cake', cat: 'celebration', box: 120, svg: function (c) {
    return '<g>' +
      '<rect x="-30" y="6" width="60" height="20" rx="3" fill="' + c + '"/>' +
      '<rect x="-22" y="-12" width="44" height="18" rx="3" fill="' + c + '" opacity="0.85"/>' +
      '<rect x="-30" y="2" width="60" height="4" fill="#ffffff" opacity="0.5"/>' +
      '<rect x="-22" y="-16" width="44" height="4" fill="#ffffff" opacity="0.5"/>' +
      '<line x1="0" y1="-16" x2="0" y2="-26" stroke="' + GOLD + '" stroke-width="2"/>' +
      '<ellipse cx="0" cy="-30" rx="4" ry="6" fill="#e2762f"/>' +
      '<rect x="-34" y="26" width="68" height="4" rx="2" fill="' + c + '" opacity="0.55"/></g>'; } },
  confetti: { n: 'Confetti', cat: 'celebration', box: 130, svg: function (c) {
    let s = '<g>'; const cols = [c, GOLD, '#e2767f', '#2ea6a0', '#8f6fc1']; let seed = 7;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    for (let i = 0; i < 26; i++) {
      const x = fx(-50 + rnd() * 100), y = fx(-50 + rnd() * 100), r = fx(2 + rnd() * 3), ci = cols[i % cols.length];
      if (i % 3 === 0) s += '<rect x="' + x + '" y="' + y + '" width="5" height="8" rx="1" fill="' + ci + '" transform="rotate(' + fx(rnd() * 180) + ' ' + x + ' ' + y + ')"/>';
      else s += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + ci + '" opacity="0.9"/>';
    }
    return s + '</g>'; } },

  /* ---- nature ---- */
  butterfly: { n: 'Butterfly', cat: 'nature', box: 110, svg: function (c) {
    return '<g>' +
      '<ellipse cx="-16" cy="-10" rx="15" ry="12" fill="' + c + '" opacity="0.85" transform="rotate(-25 -16 -10)"/>' +
      '<ellipse cx="16" cy="-10" rx="15" ry="12" fill="' + c + '" opacity="0.85" transform="rotate(25 16 -10)"/>' +
      '<ellipse cx="-13" cy="10" rx="10" ry="9" fill="' + c + '" opacity="0.6" transform="rotate(-15 -13 10)"/>' +
      '<ellipse cx="13" cy="10" rx="10" ry="9" fill="' + c + '" opacity="0.6" transform="rotate(15 13 10)"/>' +
      '<ellipse cx="0" cy="0" rx="3.5" ry="16" fill="' + INKD + '"/>' +
      '<path d="M -2,-15 C -6,-24 -10,-26 -12,-30 M 2,-15 C 6,-24 10,-26 12,-30" stroke="' + INKD + '" stroke-width="1.4" fill="none"/></g>'; } },
  leaf: { n: 'Leaf', cat: 'nature', box: 110, svg: function (c) { return leafEl(0, 0, 56, 17, -30, c); } },
  sparkle: { n: 'Sparkle', cat: 'nature', box: 90, svg: function (c) { return sparkleAt(0, 0, 26, c); } },
  star: { n: 'Star', cat: 'nature', box: 100, svg: function (c) { return '<polygon points="' + starPoints(30) + '" fill="' + c + '"/>'; } },
  moon: { n: 'Moon', cat: 'nature', box: 110, svg: function (c) {
    const id = 'moonmask' + uid();
    return '<g><mask id="' + id + '"><rect x="-40" y="-40" width="80" height="80" fill="#fff"/>' +
      '<circle cx="16" cy="-8" r="26" fill="#000"/></mask>' +
      '<circle r="30" fill="' + c + '" mask="url(#' + id + ')"/>' +
      sparkleAt(26, 22, 6, c) + '</g>'; } },
  feather: { n: 'Peacock feather', cat: 'nature', box: 150, svg: function (c) {
    return '<g>' +
      '<path d="M 0,75 C 12,35 14,-8 0,-45 C -14,-8 -12,35 0,75 Z" fill="#3e7c4f" opacity="0.9"/>' +
      '<ellipse cx="0" cy="-18" rx="16" ry="24" fill="#1f3a5f"/>' +
      '<ellipse cx="0" cy="-16" rx="10" ry="16" fill="' + c + '"/>' +
      '<circle cx="0" cy="-14" r="6" fill="#2ea6a0"/>' +
      '<circle cx="0" cy="-13" r="2.6" fill="#12233b"/>' +
      '<path d="M 0,30 C 6,45 4,60 0,72" fill="none" stroke="#3e7c4f" stroke-width="2.4"/></g>'; } },

  /* ---- frames ---- */
  frameThin: { n: 'Thin frame', cat: 'frames', box: 700, svg: function (c) {
    return '<rect x="-300" y="-430" width="600" height="860" fill="none" stroke="' + c + '" stroke-width="3"/>'; } },
  frameDouble: { n: 'Double frame', cat: 'frames', box: 700, svg: function (c) {
    return '<rect x="-300" y="-430" width="600" height="860" fill="none" stroke="' + c + '" stroke-width="3"/>' +
      '<rect x="-284" y="-414" width="568" height="828" fill="none" stroke="' + GOLD + '" stroke-width="1.4"/>'; } },
  frameDashed: { n: 'Dashed frame', cat: 'frames', box: 700, svg: function (c) {
    return '<rect x="-292" y="-422" width="584" height="844" fill="none" stroke="' + c + '" stroke-width="2" stroke-dasharray="16 12"/>'; } },
  frameOval: { n: 'Oval frame', cat: 'frames', box: 700, svg: function (c) {
    return '<ellipse rx="270" ry="400" fill="none" stroke="' + c + '" stroke-width="3"/>' +
      '<ellipse rx="252" ry="382" fill="none" stroke="' + GOLD + '" stroke-width="1.2" stroke-dasharray="6 8"/>'; } },
  cornerDeco: { n: 'Corner flourishes', cat: 'frames', box: 700, svg: function (c) {
    const one = '<path d="M 4,70 Q 20,26 70,4" fill="none" stroke="' + c + '" stroke-width="2"/>' +
      '<path d="M 4,52 Q 16,20 52,4" fill="none" stroke="' + c + '" stroke-width="1.1" opacity="0.7"/>' +
      petalFlower(12, 12, 10, c, 0.9) +
      '<circle cx="70" cy="4" r="3" fill="' + c + '"/><circle cx="4" cy="70" r="3" fill="' + c + '"/>';
    return '<g transform="translate(-290 -420)">' + one + '</g>' +
      '<g transform="translate(290 -420) scale(-1 1)">' + one + '</g>' +
      '<g transform="translate(-290 420) scale(1 -1)">' + one + '</g>' +
      '<g transform="translate(290 420) scale(-1 -1)">' + one + '</g>'; } },

  /* ---- stickers ---- */
  crown: { n: 'Crown', cat: 'stickers', box: 100, svg: function (c) {
    return '<g>' +
      '<path d="M -24,14 L -24,-8 L -12,2 L 0,-14 L 12,2 L 24,-8 L 24,14 Z" fill="' + c + '"/>' +
      '<rect x="-26" y="14" width="52" height="8" rx="3" fill="' + c + '" opacity="0.85"/>' +
      '<circle cx="-24" cy="-10" r="3" fill="' + GOLD + '"/><circle cx="0" cy="-16" r="3" fill="' + GOLD + '"/><circle cx="24" cy="-10" r="3" fill="' + GOLD + '"/></g>'; } },
  diamondRing: { n: 'Diamond ring', cat: 'stickers', box: 100, svg: function (c) {
    return '<g>' +
      '<circle cx="0" cy="8" r="18" fill="none" stroke="' + c + '" stroke-width="4"/>' +
      '<path d="M -9,-14 L 0,-26 L 9,-14 L 0,-4 Z" fill="' + GOLD + '"/>' +
      '<path d="M -9,-14 L 9,-14 M -4.5,-19 L 4.5,-19" stroke="#ffffff" stroke-width="1" opacity="0.6"/></g>'; } },
  ribbon: { n: 'Ribbon banner', cat: 'stickers', box: 160, svg: function (c) {
    return '<g>' +
      '<path d="M -34,-12 L 34,-12 L 34,12 L -34,12 Z" fill="' + c + '"/>' +
      '<path d="M -34,-12 L -56,-20 L -48,0 L -56,20 L -34,12 Z" fill="' + c + '" opacity="0.72"/>' +
      '<path d="M 34,-12 L 56,-20 L 48,0 L 56,20 L 34,12 Z" fill="' + c + '" opacity="0.72"/></g>'; } },
  mrMrs: { n: 'Mr & Mrs', cat: 'stickers', box: 170, svg: function (c) {
    return '<text font-family="\'Brush Script MT\', \'Segoe Script\', cursive" font-size="42" fill="' + c +
      '" text-anchor="middle" dominant-baseline="central">Mr &amp; Mrs</text>'; } },
  diya: { n: 'Festive lamp', cat: 'stickers', box: 100, svg: function (c) {
    return '<g>' +
      '<path d="M -34,0 Q -30,20 0,22 Q 30,20 34,0 Q 0,10 -34,0 Z" fill="' + c + '"/>' +
      '<ellipse cx="0" cy="0" rx="34" ry="6" fill="' + c + '" opacity="0.72"/>' +
      '<path d="M 0,-28 C 7,-16 9,-6 0,2 C -9,-6 -7,-16 0,-28 Z" fill="' + GOLD + '"/>' +
      '<path d="M 0,-16 C 4,-9 4,-3 0,2 C -4,-3 -4,-9 0,-16 Z" fill="#e2762f"/></g>'; } }
};

const ELEM_CATS = [
  { id: 'flowers', label: '✿ Flowers' },
  { id: 'love', label: '♥ Love' },
  { id: 'celebration', label: '🎉 Celebration' },
  { id: 'nature', label: '❋ Nature' },
  { id: 'frames', label: '▢ Frames' },
  { id: 'stickers', label: '✦ Stickers' }
];

/* graphic thumbnails for the elements panel */
function graphicThumbSVG(gid, color) {
  const g = GRAPHICS[gid];
  if (!g) return '';
  return '<svg viewBox="' + (-g.box / 2) + ' ' + (-g.box / 2) + ' ' + g.box + ' ' + g.box +
    '" xmlns="' + SVGNS + '">' + g.svg(color) + '</svg>';
}

/* ============================ template variants ============================ */
const HEADINGS = {
  frame: 'WEDDING INVITATION', corners: 'SAVE THE DATE', arch: 'TOGETHER FOREVER',
  band: 'YOU ARE INVITED', diamond: 'CELEBRATE LOVE', mandala: 'WEDDING INVITATION'
};

function mkTexts(pal, o) {
  o = o || {};
  function T(role, lines, y, size, fnt, color, extra) {
    const t = { role: role, lines: lines, x: 375, y: y, size: size, font: fnt || pal.fontBody,
      color: color || pal.text, bold: false, italic: false, align: 'center', ls: 0, lh: 1.15 };
    if (extra) Object.keys(extra).forEach(function (k) { t[k] = extra[k]; });
    return t;
  }
  const list = [
    T('heading', [o.heading || 'WEDDING INVITATION'], o.yHeading || 208, 24, pal.fontBody, pal.primary, { bold: true, ls: 5 }),
    T('message', [o.message || 'Together with their families'], o.yMessage || 252, 15, pal.fontBody, pal.textSoft, { italic: true, ls: 1 }),
    T('bride', [o.bride || 'Ananya'], o.yBride || 402, 62, pal.fontName, pal.text),
    T('amp', ['&'], o.yAmp || 462, 30, pal.fontName, pal.accent),
    T('groom', [o.groom || 'Arjun'], o.yGroom || 526, 62, pal.fontName, pal.text),
    T('date', [o.date || 'Saturday, 21 February 2026'], o.yDate || 650, 20, pal.fontBody, pal.text),
    T('time', [o.time || '7:00 PM onwards'], o.yTime || 690, 16, pal.fontBody, pal.textSoft),
    T('venue', [o.venue || 'The Grand Pavilion, Udaipur'], o.yVenue || 744, 19, pal.fontBody, pal.primary, { bold: true }),
    T('address', [o.address || 'Lake Pichola Road, Udaipur, Rajasthan'], o.yAddress || 780, 14, pal.fontBody, pal.textSoft)
  ];
  if (o.xBride != null) list[2].x = o.xBride;
  if (o.xAmp != null) list[3].x = o.xAmp;
  if (o.xGroom != null) list[4].x = o.xGroom;
  return list;
}

/* build the static decoration + editable texts for a layout variant */
function buildVariant(v, pal) {
  const c1 = pal.primary, c2 = pal.accent, leaf = pal.leaf;
  const heading = HEADINGS[v];

  if (v === 'frame') {
    const decor = doubleFrame(34, 48, c1, c2) +
      fourCorners(cornerFlourish(c1, c2, leaf)) +
      divider(375, 596, 150, c1) +
      petalFlower(375, 962, 15, c2, 0.9) +
      sparkleAt(375, 128, 7, c2);
    return { decor: decor, texts: mkTexts(pal, { heading: heading }) };
  }

  if (v === 'corners') {
    const decor = fourCorners(flowerCluster(74, 78, 30, c1, c2, leaf)) +
      '<circle cx="375" cy="96" r="4" fill="' + c2 + '"/>' +
      divider(375, 618, 150, c1) +
      petalFlower(375, 980, 14, c2, 0.9);
    return { decor: decor, texts: mkTexts(pal, { heading: heading, yHeading: 242, yMessage: 286,
      yBride: 432, yAmp: 490, yGroom: 554, yDate: 676, yTime: 716, yVenue: 770, yAddress: 806 }) };
  }

  if (v === 'arch') {
    const decor = archTop(c1, c2) +
      flowerCluster(86, 968, 20, c2, c1, leaf) +
      '<g transform="translate(750 0) scale(-1 1)">' + flowerCluster(86, 968, 20, c2, c1, leaf) + '</g>' +
      divider(375, 742, 140, c1);
    return { decor: decor, texts: mkTexts(pal, { heading: heading, yHeading: 430, yMessage: 474,
      yBride: 560, yAmp: 616, yGroom: 680, yDate: 796, yTime: 836, yVenue: 888, yAddress: 922 }) };
  }

  if (v === 'band') {
    const decor = bandDeco(452, c1, c2) +
      diamondMotif(375, 176, 30, c1, c2) +
      divider(375, 742, 150, c1) +
      petalFlower(375, 972, 14, c2, 0.9);
    const texts = mkTexts(pal, { heading: heading, yHeading: 316, yMessage: 360,
      yBride: 528, yAmp: 528, yGroom: 528, yDate: 682, yTime: 722,
      xBride: 272, xAmp: 375, xGroom: 478 });
    texts[2].size = 52; texts[4].size = 52; texts[3].size = 28;
    return { decor: decor, texts: texts };
  }

  if (v === 'diamond') {
    const decor = diamondMotif(375, 186, 44, c1, c2) +
      '<line x1="90" y1="84" x2="660" y2="84" stroke="' + c1 + '" stroke-width="1.4"/>' +
      '<line x1="90" y1="966" x2="660" y2="966" stroke="' + c1 + '" stroke-width="1.4"/>' +
      '<rect x="90" y="80" width="8" height="8" fill="' + c2 + '" transform="rotate(45 94 84)"/>' +
      '<rect x="652" y="80" width="8" height="8" fill="' + c2 + '" transform="rotate(45 656 84)"/>' +
      '<rect x="90" y="962" width="8" height="8" fill="' + c2 + '" transform="rotate(45 94 966)"/>' +
      '<rect x="652" y="962" width="8" height="8" fill="' + c2 + '" transform="rotate(45 656 966)"/>' +
      divider(375, 636, 150, c1);
    return { decor: decor, texts: mkTexts(pal, { heading: heading, yHeading: 318, yMessage: 362,
      yBride: 460, yAmp: 516, yGroom: 580, yDate: 694, yTime: 734, yVenue: 788, yAddress: 824 }) };
  }

  /* mandala */
  const decor = mandala(375, 192, 104, c1, c2) +
    fourCorners(sparkleAt(96, 96, 10, c2)) +
    divider(375, 700, 150, c1) +
    petalFlower(375, 985, 14, c2, 0.9);
  return { decor: decor, texts: mkTexts(pal, { heading: heading, yHeading: 372, yMessage: 414,
    yBride: 514, yAmp: 570, yGroom: 634, yDate: 756, yTime: 796, yVenue: 848, yAddress: 884 }) };
}

/* ============================ template catalog ============================ */
const TEMPLATES = {
  'royal-gold': [
    { v: 'frame', name: 'Regal Frame' }, { v: 'arch', name: 'Palace Arch' },
    { v: 'diamond', name: 'Imperial Diamond' }, { v: 'mandala', name: 'Golden Mandala' },
    { v: 'band', name: 'Grand Banner' }
  ],
  'floral-romance': [
    { v: 'corners', name: 'Blush Corner Blooms' }, { v: 'arch', name: 'Rose Arch' },
    { v: 'frame', name: 'Petal Frame' }, { v: 'band', name: 'Garden Banner' },
    { v: 'mandala', name: 'Blossom Mandala' }
  ],
  'minimal-elegance': [
    { v: 'band', name: 'Quiet Banner' }, { v: 'frame', name: 'Clean Frame' },
    { v: 'diamond', name: 'Line Diamond' }, { v: 'arch', name: 'Soft Arch' },
    { v: 'mandala', name: 'Dot Mandala' }
  ],
  'traditional': [
    { v: 'mandala', name: 'Heritage Mandala' }, { v: 'frame', name: 'Festive Frame' },
    { v: 'arch', name: 'Ceremony Arch' }, { v: 'diamond', name: 'Rangoli Diamond' },
    { v: 'band', name: 'Sacred Banner' }
  ],
  'royal': [
    { v: 'frame', name: 'Crown Frame' }, { v: 'diamond', name: 'Royal Crest' },
    { v: 'arch', name: 'Sapphire Arch' }, { v: 'band', name: "King's Banner" },
    { v: 'mandala', name: 'Regal Mandala' }
  ],
  'floral': [
    { v: 'corners', name: 'Meadow Corners' }, { v: 'arch', name: 'Spring Arch' },
    { v: 'frame', name: 'Botanic Frame' }, { v: 'band', name: 'Fern Banner' },
    { v: 'mandala', name: 'Wildflower Mandala' }
  ],
  'classic': [
    { v: 'frame', name: 'Timeless Frame' }, { v: 'band', name: 'Heritage Banner' },
    { v: 'arch', name: 'Ivory Arch' }, { v: 'diamond', name: 'Classic Diamond' },
    { v: 'mandala', name: 'Old World Mandala' }
  ],
  'modern': [
    { v: 'diamond', name: 'Geometric Diamond' }, { v: 'band', name: 'Minimal Band' },
    { v: 'arch', name: 'Metro Arch' }, { v: 'frame', name: 'Clean Frame' },
    { v: 'mandala', name: 'Dot Grid Mandala' }
  ],
  'pastel': [
    { v: 'corners', name: 'Lavender Corners' }, { v: 'arch', name: 'Peach Arch' },
    { v: 'frame', name: 'Soft Frame' }, { v: 'band', name: 'Candy Banner' },
    { v: 'mandala', name: 'Dream Mandala' }
  ],
  'luxury': [
    { v: 'frame', name: 'Noir Gold Frame' }, { v: 'mandala', name: 'Velvet Mandala' },
    { v: 'diamond', name: 'Onyx Diamond' }, { v: 'band', name: 'Midnight Banner' },
    { v: 'arch', name: 'Gilded Arch' }
  ]
};

/* flat lookup: templateId -> {id, theme, v, name} */
const TEMPLATE_INDEX = {};
Object.keys(TEMPLATES).forEach(function (tk) {
  TEMPLATES[tk].forEach(function (t, i) {
    const id = tk + '-' + t.v;
    TEMPLATE_INDEX[id] = { id: id, theme: tk, v: t.v, name: t.name };
  });
});

/* full static preview svg for a template (used by gallery cards) */
function templatePreviewSVG(tpl) {
  const pal = THEMES[tpl.theme].pal;
  const built = buildVariant(tpl.v, pal);
  const bg = '<rect width="750" height="1050" fill="' + pal.bg + '"/>';
  const txt = built.texts.map(function (te) {
    return '<g transform="translate(' + te.x + ' ' + te.y + ')">' + textInnerMarkup(te) + '</g>';
  }).join('');
  return '<svg xmlns="' + SVGNS + '" xmlns:xlink="' + XLINKNS + '" viewBox="0 0 750 1050">' + bg + built.decor + txt + '</svg>';
}

/* ============================ hash routing ============================ */
const views = { home: $('view-home'), templates: $('view-templates'), editor: $('view-editor') };

function showView(name) {
  Object.keys(views).forEach(function (k) { views[k].classList.toggle('hidden', k !== name); });
  window.scrollTo(0, 0);
}

function route() {
  const h = (location.hash || '#home').replace(/^#\/?/, '');
  const parts = h.split('/');
  if (parts[0] === 'templates' && THEMES[parts[1]]) {
    renderGallery(parts[1]);
    showView('templates');
  } else if (parts[0] === 'editor' && TEMPLATE_INDEX[parts[1]]) {
    initEditor(parts[1]);
    showView('editor');
  } else {
    showView('home');
  }
}

/* ============================ home: theme tiles ============================ */
function themeTileHTML(key) {
  const t = THEMES[key], p = t.pal;
  return '<a class="tile" href="#templates/' + key + '" style="--tile-glow:' + t.glow + ';--tile-edge:' + t.edge + '">' +
    '<span class="tile-glyph">' + t.glyph + '</span>' +
    '<span class="tile-name">' + t.name + '</span>' +
    '<span class="tile-desc">' + t.desc + '</span>' +
    '<span class="tile-dots">' +
      '<i style="background:' + p.bg + '"></i><i style="background:' + p.primary + '"></i>' +
      '<i style="background:' + p.accent + '"></i><i style="background:' + p.text + '"></i></span>' +
    '<span class="tile-cta">Browse templates →</span></a>';
}

function buildHomeTiles() {
  let s1 = '', s2 = '';
  STYLE_KEYS.forEach(function (k) { s1 += themeTileHTML(k); });
  GENERAL_KEYS.forEach(function (k) { s2 += themeTileHTML(k); });
  $('styleTiles').innerHTML = s1;
  $('themeTiles').innerHTML = s2;
}

/* ============================ gallery ============================ */
let currentGalleryTheme = null;

function renderGallery(themeKey) {
  currentGalleryTheme = themeKey;
  const theme = THEMES[themeKey];
  const list = TEMPLATES[themeKey] || [];
  $('galleryTitle').textContent = theme.name + ' — Invitation Templates';
  $('gallerySub').textContent = list.length + ' hand-designed templates · pick one and make it yours';

  /* theme switcher chips */
  let chips = '';
  STYLE_KEYS.concat(GENERAL_KEYS).forEach(function (k) {
    chips += '<a class="chip' + (k === themeKey ? ' active' : '') + '" href="#templates/' + k + '">' +
      THEMES[k].glyph + ' ' + THEMES[k].name + '</a>';
  });
  $('themeChips').innerHTML = chips;

  const grid = $('templateGrid');
  let cards = '';
  list.forEach(function (t) {
    const tpl = TEMPLATE_INDEX[themeKey + '-' + t.v];
    cards += '<div class="tpl-card">' +
      '<div class="tpl-preview">' + templatePreviewSVG(tpl) + '</div>' +
      '<div class="tpl-meta">' +
        '<div class="tpl-name">' + esc(t.name) + '</div>' +
        '<div class="tpl-theme">' + esc(theme.name) + ' · invitation</div>' +
        '<button class="btn btn-gold btn-sm full" data-choose="' + tpl.id + '">Choose this design</button>' +
      '</div></div>';
  });
  grid.innerHTML = cards;
  $('galleryEmpty').classList.toggle('hidden', list.length > 0);
}

/* ============================ editor state ============================ */
const CANVAS_W = 750, CANVAS_H = 1050;

let state = null;         /* {tplId, theme, bg:{fill, image:{src,w,h}|null}, elements:[]} */
let selectedId = null;
let history = [];
let hIndex = -1;

function makeTextElement(te) {
  return { id: uid(), type: 'text', role: te.role || null,
    lines: te.lines.slice(), x: te.x, y: te.y, rot: 0, scale: 1, opacity: 1,
    font: te.font, size: te.size, color: te.color, bold: !!te.bold, italic: !!te.italic,
    align: te.align || 'center', ls: te.ls || 0, lh: te.lh || 1.15 };
}

function initEditor(tplId) {
  const tpl = TEMPLATE_INDEX[tplId];
  const theme = THEMES[tpl.theme];
  const pal = theme.pal;
  const built = buildVariant(tpl.v, pal);

  state = {
    tplId: tplId, theme: tpl.theme,
    bg: { fill: pal.bg, image: null },
    elements: built.texts.map(makeTextElement),
    decor: built.decor
  };
  selectedId = null;
  history = [];
  hIndex = -1;

  $('editorTplName').textContent = tpl.name;
  $('editorThemeName').textContent = theme.name;
  $('editorBack').setAttribute('href', '#templates/' + tpl.theme);

  /* panels */
  buildFontOptions();
  buildTextSwatches();
  buildBgPanel();
  buildElementsPanel();
  syncDetailsInputs();
  selectTab('details');

  renderAll();
  select(null); /* nothing selected yet — keeps Delete disabled until a choice */
  commit(); /* baseline history entry */
}

/* ============================ rendering ============================ */
function renderAll() {
  renderBase();
  renderElements();
  renderOverlay();
  syncSelCard();
  syncTextPanel();
}

function renderBase() {
  let s = '<rect width="' + CANVAS_W + '" height="' + CANVAS_H + '" fill="' + (state.bg.fill || '#fff') + '"/>';
  if (state.bg.image) {
    const im = state.bg.image;
    const sc = Math.max(CANVAS_W / im.w, CANVAS_H / im.h);
    const w = im.w * sc, h = im.h * sc;
    s += '<image x="' + fx((CANVAS_W - w) / 2) + '" y="' + fx((CANVAS_H - h) / 2) + '" width="' + fx(w) +
      '" height="' + fx(h) + '" preserveAspectRatio="xMidYMid slice" href="' + esc(im.src) + '" xlink:href="' + esc(im.src) + '"/>';
  }
  s += state.decor || '';
  $('baseLayer').innerHTML = s;
  $('btnBgRemove').classList.toggle('hidden', !state.bg.image);
}

function elementContentMarkup(e) {
  if (e.type === 'text') return textInnerMarkup(e);
  if (e.type === 'image') {
    return '<image x="' + fx(-e.w / 2) + '" y="' + fx(-e.h / 2) + '" width="' + fx(e.w) + '" height="' + fx(e.h) +
      '" preserveAspectRatio="xMidYMid meet" href="' + esc(e.src) + '" xlink:href="' + esc(e.src) + '"' +
      (e.opacity < 1 ? ' opacity="' + e.opacity + '"' : '') + '/>';
  }
  if (e.type === 'graphic') {
    const g = GRAPHICS[e.gid];
    const inner = g ? g.svg(e.color) : '';
    return '<g' + (e.opacity < 1 ? ' opacity="' + e.opacity + '"' : '') + '>' + inner + '</g>';
  }
  return '';
}

function elementMarkup(e, forExport) {
  const tr = 'translate(' + fx(e.x) + ' ' + fx(e.y) + ')' +
    (e.rot ? ' rotate(' + fx(e.rot) + ')' : '') +
    (e.scale !== 1 ? ' scale(' + fx(e.scale) + ')' : '');
  const attrs = forExport ? '' : ' data-id="' + e.id + '" class="el"';
  return '<g' + attrs + ' transform="' + tr + '"><g class="el-content">' + elementContentMarkup(e) + '</g></g>';
}

function renderElements() {
  $('elemLayer').innerHTML = state.elements.map(function (e) { return elementMarkup(e, false); }).join('');
}

/* ============================ selection overlay ============================ */
function selectedElement() {
  return state.elements.find(function (e) { return e.id === selectedId; }) || null;
}

function overlayMarkup() {
  const e = selectedElement();
  if (!e) return '';
  const node = $('elemLayer').querySelector('[data-id="' + e.id + '"] > .el-content');
  if (!node) return '';
  let bb;
  try { bb = node.getBBox(); } catch (err) { return ''; }
  if (!bb || !isFinite(bb.width)) return '';
  const s = e.scale || 1;
  const pad = 8 / s;
  const bx = (bb.x - pad), by = (bb.y - pad), bw = (bb.width + pad * 2), bh = (bb.height + pad * 2);
  const stroke = '#d4af37';
  let out = '<g transform="translate(' + fx(e.x) + ' ' + fx(e.y) + ')' + (e.rot ? ' rotate(' + fx(e.rot) + ')' : '') + '">';
  /* bounding box lives inside scaled group so it hugs the element */
  out += '<g transform="scale(' + fx(s) + ')"><rect x="' + fx(bx) + '" y="' + fx(by) + '" width="' + fx(bw) + '" height="' + fx(bh) +
    '" fill="none" stroke="' + stroke + '" stroke-width="' + fx(1.2 / s) + '" stroke-dasharray="5 4"/></g>';
  /* rotate handle: line + dot above the box */
  const hy = by * s - 26;
  out += '<line x1="0" y1="' + fx(by * s) + '" x2="0" y2="' + fx(hy) + '" stroke="' + stroke + '" stroke-width="1.2"/>';
  out += '<g transform="translate(0 ' + fx(hy) + ') scale(' + fx(1 / s) + ')" data-handle="rot">' +
    '<circle r="11" fill="rgba(46,166,160,.25)" stroke="#2ea6a0" stroke-width="2" class="h-rot"/>' +
    '<path d="M -4,0 A 4,4 0 1,1 4,0" fill="none" stroke="#2ea6a0" stroke-width="1.6"/></g>';
  /* scale handle: corner square */
  out += '<g transform="translate(' + fx((bx + bw) * s) + ' ' + fx((by + bh) * s) + ') scale(' + fx(1 / s) + ')" data-handle="scale">' +
    '<rect x="-10" y="-10" width="20" height="20" rx="3" fill="rgba(212,175,55,.28)" stroke="' + stroke + '" stroke-width="2" class="h-scale"/></g>';
  out += '</g>';
  return out;
}

function renderOverlay() {
  $('overlayLayer').innerHTML = overlayMarkup();
}

/* refresh just one element's transform (used during drag for smoothness) */
function updateElementTransform(e) {
  const node = $('elemLayer').querySelector('[data-id="' + e.id + '"]');
  if (node) node.setAttribute('transform',
    'translate(' + fx(e.x) + ' ' + fx(e.y) + ')' + (e.rot ? ' rotate(' + fx(e.rot) + ')' : '') +
    (e.scale !== 1 ? ' scale(' + fx(e.scale) + ')' : ''));
  renderOverlay();
}

/* ============================ selection ============================ */
function select(id) {
  selectedId = id;
  renderOverlay();
  syncSelCard();
  syncTextPanel();
  $('btnDelete').disabled = !id;
}

function hexOf(c) {
  if (!c || c.charAt(0) !== '#') return '#333333';
  if (c.length === 4) return '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
  return c.length >= 7 ? c.slice(0, 7) : c;
}

/* floating card with controls for the selected element */
function syncSelCard() {
  const card = $('selCard');
  const e = selectedElement();
  if (!e) { card.classList.add('hidden'); card.innerHTML = ''; return; }
  card.classList.remove('hidden');
  const typeName = e.type === 'text' ? 'Text' : (e.type === 'image' ? 'Image' : (GRAPHICS[e.gid] ? GRAPHICS[e.gid].n : 'Graphic'));
  let html = '<div class="sel-head"><b>' + esc(typeName) + '</b><span>Selected</span></div>';
  if (e.type !== 'image') {
    html += '<div class="sel-color-row"><span>Color</span>' +
      '<input type="color" id="inpSelColor" value="' + hexOf(e.color) + '"/></div>';
  }
  html += '<label class="field"><span>Size <b>' + Math.round(e.scale * 100) + '%</b></span>' +
    '<input type="range" id="rngSelScale" min="10" max="400" value="' + clamp(Math.round(e.scale * 100), 10, 400) + '"/></label>';
  html += '<label class="field"><span>Rotation <b>' + Math.round(e.rot) + '°</b></span>' +
    '<input type="range" id="rngSelRot" min="-180" max="180" value="' + Math.round(e.rot) + '"/></label>';
  html += '<label class="field"><span>Opacity <b>' + Math.round(e.opacity * 100) + '%</b></span>' +
    '<input type="range" id="rngSelOp" min="10" max="100" value="' + Math.round(e.opacity * 100) + '"/></label>';
  html += '<div class="sel-actions">' +
    '<button class="btn btn-ghost btn-sm" id="btnLayerDown">↓ Layer</button>' +
    '<button class="btn btn-ghost btn-sm" id="btnLayerUp">↑ Layer</button>' +
    '<button class="btn btn-ghost btn-sm" id="btnDuplicate">⧉ Copy</button>' +
    '<button class="btn btn-danger btn-sm" id="btnSelDelete">🗑</button></div>';
  card.innerHTML = html;
  bindSelCard(e);
}

function bindSelCard(e) {
  const rngScale = $('rngSelScale'), rngRot = $('rngSelRot'), rngOp = $('rngSelOp');
  if (rngScale) {
    rngScale.addEventListener('input', function () { e.scale = this.value / 100; updateElementTransform(e); });
    rngScale.addEventListener('change', commit);
  }
  if (rngRot) {
    rngRot.addEventListener('input', function () { e.rot = +this.value; updateElementTransform(e); });
    rngRot.addEventListener('change', commit);
  }
  if (rngOp) {
    rngOp.addEventListener('input', function () {
      e.opacity = this.value / 100; renderElements(); renderOverlay();
    });
    rngOp.addEventListener('change', commit);
  }
  const inpColor = $('inpSelColor');
  if (inpColor) {
    inpColor.addEventListener('input', function () { e.color = this.value; renderElements(); renderOverlay(); });
    inpColor.addEventListener('change', commit);
  }
  const bd = $('btnLayerDown'), bu = $('btnLayerUp'), bdup = $('btnDuplicate'), bdel = $('btnSelDelete');
  if (bd) bd.addEventListener('click', function () { moveLayer(e.id, -1); });
  if (bu) bu.addEventListener('click', function () { moveLayer(e.id, 1); });
  if (bdup) bdup.addEventListener('click', duplicateSelected);
  if (bdel) bdel.addEventListener('click', deleteSelected);
}

function moveLayer(id, dir) {
  const i = state.elements.findIndex(function (x) { return x.id === id; });
  if (i < 0) return;
  const j = i + dir;
  if (j < 0 || j >= state.elements.length) return;
  const arr = state.elements;
  const item = arr.splice(i, 1)[0];
  arr.splice(j, 0, item);
  renderElements(); renderOverlay(); commit();
}

function duplicateSelected() {
  const e = selectedElement(); if (!e) return;
  const c = JSON.parse(JSON.stringify(e));
  c.id = uid(); c.x += 14; c.y += 14; c.role = null;
  state.elements.push(c);
  select(c.id); renderElements(); renderOverlay(); commit();
  toast('Duplicated');
}

function deleteSelected() {
  const e = selectedElement(); if (!e) return;
  state.elements = state.elements.filter(function (x) { return x.id !== e.id; });
  select(null); renderElements(); renderOverlay(); syncDetailsInputs(); commit();
  toast('Deleted');
}

/* ============================ pointer interactions ============================ */
let drag = null;

function svgPoint(evt) {
  const svg = $('editorSvg');
  const pt = svg.createSVGPoint();
  pt.x = evt.clientX; pt.y = evt.clientY;
  const m = svg.getScreenCTM();
  return m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 };
}

function onPointerDown(ev) {
  if (!state || views.editor.classList.contains('hidden')) return;
  if (ev.button !== undefined && ev.button !== 0) return;
  const t = ev.target;
  const handle = t.closest ? t.closest('[data-handle]') : null;
  const elNode = t.closest ? t.closest('[data-id]') : null;
  const p = svgPoint(ev);
  drag = null;
  if (handle) {
    const e = selectedElement();
    if (!e) return;
    drag = { mode: handle.getAttribute('data-handle'), id: e.id, p0: p,
      rot0: e.rot, scale0: e.scale,
      d0: Math.hypot(p.x - e.x, p.y - e.y) || 1,
      a0: Math.atan2(p.y - e.y, p.x - e.x) };
  } else if (elNode) {
    const e = state.elements.find(function (x) { return x.id === elNode.getAttribute('data-id'); });
    if (e) {
      select(e.id);
      drag = { mode: 'move', id: e.id, p0: p, x0: e.x, y0: e.y, rot0: e.rot, scale0: e.scale, moved: false };
    }
  } else {
    select(null);
  }
  if (drag) ev.preventDefault();
}

function onPointerMove(ev) {
  if (!drag || !state) return;
  const e = state.elements.find(function (x) { return x.id === drag.id; });
  if (!e) return;
  const p = svgPoint(ev);
  if (drag.mode === 'move') {
    e.x = clamp(drag.x0 + (p.x - drag.p0.x), -160, CANVAS_W + 160);
    e.y = clamp(drag.y0 + (p.y - drag.p0.y), -160, CANVAS_H + 160);
    if (Math.abs(p.x - drag.p0.x) + Math.abs(p.y - drag.p0.y) > 1) drag.moved = true;
    updateElementTransform(e);
  } else if (drag.mode === 'rot') {
    const a = Math.atan2(p.y - e.y, p.x - e.x);
    e.rot = fx(drag.rot0 + (a - drag.a0) * 180 / Math.PI);
    updateElementTransform(e);
  } else if (drag.mode === 'scale') {
    const d = Math.hypot(p.x - e.x, p.y - e.y);
    e.scale = clamp(fx(drag.scale0 * d / drag.d0), 0.05, 8);
    updateElementTransform(e);
  }
}

function onPointerUp() {
  if (!drag || !state) { drag = null; return; }
  const e = state.elements.find(function (x) { return x.id === drag.id; });
  if (e && (drag.moved || e.rot !== drag.rot0 || e.scale !== drag.scale0)) commit();
  drag = null;
}

/* ============================ text modal ============================ */
let textModalFor = null;

function openTextModal(e) {
  textModalFor = e.id;
  $('textArea').value = e.lines.join('\n');
  $('textModal').classList.remove('hidden');
  setTimeout(function () { $('textArea').focus(); }, 30);
}
function closeTextModal(save) {
  if (save && textModalFor && state) {
    const e = state.elements.find(function (x) { return x.id === textModalFor; });
    if (e) {
      e.lines = $('textArea').value.split('\n');
      renderElements(); renderOverlay(); syncDetailsInputs(); commit();
    }
  }
  textModalFor = null;
  $('textModal').classList.add('hidden');
}

/* ============================ details panel ============================ */
const ROLE_INPUTS = { heading: 'inp-heading', bride: 'inp-bride', groom: 'inp-groom', date: 'inp-date',
  time: 'inp-time', venue: 'inp-venue', address: 'inp-address', message: 'inp-message' };
const DEFAULT_ROLE_POS = {
  heading: { x: 375, y: 208, size: 24 }, message: { x: 375, y: 252, size: 15 },
  bride: { x: 375, y: 402, size: 62 }, groom: { x: 375, y: 526, size: 62 },
  date: { x: 375, y: 650, size: 20 }, time: { x: 375, y: 690, size: 16 },
  venue: { x: 375, y: 744, size: 19 }, address: { x: 375, y: 780, size: 14 }
};

function syncDetailsInputs() {
  Object.keys(ROLE_INPUTS).forEach(function (role) {
    const e = state.elements.find(function (x) { return x.type === 'text' && x.role === role; });
    $(ROLE_INPUTS[role]).value = e ? e.lines.join('\n') : '';
  });
}

function onDetailInput(role) {
  const val = $(ROLE_INPUTS[role]).value;
  let e = state.elements.find(function (x) { return x.type === 'text' && x.role === role; });
  if (!e && val !== '') {
    const pal = THEMES[state.theme].pal;
    const d = DEFAULT_ROLE_POS[role] || { x: 375, y: 500, size: 24 };
    const scripty = role === 'bride' || role === 'groom';
    e = { id: uid(), type: 'text', role: role, lines: [''], x: d.x, y: d.y, rot: 0, scale: 1, opacity: 1,
      font: scripty ? pal.fontName : pal.fontBody, size: d.size, color: pal.text,
      bold: role === 'heading' || role === 'venue', italic: role === 'message',
      align: 'center', ls: role === 'heading' ? 5 : 0, lh: 1.15 };
    state.elements.push(e);
  }
  if (e) {
    e.lines = val === '' ? [' '] : val.split('\n');
    renderElements(); renderOverlay();
  }
}

/* ============================ text panel ============================ */
const TEXT_SWATCHES = ['#333333', '#5c3a44', '#6d1a2d', '#a72633', '#c2527c', '#8f6fc1',
  '#0f766e', '#1f2937', '#f3eeda', '#d4af37', '#e79ab2', '#ffffff'];

function buildFontOptions() {
  $('selFont').innerHTML = FONTS.map(function (f, i) {
    return '<option value="' + i + '">' + f.n + '</option>';
  }).join('');
}

function syncTextPanel() {
  const e = selectedElement();
  const isText = !!(e && e.type === 'text');
  $('textControls').classList.toggle('hidden', !isText);
  $('textPanelHint').classList.toggle('hidden', isText);
  if (!isText) return;
  const sel = $('selFont');
  Array.prototype.slice.call(sel.options).forEach(function (o) { if (o.dataset.custom) o.remove(); });
  const idx = FONTS.findIndex(function (f) { return f.s === e.font; });
  if (idx < 0) {
    const o = document.createElement('option');
    o.value = 'custom'; o.textContent = 'Current font'; o.dataset.custom = '1';
    sel.appendChild(o); sel.value = 'custom';
  } else sel.value = String(idx);
  $('rngSize').value = clamp(e.size, 10, 120); $('lblSize').textContent = Math.round(e.size) + 'px';
  $('togBold').classList.toggle('on', !!e.bold);
  $('togItalic').classList.toggle('on', !!e.italic);
  Array.prototype.slice.call($('segAlign').children).forEach(function (b) {
    b.classList.toggle('on', b.dataset.align === e.align);
  });
  $('rngLs').value = clamp(e.ls, -2, 16); $('lblLs').textContent = fx(e.ls) + 'px';
  $('rngLh').value = clamp(e.lh, 1, 2.2); $('lblLh').textContent = fx(e.lh);
  $('inpTextColor').value = hexOf(e.color);
}

function applyTextStyle(mut) {
  const e = selectedElement();
  if (!e || e.type !== 'text') return;
  mut(e);
  renderElements(); renderOverlay(); syncTextPanel();
}

function buildTextSwatches() {
  $('textColorSwatches').innerHTML = TEXT_SWATCHES.map(function (c) {
    return '<button class="swatch" data-color="' + c + '" style="background:' + c + '" title="' + c + '"></button>';
  }).join('');
}

/* ============================ background panel ============================ */
function defsMarkup() {
  const pal = THEMES[state.theme].pal;
  return '<defs>' +
    '<linearGradient id="mgG1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + pal.bg + '"/><stop offset="1" stop-color="' + pal.primary + '"/></linearGradient>' +
    '<linearGradient id="mgG2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + pal.bgAlt + '"/><stop offset="1" stop-color="' + pal.bg + '"/></linearGradient>' +
    '<linearGradient id="mgG3" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + pal.accent + '"/><stop offset="0.5" stop-color="' + pal.bg + '"/><stop offset="1" stop-color="' + pal.primary + '"/></linearGradient>' +
    '</defs>';
}

function bgImageMarkup() {
  const im = state.bg.image;
  if (!im) return '';
  const sc = Math.max(CANVAS_W / im.w, CANVAS_H / im.h);
  const w = im.w * sc, h = im.h * sc;
  return '<image x="' + fx((CANVAS_W - w) / 2) + '" y="' + fx((CANVAS_H - h) / 2) + '" width="' + fx(w) +
    '" height="' + fx(h) + '" preserveAspectRatio="xMidYMid slice" href="' + esc(im.src) + '" xlink:href="' + esc(im.src) + '"/>';
}

function buildBgPanel() {
  $('editorDefs').innerHTML = defsMarkup();
  const pal = THEMES[state.theme].pal;
  let html = pal.presets.map(function (c) {
    return '<button class="swatch" data-fill="' + c + '" style="background:' + c + '" title="' + c + '"></button>';
  }).join('');
  html += '<button class="swatch" data-fill="url(#mgG1)" style="background:linear-gradient(135deg,' + pal.bg + ',' + pal.primary + ')" title="Gradient"></button>';
  html += '<button class="swatch" data-fill="url(#mgG2)" style="background:linear-gradient(180deg,' + pal.bgAlt + ',' + pal.bg + ')" title="Gradient"></button>';
  html += '<button class="swatch" data-fill="url(#mgG3)" style="background:linear-gradient(90deg,' + pal.accent + ',' + pal.bg + ',' + pal.primary + ')" title="Gradient"></button>';
  html += '<button class="swatch" data-fill="#ffffff" style="background:#ffffff" title="White"></button>';
  html += '<button class="swatch" data-fill="#1c1c22" style="background:#1c1c22" title="Dark"></button>';
  $('bgSwatches').innerHTML = html;
  $('inpBgColor').value = hexOf(state.bg.fill);
}

/* ============================ elements panel ============================ */
let currentElemCat = 'flowers';

function buildElementsPanel() {
  $('elemCats').innerHTML = ELEM_CATS.map(function (c) {
    return '<button class="chip' + (c.id === currentElemCat ? ' active' : '') + '" data-cat="' + c.id + '">' + c.label + '</button>';
  }).join('');
  renderElemGrid();
}

function renderElemGrid() {
  const color = $('inpElemColor').value || '#c2527c';
  const items = Object.keys(GRAPHICS).filter(function (k) { return GRAPHICS[k].cat === currentElemCat; });
  $('elemGrid').innerHTML = items.map(function (k) {
    return '<button class="elem-item" data-gid="' + k + '" title="' + GRAPHICS[k].n + '">' + graphicThumbSVG(k, color) + '</button>';
  }).join('');
}

function addGraphic(gid) {
  const g = GRAPHICS[gid];
  const e = { id: uid(), type: 'graphic', gid: gid, color: $('inpElemColor').value || '#c2527c',
    x: CANVAS_W / 2 + (Math.random() * 60 - 30), y: CANVAS_H / 2 + (Math.random() * 60 - 30),
    rot: 0, scale: g.box <= 130 ? 1.6 : 1.05, opacity: 1 };
  state.elements.push(e);
  select(e.id); renderElements(); renderOverlay(); commit();
  toast('Added "' + g.n + '" — drag it anywhere on the invitation');
}

/* ============================ history (undo / redo) ============================ */
function snapshot() { return JSON.stringify({ bg: state.bg, elements: state.elements }); }
function commit() {
  history = history.slice(0, hIndex + 1);
  history.push(snapshot());
  if (history.length > 40) history.shift();
  hIndex = history.length - 1;
  updateUndoBtns();
}
function updateUndoBtns() {
  $('btnUndo').disabled = hIndex <= 0;
  $('btnRedo').disabled = hIndex >= history.length - 1;
}
function applySnapshot(s) {
  const o = JSON.parse(s);
  state.bg = o.bg;
  state.elements = o.elements;
  renderAll(); syncDetailsInputs();
}
function undo() { if (hIndex > 0) { hIndex--; applySnapshot(history[hIndex]); updateUndoBtns(); } }
function redo() { if (hIndex < history.length - 1) { hIndex++; applySnapshot(history[hIndex]); updateUndoBtns(); } }

/* ============================ export: PNG / PDF ============================ */
function buildExportSVG(pxScale) {
  const body = defsMarkup() +
    '<rect width="' + CANVAS_W + '" height="' + CANVAS_H + '" fill="#ffffff"/>' +
    '<rect width="' + CANVAS_W + '" height="' + CANVAS_H + '" fill="' + (state.bg.fill || '#ffffff') + '"/>' +
    bgImageMarkup() + (state.decor || '') +
    state.elements.map(function (e) { return elementMarkup(e, true); }).join('');
  return '<svg xmlns="' + SVGNS + '" xmlns:xlink="' + XLINKNS + '" width="' + (CANVAS_W * pxScale) +
    '" height="' + (CANVAS_H * pxScale) + '" viewBox="0 0 ' + CANVAS_W + ' ' + CANVAS_H + '">' + body + '</svg>';
}

function downloadDataUrl(dataUrl, name) {
  const a = document.createElement('a');
  a.href = dataUrl; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
}

function downloadBlob(bytes, name, mime) {
  const blob = new Blob([bytes], { type: mime });
  const url = URL.createObjectURL(blob);
  downloadDataUrl(url, name);
  setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
}

/* minimal PDF writer — single page with the invitation as a JPEG image */
function buildPdfBytes(jpegB64, wpx, hpx) {
  const W = (wpx * 72 / 96).toFixed(2), H = (hpx * 72 / 96).toFixed(2);
  const jpeg = atob(jpegB64);
  const content = 'q ' + W + ' 0 0 ' + H + ' 0 0 cm /Im0 Do Q';
  const parts = [];
  let pos = 0;
  const offsets = {};
  function w(s) { parts.push(s); pos += s.length; }
  w('%PDF-1.4\n%\u00E2\u00E3\u00CF\u00D3\n');
  offsets[1] = pos; w('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  offsets[2] = pos; w('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  offsets[3] = pos; w('3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H +
    '] /Resources << /XObject << /Im0 4 0 R >> /ProcSet [/PDF /ImageC] >> /Contents 5 0 R >>\nendobj\n');
  offsets[4] = pos; w('4 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + wpx + ' /Height ' + hpx +
    ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length +
    ' >>\nstream\n' + jpeg + '\nendstream\nendobj\n');
  offsets[5] = pos; w('5 0 obj\n<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream\nendobj\n');
  const xrefPos = pos;
  let xref = 'xref\n0 6\n0000000000 65535 f \n';
  for (let i = 1; i <= 5; i++) xref += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  w(xref);
  w('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF');
  const all = parts.join('');
  const bytes = new Uint8Array(all.length);
  for (let i = 0; i < all.length; i++) bytes[i] = all.charCodeAt(i) & 0xFF;
  return bytes;
}

function exportInvitation(kind) {
  if (!state) return;
  toast('Preparing your download…');
  const pxScale = 2;
  const svgStr = buildExportSVG(pxScale);
  const img = new Image();
  img.onload = function () {
    try {
      const cw = CANVAS_W * pxScale, ch = CANVAS_H * pxScale;
      const canvas = document.createElement('canvas');
      canvas.width = cw; canvas.height = ch;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(img, 0, 0, cw, ch);
      const stamp = new Date().toISOString().slice(0, 10);
      if (kind === 'png') {
        downloadDataUrl(canvas.toDataURL('image/png'), 'mayura-invitation-' + stamp + '.png');
        toast('✅ PNG saved — check your downloads');
      } else {
        const b64 = canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
        const bytes = buildPdfBytes(b64, cw, ch);
        downloadBlob(bytes, 'mayura-invitation-' + stamp + '.pdf', 'application/pdf');
        toast('✅ PDF saved — check your downloads');
      }
    } catch (err) {
      toast('Sorry — export failed. Please try again.');
    }
  };
  img.onerror = function () { toast('Sorry — export failed. Please try again.'); };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
}

/* ============================ toast ============================ */
let toastTimer = null;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
}

/* ============================ file helpers ============================ */
function readFileAsImage(file, cb) {
  const reader = new FileReader();
  reader.onload = function () {
    const img = new Image();
    img.onload = function () { cb({ src: reader.result, w: img.naturalWidth, h: img.naturalHeight }); };
    img.onerror = function () { toast('Could not read that image file.'); };
    img.src = reader.result;
  };
  reader.onerror = function () { toast('Could not read that file.'); };
  reader.readAsDataURL(file);
}

/* ============================ tabs ============================ */
function selectTab(name) {
  Array.prototype.slice.call(document.querySelectorAll('#editorTabs .tab')).forEach(function (b) {
    b.classList.toggle('active', b.dataset.tab === name);
  });
  Array.prototype.slice.call(document.querySelectorAll('.panel')).forEach(function (p) {
    p.classList.toggle('active', p.dataset.panel === name);
  });
}

/* ============================ bindings & boot ============================ */
function bindEditorUI() {
  /* topbar */
  $('btnUndo').addEventListener('click', undo);
  $('btnRedo').addEventListener('click', redo);
  $('btnDelete').addEventListener('click', deleteSelected);
  $('btnDownloadPng').addEventListener('click', function () { exportInvitation('png'); });
  $('btnDownloadPdf').addEventListener('click', function () { exportInvitation('pdf'); });

  /* tabs */
  $('editorTabs').addEventListener('click', function (ev) {
    const b = ev.target.closest('.tab');
    if (b) selectTab(b.dataset.tab);
  });

  /* canvas interactions */
  const svg = $('editorSvg');
  svg.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  svg.addEventListener('dblclick', function (ev) {
    const elNode = ev.target.closest ? ev.target.closest('[data-id]') : null;
    if (!elNode || !state) return;
    const e = state.elements.find(function (x) { return x.id === elNode.getAttribute('data-id'); });
    if (e && e.type === 'text') { select(e.id); openTextModal(e); }
  });

  /* keyboard */
  document.addEventListener('keydown', function (ev) {
    const modalOpen = !$('textModal').classList.contains('hidden');
    if (modalOpen) {
      if (ev.key === 'Escape') closeTextModal(false);
      return;
    }
    if (!state || views.editor.classList.contains('hidden')) return;
    const tag = document.activeElement ? document.activeElement.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if ((ev.key === 'Delete' || ev.key === 'Backspace') && selectedId) { ev.preventDefault(); deleteSelected(); }
    else if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') { ev.preventDefault(); ev.shiftKey ? redo() : undo(); }
    else if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'y') { ev.preventDefault(); redo(); }
    else if (selectedId && ev.key.indexOf('Arrow') === 0) {
      const e = selectedElement(); if (!e) return;
      const step = ev.shiftKey ? 10 : 2;
      if (ev.key === 'ArrowLeft') e.x -= step; else if (ev.key === 'ArrowRight') e.x += step;
      else if (ev.key === 'ArrowUp') e.y -= step; else e.y += step;
      updateElementTransform(e); commit();
      ev.preventDefault();
    }
  });

  /* text modal */
  $('textSave').addEventListener('click', function () { closeTextModal(true); });
  $('textCancel').addEventListener('click', function () { closeTextModal(false); });
  $('textModal').addEventListener('pointerdown', function (ev) {
    if (ev.target === $('textModal')) closeTextModal(false);
  });

  /* details */
  Object.keys(ROLE_INPUTS).forEach(function (role) {
    const inp = $(ROLE_INPUTS[role]);
    inp.addEventListener('input', function () { onDetailInput(role); });
    inp.addEventListener('change', commit);
  });

  /* text styling */
  $('btnEditText').addEventListener('click', function () {
    const e = selectedElement();
    if (e && e.type === 'text') openTextModal(e);
  });
  $('selFont').addEventListener('change', function () {
    if (this.value === 'custom') return;
    const f = FONTS[+this.value];
    if (f) { applyTextStyle(function (e) { e.font = f.s; }); commit(); }
  });
  $('rngSize').addEventListener('input', function () {
    applyTextStyle(function (e) { e.size = +this.value; }.bind(this));
    $('lblSize').textContent = this.value + 'px';
  });
  $('rngSize').addEventListener('change', commit);
  $('togBold').addEventListener('click', function () { applyTextStyle(function (e) { e.bold = !e.bold; }); commit(); });
  $('togItalic').addEventListener('click', function () { applyTextStyle(function (e) { e.italic = !e.italic; }); commit(); });
  $('segAlign').addEventListener('click', function (ev) {
    const b = ev.target.closest('button'); if (!b) return;
    applyTextStyle(function (e) { e.align = b.dataset.align; }); commit();
  });
  $('rngLs').addEventListener('input', function () {
    applyTextStyle(function (e) { e.ls = +this.value; }.bind(this));
    $('lblLs').textContent = (+this.value) + 'px';
  });
  $('rngLs').addEventListener('change', commit);
  $('rngLh').addEventListener('input', function () {
    applyTextStyle(function (e) { e.lh = +this.value; }.bind(this));
    $('lblLh').textContent = fx(+this.value);
  });
  $('rngLh').addEventListener('change', commit);
  $('inpTextColor').addEventListener('input', function () {
    applyTextStyle(function (e) { e.color = this.value; }.bind(this));
  });
  $('inpTextColor').addEventListener('change', commit);
  $('textColorSwatches').addEventListener('click', function (ev) {
    const b = ev.target.closest('.swatch'); if (!b) return;
    applyTextStyle(function (e) { e.color = b.dataset.color; }); commit();
    $('inpTextColor').value = hexOf(b.dataset.color);
  });

  /* background */
  $('inpBgColor').addEventListener('input', function () {
    state.bg.fill = this.value; renderBase();
  });
  $('inpBgColor').addEventListener('change', commit);
  $('bgSwatches').addEventListener('click', function (ev) {
    const b = ev.target.closest('.swatch'); if (!b) return;
    state.bg.fill = b.dataset.fill;
    renderBase(); commit();
    if (b.dataset.fill.charAt(0) === '#') $('inpBgColor').value = hexOf(b.dataset.fill);
  });
  $('btnBgUpload').addEventListener('click', function () { $('fileBg').click(); });
  $('fileBg').addEventListener('change', function () {
    if (this.files && this.files[0]) {
      const f = this.files[0];
      readFileAsImage(f, function (im) {
        state.bg.image = { src: im.src, w: im.w, h: im.h };
        renderBase(); commit();
        toast('Background image applied');
      });
      this.value = '';
    }
  });
  $('btnBgRemove').addEventListener('click', function () {
    state.bg.image = null; renderBase(); commit();
  });

  /* elements */
  $('inpElemColor').addEventListener('input', function () {
    renderElemGrid();
    const e = selectedElement();
    if (e && e.type === 'graphic') { e.color = this.value; renderElements(); renderOverlay(); }
  });
  $('inpElemColor').addEventListener('change', commit);
  $('elemColorSwatches').innerHTML = TEXT_SWATCHES.slice(0, 10).map(function (c) {
    return '<button class="swatch" data-color="' + c + '" style="background:' + c + '" title="' + c + '"></button>';
  }).join('');
  $('elemColorSwatches').addEventListener('click', function (ev) {
    const b = ev.target.closest('.swatch'); if (!b) return;
    $('inpElemColor').value = b.dataset.color;
    renderElemGrid();
    const e = selectedElement();
    if (e && e.type === 'graphic') { e.color = b.dataset.color; renderElements(); renderOverlay(); commit(); }
  });
  $('elemCats').addEventListener('click', function (ev) {
    const b = ev.target.closest('.chip'); if (!b) return;
    currentElemCat = b.dataset.cat;
    Array.prototype.slice.call($('elemCats').children).forEach(function (c) {
      c.classList.toggle('active', c.dataset.cat === currentElemCat);
    });
    renderElemGrid();
  });
  $('elemGrid').addEventListener('click', function (ev) {
    const b = ev.target.closest('.elem-item'); if (!b) return;
    addGraphic(b.dataset.gid);
  });

  /* images */
  $('btnImgUpload').addEventListener('click', function () { $('fileImage').click(); });
  $('fileImage').addEventListener('change', function () {
    if (this.files && this.files[0]) {
      const f = this.files[0];
      readFileAsImage(f, function (im) {
        const maxD = 420;
        const sc = Math.min(1, maxD / Math.max(im.w, im.h));
        const e = { id: uid(), type: 'image', src: im.src, w: Math.round(im.w * sc), h: Math.round(im.h * sc),
          x: CANVAS_W / 2, y: CANVAS_H / 2 - 40, rot: 0, scale: 1, opacity: 1 };
        state.elements.push(e);
        select(e.id); renderElements(); renderOverlay(); commit();
        toast('Image added — drag to position, corner handle to resize');
      });
      this.value = '';
    }
  });
}

function boot() {
  buildHomeTiles();
  window.addEventListener('hashchange', route);
  $('templateGrid').addEventListener('click', function (ev) {
    const b = ev.target.closest('[data-choose]');
    if (b) location.hash = '#editor/' + b.getAttribute('data-choose');
  });
  bindEditorUI();
  route();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

/* tiny debug/test hooks (harmless in production, used for automated QA) */
window.MayuraTest = {
  getState: function () { return state; },
  exportPngDataUrl: function () {
    return new Promise(function (resolve) {
      const img = new Image();
      img.onload = function () {
        const cw = CANVAS_W * 2, ch = CANVAS_H * 2;
        const canvas = document.createElement('canvas');
        canvas.width = cw; canvas.height = ch;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(img, 0, 0, cw, ch);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(buildExportSVG(2));
    });
  },
  exportPdfBytes: function () {
    return new Promise(function (resolve) {
      window.MayuraTest.exportPngDataUrl().then(function (png) {
        /* re-render as jpeg via same svg */
        const img = new Image();
        img.onload = function () {
          const cw = CANVAS_W * 2, ch = CANVAS_H * 2;
          const canvas = document.createElement('canvas');
          canvas.width = cw; canvas.height = ch;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cw, ch);
          ctx.drawImage(img, 0, 0, cw, ch);
          const b64 = canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
          resolve(buildPdfBytes(b64, cw, ch));
        };
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(buildExportSVG(2));
      });
    });
  }
};

})();

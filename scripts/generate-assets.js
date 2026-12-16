/**
 * Generates Compare Ghana brand assets (PNG) without external deps.
 * Run: node scripts/generate-assets.js
 *
 * Design: deep green (#0B6E4F) field with a gold (#F5A623) "compare" glyph —
 * three ascending bars suggesting price comparison.
 */
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');

const GREEN = [0x0b, 0x6e, 0x4f];
const GREEN_DARK = [0x08, 0x4f, 0x39];
const GOLD = [0xf5, 0xa6, 0x23];
const WHITE = [0xff, 0xff, 0xff];

/* ------------------------- minimal PNG encoder ------------------------ */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/** pixels: Uint8Array RGBA, width*height*4 */
function encodePNG(width, height, pixels) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type RGBA
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 4);
    raw[rowStart] = 0; // filter: none
    Buffer.from(pixels.buffer, y * width * 4, width * 4).copy(raw, rowStart + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

/* ------------------------------ canvas -------------------------------- */

function createCanvas(size) {
  const px = new Uint8Array(size * size * 4);
  return {
    size,
    set(x, y, [r, g, b, a = 255]) {
      if (x < 0 || y < 0 || x >= size || y >= size) return;
      const i = (y * size + x) * 4;
      px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a;
    },
    fillRect(x, y, w, h, color) {
      for (let yy = y; yy < y + h; yy++)
        for (let xx = x; xx < x + w; xx++) this.set(xx, yy, color);
    },
    /** filled rounded rect, radius in px */
    roundRect(x, y, w, h, r, color) {
      for (let yy = y; yy < y + h; yy++) {
        for (let xx = x; xx < x + w; xx++) {
          const cx = Math.min(Math.max(xx, x + r), x + w - r - 1);
          const cy = Math.min(Math.max(yy, y + r), y + h - r - 1);
          const dx = xx - cx, dy = yy - cy;
          if (dx * dx + dy * dy <= r * r) this.set(xx, yy, color);
        }
      }
    },
    /** filled circle */
    circle(cx, cy, rad, color) {
      for (let y = cy - rad; y <= cy + rad; y++)
        for (let x = cx - rad; x <= cx + rad; x++) {
          const dx = x - cx, dy = y - cy;
          if (dx * dx + dy * dy <= rad * rad) this.set(x, y, color);
        }
    },
    pixels: px,
  };
}

function solidBg(c, color) {
  for (let i = 0; i < c.pixels.length; i += 4) {
    c.pixels[i] = color[0]; c.pixels[i + 1] = color[1];
    c.pixels[i + 2] = color[2]; c.pixels[i + 3] = 255;
  }
}

/** The "compare" glyph: three ascending rounded bars + a gold trend arrow. */
function drawGlyph(c, cx, cy, scale, barColor, arrowColor) {
  const bw = Math.round(0.16 * scale);   // bar width
  const gap = Math.round(0.10 * scale);  // gap between bars
  const heights = [0.34, 0.5, 0.66].map((f) => Math.round(f * scale));
  const totalW = heights.length * bw + (heights.length - 1) * gap;
  let x = cx - totalW / 2;
  const baseY = cy + scale * 0.36;
  heights.forEach((h, i) => {
    const col = i === 1 ? arrowColor : barColor;
    c.roundRect(Math.round(x), Math.round(baseY - h), bw, h, Math.round(bw * 0.28), col);
    x += bw + gap;
  });
  // small gold dot above tallest bar = "best price" marker
  const topX = cx + totalW / 2 - bw - gap / 2;
  c.circle(Math.round(topX), Math.round(baseY - heights[2] - scale * 0.07), Math.round(scale * 0.045), arrowColor);
}

function subtleGrid(c, color, step) {
  for (let x = 0; x < c.size; x += step)
    for (let y = 0; y < c.size; y += step) c.set(x, y, color);
}

/* -------------------------------- assets ------------------------------ */

const assetsDir = path.join(__dirname, '..', 'assets');
const out = (name, c) => {
  fs.writeFileSync(path.join(assetsDir, name), encodePNG(c.size, c.size, c.pixels));
  console.log('wrote', name);
};

// 1. App icon — full-bleed green with subtle darker grid + glyph
{
  const c = createCanvas(1024);
  solidBg(c, GREEN);
  subtleGrid(c, [...GREEN_DARK, 60], 64);
  drawGlyph(c, 512, 470, 560, WHITE, GOLD);
  out('icon.png', c);
}

// 2. Android adaptive foreground — glyph only, centred with safe padding
{
  const c = createCanvas(1024);
  drawGlyph(c, 512, 512, 620, WHITE, GOLD);
  out('android-icon-foreground.png', c);
}

// 3. Android adaptive background — solid brand green
{
  const c = createCanvas(1024);
  solidBg(c, GREEN);
  out('android-icon-background.png', c);
}

// 4. Android monochrome — glyph silhouette in white (system tints it)
{
  const c = createCanvas(1024);
  drawGlyph(c, 512, 512, 620, WHITE, WHITE);
  out('android-icon-monochrome.png', c);
}

// 5. Splash icon — glyph on transparent (splash bg set in app.json)
{
  const c = createCanvas(1024);
  drawGlyph(c, 512, 512, 560, GREEN, GOLD);
  out('splash-icon.png', c);
}

// 6. Favicon — mini version
{
  const c = createCanvas(64);
  solidBg(c, GREEN);
  drawGlyph(c, 32, 30, 40, WHITE, GOLD);
  out('favicon.png', c);
}

console.log('Done.');

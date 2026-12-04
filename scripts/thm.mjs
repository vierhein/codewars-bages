// Restyle the TryHackMe badge: replace its dark grey background with the same white card
// as the Codewars badges and turn light text dark so it stays readable.
import { decodePng, encodePng } from './png.mjs';
import { DIGITS, DIGIT_W, DIGIT_H, GLYPHS, TEXT_W, TEXT_H, TEXT_LEFT, TEXT_TOP } from './digits.mjs';

const BG = [52, 60, 66];          // TryHackMe badge background (#343C42)
const CARD = [255, 255, 255];     // card fill, same as Codewars badges
const BORDER = [228, 226, 224];   // #e4e2e0
const TEXT = [51, 51, 51];        // #333
const DIGIT = [166, 168, 171];    // colour of the numbers in the original badge
const NUMBER_TOP = 24;            // top row of the digit cells in the original badge
const RADIUS = 8;
const AVATAR_MARGIN = 6;           // gap between the avatar and the card edge

const lum = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;
const sat = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b);
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** Coverage (0..1) of a rounded rectangle at pixel centre x,y. Negative distance = inside. */
function roundedRectDistance(x, y, w, h, r) {
  const cx = Math.min(Math.max(x, r), w - r);
  const cy = Math.min(Math.max(y, r), h - r);
  return Math.hypot(x - cx, y - cy) - r;
}

/** Bounding circle of the avatar, found by its green ring. */
function findAvatar({ width, height, data }) {
  let minX = width, maxX = -1, minY = height, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width / 3; x++) {
      const i = (y * width + x) * 4;
      const [r, g, b] = data.subarray(i, i + 3);
      if (g > 150 && g - r > 40 && g - b > 100) {
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      }
    }
  }
  if (maxX < 0) return null;
  return { cx: (minX + maxX + 1) / 2, cy: (minY + maxY + 1) / 2, r: (maxX - minX + 1) / 2 };
}

/**
 * In the original badge the TryHackMe cloud logo (bottom-right) overlaps the last number.
 * Widen the image by `shift` px and move the logo right. The logo outline is bright white
 * while the digits are grey, so overlapping pixels are split by brightness.
 */
function moveLogo({ width: w, height: h, data }, shift) {
  const W = w + shift;
  const out = new Uint8Array(W * h * 4);
  const bgPixel = [...BG, 255];
  for (let i = 0; i < out.length; i += 4) out.set(bgPixel, i);

  const at = (x, y) => (y * w + x) * 4;
  const px = (x, y) => [data[at(x, y)], data[at(x, y) + 1], data[at(x, y) + 2]];
  const isBg = (x, y) => data[at(x, y) + 3] < 128 || dist(px(x, y), BG) < 25;
  const bright = (x, y) => !isBg(x, y) && lum(px(x, y)) > 185;

  const box = { x0: w - 32, x1: w - 6, y0: 29, y1: h - 5 }; // logo area
  const overlapEnd = 35;                                       // rows below are logo only
  const isLogo = (x, y) => {
    if (x < box.x0 || x > box.x1 || y < box.y0 || y > box.y1 || isBg(x, y)) return false;
    if (y >= overlapEnd || bright(x, y)) return true;
    // dark anti-aliasing next to the bright outline belongs to the logo too
    if (lum(px(x, y)) >= 130) return false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (bright(x + dx, y + dy)) return true;
    return false;
  };

  const number = readHiddenNumber({ width: w, height: h, data }, isBg, bright);

  // First everything except the logo, then the logo on top at its new place
  const logo = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = at(x, y);
      if (data[i + 3] < 128) continue;                          // rounded corners: card is redrawn anyway
      if (isLogo(x, y)) logo.push([x, y]);
      else if (x < box.x1) out.set(data.subarray(i, i + 4), (y * W + x) * 4);
    }
  }
  if (number) drawNumber({ width: W, data: out }, number);
  for (const [x, y] of logo) out.set(data.subarray(at(x, y), at(x, y) + 4), (y * W + x + shift) * 4);
  return { width: W, height: h, data: out };
}

const glyphAlpha = (off, d, x, y) => parseInt(DIGITS[off][d][y * DIGIT_W + x], 16) / 15;

/**
 * Read the number partly hidden under the logo by matching digit glyphs against the pixels
 * the logo does not cover. Returns null if it cannot be read confidently.
 */
function readHiddenNumber({ width: w, data }, isBg, bright) {
  const at = (x, y) => (y * w + x) * 4;
  const px = (x, y) => [data[at(x, y)], data[at(x, y) + 1], data[at(x, y) + 2]];
  const ink = (x, y) => !isBg(x, y) && !bright(x, y) && sat(px(x, y)) < 40;
  const coverage = (x, y) => clamp01((lum(px(x, y)) - lum(BG)) / (lum(DIGIT) - lum(BG)));
  const hidden = (x, y) => {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (bright(x + dx, y + dy)) return true;
    return false;
  };
  // digit tops (first 4 rows) are never covered by the logo
  const columnHasInk = (x) => [0, 1, 2, 3].some((r) => ink(x, NUMBER_TOP + 1 + r));

  // the number starts after the coloured target icon
  let start = w - 60;
  for (let x = w - 60; x < w - 25; x++) {
    for (let y = NUMBER_TOP; y < NUMBER_TOP + DIGIT_H; y++) {
      if (!isBg(x, y) && sat(px(x, y)) >= 40) start = x + 2;
    }
  }
  while (start < w - 20 && !columnHasInk(start)) start++;
  if (start >= w - 20) return null;

  const glyphs = [];
  for (let gx = start - 2; glyphs.length < 6; gx += DIGIT_W) {
    if (![...Array(DIGIT_W).keys()].some((k) => columnHasInk(gx + 1 + k))) break;
    let best = { err: Infinity };
    for (const off of Object.keys(DIGITS)) {
      for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          for (let d = 0; d < 10; d++) {
            let err = 0, n = 0;
            for (let y = 0; y < DIGIT_H; y++) {
              for (let x = 0; x < DIGIT_W; x++) {
                const X = gx + dx + x, Y = NUMBER_TOP + dy + y;
                if (hidden(X, Y)) continue;
                err += (coverage(X, Y) - glyphAlpha(off, d, x, y)) ** 2; n++;
              }
            }
            err = (err / n) * DIGIT_W * DIGIT_H;
            if (err < best.err) best = { err, d, x: gx + dx, y: NUMBER_TOP + dy, off };
          }
        }
      }
    }
    if (best.err > 2) {
      console.warn('TryHackMe badge: could not read the number under the logo, leaving it as is');
      return null;
    }
    glyphs.push(best);
    gx = best.x;
  }
  return glyphs.length ? { glyphs, x0: start - 2, x1: glyphs.at(-1).x + DIGIT_W + 1 } : null;
}

/** Erase the damaged number and draw it again from the glyph templates. */
function drawNumber({ width: W, data }, { glyphs, x0, x1 }) {
  for (let y = NUMBER_TOP - 1; y <= NUMBER_TOP + DIGIT_H + 1; y++) {
    for (let x = x0; x <= x1; x++) data.set([...BG, 255], (y * W + x) * 4);
  }
  for (const g of glyphs) {
    for (let y = 0; y < DIGIT_H; y++) {
      for (let x = 0; x < DIGIT_W; x++) {
        const i = ((g.y + y) * W + g.x + x) * 4;
        const c = mix([data[i], data[i + 1], data[i + 2]], DIGIT, glyphAlpha(g.off, g.d, x, y));
        data.set([...c.map(Math.round), 255], i);
      }
    }
  }
}

/** Bilinear sample of an RGBA image at fractional pixel coordinates. */
function sample({ width: w, height: h, data }, fx, fy) {
  const x0 = Math.max(0, Math.min(w - 1, Math.floor(fx))), y0 = Math.max(0, Math.min(h - 1, Math.floor(fy)));
  const x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1);
  const tx = clamp01(fx - x0), ty = clamp01(fy - y0);
  const px = (x, y) => data.subarray((y * w + x) * 4, (y * w + x) * 4 + 4);
  const top = mix([...px(x0, y0)], [...px(x1, y0)], tx);
  const bottom = mix([...px(x0, y1)], [...px(x1, y1)], tx);
  return mix(top, bottom, ty);
}

const SPACE_W = 4;                // narrower than a monospace space (8 px)
const advance = (ch) => (ch === ' ' ? SPACE_W : DIGIT_W);
const textWidth = (text) => [...text].reduce((sum, ch) => sum + advance(ch), 0);

/** Where the points number (between the trophy and the door icons) is in the original badge. */
function findPoints({ width: w, height: h, data }) {
  const at = (x, y) => (y * w + x) * 4;
  const px = (x, y) => [data[at(x, y)], data[at(x, y) + 1], data[at(x, y) + 2]];
  const isBg = (x, y) => data[at(x, y) + 3] < 128 || dist(px(x, y), BG) < 25;
  const rows = [...Array(DIGIT_H).keys()].map((r) => NUMBER_TOP + r);
  const icon = (x) => rows.some((y) => !isBg(x, y) && sat(px(x, y)) >= 40);
  const ink = (x) => rows.some((y) => !isBg(x, y) && sat(px(x, y)) < 40);

  let x = h;                                        // skip the avatar
  while (x < w && !icon(x)) x++;                    // trophy starts
  while (x < w && icon(x)) x++;                     // trophy ends
  let x0 = -1, x1 = -1;
  for (; x < w && !icon(x); x++) if (ink(x)) { if (x0 < 0) x0 = x; x1 = x + 1; }
  if (x0 < 0 || x >= w) return null;
  return { x0, x1, cells: Math.round((x1 - x0) / DIGIT_W) };
}

/**
 * Replace the points number with `text`, moving the rest of the stats row (up to the logo)
 * right or left so the spacing stays the same.
 */
function replacePoints({ width: W, height: h, data }, points, text, delta, logoX) {
  const out = new Uint8Array(data);
  const cellX = points.x0 - 2;
  for (let y = NUMBER_TOP - 4; y <= NUMBER_TOP + DIGIT_H + 3; y++) {
    for (let x = cellX; x < logoX; x++) {
      const i = (y * W + x) * 4;
      if (x < points.x1 + Math.max(delta, 0) + 1) out.set([...BG, 255], i);
      else {
        const s = (y * W + x - delta) * 4;
        out.set(x - delta < points.x1 + 1 ? [...BG, 255] : data.subarray(s, s + 4), i);
      }
    }
  }
  let penX = cellX;
  for (const ch of text) {
    const glyph = GLYPHS[ch] ?? GLYPHS['?'];
    for (let y = 0; y < TEXT_H; y++) {
      for (let x = 0; x < TEXT_W; x++) {
        const a = parseInt(glyph[y * TEXT_W + x], 16) / 15;
        if (!a) continue;
        const i = ((NUMBER_TOP + TEXT_TOP + y) * W + penX + TEXT_LEFT + x) * 4;
        out.set([...mix([out[i], out[i + 1], out[i + 2]], DIGIT, a).map(Math.round), 255], i);
      }
    }
    penX += advance(ch);
  }
  return { width: W, height: h, data: out };
}

/**
 * Make every gap between the items of the stats row from `fromX` to `logoX` `by` px narrower
 * (gaps inside numbers are left alone), then pull the logo and the card edge left as well.
 */
function tightenRow({ width: W, height: h, data }, fromX, logoX, by) {
  const y0 = NUMBER_TOP - 4, y1 = NUMBER_TOP + DIGIT_H + 3;
  const at = (x, y) => (y * W + x) * 4;
  const isBg = (x, y) => dist([data[at(x, y)], data[at(x, y) + 1], data[at(x, y) + 2]], BG) < 25;
  const used = (x) => { for (let y = y0; y <= y1; y++) if (!isBg(x, y)) return true; return false; };

  // new x for every source column of the row
  const map = new Map();
  let nx = fromX, gap = 0;
  for (let x = fromX; x < logoX; x++) {
    if (used(x)) {
      if (gap > by + 2) nx -= by;                   // a gap between items, not inside a number
      gap = 0;
      map.set(x, nx++);
    } else { gap++; map.set(x, nx++); }
  }
  const total = logoX - nx;
  const out = new Uint8Array((W - total) * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < W - total; x++) out.set([...BG, 255], (y * (W - total) + x) * 4);
    for (let x = 0; x < W; x++) {
      let tx = x;
      if (x >= logoX) tx = x - total;
      else if (x >= fromX && y >= y0 && y <= y1) tx = map.get(x);
      else if (x >= logoX - total && x >= fromX) continue; // columns cut off at the right of the row
      if (tx < 0 || tx >= W - total) continue;
      const t = (y * (W - total) + tx) * 4;
      if (x >= fromX && x < logoX && y >= y0 && y <= y1 && isBg(x, y)) continue; // keep the moved items intact
      out.set(data.subarray(at(x, y), at(x, y) + 4), t);
    }
  }
  return { width: W - total, height: h, data: out };
}

export function restyleThmBadge(pngBuffer, { logoShift = 22, pointsText, rowTighten = 0 } = {}) {
  const original = decodePng(pngBuffer);
  const points = pointsText ? findPoints(original) : null;
  if (pointsText && !points) console.warn('TryHackMe badge: points number not found, keeping it');
  const delta = points ? textWidth(pointsText) - points.cells * DIGIT_W : 0;
  let img = moveLogo(original, logoShift + delta);
  const logoX = original.width - 32 + logoShift + delta;
  if (points) {
    img = replacePoints(img, points, pointsText, delta, logoX);
    // tighten the gaps after the replacement text
    if (rowTighten) img = tightenRow(img, points.x0 - 2 + textWidth(pointsText) - DIGIT_W, logoX, rowTighten);
  }
  const { width: w, height: h, data } = img;
  const avatar = findAvatar(img);
  const small = { cx: h / 2, cy: h / 2, r: h / 2 - AVATAR_MARGIN }; // smaller avatar, same left/top margin
  const out = new Uint8Array(data.length);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const p = [data[i], data[i + 1], data[i + 2]];
      const alpha = data[i + 3] / 255;

      // Card background with a 1px border and anti-aliased rounded corners
      const d = roundedRectDistance(x + 0.5, y + 0.5, w, h, RADIUS);
      const shape = clamp01(0.5 - d);                 // inside the card at all
      const fill = clamp01(-0.5 - d);                 // inside the border
      let color = mix(BORDER, CARD, fill);
      let a = shape;

      const oldAd = avatar && Math.hypot(x + 0.5 - avatar.cx, y + 0.5 - avatar.cy) - avatar.r;
      const newAd = avatar && Math.hypot(x + 0.5 - small.cx, y + 0.5 - small.cy) - small.r;
      if (avatar && newAd < 1) {
        // Avatar, scaled down so it sits inside the card: sample the original, anti-alias the edge
        const k = avatar.r / small.r;
        const src = sample(img, avatar.cx + (x + 0.5 - small.cx) * k - 0.5, avatar.cy + (y + 0.5 - small.cy) * k - 0.5);
        color = mix(color, src.slice(0, 3), (src[3] / 255) * clamp01(0.5 - newAd));
      } else if (avatar && oldAd < 1) {
        // where the full-size avatar used to be: just the card
      } else if (shape > 0 && alpha > 0) {
        const delta = dist(p, BG);
        if (sat(p) > 40 && delta > 30) {
          // Coloured icon: un-blend from the dark background and keep its colour
          const t = clamp01(delta / 90);
          const fg = p.map((v, k) => clamp01((v - BG[k] * (1 - t)) / t / 255) * 255);
          color = mix(color, fg, t);
        } else if (lum(p) > lum(BG)) {
          // Light text: draw it dark, with opacity from its brightness
          color = mix(color, TEXT, clamp01((lum(p) - lum(BG)) / (255 - lum(BG))));
        }
        // anything darker than the background (shadows) disappears
      }

      out[i] = Math.round(color[0]); out[i + 1] = Math.round(color[1]);
      out[i + 2] = Math.round(color[2]); out[i + 3] = Math.round(a * 255);
    }
  }
  return encodePng({ width: w, height: h, data: out });
}

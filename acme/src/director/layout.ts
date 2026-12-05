/**
 * Typographic composition of one lyric line inside the TikTok safe zone. Words are placed as whole,
 * shaped units (never letters), right-to-left, with size driven by meaning (hero / weight).
 */
import type {Line} from '../engine/types';
import type {FontId} from '../engine/fonts';
import {FONTS} from '../engine/fonts';
import type {LayoutKind} from './profiles';

export type Measure = (text: string, family: string, weight: number, size: number) => number;
export type WordBox = {x: number; y: number; size: number; font: FontId; weight: number; rotate: number; minor: boolean};
export type LineLayout = {kind: LayoutKind; words: WordBox[]};

/** 1080x1920 TikTok/Reels safe area: clear of the top bar, right action column and bottom caption. */
export const SAFE = {left: 80, right: 940, top: 250, bottom: 1500};
const W = SAFE.right - SAFE.left;
const CX = (SAFE.left + SAFE.right) / 2;

const MINOR = new Set('في من على عن الى إلى إن أن لا لم لن ما يا و ثم أو لي لك له مع كل قد'.split(' '));

type Fonts = {body: [FontId, number]; hero: [FontId, number]; minor: [FontId, number]};

export function layoutLine(line: Line, kind: LayoutKind, fonts: Fonts, maxSize: number, anchorY: number, measure: Measure): LineLayout {
  const n = line.words.length;
  const fontOf = (i: number): [FontId, number] => (i === line.hero ? fonts.hero : MINOR.has(line.words[i].text) ? fonts.minor : fonts.body);
  const width = (i: number, size: number) => {
    const [f, w] = fontOf(i);
    return measure(line.words[i].text, FONTS[f].family, w, size);
  };
  const gap = (size: number) => size * 0.28;

  /** Place rows (arrays of word indices, each with a size), right-aligned reading order, centred block. */
  const placeRows = (rows: {idx: number[]; size: number; dx?: number}[], lineGap = 0.18): WordBox[] => {
    const span = SAFE.bottom - SAFE.top;
    let total = rows.reduce((s, r) => s + r.size * (1 + lineGap), 0);
    if (total > span) {
      // shrink everything proportionally rather than leave the safe zone
      rows.forEach((r) => (r.size *= span / total));
      total = span;
    }
    let y = Math.min(Math.max(anchorY - total / 2, SAFE.top), SAFE.bottom - total);
    const out: WordBox[] = new Array(n);
    rows.forEach((r) => {
      const ws = r.idx.map((i) => width(i, r.size));
      const rowW = ws.reduce((s, w) => s + w, 0) + gap(r.size) * (r.idx.length - 1);
      let xr = Math.min(SAFE.right, CX + rowW / 2 + (r.dx ?? 0));
      xr = Math.max(xr, SAFE.left + rowW);
      const cy = y + (r.size * (1 + lineGap)) / 2;
      r.idx.forEach((i, k) => {
        const [f, w] = fontOf(i);
        out[i] = {x: xr - ws[k] / 2, y: cy, size: r.size, font: f, weight: w, rotate: 0, minor: MINOR.has(line.words[i].text)};
        xr -= ws[k] + gap(r.size);
      });
      y += r.size * (1 + lineGap);
    });
    return out;
  };

  const fitSize = (idx: number[], cap: number, frac = 1) => {
    const at100 = idx.reduce((s, i) => s + width(i, 100), 0) + gap(100) * (idx.length - 1);
    return Math.min(cap, ((W * frac) / at100) * 100);
  };

  const balancedRows = (maxRows: number) => {
    // split into <= maxRows rows of similar letter count
    const lens = line.words.map((w) => w.text.length + 1);
    const total = lens.reduce((s, l) => s + l, 0);
    const rows: number[][] = [[]];
    let acc = 0;
    line.words.forEach((_, i) => {
      if (acc >= (total / maxRows) * rows.length && rows.length < maxRows && rows[rows.length - 1].length) rows.push([]);
      rows[rows.length - 1].push(i);
      acc += lens[i];
    });
    return rows;
  };

  let words: WordBox[];
  switch (kind) {
    case 'line': {
      const rows = balancedRows(n > 4 ? 2 : 1);
      const size = Math.min(...rows.map((r) => fitSize(r, maxSize * 0.85, 0.92)));
      words = placeRows(rows.map((idx) => ({idx, size})), 0.3);
      break;
    }
    case 'lockup': {
      // editorial lockup: hero alone, other words grouped; every row justified to the full measure
      const rows: number[][] = [];
      let cur: number[] = [];
      line.words.forEach((_, i) => {
        if (i === line.hero) {
          if (cur.length) rows.push(cur);
          rows.push([i]);
          cur = [];
        } else {
          cur.push(i);
          if (cur.length === 2 || (cur.length === 1 && i + 1 === line.hero)) {
            rows.push(cur);
            cur = [];
          }
        }
      });
      if (cur.length) rows.push(cur);
      words = placeRows(rows.map((idx) => {
        const minorRow = idx.every((i) => MINOR.has(line.words[i].text));
        return {idx, size: fitSize(idx, minorRow ? maxSize * 0.42 : idx.includes(line.hero) ? maxSize * 1.25 : maxSize * 0.8, minorRow ? 0.5 : 1)};
      }), 0.05);
      break;
    }
    case 'stack': {
      words = placeRows(line.words.map((w, i) => ({idx: [i], size: fitSize([i], (i === line.hero ? 1.15 : 0.45 + 0.5 * w.weight) * maxSize, 0.92)})), 0.08);
      break;
    }
    case 'hero': {
      const before = line.words.map((_, i) => i).filter((i) => i < line.hero);
      const after = line.words.map((_, i) => i).filter((i) => i > line.hero);
      const small = Math.min(maxSize * 0.5, ...[before, after].filter((r) => r.length).map((r) => fitSize(r, maxSize * 0.5, 0.9)));
      const rows = [
        ...(before.length ? [{idx: before, size: small}] : []),
        {idx: [line.hero], size: fitSize([line.hero], maxSize * 1.5, 0.95)},
        ...(after.length ? [{idx: after, size: small}] : []),
      ];
      words = placeRows(rows, 0.12);
      break;
    }
    case 'cascade': {
      // each word steps down and to the left: the eye follows the Arabic reading diagonal
      const sizes = line.words.map((w, i) => fitSize([i], (i === line.hero ? 1.1 : 0.55 + 0.35 * w.weight) * maxSize, 0.7));
      const step = 120 / Math.max(1, n - 1);
      words = placeRows(line.words.map((_, i) => ({idx: [i], size: sizes[i], dx: 120 - i * step * 2})), 0.02);
      words.forEach((b, i) => (b.rotate = i === line.hero ? 0 : -2));
      break;
    }
    case 'sequential': {
      words = line.words.map((w, i) => {
        const [f, wt] = fontOf(i);
        const size = fitSize([i], (i === line.hero ? 1.2 : 0.7 + 0.3 * w.weight) * maxSize, 0.9);
        return {x: CX, y: anchorY, size, font: f, weight: wt, rotate: 0, minor: MINOR.has(w.text)};
      });
      break;
    }
  }
  return {kind, words};
}

/** Bounding boxes of a layout, for the safe-zone check (height ~ 1.4 em for Arabic ascenders/descenders). */
export const boxes = (l: LineLayout, line: Line, measure: Measure) =>
  l.words.map((b, i) => {
    const w = measure(line.words[i].text, FONTS[b.font].family, b.weight, b.size);
    return {left: b.x - w / 2, right: b.x + w / 2, top: b.y - b.size * 0.7, bottom: b.y + b.size * 0.7};
  });

// Single source of truth for the edit: src/cues.json (written by tools/sync.py from the narrator's
// recording, or by hand for a music-only piece). Frames are absolute at cues.fps.
import cues from './cues.json';

export type Word = {w: string; f: number};
export type Line = {start: number; end: number; type?: Record<string, unknown>; typeReason?: string; words: Word[]};
export const CUES = cues as typeof cues & {voice: string | null; lines: Line[]};
export const FPS = CUES.fps;
export const END = CUES.durationInFrames;
export const LINES: Line[] = CUES.lines;
// Scene cut: explicit (e.g. on a music onset from tools/analyze_music.py), else just before the middle line.
const mid = LINES[Math.ceil(LINES.length / 2)];
export const CUT: number = CUES.cut ?? (mid ? mid.start - 6 : Math.round(END / 2));
export const TRANSITION = 18;                // frames of zoom-through + light leak centred on CUT
export const B_START = CUT - TRANSITION / 2; // first frame of scene B

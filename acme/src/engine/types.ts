// Shape of analysis.json written by analysis/acme_analysis/cli.py
export type Word = {
  text: string;
  start: number;
  end: number;
  conf: number;
  theme: string | null;
  weight: number; // 0..1 semantic + sung-length stress
  kashida: number[]; // indices after which a tatweel is safe
};

export type Line = {
  text: string;
  start: number;
  end: number;
  source: 'whisper' | 'vad';
  words: Word[];
  themes: Record<string, number>;
  valence: number;
  arousal: number;
  energy: number;
  hero: number;
};

export type Section = {start: number; end: number; kind: 'calm' | 'verse' | 'build' | 'climax' | 'release'; energy: number};

export type Analysis = {
  duration: number;
  tempo: number;
  beats: number[];
  downbeats: number[];
  onsets: number[];
  key: {key: string; mode: 'major' | 'minor'; confidence: number};
  sections: Section[];
  curves_hz: number;
  curves: Record<'energy' | 'bass' | 'mid' | 'high' | 'onset' | 'brightness' | 'vocal' | 'arc', number[]>;
  spectrum: number[][];
  vocal_activity: {segments: [number, number][]; pauses: [number, number][]; onsets: number[]};
  lines: Line[];
  review: unknown[];
};

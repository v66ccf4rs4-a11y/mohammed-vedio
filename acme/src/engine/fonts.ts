import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

/** Professional Arabic families bundled offline in public/fonts (Fontsource, arabic subset). */
export const FONTS = {
  ruqaa: {family: 'Aref Ruqaa', file: 'aref-ruqaa', weights: [400, 700], character: 'calligraphic, intimate, poetic'},
  amiri: {family: 'Amiri', file: 'amiri', weights: [400, 700], character: 'classical naskh, literary'},
  reemKufi: {family: 'Reem Kufi', file: 'reem-kufi', weights: [400, 500, 600, 700], character: 'geometric kufi, luxury'},
  messiri: {family: 'El Messiri', file: 'el-messiri', weights: [400, 500, 600, 700], character: 'elegant display'},
  alexandria: {family: 'Alexandria', file: 'alexandria', weights: [100, 200, 300, 400, 500, 600, 700, 800, 900], character: 'modern geometric sans'},
  lalezar: {family: 'Lalezar', file: 'lalezar', weights: [400], character: 'heavy display, punchy'},
  rakkas: {family: 'Rakkas', file: 'rakkas', weights: [400], character: 'bold high-contrast display'},
  marhey: {family: 'Marhey', file: 'marhey', weights: [300, 400, 500, 600, 700], character: 'playful modern'},
  kufi: {family: 'Noto Kufi Arabic', file: 'noto-kufi-arabic', weights: [100, 300, 400, 600, 800, 900], character: 'clean kufi'},
  naskh: {family: 'Noto Naskh Arabic', file: 'noto-naskh-arabic', weights: [400, 700], character: 'neutral naskh'},
} as const;
export type FontId = keyof typeof FONTS;

let loading: Promise<unknown> | null = null;
export const loadAllFonts = () => {
  if (!loading) {
    loading = Promise.all(
      Object.values(FONTS).flatMap((f) =>
        f.weights.map((w) =>
          loadFont({family: f.family, url: staticFile(`fonts/${f.file}-arabic-${w}-normal.woff2`), weight: String(w), format: 'woff2'}),
        ),
      ),
    );
  }
  return loading;
};

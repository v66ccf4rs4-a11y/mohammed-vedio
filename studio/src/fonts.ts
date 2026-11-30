import '@fontsource/reem-kufi/700.css';
import '@fontsource/amiri/700.css';
import '@fontsource/cairo/600.css';
import {continueRender, delayRender, staticFile} from 'remotion';

// Ruqaa / Rakkas come from the full google/fonts TTFs in public/fonts, NOT from @fontsource:
// Fontsource's split "arabic" subset drops the dots of final qaf (عمق renders as عمو). Verified in QafTest.
const LOCAL: [string, string, string][] = [
  ['Ruqaa', 'ArefRuqaa-Bold.ttf', '700'],
  ['Ruqaa', 'ArefRuqaa-Regular.ttf', '400'],
  ['Ruqaa Ink', 'ArefRuqaaInk-Bold.ttf', '700'],
  ['Rakkas', 'Rakkas-Regular.ttf', '400'],
];

// Block rendering until every Arabic face is ready, otherwise early frames use a fallback font.
const handle = delayRender('Arabic fonts');
Promise.all([
  ...LOCAL.map(async ([family, file, weight]) => {
    const f = new FontFace(family, `url(${staticFile(`fonts/${file}`)})`, {weight});
    document.fonts.add(await f.load());
  }),
  ...['700 100px "Reem Kufi"', '700 100px "Amiri"', '600 100px "Cairo"'].map((f) => document.fonts.load(f, 'الضوء')),
]).then(() => continueRender(handle), (e) => { throw new Error(`font load failed: ${e}`); });

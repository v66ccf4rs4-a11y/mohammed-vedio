#!/usr/bin/env node
/**
 * Arabic Cinematic Motion Engine: song -> analysed -> directed -> rendered -> original audio muxed.
 *
 *   node scripts/acme.mjs make --audio song.mp3 --lyrics lyrics.txt --name my-song \
 *        [--start 42.5 --duration 30] [--profiles poetic,luxury,pulse] [--quality preview|final]
 *        [--fps 30|60] [--overrides timing.json] [--no-particles] [--safe]
 *   node scripts/acme.mjs analyse ...   (analysis only; prints the timing review)
 *
 * preview = 1080x1920, final = 2160x3840 (same composition rendered at scale 2: vector-sharp type).
 * The video is rendered silent and the ORIGINAL audio stream is muxed back untouched (stream copy
 * for AAC/MP3/ALAC; lossless sources that MP4 players cannot carry are encoded once to AAC 320k).
 */
import {spawnSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, writeFileSync, readFileSync} from 'node:fs';
import {dirname, join, resolve, extname} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [, , cmd, ...rest] = process.argv;
const args = {};
for (let i = 0; i < rest.length; i++) {
  const k = rest[i].replace(/^--/, '');
  if (rest[i + 1] && !rest[i + 1].startsWith('--')) args[k] = rest[++i];
  else args[k] = true;
}

const run = (bin, argv, opts = {}) => {
  console.log(`$ ${bin} ${argv.join(' ')}`);
  const r = spawnSync(bin, argv, {stdio: opts.capture ? 'pipe' : 'inherit', encoding: 'utf8', cwd: opts.cwd ?? ROOT});
  if (r.status !== 0) {
    if (opts.capture) console.error(r.stderr);
    throw new Error(`${bin} failed (${r.status})`);
  }
  return r.stdout;
};

const probe = (file) => JSON.parse(run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', file], {capture: true}));

if (!['make', 'analyse'].includes(cmd) || !args.audio || !args.lyrics || !args.name) {
  console.error('usage: node scripts/acme.mjs make|analyse --audio FILE --lyrics FILE --name NAME [options]');
  process.exit(2);
}
if (!/^[a-z0-9-_]+$/i.test(args.name)) throw new Error('--name: letters, digits, - and _ only');
const audio = resolve(args.audio);
const lyrics = resolve(args.lyrics);
for (const f of [audio, lyrics]) if (!existsSync(f)) throw new Error(`not found: ${f}`);

const proj = join(ROOT, 'public/projects', args.name);
const out = join(ROOT, 'out', args.name);
mkdirSync(proj, {recursive: true});
mkdirSync(out, {recursive: true});

// 1. the segment: an exact stream copy of the original (no re-encode), plus a WAV twin for analysis
const src = probe(audio);
const aStream = src.streams.find((s) => s.codec_type === 'audio');
if (!aStream) throw new Error('no audio stream in input');
const copyable = ['aac', 'mp3', 'alac'].includes(aStream.codec_name);
const ext = {aac: '.m4a', mp3: '.mp3', alac: '.m4a'}[aStream.codec_name] ?? extname(audio);
const segment = join(proj, `original${ext}`);
const cut = args.start !== undefined || args.duration !== undefined ? ['-ss', String(args.start ?? 0), ...(args.duration ? ['-t', String(args.duration)] : [])] : [];
run('ffmpeg', ['-v', 'error', '-y', ...cut, '-i', audio, '-map', '0:a:0', '-c:a', 'copy', segment]);
run('ffmpeg', ['-v', 'error', '-y', '-i', segment, '-ac', '2', '-ar', '44100', '-c:a', 'pcm_s16le', join(proj, 'audio.wav')]);
copyFileSync(lyrics, join(proj, 'lyrics.txt'));

// 2. analysis (Demucs + librosa + Whisper/VAD alignment); cached per audio hash inside the project
const py = ['-m', 'acme_analysis.cli', join(proj, 'audio.wav'), join(proj, 'lyrics.txt'), proj];
if (args.overrides) py.push('--overrides', resolve(args.overrides));
if (args['no-whisper']) py.push('--no-whisper');
run('python3', py, {cwd: join(ROOT, 'analysis')});
const analysis = JSON.parse(readFileSync(join(proj, 'analysis.json'), 'utf8'));
writeFileSync(join(out, 'timing-review.json'), JSON.stringify({lines: analysis.lines.map((l) => ({text: l.text, start: l.start, end: l.end, source: l.source, words: l.words.map((w) => [w.text, w.start, w.end, w.conf])})), review: analysis.review}, null, 1));
if (analysis.review.length) console.log(`\n⚠ ${analysis.review.length} timing notes to review in out/${args.name}/timing-review.json\n`);
if (cmd === 'analyse') process.exit(0);

// 3. render each profile silent, then mux the untouched original audio
const quality = args.quality === 'final' ? 'final' : 'preview';
const profiles = String(args.profiles ?? 'poetic,luxury,pulse').split(',');
for (const profile of profiles) {
  const props = {project: args.name, profile, audio: false, particles: !args['no-particles'], showSafe: !!args.safe, ...(args.fps ? {fps: Number(args.fps)} : {})};
  const silent = join(out, `${profile}-${quality}.silent.mp4`);
  run('npx', ['remotion', 'render', `ACME-${profile}`, silent, `--props=${JSON.stringify(props)}`, '--codec=h264', '--muted', '--pixel-format=yuv420p',
    `--crf=${quality === 'final' ? 14 : 18}`, `--x264-preset=${quality === 'final' ? 'slow' : 'medium'}`, ...(quality === 'final' ? ['--scale=2'] : []),
    `--concurrency=${args.concurrency ?? 4}`]);
  const final = join(out, `${profile}-${quality}.mp4`);
  run('ffmpeg', ['-v', 'error', '-y', '-i', silent, '-i', segment, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy',
    ...(copyable ? ['-c:a', 'copy'] : ['-c:a', 'aac', '-b:a', '320k']), '-shortest', '-movflags', '+faststart', final]);
  const p = probe(final);
  const v = p.streams.find((s) => s.codec_type === 'video');
  const a = p.streams.find((s) => s.codec_type === 'audio');
  console.log(`✓ ${final}\n  ${v.width}x${v.height} ${v.codec_name} ${v.r_frame_rate} | audio ${a.codec_name} ${a.bit_rate ?? ''} ${copyable ? '(original stream, not re-encoded)' : '(encoded once to AAC 320k)'}`);
}

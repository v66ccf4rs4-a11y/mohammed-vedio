import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ArabicTypography, Phrase} from './ArabicTypography';
import {AudioMaster} from './AudioMaster';
import {Shot} from './CinematicShot';
import {ColorPipeline} from './ColorPipeline';
import cues from './cues_v4.json';
import {SemanticTimeline} from './SemanticTimeline';
import storyboard from './storyboard_v4.json';
import {blackLevel} from './TransitionEngine';

export const FPS = storyboard.fps;
export const DURATION = Math.ceil(storyboard.duration_s * FPS);

type SB = typeof storyboard.shots[number];
const shots: (Shot & SB)[] = storyboard.shots as (Shot & SB)[];

// mirror shot: crack on «مكسورة», shatter on «شظايا» (word frames from the verified timings)
const word = (pid: number, w: string) => cues.lines[pid - 1].words.find((x) => x.w.startsWith(w))!.f;
const mirrorShot = shots.find((s) => s.source_id === 'px241800')!;
const mIn = Math.round(mirrorShot.timeline_in * FPS);
(mirrorShot as Shot).mirror = {cx: 580, cy: 1455, rx: 445, ry: 355, crackAt: word(9, 'مكسور') - mIn, shatterAt: word(10, 'شظايا') - mIn};

// each phrase holds until just before the next phrase or the cut that ends its shot
const phrases: Phrase[] = cues.lines.map((l, i) => {
  const id = i + 1;
  const shot = shots.find((s) => (s.associated_phrase_ids as number[]).includes(id))!;
  const next = cues.lines[i + 1]?.start ?? DURATION;
  const shotEnd = Math.round(shot.timeline_out * FPS);
  return {id, text: l.words.map((w) => w.w).join(' '), start: l.start,
    hold: Math.min(next - 6, shotEnd - 3, DURATION - 20), y: shot.text_position!.y, anim: shot.text_position!.anim};
});

export const CinematicFilm = ({res = '1080'}: {res?: string}) => {
  const f = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const fadeIns = shots.filter((s) => s.transition_in === 'fade-in').map((s) => Math.round(s.timeline_in * FPS));
  const through = shots.filter((s) => s.transition_in === 'fade-through-black').map((s) => Math.round(s.timeline_in * FPS));
  const black = blackLevel(f, fadeIns, through, durationInFrames, 45);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <SemanticTimeline shots={shots} res={res} fps={FPS} />
      <ColorPipeline />
      {/* grain applied in FFmpeg finishing (SVG turbulence is too slow on CPU) */}
      <AbsoluteFill style={{background: '#000', opacity: black}} />
      <ArabicTypography phrases={phrases} />
      <AudioMaster />
    </AbsoluteFill>
  );
};

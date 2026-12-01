import {AbsoluteFill} from 'remotion';

// Per-shot correction (exposure, white balance, saturation) is applied in FFmpeg when each shot is prepared
// from its master (storyboard color_grade.ffmpeg), so 1080 and 4K get identical grading. Here: the shared
// finishing layer only — a soft vignette that keeps the eye on the centre without crushing the corners.
export const ColorPipeline = () => (
  <AbsoluteFill style={{pointerEvents: 'none',
    background: 'radial-gradient(ellipse 85% 75% at 50% 48%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.32) 100%)'}} />
);

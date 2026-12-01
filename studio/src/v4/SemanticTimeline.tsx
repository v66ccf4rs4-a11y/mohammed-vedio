import {Sequence} from 'remotion';
import {CinematicShot, Shot} from './CinematicShot';
import {overlapOf, TransitionType} from './TransitionEngine';

const PRE = 0.5; // prep_shots.py starts each clip 0.5 s before source_in

// Lays the shots on the timeline exactly at their storyboard times (cuts sit in the narrator's pauses).
// A dissolve makes the incoming shot start `overlap` frames early; cuts are frame-exact.
export const SemanticTimeline = ({shots, res, fps}: {shots: Shot[]; res: string; fps: number}) => (
  <>
    {shots.map((s, i) => {
      const o = overlapOf(s.transition_in as TransitionType);
      const next = shots[i + 1];
      const nextO = next ? overlapOf(next.transition_in as TransitionType) : 0;
      const from = Math.round(s.timeline_in * fps) - o;
      const dur = Math.round(s.timeline_out * fps) - from + nextO; // stay under the next shot while it dissolves in
      return (
        <Sequence key={s.shot_id} from={from} durationInFrames={dur} name={s.shot_id}>
          <CinematicShot s={s} res={res} dur={dur} startFrom={Math.max(0, Math.round(PRE * fps) - o)} />
        </Sequence>
      );
    })}
  </>
);

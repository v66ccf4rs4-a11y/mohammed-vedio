import {Composition} from 'remotion';
import {CinematicTeaser} from './CinematicTeaser';
import {AnimLab} from './AnimLab';
import {Film} from './Film';
import {CinematicFilm, DURATION as V4_DURATION, FPS as V4_FPS} from './v4/CinematicFilm';
import {QafTest} from './QafTest';
import {TypeLab} from './TypeLab';
import {END, FPS} from './timing';

export const Root = () => (
  <>
  <Composition id="AnaAlThakiraV4" component={CinematicFilm} durationInFrames={V4_DURATION} fps={V4_FPS} width={1080} height={1920} defaultProps={{res: '1080'}} />
  <Composition id="Film" component={Film} durationInFrames={END} fps={FPS} width={1080} height={1920} />
  <Composition id="AnimLab" component={AnimLab} durationInFrames={60} fps={30} width={1080} height={1300} />
  <Composition id="QafTest" component={QafTest} durationInFrames={1} fps={30} width={1080} height={900} />
  <Composition id="TypeLab" component={TypeLab} durationInFrames={1} fps={30} width={1080} height={1920} />
  <Composition id="CinematicTeaser" component={CinematicTeaser}
    durationInFrames={END} fps={FPS} width={1080} height={1920} />
  </>
);

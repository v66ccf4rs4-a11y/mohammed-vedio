import {Audio, staticFile} from 'remotion';

// The mix (original narration + licensed score, ducked, loudness-normalised) is produced by tools/sound.py
// into public/v4/mix.wav; the voice itself is never altered beyond gentle EQ/compression.
export const AudioMaster = () => <Audio src={staticFile('v4/mix.wav')} />;

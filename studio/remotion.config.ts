import {Config} from '@remotion/cli/config';

// CPU-only container: reuse the pre-installed headless shell (Remotion's own download host is not allowlisted)
// and render WebGL through SwiftShader.
Config.setBrowserExecutable('/opt/pw-browsers/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell');
Config.setChromiumOpenGlRenderer('swangle');
Config.setConcurrency(4);
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);

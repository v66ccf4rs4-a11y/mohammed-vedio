import { AbsoluteFill, Audio, staticFile } from "remotion";
import { NASKH, SANS } from "../theme";
import { prog, useT } from "../time";
import { AMBER, CARDS, CHANNEL, IVORY, Scenes, win } from "./Memory";

// 9:16 cut of «أنا الذاكرة» for Shorts / Reels / TikTok.
// The 16:9 scenes are scaled to fill the height and centre-cropped; text is laid out for a narrow screen,
// kept clear of the platforms' right-hand buttons and bottom caption area.

const S = 1920 / 1080;

const VText: React.FC<{ t: number }> = ({ t }) => {
  if (t > 70) return null;
  const i = CARDS.findIndex((c, k) => t >= c.start - 0.4 && t < (CARDS[k + 1]?.start ?? c.end + 1.2) - 0.25);
  if (i === -1) return null;
  const c = CARDS[i];
  const next = CARDS[i + 1]?.start ?? c.end + 1.6;
  const o = prog(t, c.start - 0.4, 0.35) * (1 - prog(t, next - 0.6, 0.35));
  return (
    <div style={{ position: "absolute", left: 70, right: 130, top: 1180, opacity: o, fontFamily: NASKH, fontWeight: 700, fontSize: 76, lineHeight: 1.65, color: IVORY, textAlign: "center", direction: "rtl" }}>
      {c.lines.map((l, li) => (
        <div key={li} style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 20px", marginBottom: 6 }}>
          {l.words.map((w, wi) => {
            const p = prog(t, w.t - 0.1, 0.5);
            return (
              <span key={wi} style={{ display: "inline-block", opacity: 0.08 + 0.92 * p, filter: `blur(${(1 - p) * 6}px)`, transform: `translateY(${(1 - p) * 14}px)`, textShadow: "0 3px 22px rgba(0,0,0,0.95)" }}>
                {w.w}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export const MemoryVertical: React.FC = () => {
  const t = useT();
  const seed = Math.floor(t * 24) % 50;
  return (
    <AbsoluteFill style={{ background: "#080706" }}>
      <div style={{ position: "absolute", width: 1920, height: 1080, left: (1080 - 1920) / 2, top: (1920 - 1080) / 2, transform: `scale(${S})`, transformOrigin: "50% 50%" }}>
        <Scenes t={t} bare />
      </div>
      <svg width="100%" height="100%" style={{ position: "absolute", opacity: 0.14, mixBlendMode: "overlay" }}>
        <filter id="vg">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#vg)" />
      </svg>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 60% at 50% 40%, transparent 45%, rgba(0,0,0,0.75) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.6) 30%, transparent 50%)" }} />
      <VText t={t} />
      {/* outro */}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 14, opacity: win(t, 71.5, 84) }}>
        <div style={{ fontFamily: NASKH, fontWeight: 700, fontSize: 150, color: IVORY, textShadow: "0 4px 30px #000" }}>أنا الذاكرة</div>
        <div style={{ width: 260 * prog(t, 72.5, 1.5), height: 2, background: AMBER }} />
        <div style={{ marginTop: 22, fontFamily: SANS, fontWeight: 700, fontSize: 46, color: IVORY, opacity: 0.9 * prog(t, 74, 1) }}>{CHANNEL}</div>
      </AbsoluteFill>
      <Audio src={staticFile("memory.mp3")} />
    </AbsoluteFill>
  );
};

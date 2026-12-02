import React from "react";
import { AbsoluteFill, Audio, Img, random, staticFile } from "remotion";
import data from "../data/memory.json";
import { NASKH, SANS } from "../theme";
import { prog, useT } from "../time";
import { PICS } from "./pics";

export const MEMORY_LEN = 86;
export const CHANNEL = "محمد العمري";
export const IVORY = "#f4ead6";
export const AMBER = "#d9a95b";
const BLOOD = "#b3262d";
const TONE = "grayscale(1) sepia(0.5) contrast(1.08) brightness(0.9)";

const src = (k: keyof typeof PICS) => staticFile(`memory/${PICS[k]}`);
export const win = (t: number, a: number, b: number, f = 0.7) => prog(t, a - f, f) * (1 - prog(t, b, f));

/** Full-frame photograph with slow drift. */
const Pic: React.FC<{ k: keyof typeof PICS; t: number; t0: number; z?: [number, number]; focus?: string; style?: React.CSSProperties; filter?: string }> = ({ k, t, t0, z = [1.04, 1.14], focus = "50% 40%", style, filter }) => (
  <AbsoluteFill style={{ overflow: "hidden", ...style }}>
    <Img src={src(k)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: focus, filter: filter ?? TONE, transform: `scale(${z[0] + (z[1] - z[0]) * Math.min(1, Math.max(0, (t - t0) / 8))})` }} />
  </AbsoluteFill>
);

/* ---------- scenes ---------- */

// 0–3.8: a slide projector flickering through memories
const Projector: React.FC<{ t: number }> = ({ t }) => {
  const keys: (keyof typeof PICS)[] = ["face1", "city1", "face2", "home1", "face3"];
  const i = Math.min(keys.length - 1, Math.floor(t / 0.55));
  const flick = t < 2.8 ? 0.55 + random(`p${Math.floor(t * 18)}`) * 0.45 : 1;
  return <Pic k={keys[i]} t={t} t0={0} style={{ opacity: flick }} />;
};

// 3.8–8.8: the photograph beats like a heart
const Heart: React.FC<{ t: number }> = ({ t }) => {
  const ph = ((t - 4) % 1.05) / 1.05;
  const beat = Math.exp(-((ph - 0.08) ** 2) / 0.002) + 0.6 * Math.exp(-((ph - 0.26) ** 2) / 0.002);
  return (
    <AbsoluteFill style={{ transform: `scale(${1 + beat * 0.035})` }}>
      <Pic k="face1" t={t} t0={3.8} focus="50% 43%" />
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 45%, transparent 30%, rgba(120,20,20,${0.25 + beat * 0.35}) 100%)` }} />
    </AbsoluteFill>
  );
};

// 8.8–15.6: hidden under darkness, then revealed by a widening light
const Veil: React.FC<{ t: number }> = ({ t }) => {
  const hide = prog(t, 9.3, 1.5);
  const r = prog(t, 12.4, 2.2) * 120;
  return (
    <AbsoluteFill>
      <Pic k="face2" t={t} t0={8.8} focus="50% 30%" />
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 38%, transparent ${r}%, rgba(8,7,6,${0.2 + hide * 0.78}) ${r + 18}%)` }} />
    </AbsoluteFill>
  );
};

// 15.8–19.6: the face of the departed dissolves upward like smoke
const Smoke: React.FC<{ t: number }> = ({ t }) => {
  const s = prog(t, 17.2, 2.6);
  return (
    <AbsoluteFill>
      {[0, 1, 2, 3].map((i) => (
        <Pic key={i} k="face3" t={t} t0={15.8} focus="50% 4%" style={{ opacity: i === 0 ? 1 - s * 0.85 : s * (0.35 - i * 0.07), transform: `translateY(${-s * i * 60}px) scale(${1 + s * i * 0.04})`, filter: `blur(${s * i * 6}px)` }} />
      ))}
    </AbsoluteFill>
  );
};

// 19.6–22.8: a home, and the scent of someone gone rising in wisps
const Scent: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <Pic k="home1" t={t} t0={19.6} />
    <svg width={1920} height={1080} style={{ position: "absolute" }}>
      {new Array(9).fill(0).map((_, i) => {
        const x = 500 + i * 120 + Math.sin(t + i) * 30;
        const y0 = 900 - ((t - 19.6) * 120 + i * 40);
        const d = `M${x} ${y0 + 400} C ${x - 80} ${y0 + 260}, ${x + 90} ${y0 + 140}, ${x + Math.sin(t * 0.8 + i) * 60} ${y0}`;
        return <path key={i} d={d} stroke={IVORY} strokeWidth={8} fill="none" opacity={0.08 + 0.05 * Math.sin(i)} style={{ filter: "blur(6px)" }} />;
      })}
    </svg>
  </AbsoluteFill>
);

// 22.8–27.8: a tear slides down the photograph, magnifying what it passes
const Tear: React.FC<{ t: number }> = ({ t }) => {
  const p = prog(t, 23.8, 3.6, (x) => x);
  const cx = 1060;
  const cy = 120 + p * 520;
  const R = 70;
  return (
    <AbsoluteFill>
      <Pic k="face4" t={t} t0={22.8} z={[1.08, 1.08]} focus="50% 18%" />
      <div style={{ position: "absolute", left: cx - R, top: cy - R * 1.2, width: R * 2, height: R * 2.4, borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%", overflow: "hidden", border: "2px solid rgba(255,255,255,0.55)", boxShadow: "inset 0 0 22px rgba(255,255,255,0.6), inset -10px -14px 20px rgba(0,0,0,0.35), 0 8px 22px rgba(0,0,0,0.6)", opacity: prog(t, 23.6, 0.4) }}>
        <div style={{ position: "absolute", left: 28, top: 26, width: 26, height: 18, borderRadius: "50%", background: "rgba(255,255,255,0.85)", filter: "blur(2px)", zIndex: 2 }} />
        <div style={{ position: "absolute", left: -cx + R, top: -cy + R * 1.2, width: 1920, height: 1080, transform: `scale(1.35)`, transformOrigin: `${cx}px ${cy}px` }}>
          <Img src={src("face4")} style={{ width: 1920, height: 1080, objectFit: "cover", objectPosition: "50% 18%", filter: TONE, transform: "scale(1.08)" }} />
        </div>
      </div>
      <div style={{ position: "absolute", left: cx - 6, top: 120, width: 12, height: Math.max(0, cy - 120 - R), background: "linear-gradient(to bottom, transparent, rgba(255,255,255,0.18))", borderRadius: 6 }} />
    </AbsoluteFill>
  );
};

// 28–33.8: a print that keeps escaping the camera, then stubbornly trembles
const Dodge: React.FC<{ t: number }> = ({ t }) => {
  const k = Math.floor((t - 28.6) / 0.55);
  const stub = t > 30.7;
  const x = stub ? Math.sin(t * 60) * 6 : (random(`dx${k}`) - 0.5) * 900;
  const y = stub ? Math.cos(t * 55) * 4 : (random(`dy${k}`) - 0.5) * 300 - 80;
  const r = stub ? Math.sin(t * 40) * 1.5 : (random(`dr${k}`) - 0.5) * 24;
  return (
    <AbsoluteFill style={{ background: "#0c0a08" }}>
      <div style={{ position: "absolute", left: 960 - 330 + x, top: 380 - 230 + y, width: 660, height: 460, background: "#e9e0cc", padding: 18, boxSizing: "border-box", transform: `rotate(${r}deg)`, boxShadow: "0 30px 60px rgba(0,0,0,0.6)", transition: "none" }}>
        <Img src={src("face5")} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 6%", filter: TONE }} />
      </div>
    </AbsoluteFill>
  );
};

// 34.2–41.6: the broken mirror — the frame cracks into shards, each a different face
const SHARDS: [number, number][][] = [
  [[0, 0], [700, 0], [560, 420], [0, 300]],
  [[700, 0], [1250, 0], [980, 470], [560, 420]],
  [[1250, 0], [1920, 0], [1920, 380], [980, 470]],
  [[0, 300], [560, 420], [420, 760], [0, 820]],
  [[560, 420], [980, 470], [1100, 700], [700, 640], [420, 760]],
  [[980, 470], [1920, 380], [1920, 760], [1100, 700]],
  [[0, 820], [420, 760], [700, 640], [820, 1080], [0, 1080]],
  [[700, 640], [1100, 700], [1300, 1080], [820, 1080]],
  [[1100, 700], [1920, 760], [1920, 1080], [1300, 1080]],
];
const SHARD_PICS: (keyof typeof PICS)[] = ["face1", "face2", "face3", "face4", "face5", "face6", "face1", "face3", "face6"];
const Mirror: React.FC<{ t: number }> = ({ t }) => {
  const crack = prog(t, 36.9, 0.35);
  const split = prog(t, 37.7, 1.6);
  const swap = prog(t, 39.9, 0.8);
  const shake = t > 36.9 && t < 37.4 ? Math.sin(t * 120) * 10 : 0;
  return (
    <AbsoluteFill style={{ background: "#080706", transform: `translateX(${shake}px)` }}>
      {SHARDS.map((poly, i) => {
        const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
        const cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
        const dx = (cx - 960) * 0.06 * split;
        const dy = (cy - 540) * 0.06 * split;
        const rot = (random(`sr${i}`) - 0.5) * 6 * split;
        const clip = `polygon(${poly.map(([x, y]) => `${(x / 1920) * 100}% ${(y / 1080) * 100}%`).join(",")})`;
        return (
          <AbsoluteFill key={i} style={{ clipPath: clip, transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)`, transformOrigin: `${cx}px ${cy}px` }}>
            <Pic k="face6" t={t} t0={34.2} focus="50% 30%" />
            <Pic k={SHARD_PICS[i]} t={t} t0={39} focus="50% 30%" style={{ opacity: swap * (0.6 + random(`so${i}`) * 0.4) }} />
            <AbsoluteFill style={{ background: `linear-gradient(${120 + i * 30}deg, rgba(255,255,255,${0.12 * crack}), transparent 40%)` }} />
          </AbsoluteFill>
        );
      })}
      <svg width={1920} height={1080} style={{ position: "absolute", opacity: crack * (1 - split * 0.6) }}>
        {SHARDS.map((poly, i) => (
          <polygon key={i} points={poly.map((p) => p.join(",")).join(" ")} fill="none" stroke={IVORY} strokeWidth={2.5} opacity={0.85} />
        ))}
      </svg>
    </AbsoluteFill>
  );
};

// 41.8–49.5: the cities you loved, then the faces that let you down turning away
const Cities: React.FC<{ t: number }> = ({ t }) => {
  const toFaces = prog(t, 45.6, 1.2);
  const away = prog(t, 47.6, 1.8);
  return (
    <AbsoluteFill>
      <Pic k="city1" t={t} t0={41.8} style={{ opacity: 1 - prog(t, 43.9, 1.2) }} />
      <Pic k="city2" t={t} t0={43.4} style={{ opacity: prog(t, 43.9, 1.2) * (1 - toFaces) }} />
      <Pic k="face5" t={t} t0={45.6} focus="50% 6%" style={{ opacity: toFaces * (1 - away * 0.7), transform: `translateX(${away * -260}px) scale(${1 - away * 0.12})`, filter: `blur(${away * 10}px)` }} />
    </AbsoluteFill>
  );
};

// 49.6–57.6: unwritten poems (ink that writes and fades), unsent letters drifting off
const Letters: React.FC<{ t: number }> = ({ t }) => {
  const write = prog(t, 50.3, 2.4, (x) => x);
  const erase = prog(t, 52.6, 1);
  const fly = prog(t, 53.2, 4.4);
  return (
    <AbsoluteFill>
      <Pic k="letter1" t={t} t0={49.6} />
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        {new Array(6).fill(0).map((_, i) => {
          let d = `M${1500} ${200 + i * 70}`;
          for (let x = 1500; x > 420; x -= 40) d += ` q -20 ${-14 - random(`h${i}${x}`) * 18} -40 0`;
          const lp = Math.max(0, Math.min(1, write * 6 - i));
          return <path key={i} d={d} stroke={IVORY} strokeWidth={2.2} fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - lp} opacity={0.75 * (1 - erase)} />;
        })}
        {new Array(7).fill(0).map((_, i) => {
          const f = Math.max(0, fly - i * 0.06);
          const x = 400 + i * 180 + f * (300 + i * 40);
          const y = 700 - f * (700 + i * 60) + Math.sin(t * 2 + i) * 14;
          return (
            <g key={`e${i}`} transform={`translate(${x} ${y}) rotate(${-12 + i * 5 + f * 30})`} opacity={prog(t, 53.2 + i * 0.1, 0.4) * (1 - f)}>
              <rect x={-70} y={-45} width={140} height={90} fill="#e8dcc0" stroke="#6b5a3e" strokeWidth={1.5} />
              <path d="M-70 -45 L0 10 L70 -45" fill="none" stroke="#6b5a3e" strokeWidth={1.5} />
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

// 57.6–61.6: every memory floods back as a mosaic
const ALL: (keyof typeof PICS)[] = ["face1", "city1", "face2", "home1", "face3", "letter1", "face4", "city2", "face5", "home2", "face6", "depart1"];
const Flood: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: "#080706" }}>
    {ALL.map((k, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const p = prog(t, 57.6 + random(`f${i}`) * 1.8, 0.5);
      return (
        <div key={i} style={{ position: "absolute", left: col * 480 + 6, top: row * 360 + 6, width: 468, height: 348, overflow: "hidden", opacity: p, transform: `scale(${1.3 - 0.3 * p})` }}>
          <Img src={src(k)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 35%", filter: TONE }} />
        </div>
      );
    })}
  </AbsoluteFill>
);

// 61.6–70: memories return without asking — and hurt
const Return: React.FC<{ t: number }> = ({ t }) => {
  const hurt = prog(t, 68, 0.25) * (1 - prog(t, 68.4, 1.4));
  const shake = t > 68 && t < 68.6 ? Math.sin(t * 110) * 14 : 0;
  return (
    <AbsoluteFill style={{ transform: `translateX(${shake}px)` }}>
      <Pic k="depart1" t={t} t0={61.6} z={[1.2, 1.02]} />
      {ALL.slice(0, 8).map((k, i) => {
        const a = (i / 8) * Math.PI * 2;
        const p = prog(t, 62 + i * 0.5, 2.2);
        const R = 1300 * (1 - p) + 260;
        return (
          <div key={i} style={{ position: "absolute", left: 960 + Math.cos(a) * R - 130, top: 400 + Math.sin(a) * R * 0.55 - 90, width: 260, height: 180, padding: 8, background: "#e9e0cc", transform: `rotate(${(random(`rr${i}`) - 0.5) * 20}deg)`, opacity: p * 0.95, boxShadow: "0 16px 30px rgba(0,0,0,0.6)" }}>
            <Img src={src(k)} style={{ width: "100%", height: "100%", objectFit: "cover", filter: TONE }} />
          </div>
        );
      })}
      <AbsoluteFill style={{ background: BLOOD, mixBlendMode: "multiply", opacity: hurt * 0.8 }} />
    </AbsoluteFill>
  );
};

// 70–86: outro
const Outro: React.FC<{ t: number; bare?: boolean }> = ({ t, bare }) => (
  <AbsoluteFill>
    <Pic k="home2" t={t} t0={69.5} style={{ opacity: 0.55 }} />
    {!bare && <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 10, background: "rgba(0,0,0,0.35)" }}>
      <div style={{ fontFamily: NASKH, fontWeight: 700, fontSize: 130, color: IVORY, opacity: win(t, 71.5, 84), textShadow: "0 4px 30px #000" }}>أنا الذاكرة</div>
      <div style={{ width: 240 * prog(t, 72.5, 1.5), height: 1.5, background: AMBER }} />
      <div style={{ marginTop: 18, fontFamily: SANS, fontWeight: 700, fontSize: 36, color: IVORY, opacity: 0.85 * win(t, 74, 84) }}>{CHANNEL}</div>
    </AbsoluteFill>}
  </AbsoluteFill>
);

/* ---------- typography ---------- */
export type W = { w: string; t: number };
type Card = { start: number; end: number; lines: { start: number; end: number; words: W[] }[] };
export const CARDS = data as Card[];

const Text: React.FC<{ t: number }> = ({ t }) => {
  if (t > 70) return null;
  const i = CARDS.findIndex((c, k) => t >= c.start - 0.4 && t < (CARDS[k + 1]?.start ?? c.end + 1.2) - 0.25);
  if (i === -1) return null;
  const c = CARDS[i];
  const next = CARDS[i + 1]?.start ?? c.end + 1.6;
  const o = prog(t, c.start - 0.4, 0.35) * (1 - prog(t, next - 0.6, 0.35));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 720, opacity: o, fontFamily: NASKH, fontWeight: 700, fontSize: 64, lineHeight: 1.7, color: IVORY, textAlign: "center", direction: "rtl" }}>
      {c.lines.map((l, li) => (
        <div key={li} style={{ display: "flex", justifyContent: "center", gap: "0 18px" }}>
          {l.words.map((w, wi) => {
            const p = prog(t, w.t - 0.1, 0.5);
            return (
              <span key={wi} style={{ display: "inline-block", opacity: 0.08 + 0.92 * p, filter: `blur(${(1 - p) * 6}px)`, transform: `translateY(${(1 - p) * 12}px)`, textShadow: "0 2px 18px rgba(0,0,0,0.95)" }}>
                {w.w}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export const Grain: React.FC<{ t: number }> = ({ t }) => (
  <>
    <svg width="100%" height="100%" style={{ position: "absolute", opacity: 0.14, mixBlendMode: "overlay" }}>
      <filter id="mg">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={Math.floor(t * 24) % 50} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#mg)" />
    </svg>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, transparent 40%, rgba(0,0,0,0.8) 100%)" }} />
    <AbsoluteFill style={{ background: "linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.35) 25%, transparent 42%)" }} />
  </>
);

const S: React.FC<{ t: number; a: number; b: number; children: React.ReactNode }> = ({ t, a, b, children }) => {
  const o = win(t, a, b, 0.5);
  if (o <= 0) return null;
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

export const Scenes: React.FC<{ t: number; bare?: boolean }> = ({ t, bare }) => (
  <>
      <S t={t} a={0} b={3.8}><Projector t={t} /></S>
      <S t={t} a={4} b={8.6}><Heart t={t} /></S>
      <S t={t} a={9} b={15.4}><Veil t={t} /></S>
      <S t={t} a={16} b={19.4}><Smoke t={t} /></S>
      <S t={t} a={19.8} b={22.6}><Scent t={t} /></S>
      <S t={t} a={23} b={27.6}><Tear t={t} /></S>
      <S t={t} a={28.3} b={33.6}><Dodge t={t} /></S>
      <S t={t} a={34.4} b={41.4}><Mirror t={t} /></S>
      <S t={t} a={42} b={49.4}><Cities t={t} /></S>
      <S t={t} a={49.8} b={57.4}><Letters t={t} /></S>
      <S t={t} a={57.8} b={61.4}><Flood t={t} /></S>
      <S t={t} a={61.8} b={70}><Return t={t} /></S>
      <S t={t} a={70.2} b={85.4}><Outro t={t} bare={bare} /></S>
  </>
);

export const Memory: React.FC = () => {
  const t = useT();
  return (
    <AbsoluteFill style={{ background: "#080706" }}>
      <Scenes t={t} />
      <Grain t={t} />
      <Text t={t} />
      <Audio src={staticFile("memory.mp3")} />
    </AbsoluteFill>
  );
};

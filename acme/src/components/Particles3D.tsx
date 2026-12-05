/**
 * Three.js depth particle field (dust, embers, snow-like fall, stars, petals). Motion lives in the vertex
 * shader as a pure function of time, so each frame renders deterministically and in any order.
 */
import React, {useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import type {Cam} from '../library/camera';

export type ParticleKind = 'dust' | 'embers' | 'fall' | 'stars' | 'petals' | 'sparks';
const KIND: Record<ParticleKind, number> = {dust: 0, embers: 1, fall: 2, stars: 3, petals: 2, sparks: 1};

const vert = /* glsl */ `
uniform float uTime; uniform float uKind; uniform float uSize; uniform float uBurst; uniform float uSparkle;
attribute float aSeed; varying float vAlpha;
void main(){
  vec3 p = position;
  float s = aSeed;
  if (uKind < 0.5) {               // dust: slow brownian drift
    p += vec3(sin(uTime*0.3+s*40.0)*0.4, sin(uTime*0.23+s*17.0)*0.35 + uTime*0.05, cos(uTime*0.2+s*9.0)*0.3);
  } else if (uKind < 1.5) {        // embers / sparks: rise and wrap
    p.y = mod(p.y + uTime*(0.6+s*0.9)*(1.0+uBurst*2.0) + 8.0, 16.0) - 8.0;
    p.x += sin(uTime*1.3+s*30.0)*0.35;
  } else if (uKind < 2.5) {        // fall: drift down and sway
    p.y = mod(p.y - uTime*(0.35+s*0.5) + 8.0, 16.0) - 8.0;
    p.x += sin(uTime*0.8+s*20.0)*0.6;
  }
  vec4 mv = modelViewMatrix * vec4(p,1.0);
  gl_Position = projectionMatrix * mv;
  float tw = uKind > 2.5 ? 0.55+0.45*sin(uTime*(1.5+s*3.0)+s*60.0)*(0.6+uSparkle) : 1.0;
  gl_PointSize = min(uSize * (0.4 + s) * (1.0+uBurst*0.8) * (90.0 / -mv.z), 14.0 * uSize);
  vAlpha = tw * smoothstep(-26.0, -4.0, mv.z) * (1.0 - smoothstep(-5.0, -2.0, mv.z));
}`;
const frag = /* glsl */ `
uniform vec3 uColor; uniform vec3 uColor2; varying float vAlpha;
void main(){
  vec2 c = gl_PointCoord - 0.5; float d = length(c);
  float a = smoothstep(0.5, 0.0, d); a *= a;
  vec3 col = mix(uColor2, uColor, smoothstep(0.5, 0.0, d));
  gl_FragColor = vec4(col, a * vAlpha);
}`;

const Field: React.FC<{kind: ParticleKind; count: number; t: number; cam: Cam; color: string; color2: string; size: number; burst: number; sparkle: number; seed: number}> = ({kind, count, t, cam, color, color2, size, burst, sparkle, seed}) => {
  const {camera} = useThree();
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const sd = new Float32Array(count);
    let r = seed * 9301 + 49297;
    const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rnd() - 0.5) * 14;
      pos[i * 3 + 1] = (rnd() - 0.5) * 16;
      pos[i * 3 + 2] = -rnd() * 22 + 2;
      sd[i] = rnd();
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
    return g;
  }, [count, seed]);
  const mat = useMemo(
    () => new THREE.ShaderMaterial({vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: {uTime: {value: 0}, uKind: {value: 0}, uSize: {value: 1}, uBurst: {value: 0}, uSparkle: {value: 0}, uColor: {value: new THREE.Color()}, uColor2: {value: new THREE.Color()}}}),
    [],
  );
  mat.uniforms.uTime.value = t;
  mat.uniforms.uKind.value = KIND[kind];
  mat.uniforms.uSize.value = size;
  mat.uniforms.uBurst.value = burst;
  mat.uniforms.uSparkle.value = sparkle;
  (mat.uniforms.uColor.value as THREE.Color).set(color);
  (mat.uniforms.uColor2.value as THREE.Color).set(color2);
  // the virtual camera dollies through the field: zoom -> z, pan -> x/y, roll -> z rotation
  camera.position.set(-cam.x / 260, cam.y / 260, 6 - (cam.zoom - 1) * 14);
  camera.rotation.set((cam.rotateX * Math.PI) / 180, (cam.rotateY * Math.PI) / 180, (-cam.rotate * Math.PI) / 180);
  return <points geometry={geo} material={mat} />;
};

export const Particles3D: React.FC<React.ComponentProps<typeof Field> & {width: number; height: number}> = ({width, height, ...rest}) => (
  <ThreeCanvas width={width} height={height} camera={{fov: 55, near: 0.1, far: 100, position: [0, 0, 6]}} style={{position: 'absolute', inset: 0}}>
    <Field {...rest} />
  </ThreeCanvas>
);

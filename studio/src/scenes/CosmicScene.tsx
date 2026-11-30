import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {useMemo} from 'react';
import {AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';

// Real 3D scene (Three.js via @remotion/three, rendered by SwiftShader on CPU):
// a golden ring of particles + torus knot, camera pushes in and orbits.
const Stars = () => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(2400 * 3);
    for (let i = 0; i < 2400; i++) {
      const r = 6 + random(`r${i}`) * 1.6, a = random(`a${i}`) * Math.PI * 2, h = (random(`h${i}`) - 0.5) * 0.9;
      p.set([Math.cos(a) * r, h, Math.sin(a) * r], i * 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return g;
  }, []);
  // Round soft sprite: plain points render as squares.
  const dot = useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, '#fff'); r.addColorStop(0.35, '#ffd9a0aa'); r.addColorStop(1, '#ffd9a000');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);
  return <points geometry={geo}><pointsMaterial map={dot} color="#ffcf7a" size={0.12} sizeAttenuation transparent
    depthWrite={false} blending={THREE.AdditiveBlending} /></points>;
};

const Rig = ({frame}: {frame: number}) => {
  const k = Easing.inOut(Easing.cubic)(Math.min(frame / 150, 1));
  const ang = -0.9 + k * 1.3;
  const dist = interpolate(k, [0, 1], [17, 13]);
  return (
    <group>
      <ambientLight intensity={0.6} />
      <pointLight position={[4, 5, 6]} intensity={260} color="#ffd29a" />
      <pointLight position={[-6, -2, -4]} intensity={90} color="#4aa3ff" />
      <group rotation={[0.42, frame * 0.004, 0.08]}>
        <Stars />
        <mesh rotation={[frame * 0.01, frame * 0.014, 0]}>
          <torusKnotGeometry args={[1.5, 0.42, 220, 32]} />
          <meshStandardMaterial color="#c8893a" metalness={0.95} roughness={0.25} />
        </mesh>
      </group>
      <CameraMover x={Math.sin(ang) * dist} y={1.6 - k * 0.8} z={Math.cos(ang) * dist} />
    </group>
  );
};

const CameraMover = ({x, y, z}: {x: number; y: number; z: number}) => {
  const cam = useThree((s) => s.camera);
  cam.position.set(x, y, z);
  cam.lookAt(0, -1.2, 0); // aim below the subject so it sits in the upper half, clear of the captions
  return null;
};

export const CosmicScene = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #3a2a5c 0%, #160f24 45%, #07060c 85%)'}}>
      <ThreeCanvas width={width} height={height} camera={{fov: 40, position: [0, 2, 16]}}>
        <fog attach="fog" args={['#120c1e', 10, 24]} />
        <Rig frame={frame} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

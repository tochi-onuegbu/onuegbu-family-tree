"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import { CloudBank } from "./world";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Compound, Ground, Palms } from "./world";

// Scroll drives everything: the camera flies from above the clouds, over the
// land, through the compound gate and up to the obi, while the sky moves from
// dawn to night.

const SKY = [
  { at: 0.0, top: "#f3c79b", fog: "#f6d6b3", sun: "#ffd2a1", sunI: 1.2 },
  { at: 0.3, top: "#8ec3ea", fog: "#cfe3ee", sun: "#fff4e0", sunI: 2.2 },
  { at: 0.6, top: "#e9944a", fog: "#f0b47a", sun: "#ffb15e", sunI: 1.8 },
  { at: 0.82, top: "#5a3a5e", fog: "#7a4f62", sun: "#ff8a5c", sunI: 0.8 },
  { at: 1.0, top: "#0b1024", fog: "#141a33", sun: "#8aa0ff", sunI: 0.35 },
];

function skyAt(p: number) {
  let i = 0;
  while (i < SKY.length - 2 && p > SKY[i + 1].at) i++;
  const a = SKY[i], b = SKY[i + 1];
  const t = THREE.MathUtils.clamp((p - a.at) / (b.at - a.at), 0, 1);
  const mix = (x: string, y: string) => new THREE.Color(x).lerp(new THREE.Color(y), t);
  return { top: mix(a.top, b.top), fog: mix(a.fog, b.fog), sun: mix(a.sun, b.sun), sunI: a.sunI + (b.sunI - a.sunI) * t };
}

const PATH = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 150, 260),
  new THREE.Vector3(60, 90, 170),
  new THREE.Vector3(30, 40, 95),
  new THREE.Vector3(0, 14, 48),
  new THREE.Vector3(0, 5, 26),
  new THREE.Vector3(3, 3.6, 11),
]);
const LOOK = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0, 2, 0),
  new THREE.Vector3(0, 3, -4),
  new THREE.Vector3(0, 3, -6),
  new THREE.Vector3(2.5, 3, -6),
]);

function Rig({ progress }: { progress: React.RefObject<number> }) {
  const { camera, scene } = useThree();
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const eased = useRef(0);
  const look = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => {
    scene.fog = new THREE.Fog("#f6d6b3", 90, 520);
    scene.background = new THREE.Color("#f3c79b");
  }, [scene]);
  useFrame((_, dt) => {
    eased.current += (progress.current - eased.current) * Math.min(1, dt * 4);
    const p = eased.current;
    camera.position.copy(PATH.getPointAt(p));
    LOOK.getPointAt(p, look);
    camera.lookAt(look);
    const s = skyAt(p);
    (scene.background as THREE.Color).copy(s.top);
    (scene.fog as THREE.Fog).color.copy(s.fog);
    if (sun.current) {
      sun.current.color.copy(s.sun);
      sun.current.intensity = s.sunI;
      const ang = THREE.MathUtils.lerp(0.25, Math.PI - 0.15, p);
      sun.current.position.set(Math.cos(ang) * 120, Math.sin(ang) * 90 + 10, -40);
    }
    if (hemi.current) hemi.current.intensity = 0.35 + s.sunI * 0.3;
  });
  return (
    <>
      <hemisphereLight ref={hemi} args={["#fff1dc", "#5a2a14", 0.8]} />
      <directionalLight ref={sun} castShadow position={[60, 80, -40]} shadow-mapSize={[1024, 1024]} />
    </>
  );
}

function Night({ progress }: { progress: React.RefObject<number> }) {
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    if (group.current) group.current.visible = progress.current > 0.78;
  });
  return (
    <group ref={group}>
      <Stars radius={300} depth={60} count={2500} factor={6} fade />
      <directionalLight position={[-40, 60, 40]} color="#9fb2ff" intensity={0.6} />
      {/* warm light spilling from the obi door */}
      <pointLight position={[0, 2, -2]} color="#ffb45e" intensity={30} distance={18} />
    </group>
  );
}

export default function ArrivalScene({ progress }: { progress: React.RefObject<number> }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ fov: 50, near: 0.5, far: 900, position: [0, 150, 260] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
      <Rig progress={progress} />
      <CloudBank />
      <Ground />
      <Palms />
      <Compound />
      <Night progress={progress} />
    </Canvas>
  );
}

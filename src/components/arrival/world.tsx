"use client";

import { useMemo } from "react";
import * as THREE from "three";

// A stylised Igbo landscape built from simple shapes: red laterite earth,
// oil palms, a walled compound with an obi (the family's meeting house) and an
// iroko tree in the courtyard. Low-poly on purpose so it loads fast on phones.

function rand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function heightAt(x: number, z: number) {
  const flat = Math.min(1, Math.hypot(x, z) / 40); // keep the compound area level
  return flat * (Math.sin(x * 0.045) * 3 + Math.cos(z * 0.05) * 2.5 + Math.sin((x + z) * 0.11) * 0.8);
}

export function Ground() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(600, 600, 120, 120);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    const colors: number[] = [];
    const earth = new THREE.Color("#a24a24");
    const bush = new THREE.Color("#4f6b2a");
    const r = rand(7);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      pos.setY(i, heightAt(x, z));
      const d = Math.hypot(x, z);
      const green = d > 30 ? Math.min(1, 0.35 + r() * 0.65) : 0.05;
      const c = earth.clone().lerp(bush, green);
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors flatShading roughness={1} />
    </mesh>
  );
}

function Palm({ x, z, h, lean }: { x: number; z: number; h: number; lean: number }) {
  const y = heightAt(x, z);
  const fronds = Array.from({ length: 8 }, (_, i) => i);
  return (
    <group position={[x, y, z]} rotation={[lean, 0, lean * 0.6]}>
      <mesh position={[0, h / 2, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.4, h, 6]} />
        <meshStandardMaterial color="#8a6a4e" flatShading />
      </mesh>
      {fronds.map((i) => (
        <mesh
          key={i}
          position={[0, h, 0]}
          rotation={[1.15, (i / fronds.length) * Math.PI * 2, 0]}
          castShadow
        >
          <coneGeometry args={[1.1, 6.5, 3]} />
          <meshStandardMaterial color={i % 2 ? "#5d8f34" : "#74a83f"} flatShading />
        </mesh>
      ))}
    </group>
  );
}

export function Palms() {
  const trees = useMemo(() => {
    const r = rand(42);
    const out: { x: number; z: number; h: number; lean: number }[] = [];
    while (out.length < 140) {
      const x = (r() - 0.5) * 360, z = (r() - 0.5) * 360;
      if (Math.hypot(x, z) < 26) continue;
      out.push({ x, z, h: 6 + r() * 6, lean: (r() - 0.5) * 0.25 });
    }
    return out;
  }, []);
  return <>{trees.map((t, i) => <Palm key={i} {...t} />)}</>;
}

/** Uli-style line drawing painted onto the obi walls. */
function useUliTexture() {
  return useMemo(() => {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = 512; c.height = 256;
    const g = c.getContext("2d")!;
    g.fillStyle = "#e8d6b5"; g.fillRect(0, 0, 512, 256);
    g.strokeStyle = "#2a1a12"; g.lineWidth = 4; g.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      const cx = 44 + i * 85;
      g.beginPath();
      for (let t = 0; t < 14; t += 0.2) {
        const r = 4 + t * 2.4;
        const px = cx + Math.cos(t) * r, py = 128 + Math.sin(t) * r;
        if (t === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.stroke();
      g.beginPath(); g.moveTo(cx - 30, 30); g.quadraticCurveTo(cx, 70, cx + 30, 30); g.stroke();
      g.beginPath(); g.moveTo(cx - 30, 226); g.quadraticCurveTo(cx, 186, cx + 30, 226); g.stroke();
    }
    g.fillStyle = "#a2401f";
    for (let x = 10; x < 512; x += 22) { g.beginPath(); g.arc(x, 12, 3, 0, 7); g.fill(); g.beginPath(); g.arc(x, 244, 3, 0, 7); g.fill(); }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    return tex;
  }, []);
}

export function Compound() {
  const uli = useUliTexture();
  const wall = { color: "#9a4a26" };
  return (
    <group>
      {/* compound wall with a gate facing the approach (+z) */}
      <mesh position={[0, 1.2, -16]} castShadow receiveShadow><boxGeometry args={[32, 2.4, 0.8]} /><meshStandardMaterial {...wall} flatShading /></mesh>
      <mesh position={[-16, 1.2, 0]} castShadow receiveShadow><boxGeometry args={[0.8, 2.4, 32]} /><meshStandardMaterial {...wall} flatShading /></mesh>
      <mesh position={[16, 1.2, 0]} castShadow receiveShadow><boxGeometry args={[0.8, 2.4, 32]} /><meshStandardMaterial {...wall} flatShading /></mesh>
      <mesh position={[-10, 1.2, 16]} castShadow receiveShadow><boxGeometry args={[12, 2.4, 0.8]} /><meshStandardMaterial {...wall} flatShading /></mesh>
      <mesh position={[10, 1.2, 16]} castShadow receiveShadow><boxGeometry args={[12, 2.4, 0.8]} /><meshStandardMaterial {...wall} flatShading /></mesh>
      {/* gate posts */}
      <mesh position={[-4, 2, 16]} castShadow><boxGeometry args={[1, 4, 1]} /><meshStandardMaterial color="#5b3a26" flatShading /></mesh>
      <mesh position={[4, 2, 16]} castShadow><boxGeometry args={[1, 4, 1]} /><meshStandardMaterial color="#5b3a26" flatShading /></mesh>
      <mesh position={[0, 4.2, 16]} castShadow><boxGeometry args={[9, 0.6, 1.2]} /><meshStandardMaterial color="#5b3a26" flatShading /></mesh>

      {/* the obi */}
      <group position={[0, 0, -6]}>
        <mesh position={[0, 1.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[10, 3.6, 7]} />
          {uli ? <meshStandardMaterial map={uli} roughness={0.9} /> : <meshStandardMaterial color="#e8d6b5" />}
        </mesh>
        <mesh position={[0, 1.4, 3.51]}><planeGeometry args={[1.6, 2.8]} /><meshStandardMaterial color="#2a1a12" /></mesh>
        <mesh position={[0, 5.4, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[8.2, 3.8, 4]} />
          <meshStandardMaterial color="#b8924a" flatShading roughness={1} />
        </mesh>
      </group>

      {/* iroko tree in the courtyard */}
      <group position={[-8, 0, 8]}>
        <mesh position={[0, 3, 0]} castShadow><cylinderGeometry args={[0.6, 1, 6, 7]} /><meshStandardMaterial color="#4a3324" flatShading /></mesh>
        {[[0, 7.5, 0, 3.4], [2.2, 6.6, 1, 2.4], [-2, 6.8, -0.8, 2.6], [0.6, 9, -1, 2.2], [-1, 6.2, 2, 2]].map(([x, y, z, s], i) => (
          <mesh key={i} position={[x, y, z]} castShadow><icosahedronGeometry args={[s, 0]} /><meshStandardMaterial color={i % 2 ? "#4f7f33" : "#3f6d2a"} flatShading /></mesh>
        ))}
      </group>

      {/* two smaller houses for the households */}
      {[[9, -2], [9, 7]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 1.3, 0]} castShadow receiveShadow><boxGeometry args={[4.5, 2.6, 4]} /><meshStandardMaterial color="#c9a77a" flatShading /></mesh>
          <mesh position={[0, 3.6, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[3.8, 2.2, 4]} /><meshStandardMaterial color="#b8924a" flatShading /></mesh>
        </group>
      ))}
    </group>
  );
}

/** Soft low-poly clouds the camera descends through (no external textures). */
export function CloudBank() {
  const puffs = useMemo(() => {
    const r = rand(11);
    const out: { p: [number, number, number]; s: number }[] = [];
    const centres: [number, number, number][] = [[0, 118, 185], [-80, 104, 125], [95, 108, 95], [40, 125, 230], [-40, 96, 60]];
    for (const [cx, cy, cz] of centres) {
      for (let i = 0; i < 9; i++) {
        out.push({ p: [cx + (r() - 0.5) * 50, cy + (r() - 0.5) * 6, cz + (r() - 0.5) * 22], s: 6 + r() * 9 });
      }
    }
    return out;
  }, []);
  return (
    <group>
      {puffs.map((c, i) => (
        <mesh key={i} position={c.p} scale={[c.s * 1.6, c.s * 0.7, c.s]}>
          <icosahedronGeometry args={[1, 2]} />
          <meshBasicMaterial color="#fffaf2" transparent opacity={0.32} depthWrite={false} fog={false} />
        </mesh>
      ))}
    </group>
  );
}

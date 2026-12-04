"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { FamilyData } from "@/lib/types";
import { layout, type Placed } from "./layout";

// The family as a living tree: the oldest generation sits at the roots (one
// root per lineage), unions form the trunk, and each later generation grows on
// branches above. Tap anyone to open their room.

function Branch({ from, to, radius }: { from: THREE.Vector3; to: THREE.Vector3; radius: number }) {
  const geo = useMemo(() => {
    const mid = from.clone().lerp(to, 0.5).add(new THREE.Vector3(0, (to.y - from.y) * 0.25 + 0.6, 0));
    const curve = new THREE.CatmullRomCurve3([from, mid, to]);
    return new THREE.TubeGeometry(curve, 24, radius, 7, false);
  }, [from, to, radius]);
  return (
    <mesh geometry={geo} castShadow>
      <meshStandardMaterial color="#6b4a33" roughness={0.95} flatShading />
    </mesh>
  );
}

function Leaves({ at }: { at: THREE.Vector3 }) {
  const ref = useRef<THREE.Group>(null);
  const seed = at.x * 13.1 + at.z * 7.7;
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = Math.sin(clock.elapsedTime * 0.6 + seed) * 0.08;
  });
  return (
    <group ref={ref} position={at}>
      {[[0, 0.6, -0.6, 1.3], [1.1, 0.2, -0.4, 0.9], [-1, 0.3, -0.7, 1], [0.2, 1.3, -0.9, 0.8]].map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y, z]}>
          <icosahedronGeometry args={[s, 0]} />
          <meshStandardMaterial color={i % 2 ? "#5d8f34" : "#4a7a2c"} flatShading />
        </mesh>
      ))}
    </group>
  );
}

function Medallion({ p, onOpen }: { p: Placed; onOpen: (id: string) => void }) {
  const [hover, setHover] = useState(false);
  const first = p.person.displayName.split(" ")[0];
  const native = p.person.names.find((n) => n.type === "native")?.value;
  const initials = (p.person.displayName[0] + (p.person.displayName.split(" ").at(-1)?.[0] ?? "")).toUpperCase();
  return (
    <group position={p.pos}>
      <mesh>
        <sphereGeometry args={[0.35, 16, 16]} />
        <meshStandardMaterial color="#c8962e" emissive="#c8962e" emissiveIntensity={0.6} />
      </mesh>
      <Html center distanceFactor={20} zIndexRange={[20, 0]}>
        <button
          className={`medal${hover ? " hover" : ""}`}
          onClick={() => onOpen(p.person.id)}
          onPointerEnter={() => setHover(true)}
          onPointerLeave={() => setHover(false)}
          aria-label={`Open ${p.person.displayName}'s room`}
        >
          <span className="medal-face">
            {p.person.portrait ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.person.portrait} alt="" />
            ) : (
              initials
            )}
          </span>
          <span className="medal-name">{first}</span>
          {hover && native && native !== first && <span className="medal-sub">{native}</span>}
        </button>
      </Html>
    </group>
  );
}

function Tree({ data }: { data: FamilyData }) {
  const router = useRouter();
  const placed = useMemo(() => layout(data), [data]);
  // Mount labels one frame after the scene, so every label finds its portal.
  const [labels, setLabels] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setLabels(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const at = (id: string) => placed.find((p) => p.person.id === id)!;
  const base = new THREE.Vector3(0, 0, 0);
  const crownY = 5;

  const roots = placed.filter((p) => p.gen === 0);
  const unionTops = data.unions.map((u) => {
    const [a, b] = u.partnerIds.map(at);
    const g = Math.max(a.gen, b.gen);
    return { id: u.id, top: g === 0 ? new THREE.Vector3(0, crownY, 0) : a.pos.clone().lerp(b.pos, 0.5).add(new THREE.Vector3(0, 1.5, 0)) };
  });

  return (
    <group>
      {/* ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[26, 48]} />
        <meshStandardMaterial color="#5e2a14" roughness={1} />
      </mesh>
      {/* trunk */}
      <mesh position={[0, crownY / 2, 0]} castShadow>
        <cylinderGeometry args={[0.9, 1.6, crownY, 9]} />
        <meshStandardMaterial color="#6b4a33" roughness={0.95} flatShading />
      </mesh>
      {/* roots out to the oldest generation */}
      {roots.map((r) => (
        <Branch key={r.person.id} from={base.clone().setY(0.3)} to={r.pos.clone().setY(0.25)} radius={0.45} />
      ))}
      {/* branches from each union to its children */}
      {data.parentLinks
        .filter((l) => l.unionId && data.unions.find((u) => u.id === l.unionId)?.partnerIds[0] === l.parentId)
        .map((l) => {
          const top = unionTops.find((u) => u.id === l.unionId)!.top;
          const child = at(l.childId);
          return (
            <group key={l.childId}>
              <Branch from={top} to={child.pos} radius={0.28} />
              <Leaves at={child.pos.clone().add(new THREE.Vector3(0, 2.6, 0))} />
            </group>
          );
        })}
      {labels &&
        data.lineages.map((l, i) => {
          const side = l.id === "onuegbu" ? -1 : 1;
          return (
            <Html key={l.id} position={[side * 11, 0.4, 3]} center distanceFactor={22} zIndexRange={[10, 0]}>
              <span className="lineage-tag">{l.name}{i === 0 ? " line" : ""}</span>
            </Html>
          );
        })}
      {labels && placed.map((p) => (
        <Medallion key={p.person.id} p={p} onOpen={(id) => router.push(`/people/${id}`)} />
      ))}
    </group>
  );
}

/** Pull the camera back on narrow screens so the whole tree fits. */
function FitCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = size.width / size.height;
    const dist = aspect < 0.8 ? 46 : aspect < 1.2 ? 38 : 30;
    camera.position.setLength(dist);
  }, [camera, size]);
  return null;
}

export default function FamilyTree3D({ data }: { data: FamilyData }) {
  return (
    <div className="tree3d">
      <Canvas shadows dpr={[1, 1.75]} camera={{ position: [0, 14, 30], fov: 45 }}>
        <color attach="background" args={["#1a0f0a"]} />
        <fog attach="fog" args={["#1a0f0a", 35, 70]} />
        <hemisphereLight args={["#ffe9c9", "#3a1a0c", 0.9]} />
        <directionalLight position={[12, 24, 10]} intensity={2} castShadow color="#ffd9a0" />
        <pointLight position={[0, 6, 0]} intensity={20} distance={30} color="#ffb45e" />
        <FitCamera />
        <Tree data={data} />
        <OrbitControls
          target={[0, 7, 0]}
          enablePan={false}
          minDistance={14}
          maxDistance={55}
          maxPolarAngle={Math.PI / 2.05}
          autoRotate
          autoRotateSpeed={0.6}
        />
      </Canvas>
      <div className="tree3d-hint">Drag to turn the tree · tap anyone to step into their room</div>
    </div>
  );
}

"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { Gloss, Rubber, Steel } from "../cast/CastMaterials";
import {
  Beacon,
  Body,
  Decal,
  FacePlate,
  HeroCab,
  HeroLamp,
  HeroTracks,
  HeroWheel,
} from "./HeroParts";

function useWheels(driving: boolean, idle = 1.5, run = 6) {
  const wheels = useRef<Group[]>([]);
  useFrame((_, dt) => {
    const speed = driving ? run : idle;
    for (const wheel of wheels.current) if (wheel) wheel.rotation.z += dt * speed;
  });
  return (index: number) => (node: Group | null) => {
    if (node) wheels.current[index] = node;
  };
}

function Yanmar({ driving }: { driving: boolean }) {
  const boom = useRef<Group>(null);
  const arm = useRef<Group>(null);
  const bucket = useRef<Group>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const work = driving ? 2.2 : 1.15;
    if (boom.current) boom.current.rotation.z = 0.78 + Math.sin(t * work) * 0.12;
    if (arm.current) arm.current.rotation.z = -2.15 + Math.sin(t * work + 0.7) * 0.16;
    if (bucket.current) bucket.current.rotation.z = 0.55 + Math.sin(t * work + 1.2) * 0.12;
  });
  return (
    <group>
      <HeroTracks length={1.34} gap={0.4} driving={driving} />
      <Body args={[0.7, 0.16, 0.62]} color="#2a3038" position={[0, 0.36, 0]} radius={0.04} />
      <Body args={[0.78, 0.28, 0.7]} color="#e23b2f" position={[0.02, 0.52, 0]} radius={0.07} />
      <Body args={[0.38, 0.3, 0.66]} color="#c81e1e" position={[-0.4, 0.62, 0]} radius={0.08} />
      <mesh position={[-0.42, 0.5, 0.34]}>
        <boxGeometry args={[0.22, 0.08, 0.02]} />
        <Rubber color="#1f2937" />
      </mesh>
      <group position={[-0.12, 0.66, 0]}>
        <HeroCab width={0.58} height={0.52} depth={0.54} roof="#171b22" face="z" />
      </group>
      <Beacon position={[-0.12, 1.24, 0]} />
      <HeroLamp position={[0.4, 0.58, 0.28]} />
      <HeroLamp position={[0.4, 0.58, -0.28]} />
      <group ref={boom} position={[0.16, 0.68, 0.06]}>
        <Body args={[0.92, 0.14, 0.15]} color="#ef3b32" position={[0.42, 0.02, 0]} radius={0.04} />
        <Decal text="YANMAR" color="#fff7ed" width={0.46} height={0.1} position={[0.4, 0.02, 0.09]} />
        <mesh position={[0.36, -0.08, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.016, 0.016, 0.42, 10]} />
          <Steel color="#cbd5e1" />
        </mesh>
        <group ref={arm} position={[0.86, 0.02, 0]}>
          <Body args={[0.7, 0.11, 0.12]} color="#2a3038" position={[0.3, 0, 0]} radius={0.03} />
          <group ref={bucket} position={[0.64, -0.04, 0]}>
            <mesh castShadow position={[0.02, -0.02, 0]}>
              <boxGeometry args={[0.26, 0.22, 0.36]} />
              <Rubber color="#2b3138" />
            </mesh>
            <mesh position={[0.12, 0.06, 0]} rotation={[0, 0, -0.5]}>
              <boxGeometry args={[0.16, 0.04, 0.34]} />
              <Rubber color="#1f2933" />
            </mesh>
            {[-0.12, -0.04, 0.04, 0.12].map((z) => (
              <mesh key={z} position={[0.16, -0.12, z]} rotation={[0, 0, -0.4]}>
                <boxGeometry args={[0.1, 0.035, 0.035]} />
                <Steel color="#9ca3af" />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
}

function JohnDeere({ driving }: { driving: boolean }) {
  const setWheel = useWheels(driving, 1.4, 5.5);
  return (
    <group>
      <HeroWheel position={[-0.4, 0.32, 0.42]} radius={0.32} width={0.2} rim="#f5c400" spinRef={setWheel(0)} />
      <HeroWheel position={[-0.4, 0.32, -0.42]} radius={0.32} width={0.2} rim="#f5c400" spinRef={setWheel(1)} />
      <HeroWheel position={[0.42, 0.24, 0.36]} radius={0.22} width={0.16} rim="#f5c400" spinRef={setWheel(2)} />
      <HeroWheel position={[0.42, 0.24, -0.36]} radius={0.22} width={0.16} rim="#f5c400" spinRef={setWheel(3)} />
      <Body args={[0.7, 0.22, 0.5]} color="#2f9a34" position={[-0.28, 0.52, 0]} radius={0.06} />
      <Body args={[0.72, 0.32, 0.52]} color="#34a33a" position={[0.22, 0.62, 0]} radius={0.08} />
      <Body args={[0.7, 0.05, 0.54]} color="#f5c400" position={[0.22, 0.7, 0]} radius={0.02} />
      <mesh position={[0.58, 0.58, 0]}>
        <boxGeometry args={[0.05, 0.2, 0.34]} />
        <Rubber color="#1f2937" />
      </mesh>
      {[-0.1, -0.03, 0.04, 0.11].map((z) => (
        <mesh key={z} position={[0.61, 0.58, z]}>
          <boxGeometry args={[0.02, 0.14, 0.02]} />
          <Steel color="#111827" />
        </mesh>
      ))}
      <Body args={[0.22, 0.12, 0.4]} color="#248a32" position={[0.62, 0.4, 0]} radius={0.03} />
      <HeroLamp position={[0.58, 0.7, 0.16]} scale={1.15} />
      <HeroLamp position={[0.58, 0.7, -0.16]} scale={1.15} />
      <mesh position={[0.18, 0.98, 0.2]}>
        <cylinderGeometry args={[0.028, 0.034, 0.42, 10]} />
        <Rubber color="#1f2937" />
      </mesh>
      <group position={[-0.16, 0.64, 0]}>
        <HeroCab width={0.58} height={0.56} depth={0.56} roof="#1f7a32" face="x" />
      </group>
      <Beacon position={[-0.16, 1.28, 0]} />
    </group>
  );
}

function Manitou({ driving }: { driving: boolean }) {
  const boom = useRef<Group>(null);
  const setWheel = useWheels(driving);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (boom.current) boom.current.rotation.z = 0.48 + Math.sin(t * (driving ? 1.6 : 1)) * 0.08;
  });
  return (
    <group>
      <HeroWheel position={[-0.38, 0.26, 0.42]} radius={0.26} width={0.18} rim="#d1d5db" spinRef={setWheel(0)} />
      <HeroWheel position={[-0.38, 0.26, -0.42]} radius={0.26} width={0.18} rim="#d1d5db" spinRef={setWheel(1)} />
      <HeroWheel position={[0.4, 0.26, 0.42]} radius={0.26} width={0.18} rim="#d1d5db" spinRef={setWheel(2)} />
      <HeroWheel position={[0.4, 0.26, -0.42]} radius={0.26} width={0.18} rim="#d1d5db" spinRef={setWheel(3)} />
      <Body args={[1.02, 0.28, 0.62]} color="#e1262c" position={[0.02, 0.48, 0]} radius={0.07} />
      <Body args={[0.36, 0.22, 0.5]} color="#c81e1e" position={[-0.4, 0.62, 0]} radius={0.06} />
      <group position={[-0.16, 0.6, 0.02]}>
        <HeroCab width={0.52} height={0.5} depth={0.5} roof="#1f2937" face="z" />
      </group>
      <Beacon position={[-0.16, 1.18, 0]} />
      <group ref={boom} position={[-0.02, 0.72, -0.2]}>
        <Body args={[1.22, 0.14, 0.16]} color="#1c1f24" position={[0.55, 0.08, 0]} radius={0.03} />
        <Decal text="MANITOU" color="#f8fafc" width={0.52} height={0.1} position={[0.42, 0.08, 0.09]} />
        <group position={[1.16, 0.02, 0]}>
          <Body args={[0.08, 0.28, 0.36]} color="#1c1f24" position={[0, -0.04, 0]} radius={0.02} />
          <mesh position={[0.28, -0.16, 0.1]} castShadow>
            <boxGeometry args={[0.52, 0.035, 0.05]} />
            <Gloss color="#ef2b32" />
          </mesh>
          <mesh position={[0.28, -0.16, -0.1]} castShadow>
            <boxGeometry args={[0.52, 0.035, 0.05]} />
            <Gloss color="#ef2b32" />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function Wirtgen({ driving }: { driving: boolean }) {
  const conveyor = useRef<Group>(null);
  const belt = useRef<Group>(null);
  useFrame(({ clock }, dt) => {
    const t = clock.getElapsedTime();
    if (conveyor.current) conveyor.current.rotation.z = 0.72 + Math.sin(t * 1.4) * 0.05;
    if (belt.current) {
      for (const child of belt.current.children) {
        child.position.x -= dt * (driving ? 0.8 : 0.35);
        if (child.position.x < -0.48) child.position.x += 0.96;
      }
    }
  });
  return (
    <group>
      <HeroTracks length={1.32} gap={0.4} driving={driving} />
      <Body args={[1.15, 0.32, 0.68]} color="#f4f1ea" position={[0.02, 0.48, 0]} radius={0.06} />
      <Body args={[1.05, 0.07, 0.7]} color="#f08a1c" position={[0.02, 0.4, 0]} radius={0.02} />
      <Body args={[0.28, 0.34, 0.62]} color="#2a3038" position={[0.58, 0.52, 0]} radius={0.05} />
      <mesh position={[0.72, 0.5, 0]}>
        <boxGeometry args={[0.04, 0.16, 0.4]} />
        <Rubber color="#111827" />
      </mesh>
      <mesh position={[0.74, 0.4, 0]} rotation={[0.2, 0, Math.PI]}>
        <torusGeometry args={[0.07, 0.012, 8, 16, Math.PI]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.35} />
      </mesh>
      <HeroLamp position={[0.7, 0.64, 0.22]} />
      <HeroLamp position={[0.7, 0.64, -0.22]} />
      <group position={[-0.02, 0.66, 0]}>
        <HeroCab width={0.52} height={0.48} depth={0.52} roof="#f4f1ea" face="z" />
      </group>
      <group ref={conveyor} position={[-0.48, 0.62, 0]}>
        <Body args={[1.15, 0.1, 0.3]} color="#ece7dc" position={[-0.5, 0.08, 0]} radius={0.03} />
        <mesh position={[-0.5, 0.15, 0]}>
          <boxGeometry args={[1.02, 0.02, 0.22]} />
          <Rubber color="#374151" />
        </mesh>
        <group ref={belt} position={[-0.5, 0.17, 0]}>
          {[-0.36, -0.12, 0.12, 0.36].map((x) => (
            <mesh key={x} position={[x, 0, 0]}>
              <boxGeometry args={[0.08, 0.015, 0.2]} />
              <Rubber color="#1f2937" />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

function Voegle({ driving }: { driving: boolean }) {
  const hopper = useRef<Group>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (hopper.current) hopper.current.rotation.z = Math.sin(t * 1.5) * 0.08;
  });
  return (
    <group>
      <HeroTracks length={1.22} gap={0.42} driving={driving} />
      <Body args={[0.86, 0.3, 0.7]} color="#1aa38c" position={[-0.08, 0.46, 0]} radius={0.06} />
      <group ref={hopper} position={[0.46, 0.42, 0]}>
        <Body args={[0.42, 0.28, 0.78]} color="#178f7a" position={[0.02, 0.06, 0]} radius={0.05} />
        <mesh position={[0.02, 0.16, 0.4]} rotation={[0.5, 0, 0]}>
          <boxGeometry args={[0.36, 0.22, 0.04]} />
          <Gloss color="#1aa38c" />
        </mesh>
        <mesh position={[0.02, 0.16, -0.4]} rotation={[-0.5, 0, 0]}>
          <boxGeometry args={[0.36, 0.22, 0.04]} />
          <Gloss color="#1aa38c" />
        </mesh>
        <mesh position={[0.2, -0.02, 0]}>
          <boxGeometry args={[0.08, 0.08, 0.7]} />
          <Rubber color="#1f2937" />
        </mesh>
      </group>
      <group position={[-0.16, 0.62, 0]}>
        <HeroCab width={0.56} height={0.5} depth={0.54} roof="#f0c419" face="z" />
      </group>
      <HeroLamp position={[0.08, 0.66, 0.3]} />
      <Beacon position={[-0.16, 1.2, 0]} />
    </group>
  );
}

function Gehl({ driving }: { driving: boolean }) {
  const boom = useRef<Group>(null);
  const bucket = useRef<Group>(null);
  const setWheel = useWheels(driving, 1.6, 6.4);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (boom.current) boom.current.rotation.z = 0.08 + Math.sin(t * 1.5) * 0.08;
    if (bucket.current) bucket.current.rotation.z = -0.12 + Math.sin(t * 1.5 + 0.6) * 0.1;
  });
  return (
    <group>
      <HeroWheel position={[-0.3, 0.2, 0.38]} radius={0.2} width={0.15} rim="#f5c400" spinRef={setWheel(0)} />
      <HeroWheel position={[-0.3, 0.2, -0.38]} radius={0.2} width={0.15} rim="#f5c400" spinRef={setWheel(1)} />
      <HeroWheel position={[0.3, 0.2, 0.38]} radius={0.2} width={0.15} rim="#f5c400" spinRef={setWheel(2)} />
      <HeroWheel position={[0.3, 0.2, -0.38]} radius={0.2} width={0.15} rim="#f5c400" spinRef={setWheel(3)} />
      <Body args={[0.72, 0.34, 0.58]} color="#f0b429" position={[-0.06, 0.46, 0]} radius={0.06} />
      <Body args={[0.28, 0.28, 0.56]} color="#e0a020" position={[-0.36, 0.58, 0]} radius={0.05} />
      <group position={[-0.06, 0.62, 0]}>
        <HeroCab width={0.5} height={0.46} depth={0.5} roof="#1f2937" face="z" />
      </group>
      <group ref={boom} position={[0.02, 0.5, 0]}>
        <Body args={[0.62, 0.08, 0.08]} color="#f0b429" position={[0.28, 0.16, 0.28]} radius={0.02} />
        <Body args={[0.62, 0.08, 0.08]} color="#f0b429" position={[0.28, 0.16, -0.28]} radius={0.02} />
        <Decal text="GEHL" color="#1f2937" width={0.28} height={0.08} position={[0.22, 0.16, 0.33]} />
        <group ref={bucket} position={[0.62, 0.02, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.28, 0.18, 0.62]} />
            <Rubber color="#2b3138" />
          </mesh>
          <mesh position={[0.12, -0.08, 0]}>
            <boxGeometry args={[0.08, 0.04, 0.6]} />
            <Steel color="#6b7280" />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function Hamm({ driving }: { driving: boolean }) {
  const drum = useRef<Group>(null);
  const setWheel = useWheels(driving, 1.3, 4.6);
  useFrame((_, dt) => {
    if (drum.current) drum.current.rotation.z += dt * (driving ? 4.8 : 1.6);
  });
  return (
    <group>
      <group position={[0.46, 0.3, 0]}>
        <group ref={drum}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.3, 0.3, 0.78, 28]} />
            <Steel color="#c5ced6" />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.305, 0.305, 0.08, 28]} />
            <Steel color="#9aa7b2" />
          </mesh>
        </group>
        <mesh position={[0, 0.22, 0.4]}>
          <boxGeometry args={[0.16, 0.28, 0.05]} />
          <Gloss color="#f08a1c" />
        </mesh>
        <mesh position={[0, 0.22, -0.4]}>
          <boxGeometry args={[0.16, 0.28, 0.05]} />
          <Gloss color="#f08a1c" />
        </mesh>
      </group>
      <HeroWheel position={[-0.4, 0.26, 0.36]} radius={0.26} width={0.18} rim="#f08a1c" spinRef={setWheel(0)} />
      <HeroWheel position={[-0.4, 0.26, -0.36]} radius={0.26} width={0.18} rim="#f08a1c" spinRef={setWheel(1)} />
      <Body args={[0.72, 0.26, 0.58]} color="#f08a1c" position={[-0.12, 0.5, 0]} radius={0.06} />
      <Body args={[0.42, 0.16, 0.5]} color="#e07810" position={[0.16, 0.58, 0]} radius={0.04} />
      <group position={[-0.14, 0.62, 0]}>
        <HeroCab width={0.54} height={0.5} depth={0.52} roof="#1f2937" face="z" />
      </group>
      <Beacon position={[-0.14, 1.2, 0]} />
      <HeroLamp position={[0.18, 0.62, 0.28]} />
    </group>
  );
}

function Kleemann({ driving }: { driving: boolean }) {
  const conveyor = useRef<Group>(null);
  const belt = useRef<Group>(null);
  useFrame(({ clock }, dt) => {
    const t = clock.getElapsedTime();
    if (conveyor.current) conveyor.current.rotation.z = 0.62 + Math.sin(t * 1.35) * 0.05;
    if (belt.current) {
      for (const child of belt.current.children) {
        child.position.x += dt * (driving ? 0.85 : 0.35);
        if (child.position.x > 0.42) child.position.x -= 0.84;
      }
    }
  });
  return (
    <group>
      <HeroTracks length={1.22} gap={0.4} driving={driving} />
      <Body args={[0.92, 0.28, 0.66]} color="#1f62c4" position={[0, 0.48, 0]} radius={0.06} />
      <Body args={[0.7, 0.16, 0.58]} color="#184e9e" position={[-0.08, 0.7, 0]} radius={0.04} />
      <mesh position={[-0.06, 0.86, 0]}>
        <boxGeometry args={[0.62, 0.16, 0.5]} />
        <Steel color="#3b82c4" />
      </mesh>
      <mesh position={[-0.06, 0.96, 0.22]} rotation={[0.45, 0, 0]}>
        <boxGeometry args={[0.58, 0.04, 0.22]} />
        <Gloss color="#1f62c4" />
      </mesh>
      <mesh position={[-0.06, 0.96, -0.22]} rotation={[-0.45, 0, 0]}>
        <boxGeometry args={[0.58, 0.04, 0.22]} />
        <Gloss color="#1f62c4" />
      </mesh>
      <group position={[0.34, 0.62, 0.3]} rotation={[0, 0.15, 0]}>
        <FacePlate width={0.4} height={0.34} color="#f4f7fb" />
      </group>
      <group ref={conveyor} position={[0.18, 0.62, -0.02]}>
        <Body args={[1.05, 0.1, 0.28]} color="#1d4f9c" position={[0.48, 0.06, 0]} radius={0.03} />
        <mesh position={[0.48, 0.13, 0]}>
          <boxGeometry args={[0.92, 0.02, 0.2]} />
          <Rubber color="#1f2937" />
        </mesh>
        <group ref={belt} position={[0.48, 0.15, 0]}>
          {[-0.3, -0.1, 0.1, 0.3].map((x) => (
            <mesh key={x} position={[x, 0, 0]}>
              <boxGeometry args={[0.07, 0.015, 0.18]} />
              <Rubber color="#111827" />
            </mesh>
          ))}
        </group>
      </group>
      <HeroLamp position={[0.42, 0.5, -0.28]} />
    </group>
  );
}

export function HeroMachine({ brandId, driving = false }: { brandId: string; driving?: boolean }) {
  const root = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!root.current) return;
    const t = clock.getElapsedTime();
    root.current.position.y = Math.sin(t * (driving ? 6 : 2)) * (driving ? 0.018 : 0.008);
  });
  return (
    <group ref={root}>
      {brandId === "johndeere" ? <JohnDeere driving={driving} /> : null}
      {brandId === "manitou" ? <Manitou driving={driving} /> : null}
      {brandId === "wirtgen" ? <Wirtgen driving={driving} /> : null}
      {brandId === "voegle" ? <Voegle driving={driving} /> : null}
      {brandId === "gehl" ? <Gehl driving={driving} /> : null}
      {brandId === "hamm" ? <Hamm driving={driving} /> : null}
      {brandId === "kleemann" ? <Kleemann driving={driving} /> : null}
      {brandId !== "johndeere" &&
      brandId !== "manitou" &&
      brandId !== "wirtgen" &&
      brandId !== "voegle" &&
      brandId !== "gehl" &&
      brandId !== "hamm" &&
      brandId !== "kleemann" ? (
        <Yanmar driving={driving} />
      ) : null}
    </group>
  );
}

"use client";

import { Suspense, useMemo, useRef, type MutableRefObject, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { Mesh, Vector3, type Group, type Object3D } from "three";
import {
  COMMISSION_DEPTH,
  COMMISSION_WIDTH,
  COMMISSION_OFFICE,
  COMMISSION_PARK,
  COMMISSION_PARK_HEIGHT,
  COMMISSION_YAW,
  commissionToLocal,
  commissionToWorld,
} from "@/src/lib/commissionOffice";
import { nearestYardRoad, YARD_ROAD_HALF_WIDTH } from "@/src/lib/layout";
import { CommissionOffice } from "../models/CommissionOffice";
import { CuteDumpTruck } from "../models/CuteDumpTruck";

function CommissionDrive() {
  const road = nearestYardRoad(COMMISSION_OFFICE.x, COMMISSION_OFFICE.z);
  if (!road || road.dist < 2.15 || road.dist > 9.2) return null;
  const start = Math.min(2.4, road.dist - YARD_ROAD_HALF_WIDTH - 0.35);
  const end = road.dist - YARD_ROAD_HALF_WIDTH;
  const length = end - start;
  if (length < 0.35) return null;
  const dx = (road.x - COMMISSION_OFFICE.x) / road.dist;
  const dz = (road.z - COMMISSION_OFFICE.z) / road.dist;
  const mid = (start + end) / 2;
  const yaw = Math.atan2(road.x - COMMISSION_OFFICE.x, road.z - COMMISSION_OFFICE.z);
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, yaw]}
      position={[COMMISSION_OFFICE.x + dx * mid, 0.05, COMMISSION_OFFICE.z + dz * mid]}
      receiveShadow
    >
      <planeGeometry args={[1.55, length]} />
      <meshStandardMaterial color="#6d655b" roughness={0.92} metalness={0.02} />
    </mesh>
  );
}

type P = { x: number; z: number };
type Sample = P & { heading: number };
type Phase = "parked" | "loading" | "departing" | "away" | "returning" | "turning" | "reversing";

const TRUCK_SCALE = 0.78;
const LOAD_TIME = 1.9;
const DEPART_TIME = 3.3;
const RETURN_TIME = 2.6;
const TURN_TIME = 0.75;
const REVERSE_TIME = 1.35;
const CHUNK_COUNT = 6;

const MATERIAL_COLORS = {
  dirt: ["#8A5424", "#C9843A", "#A36A32"],
  gravel: ["#858B8B", "#A3A6A0", "#6F777A"],
  steel: ["#687985", "#8C9BA3", "#56636C"],
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};

function bezier(a: P, b: P, c: P, d: P, count = 40): P[] {
  const points: P[] = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const u = 1 - t;
    points.push({
      x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x,
      z: u * u * u * a.z + 3 * u * u * t * b.z + 3 * u * t * t * c.z + t * t * t * d.z,
    });
  }
  return points;
}

function makePath(points: P[]) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z));
  }
  const total = lengths[lengths.length - 1];
  return (progress: number): Sample => {
    const distance = clamp(progress) * total;
    let i = 1;
    while (i < lengths.length - 1 && lengths[i] < distance) i++;
    const a = points[i - 1];
    const b = points[i];
    const span = lengths[i] - lengths[i - 1] || 1;
    const t = clamp((distance - lengths[i - 1]) / span);
    return {
      x: a.x + (b.x - a.x) * t,
      z: a.z + (b.z - a.z) * t,
      heading: Math.atan2(b.x - a.x, b.z - a.z),
    };
  };
}

const PARK = commissionToWorld(COMMISSION_PARK.x, COMMISSION_PARK.z);
const FRONT = commissionToWorld(COMMISSION_PARK.x, 2.35);

const straight = [PARK, FRONT];
const outward = bezier(
  FRONT,
  commissionToWorld(COMMISSION_PARK.x, 3.25),
  commissionToWorld(4.52, 1.54),
  commissionToWorld(5.27, -0.82),
);
const departurePath = makePath([...straight, ...outward.slice(1)]);
const returnPath = makePath([...outward].reverse());
const reversePath = makePath([FRONT, PARK]);

function groundHeight(x: number, z: number) {
  const local = commissionToLocal(x, z);
  const edge = COMMISSION_DEPTH / 2;
  if (Math.abs(local.x) > COMMISSION_WIDTH / 2 || local.z < -edge) return 0;
  if (local.z <= edge) return COMMISSION_PARK_HEIGHT;
  return COMMISSION_PARK_HEIGHT * (1 - clamp((local.z - edge) / 0.32));
}

const noRaycast = () => {};

function setTruckVisible(node: Object3D, visible: boolean) {
  node.visible = visible;
  node.traverse((child) => {
    const mesh = child as Mesh & { userData: { commissionRaycast?: Object3D["raycast"] } };
    if (!mesh.isMesh) return;
    if (!visible) {
      if (mesh.raycast !== noRaycast) {
        mesh.userData.commissionRaycast = mesh.raycast;
        mesh.raycast = noRaycast;
      }
    } else if (mesh.raycast === noRaycast) {
      mesh.raycast = mesh.userData.commissionRaycast ?? Mesh.prototype.raycast;
      delete mesh.userData.commissionRaycast;
    }
  });
}

export type TruckMaterials = { dirt: number; gravel: number; steel: number };

export function CommissionOfficeYard({
  away,
  departing,
  loaded,
  materials,
  onDeparted,
  onSelect,
  draggedRef,
  children,
}: {
  away: boolean;
  departing: boolean;
  loaded: boolean;
  materials?: TruckMaterials;
  onDeparted?: () => void;
  onSelect: () => void;
  draggedRef: MutableRefObject<boolean>;
  children?: ReactNode;
}) {
  const truck = useRef<Group>(null);
  const body = useRef<Group>(null);
  const chunks = useRef<Group>(null);
  const colors = useMemo(() => {
    if (!materials) return MATERIAL_COLORS.dirt;
    const kinds = (["dirt", "gravel", "steel"] as const).filter((kind) => materials[kind] > 0);
    if (!kinds.length) return MATERIAL_COLORS.dirt;
    if (kinds.length === 1) return MATERIAL_COLORS[kinds[0]];
    return Array.from({ length: CHUNK_COUNT }, (_, i) => MATERIAL_COLORS[kinds[i % kinds.length]][i % 3]);
  }, [materials?.dirt, materials?.gravel, materials?.steel]); // eslint-disable-line react-hooks/exhaustive-deps

  const visual = useRef({ opacity: 1, fill: 0, colors: MATERIAL_COLORS.dirt });
  const state = useRef({
    phase: (away ? "away" : "parked") as Phase,
    time: 0,
    last: 0,
    departing: false,
    away,
    loaded: false,
    parkedTime: 10,
  });

  const source = useMemo(() => {
    const p = commissionToWorld(COMMISSION_PARK.x - 0.30, -0.82);
    return new Vector3(p.x, 1.55, p.z);
  }, []);
  const target = useMemo(() => {
    const p = commissionToWorld(COMMISSION_PARK.x, COMMISSION_PARK.z - 0.34 * 1.28 * TRUCK_SCALE);
    return new Vector3(p.x, COMMISSION_PARK_HEIGHT + (0.68 + 0.52 * 1.28) * TRUCK_SCALE, p.z);
  }, []);

  useFrame(() => {
    const node = truck.current;
    if (!node) return;
    const s = state.current;
    const now = performance.now();
    const dt = s.last ? Math.min(0.25, Math.max(0, (now - s.last) / 1000)) : 0;
    s.last = now;

    const enter = (phase: Phase) => {
      s.phase = phase;
      s.time = 0;
    };

    if (departing && !s.departing) {
      s.loaded = loaded;
      enter(loaded ? "loading" : "departing");
    } else if (!departing && s.away && !away && s.phase === "away") {
      enter("returning");
    } else if (!departing && away && (s.phase === "parked" || s.phase === "returning" || s.phase === "turning" || s.phase === "reversing")) {
      enter("away");
    } else if (!departing && s.departing && (s.phase === "loading" || s.phase === "departing")) {
      enter(away ? "away" : "parked");
    }
    s.departing = departing;
    s.away = away;
    s.time += dt;
    s.parkedTime += dt;

    let pose: Sample = { ...PARK, heading: COMMISSION_YAW };
    let visible = true;
    let opacity = 1;
    let fill = 0;
    let bounce = 0;

    if (s.phase === "loading") {
      pose = { ...PARK, heading: COMMISSION_YAW };
      fill = smooth((s.time - 0.35) / (LOAD_TIME - 0.45));
      bounce = Math.sin(clamp(s.time / LOAD_TIME) * Math.PI * 6) * 0.018;
      if (s.time >= LOAD_TIME) {
        fill = 1;
        enter("departing");
      }
    } else if (s.phase === "departing") {
      const t = clamp(s.time / DEPART_TIME);
      const progress = t * t * (1.65 - 0.65 * t);
      pose = departurePath(progress);
      fill = s.loaded ? 1 : 0;
      opacity = 1 - smooth((t - 0.72) / 0.28);
      bounce = Math.sin(s.time * 15) * 0.012;
      if (t >= 1) {
        enter("away");
        visible = false;
        onDeparted?.();
      }
    } else if (s.phase === "returning") {
      const t = clamp(s.time / RETURN_TIME);
      pose = returnPath(1 - (1 - t) * (1 - t) * (1 - 0.25 * t));
      opacity = smooth(t / 0.22);
      if (t >= 1) enter("turning");
    } else if (s.phase === "turning") {
      const t = clamp(s.time / TURN_TIME);
      const from = returnPath(1).heading;
      // Swing slightly forward while turning to line up for reversing into the bay.
      const swing = Math.sin(t * Math.PI) * 0.28;
      pose = {
        x: FRONT.x + Math.sin(COMMISSION_YAW) * swing,
        z: FRONT.z + Math.cos(COMMISSION_YAW) * swing,
        heading: from + Math.PI * smooth(t),
      };
      if (t >= 1) enter("reversing");
    } else if (s.phase === "reversing") {
      const t = clamp(s.time / REVERSE_TIME);
      const p = reversePath(smooth(t));
      pose = { ...p, heading: COMMISSION_YAW };
      if (t >= 1) {
        enter("parked");
        s.parkedTime = 0;
      }
    } else if (s.phase === "away") {
      visible = false;
      opacity = 0;
    }

    if (s.phase === "parked") {
      pose = { ...PARK, heading: COMMISSION_YAW };
      if (s.parkedTime < 0.45) bounce = -Math.sin((s.parkedTime / 0.45) * Math.PI) * 0.045;
    }

    node.position.set(pose.x, groundHeight(pose.x, pose.z), pose.z);
    node.rotation.y = pose.heading;
    node.userData.truckPhase = s.phase;
    if (body.current) body.current.position.y = bounce;
    visual.current.opacity = opacity;
    visual.current.fill = fill;
    if (s.phase === "loading" || s.phase === "parked") visual.current.colors = colors;
    setTruckVisible(node, visible);

    if (chunks.current) {
      chunks.current.visible = s.phase === "loading";
      chunks.current.children.forEach((child, i) => {
        const start = i * 0.19;
        const t = (s.time - start) / 0.72;
        child.visible = s.phase === "loading" && t > 0 && t < 1;
        if (!child.visible) return;
        const p = clamp(t);
        child.position.lerpVectors(source, target, p);
        child.position.y += Math.sin(p * Math.PI) * 0.85;
        child.position.x += Math.sin(i * 2.4) * 0.10 * (1 - p);
        child.rotation.set(p * 4 + i, p * 3, 0);
      });
    }
  });

  return (
    <group>
      <CommissionDrive />
      <group
        name="commission-office"
        position={[COMMISSION_OFFICE.x, 0, COMMISSION_OFFICE.z]}
        onClick={(event) => {
          event.stopPropagation();
          if (draggedRef.current) return;
          onSelect();
        }}
      >
        <group rotation={[0, COMMISSION_YAW, 0]}>
          <CommissionOffice />
        </group>
        {children}
      </group>
      <group
        ref={truck}
        name="commission-truck"
        position={[PARK.x, COMMISSION_PARK_HEIGHT, PARK.z]}
        rotation={[0, COMMISSION_YAW, 0]}
        onClick={(event) => {
          event.stopPropagation();
          if (draggedRef.current) return;
          onSelect();
        }}
      >
        <group ref={body} scale={TRUCK_SCALE}>
          <Suspense fallback={null}>
            <CuteDumpTruck yardVisual={visual} />
          </Suspense>
        </group>
      </group>
      <group ref={chunks} visible={false}>
        {Array.from({ length: CHUNK_COUNT }, (_, i) => (
          <mesh key={i} visible={false} castShadow raycast={noRaycast}>
            <dodecahedronGeometry args={[0.13 + (i % 2) * 0.035, 0]} />
            <meshStandardMaterial color={colors[i % colors.length]} roughness={0.9} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

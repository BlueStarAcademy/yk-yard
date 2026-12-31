"use client";

import { useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  type Object3D,
} from "three";
import { clone as cloneScene } from "three/examples/jsm/utils/SkeletonUtils.js";
import { prepareTrialScene } from "./prepareTrialScene";
import { trialFit, trialModelUrl, TRIAL_BRANDS } from "./trialModels";

type FlagRef = MutableRefObject<boolean>;
type NumRef = MutableRefObject<number>;

for (const brand of TRIAL_BRANDS) useGLTF.preload(trialModelUrl(brand));

const dirtMat = new MeshStandardMaterial({ color: "#8a5424", roughness: 0.92 });
const dirtLite = new MeshStandardMaterial({ color: "#c9843a", roughness: 0.88 });
const riceMat = new MeshStandardMaterial({ color: "#e4c04a", roughness: 0.7 });
const stalkMat = new MeshStandardMaterial({ color: "#6aaa3a", roughness: 0.78 });
const steelMat = new MeshStandardMaterial({ color: "#9aa3ad", roughness: 0.34, metalness: 0.4 });
const woodMat = new MeshStandardMaterial({ color: "#b45309", roughness: 0.7 });
const asphaltMat = new MeshStandardMaterial({ color: "#3f3f46", roughness: 0.86 });
const chipMat = new MeshStandardMaterial({ color: "#6b7280", roughness: 0.8 });
const rockMat = new MeshStandardMaterial({ color: "#94a3b8", roughness: 0.76 });

function named(root: Object3D, name: string) {
  return root.getObjectByName(name) ?? null;
}

function addMesh(parent: Object3D, name: string, mesh: Mesh, pos?: [number, number, number]) {
  mesh.name = name;
  mesh.castShadow = true;
  if (pos) mesh.position.set(pos[0], pos[1], pos[2]);
  parent.add(mesh);
  return mesh;
}

function attachWorkGear(root: Group, brandId: string) {
  if (brandId === "yanmar" || brandId === "gehl") {
    const bucket = named(root, "bucket");
    if (!bucket) return;
    const dirt = new Group();
    dirt.name = "workDirt";
    const mound = new Mesh(new SphereGeometry(brandId === "gehl" ? 0.2 : 0.11, 12, 10), dirtMat);
    mound.scale.set(1.15, 0.62, brandId === "gehl" ? 1.7 : 1.35);
    mound.position.set(brandId === "gehl" ? 0.04 : -0.02, brandId === "gehl" ? 0.02 : 0.02, 0);
    const lump = new Mesh(new SphereGeometry(brandId === "gehl" ? 0.08 : 0.045, 10, 8), dirtLite);
    lump.position.set(brandId === "gehl" ? 0.1 : 0.02, brandId === "gehl" ? 0.08 : 0.05, 0.04);
    dirt.add(mound, lump);
    bucket.add(dirt);
  }

  if (brandId === "johndeere") {
    const header = new Group();
    header.name = "harvestHeader";
    header.position.set(1.02, 0.28, 0);
    addMesh(header, "headerBar", new Mesh(new BoxGeometry(0.18, 0.1, 1.12), steelMat));
    addMesh(header, "headerReel", new Mesh(new CylinderGeometry(0.12, 0.12, 1.08, 12), riceMat), [0.08, 0.16, 0]);
    header.getObjectByName("headerReel")!.rotation.x = Math.PI / 2;
    for (const z of [-0.42, -0.14, 0.14, 0.42]) {
      addMesh(header, `cutter${z}`, new Mesh(new BoxGeometry(0.16, 0.03, 0.05), steelMat), [0.14, -0.04, z]);
    }
    const crop = new Group();
    crop.name = "riceCrop";
    crop.position.set(0.28, -0.2, 0);
    for (let i = 0; i < 7; i += 1) {
      const stalk = new Mesh(new CylinderGeometry(0.012, 0.016, 0.34, 6), stalkMat);
      stalk.position.set((i % 2) * 0.05, 0.12, -0.48 + i * 0.16);
      const grain = new Mesh(new SphereGeometry(0.035, 8, 6), riceMat);
      grain.position.set(0, 0.2, 0);
      stalk.add(grain);
      crop.add(stalk);
    }
    header.add(crop);
    const grainLoad = new Group();
    grainLoad.name = "riceLoad";
    grainLoad.position.set(-0.55, 0.72, 0);
    addMesh(grainLoad, "grainPile", new Mesh(new SphereGeometry(0.16, 10, 8), riceMat));
    grainLoad.children[0].scale.set(1.3, 0.55, 0.9);
    root.add(header, grainLoad);
  }

  if (brandId === "manitou") {
    const forks = named(root, "forks");
    if (!forks) return;
    const cargo = new Group();
    cargo.name = "carryLoad";
    cargo.position.set(0.28, 0.16, 0);
    addMesh(cargo, "pallet", new Mesh(new BoxGeometry(0.42, 0.05, 0.38), woodMat));
    addMesh(cargo, "crate", new Mesh(new BoxGeometry(0.32, 0.22, 0.3), woodMat), [0, 0.14, 0]);
    forks.add(cargo);
  }

  if (brandId === "voegle") {
    const pave = new Group();
    pave.name = "paveStrip";
    pave.position.set(-1.15, 0.03, 0);
    addMesh(pave, "asphalt", new Mesh(new BoxGeometry(1.1, 0.035, 0.92), asphaltMat));
    root.add(pave);
  }

  if (brandId === "wirtgen") {
    const chips = new Group();
    chips.name = "millChips";
    chips.position.set(0.62, 0.08, 0);
    for (let i = 0; i < 6; i += 1) {
      addMesh(
        chips,
        `chip${i}`,
        new Mesh(new SphereGeometry(0.035, 8, 6), chipMat),
        [(i % 3) * 0.06, 0.02 + (i % 2) * 0.03, -0.16 + i * 0.06],
      );
    }
    root.add(chips);
  }

  if (brandId === "kleemann") {
    const rocks = new Group();
    rocks.name = "crushRocks";
    const hopper = named(root, "hopperInner") ?? root;
    rocks.position.set(brandId === "kleemann" && hopper !== root ? 0 : -1.08, hopper !== root ? 0.08 : 0.98, 0);
    for (let i = 0; i < 5; i += 1) {
      addMesh(
        rocks,
        `rock${i}`,
        new Mesh(new SphereGeometry(0.05, 8, 6), rockMat),
        [-0.08 + (i % 3) * 0.08, 0.02, -0.12 + i * 0.06],
      );
    }
    hopper.add(rocks);
  }
}

type RestJoint = { x: number; y: number; z: number; q: Quaternion };

type RestPose = {
  boom?: RestJoint;
  arm?: RestJoint;
  bucket?: RestJoint;
  knuckle?: RestJoint;
  forks?: RestJoint;
  conveyor?: RestJoint;
  hopper?: RestJoint;
  wingL?: RestJoint;
  wingR?: RestJoint;
  cab?: { y: number };
};

function captureRest(root: Object3D): RestPose {
  const take = (name: string) => {
    const node = named(root, name);
    if (!node) return undefined;
    node.rotation.setFromQuaternion(node.quaternion);
    return { x: node.rotation.x, y: node.rotation.y, z: node.rotation.z, q: node.quaternion.clone() };
  };
  return {
    boom: take("boom"),
    arm: take("arm"),
    bucket: take("bucket"),
    knuckle: take("knuckle"),
    forks: take("forks"),
    conveyor: take("conveyor"),
    hopper: take("hopper"),
    wingL: take("wingL"),
    wingR: take("wingR"),
    cab: named(root, "cab") ? { y: named(root, "cab")!.position.y } : undefined,
  };
}

function spinNode(node: Object3D | null, dt: number, speed: number, axis: "x" | "y" | "z" = "z") {
  if (!node) return;
  node.rotation[axis] += dt * speed;
}

function poseJoint(node: Object3D | null, rest: RestJoint | undefined, delta = 0, axis: "x" | "z" = "z") {
  if (!node || !rest) return;
  node.quaternion.copy(rest.q);
  if (!delta) return;
  if (axis === "x") node.rotateX(delta);
  else node.rotateZ(delta);
}

function crawlTracks(root: Object3D, dt: number, speed: number) {
  if (speed === 0) return;
  root.traverse((node) => {
    const grouser = /-g([BT])\d+$/.exec(node.name);
    if (!grouser) return;
    const track = node.parent;
    if (!track) return;
    if (track.userData.trackMin == null) {
      let min = Infinity;
      let max = -Infinity;
      for (const child of track.children) {
        if (!/-g[BT]\d+$/.test(child.name)) continue;
        min = Math.min(min, child.position.x);
        max = Math.max(max, child.position.x);
      }
      track.userData.trackMin = min;
      track.userData.trackMax = max;
    }
    const min = track.userData.trackMin as number;
    const max = track.userData.trackMax as number;
    const span = Math.max(0.2, max - min);
    const direction = grouser[1] === "B" ? -1 : 1;
    node.position.x += dt * speed * direction;
    if (node.position.x > max) node.position.x -= span;
    if (node.position.x < min) node.position.x += span;
  });
}

function blinkEyes(root: Object3D, t: number) {
  const eyes = named(root, "cute_eyes_preview") ?? named(root, "cute_eyes");
  if (!eyes) return;
  const phase = t % 3.5;
  eyes.scale.y = phase > 3.36 ? 0.12 : eyes.scale.x;
}

export function TrialMachine({
  brandId,
  driving = false,
  drivingRef,
  turning = false,
  turningRef,
  working = false,
  workingRef,
  turn = 0,
  turnRef,
  scale = 1,
  fit = true,
  scoopPhase,
  scoopPhaseRef,
  scoopFillRef,
  scoopGround = false,
}: {
  brandId: string;
  driving?: boolean;
  drivingRef?: FlagRef;
  turning?: boolean;
  turningRef?: FlagRef;
  working?: boolean;
  workingRef?: FlagRef;
  turn?: number;
  turnRef?: NumRef;
  scale?: number;
  fit?: boolean;
  scoopPhase?: "idle" | "dig" | "carry" | "dump";
  scoopPhaseRef?: MutableRefObject<"idle" | "dig" | "carry" | "dump">;
  scoopFillRef?: NumRef;
  scoopGround?: boolean;
}) {
  const url = trialModelUrl(brandId);
  const { scene } = useGLTF(url);
  const liveDrive = useRef(driving);
  const liveTurn = useRef(turning);
  const liveWork = useRef(working);
  const liveHeading = useRef(turn);
  const armClock = useRef(0);
  const root = useRef<Group>(null);

  const prepared = useMemo(() => {
    const cloned = cloneScene(scene) as Group;
    prepareTrialScene(cloned, brandId);
    attachWorkGear(cloned, brandId);
    cloned.userData.rest = captureRest(cloned);
    cloned.updateWorldMatrix(true, true);
    return cloned;
  }, [scene, brandId]);

  useFrame(({ clock }, dt) => {
    liveDrive.current = drivingRef?.current ?? driving;
    liveTurn.current = turningRef?.current ?? turning;
    liveWork.current = workingRef?.current ?? working;
    liveHeading.current = turnRef?.current ?? turn;
    const node = root.current;
    if (!node) return;
    const t = clock.getElapsedTime();
    const moving = liveDrive.current;
    const spinning = liveTurn.current;
    const busy = liveWork.current || (!moving && !spinning);
    const rest = (prepared.userData.rest ?? {}) as RestPose;
    const pace = busy ? 2.15 : moving ? 1.35 : 1.05;

    node.position.y = Math.sin(t * (moving ? 8.2 : busy ? 3.4 : 2.1)) * (moving ? 0.03 : busy ? 0.016 : 0.01);
    node.rotation.z = spinning ? liveHeading.current * 0.06 : moving ? Math.sin(t * 7) * 0.012 : 0;

    blinkEyes(prepared, t);
    crawlTracks(prepared, dt, moving ? 0.85 : spinning ? 0.55 : busy ? 0.18 : 0.06);

    const wheelSpeed = moving ? 6.4 : spinning ? 4.6 : busy ? 1.6 : 0.5;
    for (const name of ["wheelFL", "wheelFR", "wheelRL", "wheelRR"]) {
      const wheel = named(prepared, name);
      if (!wheel) continue;
      let spin = wheelSpeed;
      if (brandId === "gehl" && spinning) {
        const left = name.endsWith("L");
        spin *= left ? (liveHeading.current >= 0 ? -1 : 1) : liveHeading.current >= 0 ? 1 : -1;
      }
      spinNode(wheel, dt, spin, "z");
    }

    spinNode(named(prepared, "frontDrum"), dt, moving || busy ? (moving ? 5.6 : 3.4) : 1.2, "y");
    spinNode(named(prepared, "rearDrum"), dt, moving || busy ? (moving ? 5.2 : 3.1) : 1.1, "y");
    spinNode(named(prepared, "drum"), dt, moving || busy ? 8.4 : 1.8, "y");
    spinNode(named(prepared, "headerReel"), dt, busy ? 5.8 : moving ? 2.4 : 0.8, "y");

    const boom = named(prepared, "boom");
    const arm = named(prepared, "arm");
    const bucket = named(prepared, "bucket");
    const dirt = named(prepared, "workDirt");

    const scoop = scoopPhaseRef?.current ?? scoopPhase;
    if (brandId === "yanmar" && boom && rest.boom && scoop) {
      const fill = Math.max(0, Math.min(1, scoopFillRef?.current ?? 0));
      if (scoop === "dig") {
        const bite = Math.sin(t * 8.4);
        poseJoint(boom, rest.boom, (scoopGround ? -1.28 : -0.92) + bite * 0.04);
        poseJoint(arm, rest.arm, (scoopGround ? 0.34 : 0.06) - bite * 0.03);
        poseJoint(bucket, rest.bucket, (scoopGround ? 0.48 : 0.34) + bite * 0.05);
        if (dirt) {
          dirt.visible = fill > 0.03;
          dirt.scale.setScalar(0.28 + fill * 0.92);
        }
      } else if (scoop === "carry") {
        poseJoint(boom, rest.boom, -0.38);
        poseJoint(arm, rest.arm, 0.16);
        poseJoint(bucket, rest.bucket, 0.24);
        if (dirt) {
          dirt.visible = fill > 0.03;
          dirt.scale.setScalar(0.42 + fill * 0.78);
        }
      } else if (scoop === "dump") {
        poseJoint(boom, rest.boom, scoopGround ? -0.36 : 0.18);
        poseJoint(arm, rest.arm, scoopGround ? 0.02 : -0.04);
        poseJoint(bucket, rest.bucket, scoopGround ? -1.58 : -0.9);
        if (dirt) {
          dirt.visible = scoopGround && fill > 0.04;
          if (dirt.visible) dirt.scale.setScalar(0.32 + fill * 0.62);
        }
      } else {
        poseJoint(boom, rest.boom, scoopGround ? -1.08 : -0.78);
        poseJoint(arm, rest.arm, scoopGround ? 0.24 : 0.02);
        poseJoint(bucket, rest.bucket, scoopGround ? 0.38 : 0.16);
        if (dirt) dirt.visible = false;
      }
    } else if (brandId === "yanmar" && boom && rest.boom) {
      const traveling = moving || spinning;
      if (traveling) {
        poseJoint(boom, rest.boom);
        poseJoint(arm, rest.arm);
        poseJoint(bucket, rest.bucket);
        if (dirt) dirt.visible = false;
      } else {
        armClock.current += dt;
        const cycle = (armClock.current * 0.72) % 1;
        const dig = cycle < 0.38 ? cycle / 0.38 : cycle < 0.62 ? 1 : cycle < 0.82 ? 1 - (cycle - 0.62) / 0.2 : 0;
        const lift = cycle < 0.38 ? 0 : cycle < 0.62 ? (cycle - 0.38) / 0.24 : cycle < 0.82 ? 1 : 1 - (cycle - 0.82) / 0.18;
        const dump = cycle > 0.62 && cycle < 0.84 ? Math.sin(((cycle - 0.62) / 0.22) * Math.PI) : 0;
        poseJoint(boom, rest.boom, -0.18 + dig * 0.42 - lift * 0.28);
        poseJoint(arm, rest.arm, 0.22 - dig * 0.38 + lift * 0.18);
        poseJoint(bucket, rest.bucket, dig * 0.42 - dump * 0.7);
        if (dirt) {
          const load = Math.max(0, lift * (1 - dump));
          dirt.visible = load > 0.08;
          dirt.scale.setScalar(0.55 + load * 0.55);
        }
      }
    }

    if (brandId === "gehl" && boom && rest.boom) {
      const cycle = (t * (busy ? 0.85 : 0.4)) % 1;
      const scoop = cycle < 0.4 ? cycle / 0.4 : cycle < 0.7 ? 1 : 1 - (cycle - 0.7) / 0.3;
      poseJoint(boom, rest.boom, busy ? -0.08 + scoop * 0.38 : Math.sin(t * pace) * 0.05);
      poseJoint(bucket, rest.bucket, busy ? scoop * 0.46 - (cycle > 0.72 ? 0.5 : 0) : 0);
      if (dirt) {
        dirt.visible = busy && scoop > 0.35 && cycle < 0.82;
        dirt.scale.setScalar(0.6 + scoop * 0.4);
      }
    }

    if (brandId === "manitou" && boom && rest.boom) {
      const lift = busy ? 0.5 + Math.sin(t * 1.35) * 0.28 : 0.12 + Math.sin(t * 0.8) * 0.05;
      poseJoint(boom, rest.boom, lift * 0.22);
      poseJoint(named(prepared, "knuckle"), rest.knuckle, -lift * 0.18);
      poseJoint(named(prepared, "forks"), rest.forks, Math.sin(t * 1.35 + 0.4) * (busy ? 0.08 : 0.03));
      const cargo = named(prepared, "carryLoad");
      if (cargo) cargo.visible = busy || moving;
    }

    if (brandId === "johndeere") {
      const header = named(prepared, "harvestHeader");
      if (header) header.position.y = 0.28 + (busy ? Math.sin(t * 3.2) * 0.02 : 0);
      const crop = named(prepared, "riceCrop");
      if (crop) {
        crop.visible = busy;
        crop.children.forEach((stalk, index) => {
          const cut = busy ? (Math.sin(t * 2.4 + index) + 1) * 0.5 : 1;
          stalk.scale.y = 0.35 + cut * 0.65;
          stalk.rotation.z = busy ? Math.sin(t * 4 + index) * 0.18 : 0;
        });
      }
      const load = named(prepared, "riceLoad");
      if (load) {
        load.visible = busy;
        load.scale.setScalar(busy ? 0.85 + Math.sin(t * 2) * 0.08 : 0.4);
      }
    }

    if (brandId === "voegle") {
      const wingL = named(prepared, "wingL");
      const wingR = named(prepared, "wingR");
      const open = busy ? 0.18 + Math.sin(t * 1.7) * 0.12 : 0.04;
      poseJoint(wingL, rest.wingL, open, "x");
      poseJoint(wingR, rest.wingR, -open, "x");
      const hopper = named(prepared, "hopper");
      poseJoint(hopper, rest.hopper, Math.sin(t * 1.4) * (busy ? 0.04 : 0.015));
      const screed = named(prepared, "screed");
      if (screed) screed.position.y = 0.18 + (busy ? Math.sin(t * 9) * 0.008 : 0);
      const pave = named(prepared, "paveStrip");
      if (pave) {
        pave.visible = busy || moving;
        pave.scale.x = moving ? 1.15 : busy ? 0.85 + Math.sin(t * 1.2) * 0.08 : 0.4;
      }
    }

    if (brandId === "wirtgen") {
      const conveyor = named(prepared, "conveyor");
      poseJoint(conveyor, rest.conveyor, Math.sin(t * (busy ? 1.8 : 1.1)) * (busy ? 0.08 : 0.03));
      const chips = named(prepared, "millChips");
      if (chips) {
        chips.visible = busy || moving;
        chips.children.forEach((chip, index) => {
          chip.position.y = 0.02 + Math.abs(Math.sin(t * 8 + index)) * (busy ? 0.08 : 0.02);
        });
      }
    }

    if (brandId === "kleemann") {
      const conveyor = named(prepared, "conveyor");
      poseJoint(conveyor, rest.conveyor, Math.sin(t * (busy ? 1.9 : 1.1)) * (busy ? 0.09 : 0.03));
      const rocks = named(prepared, "crushRocks");
      if (rocks) {
        rocks.visible = busy;
        rocks.position.y = (named(prepared, "hopperInner") ? 0.08 : 0.98) + (busy ? Math.sin(t * 10) * 0.02 : 0);
        rocks.rotation.y = t * (busy ? 1.6 : 0.3);
      }
      node.position.y += busy ? Math.sin(t * 16) * 0.006 : 0;
    }

    for (const name of ["roller0", "roller1", "roller2", "roller3"]) {
      spinNode(named(prepared, name), dt, busy || moving ? 5.2 : 1.4, "z");
    }
  });

  const fitScale = (fit ? trialFit(brandId) : 1) * scale;
  return (
    <group ref={root} scale={fitScale} name={`trial-${brandId}`}>
      <primitive object={prepared} />
    </group>
  );
}

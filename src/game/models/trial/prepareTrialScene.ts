import {
  BoxGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  type Material,
  type Object3D,
} from "three";

export type TrialLookId = string;

function cloneMaterials(mesh: Mesh) {
  mesh.material = Array.isArray(mesh.material) ? mesh.material.map((item) => item.clone()) : mesh.material.clone();
}

export function prepareTrialMaterials(root: Object3D, modelId: TrialLookId) {
  root.traverse((node) => {
    const mesh = node as Mesh;
    if (!mesh.isMesh) return;
    if (/lid|brow|eyebrow/i.test(mesh.name)) {
      mesh.visible = false;
      return;
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (modelId === "yanmar") cloneMaterials(mesh);
    const geometry = mesh.geometry;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      const mat = material as MeshStandardMaterial & { vertexColors?: boolean };
      if (geometry?.getAttribute("color")) {
        mat.vertexColors = true;
      }
      if (mat.isMeshStandardMaterial) {
        mat.metalness = Math.min(mat.metalness ?? 0, 0.16);
        mat.roughness = Math.max(mat.roughness ?? 0.5, 0.34);
      }
      if (
        (modelId === "yanmar" ||
          modelId === "johndeere" ||
          modelId === "manitou" ||
          modelId === "voegle" ||
          modelId === "wirtgen" ||
          modelId === "hamm" ||
          modelId === "gehl") &&
        (mat.name === "glass" || mesh.name === "cabGlass")
      ) {
        mat.color = new Color("#9adcf8");
        mat.transparent = true;
        mat.opacity = modelId === "yanmar" ? 0.16 : 0.4;
        mat.roughness = 0.06;
        mat.metalness = 0.04;
        mat.depthWrite = false;
        mat.side = DoubleSide;
      }
      if (
        modelId === "yanmar" &&
        (mat.name === "excavator_paint_butter_x" || mat.name === "excavator_paint_butter_x.001")
      ) {
        mat.color = new Color("#fd130a");
        mat.roughness = 0.36;
        mat.metalness = 0.04;
      }
      if (modelId === "yanmar" && (mesh.name === "excavator_windows" || mat.name === "excavator_window_glass_x")) {
        mat.color = new Color("#9adcf8");
        mat.transparent = true;
        mat.opacity = 0.14;
        mat.roughness = 0.04;
        mat.metalness = 0.02;
        mat.depthWrite = false;
        mat.side = DoubleSide;
        mesh.renderOrder = 3;
        mesh.castShadow = false;
      }
      (mat as Material).needsUpdate = true;
    }
  });
  root.traverse((node) => {
    const mesh = node as Mesh;
    if (!mesh.isMesh) return;
    if (modelId === "yanmar" && /cute_eye/i.test(mesh.name)) {
      mesh.renderOrder = 4;
    }
  });
}

function yanmarCabCentroid(mesh: Mesh, ia: number, ib: number, ic: number) {
  const pos = mesh.geometry.getAttribute("position");
  return [
    (pos.getX(ia) + pos.getX(ib) + pos.getX(ic)) / 3,
    (pos.getY(ia) + pos.getY(ib) + pos.getY(ic)) / 3,
    (pos.getZ(ia) + pos.getZ(ib) + pos.getZ(ic)) / 3,
  ] as const;
}

function isYanmarCabVolume(x: number, y: number, z: number) {
  return x > -0.36 && x < 0.7 && y >= 0 && z > 0.08 && z < 1.55;
}

function isYanmarCabRoof(x: number, y: number, z: number) {
  return x > -0.28 && x < 0.66 && y >= 1.86 && z > 0.16 && z < 1.42;
}

function isYanmarCabWindow(x: number, y: number, z: number) {
  if (y <= 0.5 || y >= 1.74) return false;
  const front = z > 1.16 && x > -0.22 && x < 0.56;
  const rear = z < 0.34 && x > -0.18 && x < 0.56;
  const outer = x > 0.5 && z > 0.3 && z < 1.24;
  const inner = x < -0.12 && z > 0.3 && z < 1.24;
  return front || rear || outer || inner;
}

export function prepareYanmarCab(root: Object3D) {
  const upper = root.getObjectByName("excavator_upper") as Mesh | undefined;
  if (!upper?.isMesh || !upper.geometry) return;
  upper.geometry = upper.geometry.clone();
  const geometry = upper.geometry;
  const index = geometry.getIndex();
  if (!index) return;

  const body: number[] = [];
  const frame: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const ia = index.getX(i);
    const ib = index.getX(i + 1);
    const ic = index.getX(i + 2);
    const [x, y, z] = yanmarCabCentroid(upper, ia, ib, ic);
    if (isYanmarCabVolume(x, y, z) || isYanmarCabRoof(x, y, z)) {
      if (isYanmarCabWindow(x, y, z)) continue;
      frame.push(ia, ib, ic);
      continue;
    }
    body.push(ia, ib, ic);
  }

  geometry.setIndex(body);
  geometry.computeBoundingSphere();
  const frameGeometry = geometry.clone();
  frameGeometry.setIndex(frame);
  frameGeometry.computeBoundingSphere();
  const frameMesh = new Mesh(
    frameGeometry,
    new MeshStandardMaterial({
      color: "#0b0d10",
      roughness: 0.42,
      metalness: 0.1,
      side: DoubleSide,
    }),
  );
  frameMesh.name = "excavator_cab_frame";
  frameMesh.castShadow = true;
  frameMesh.receiveShadow = true;
  upper.add(frameMesh);

  const redMat = new MeshStandardMaterial({
    color: "#fd130a",
    roughness: 0.38,
    metalness: 0.04,
  });
  const blockGeo = new BoxGeometry(0.11, 0.28, 0.62);
  for (const [name, x] of [
    ["yanmar_cab_red_outer", 0.688],
    ["yanmar_cab_red_inner", -0.392],
  ] as const) {
    const block = new Mesh(blockGeo, redMat);
    block.name = name;
    block.position.set(x, 0.42, 0.58);
    block.castShadow = true;
    block.receiveShadow = true;
    upper.add(block);
  }
}

export function makePreviewEyes(withMouth: boolean) {
  const eyes = new Group();
  eyes.name = "cute_eyes_preview";
  const white = new MeshStandardMaterial({ color: "#ffffff", roughness: 0.18 });
  const pupil = new MeshStandardMaterial({ color: "#111111", roughness: 0.22 });
  const mouth = new MeshStandardMaterial({ color: "#243044", roughness: 0.4 });
  for (const side of [-1, 1] as const) {
    const eye = new Group();
    eye.name = side < 0 ? "cute_eye_l" : "cute_eye_r";
    eye.position.set(side * 0.118, 0.02, 0);
    const sclera = new Mesh(new SphereGeometry(0.112, 22, 16), white);
    sclera.name = "sclera";
    sclera.scale.set(0.92, 1.48, 0.5);
    const pupilMesh = new Mesh(new SphereGeometry(0.046, 14, 12), pupil);
    pupilMesh.name = "pupil";
    pupilMesh.position.set(0.012, -0.016, 0.052);
    pupilMesh.scale.set(0.92, 1.18, 0.55);
    const highlight = new Mesh(new SphereGeometry(0.018, 10, 8), white);
    highlight.name = "highlight";
    highlight.position.set(0.028, 0.03, 0.068);
    eye.add(sclera, pupilMesh, highlight);
    eyes.add(eye);
  }
  if (withMouth) {
    const smile = new Mesh(new TorusGeometry(0.064, 0.012, 8, 16, Math.PI), mouth);
    smile.name = "cute_smile";
    smile.position.set(0, -0.145, 0.03);
    smile.rotation.set(0.1, 0, Math.PI);
    eyes.add(smile);
  }
  eyes.traverse((node) => {
    const mesh = node as Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.renderOrder = 4;
  });
  return eyes;
}

export function replacePreviewEyes(root: Object3D, modelId: TrialLookId) {
  const old = root.getObjectByName("cute_eyes");
  if (!old?.parent) return;
  old.visible = false;
  old.traverse((node) => {
    node.visible = false;
  });
  const next = makePreviewEyes(modelId === "yanmar");
  next.position.copy(old.position);
  next.quaternion.copy(old.quaternion);
  next.scale.copy(old.scale);
  old.parent.add(next);
}

export function prepareTrialScene(root: Object3D, modelId: TrialLookId) {
  prepareTrialMaterials(root, modelId);
  if (modelId === "yanmar") {
    prepareYanmarCab(root);
    const boom = root.getObjectByName("boom");
    if (boom) boom.position.z = -0.02;
  }
  replacePreviewEyes(root, modelId);
}

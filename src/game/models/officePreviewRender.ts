import {
  ACESFilmicToneMapping,
  AmbientLight,
  Box3,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  CircleGeometry,
  OrthographicCamera,
  PCFShadowMap,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import type { BuildingId } from "@/src/lib/balance";
import { getOfficeModel, OFFICE_YARD_SCALE } from "./officeModel";
import { facilityLevel, getFacilityModel } from "./facilityModels";
import { FACILITY_YARD_SCALE } from "@/src/lib/layout";

import { BUILDING_YAW as PREVIEW_YARD_YAW } from "./buildingKit";

export type OfficeView = "angle" | "front";

const cache = new Map<string, string>();
let renderer: WebGLRenderer | null = null;

export function renderOfficeImage(input: number, view: OfficeView = "angle", size = 640, id: BuildingId = "office") {
  const level = facilityLevel(id, input);
  const key = `${id}:${level}:${view}:${size}`;
  const hit = cache.get(key);
  if (hit) return hit;

  if (!renderer) {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.setClearColor(0x000000, 0);
  }
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);

  const scene = new Scene();
  scene.add(new HemisphereLight("#FFF6DE", "#78916A", 1.65));
  scene.add(new AmbientLight("#ffffff", 0.35));
  const light = new DirectionalLight("#FFF4D2", 2.5);
  light.position.set(-4, 10, 7);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  const shadowExtent = id === "office" ? 4 * OFFICE_YARD_SCALE : 4;
  light.shadow.camera.left = -shadowExtent;
  light.shadow.camera.right = shadowExtent;
  light.shadow.camera.top = id === "office" ? 6 * OFFICE_YARD_SCALE : 6;
  light.shadow.camera.bottom = -shadowExtent;
  light.shadow.camera.near = 0.5;
  light.shadow.camera.far = 30;
  light.shadow.bias = -0.0005;
  light.shadow.normalBias = 0.025;
  scene.add(light);

  const model = (id === "office" ? getOfficeModel(level) : getFacilityModel(id, level)).clone(true);
  if (id === "office") model.scale.setScalar(OFFICE_YARD_SCALE);
  else model.scale.setScalar(FACILITY_YARD_SCALE);
  if (view === "front") model.rotation.y = PREVIEW_YARD_YAW;
  scene.add(model);
  const shadowGeometry = new CircleGeometry(1, 48);
  const shadowMaterial = new MeshBasicMaterial({ color: "#263c35", transparent: true, opacity: 0.13, depthWrite: false });
  const shadow = new Mesh(shadowGeometry, shadowMaterial);
  shadow.rotation.x = -Math.PI / 2;
  const shadowScale = id === "office" ? OFFICE_YARD_SCALE : FACILITY_YARD_SCALE;
  shadow.scale.set(1.95 * shadowScale, 1.65 * shadowScale, 1);
  shadow.position.y = -0.015;
  scene.add(shadow);

  model.updateMatrixWorld(true);
  const bounds = new Box3().setFromObject(model);
  const center = bounds.getCenter(new Vector3());
  const direction = view === "front"
    ? new Vector3(0, 1.72, 0.92).normalize()
    : new Vector3(0.85, 1.12, 1.65).normalize();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.copy(center).addScaledVector(direction, 20);
  camera.lookAt(center);
  camera.updateMatrixWorld(true);

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const p = new Vector3();
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const positions = object.geometry.getAttribute("position");
    for (let i = 0; i < positions.count; i++) {
      p.fromBufferAttribute(positions, i).applyMatrix4(object.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    }
  });
  // Preserve much of the size difference while keeping smaller offices readable.
  const fit = Math.max(maxX - minX, maxY - minY, 3.6) * 1.12;
  const shared = id === "office" ? 6.0 * OFFICE_YARD_SCALE : 5.0;
  const span = Math.max(fit, fit + (shared - fit) * 0.45);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  camera.left = cx - span / 2;
  camera.right = cx + span / 2;
  camera.top = cy + span / 2;
  camera.bottom = cy - span / 2;
  camera.updateProjectionMatrix();

  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL("image/webp", 0.92);
  light.shadow.dispose();
  shadowGeometry.dispose();
  shadowMaterial.dispose();
  cache.set(key, url);
  return url;
}

export function releaseOfficePreviewRenderer() {
  if (!renderer) return;
  renderer.dispose();
  renderer.forceContextLoss();
  renderer = null;
}

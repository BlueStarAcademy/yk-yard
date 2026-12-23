/**
 * COC급 기지 비주얼 업그레이드 준비 목록.
 * 라이브 YardCanvas / YardClient 는 이 파일을 import 하지 않는다.
 * 에셋 파일이 public/ 에 실제로 생기고 아이소 카메라와 맞을 때만 구현에서 연결한다.
 * 상세: art/yard-coc-upgrade/PREP.md
 */

export const YARD_VISUAL_PREP = {
  liveRenderer: "YardCanvas",
  unused2dStage: "YardStage2D",
  camera: "YardCamera",
  keepWorking: [
    "login yard",
    "zoom out",
    "drag pan",
    "collect",
    "upgrade markers",
    "building clicks",
  ],
  codeTouchPoints: [
    "src/game/models/World.tsx",
    "src/game/models/Buildings.tsx",
    "src/game/models/Props.tsx",
    "src/game/yard/YardCanvas.tsx",
    "src/game/look/palette.ts",
    "src/game/models/ToonMat.tsx",
  ],
  doNotApplyYet: [
    "/images/play/yard.webp",
    "/images/play/office.webp",
    "/models/office.glb",
    "/models/warehouse.glb",
    "/models/workshop.glb",
    "/models/hangar.glb",
    "/models/free-trial/cute-dump-truck.glb",
  ],
  plannedPublicRoots: ["/images/yard/", "/models/yard/"],
} as const;

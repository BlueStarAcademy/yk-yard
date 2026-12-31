"use client";

import { YARD_ROADS, YARD_ROAD_HALF_WIDTH, yardRoadVisible } from "@/src/lib/layout";

const SKIP = () => null;

/** 축소해도 도로가 읽히도록 두께·대비·깊이 오프셋을 준다. */
export function YardRoads({ unlockedRegions }: { unlockedRegions: readonly string[] }) {
  return (
    <group>
      {YARD_ROADS.filter((road) => yardRoadVisible(road, unlockedRegions)).map((road) => {
        const length = road.max - road.min + YARD_ROAD_HALF_WIDTH * 2;
        const cx = road.axis === "x" ? road.at : (road.min + road.max) / 2;
        const cz = road.axis === "z" ? road.at : (road.min + road.max) / 2;
        const width = road.axis === "x" ? YARD_ROAD_HALF_WIDTH * 2 : length;
        const depth = road.axis === "z" ? YARD_ROAD_HALF_WIDTH * 2 : length;
        return (
          <group key={`${road.region}-${road.axis}-${road.at}-${road.min}`}>
            <mesh position={[cx, 0.07, cz]} receiveShadow raycast={SKIP} renderOrder={2}>
              <boxGeometry args={[width + 0.56, 0.08, depth + 0.56]} />
              <meshBasicMaterial
                color="#d2c4ae"
                polygonOffset
                polygonOffsetFactor={-8}
                polygonOffsetUnits={-8}
              />
            </mesh>
            <mesh position={[cx, 0.13, cz]} receiveShadow raycast={SKIP} renderOrder={3}>
              <boxGeometry args={[width, 0.1, depth]} />
              <meshBasicMaterial
                color="#3a342e"
                polygonOffset
                polygonOffsetFactor={-10}
                polygonOffsetUnits={-10}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

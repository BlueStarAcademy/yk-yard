"use client";

import { YARD_ROADS, YARD_ROAD_HALF_WIDTH, yardRoadVisible } from "@/src/lib/layout";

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
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0.048, cz]} receiveShadow raycast={() => null}>
              <planeGeometry args={[width + 0.42, depth + 0.42]} />
              <meshStandardMaterial color="#8d8274" roughness={0.94} metalness={0.02} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0.056, cz]} receiveShadow raycast={() => null}>
              <planeGeometry args={[width, depth]} />
              <meshStandardMaterial color="#5f584f" roughness={0.9} metalness={0.03} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

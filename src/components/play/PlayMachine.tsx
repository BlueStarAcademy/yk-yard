"use client";

import dynamic from "next/dynamic";

const ART = "v4";

const FLAT: Record<string, string> = {
  truck: `/images/play/truck.webp?v=${ART}`,
  van: `/images/play/van.webp?v=${ART}`,
};

const MachineCanvas = dynamic(() => import("./MachineCanvas").then((mod) => mod.MachineCanvas), {
  ssr: false,
  loading: () => <span className="yk-play-machine yk-machine-canvas" />,
});

export function PlayMachine({
  brandId,
  size = 120,
  driving = false,
  working = false,
  label,
}: {
  brandId: string;
  size?: number;
  driving?: boolean;
  working?: boolean;
  label?: string;
}) {
  const flat = FLAT[brandId];
  if (flat) {
    return (
      <img
        className={`yk-play-machine${driving ? " is-driving" : ""}`}
        src={flat}
        alt={label ?? ""}
        width={size}
        height={size}
        draggable={false}
      />
    );
  }
  return <MachineCanvas brandId={brandId} size={size} driving={driving} working={working} label={label} />;
}

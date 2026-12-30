import shortage from "./CostShortage.module.css";

const ICON_SRC = {
  dirt: "/images/ui/icon-dirt.webp",
  gravel: "/images/ui/icon-gravel.webp",
  steel: "/images/ui/icon-steel.webp",
  gold: "/images/icons/gold.webp",
  diamond: "/images/icons/diamond.webp",
  stamina: "/images/icons/stamina.webp",
  ticket: "/images/icons/ticket.svg",
  heavyCoin: "/images/icons/heavyCoin.webp",
  part: "/images/ui/icon-part.webp",
  truck: "/images/icons/truck.svg",
} as const;

export type GameIconId = keyof typeof ICON_SRC;

export function GameIcon({
  id,
  size = 22,
  label,
}: {
  id: GameIconId | string;
  size?: number;
  label?: string;
}) {
  const src = ICON_SRC[id as GameIconId] ?? ICON_SRC.dirt;
  return (
    <img
      className="yk-game-icon"
      src={src}
      alt={label ?? ""}
      width={size}
      height={size}
      draggable={false}
    />
  );
}

export function CostIcons({
  cost,
  stock,
  size = 16,
}: {
  cost: { dirt?: number; gravel?: number; steel?: number };
  /** 넘기면 모자란 재료만 붉게 표시한다. */
  stock?: { dirt: number; gravel: number; steel: number };
  size?: number;
}) {
  const rows = (
    [
      ["dirt", cost.dirt ?? 0],
      ["gravel", cost.gravel ?? 0],
      ["steel", cost.steel ?? 0],
    ] as const
  ).filter(([, amount]) => amount > 0);
  if (!rows.length) return <span>무료</span>;
  return (
    <span className="yk-cost-icons">
      {rows.map(([id, amount]) => (
        <IconCount key={id} id={id} value={amount} size={size} short={stock ? stock[id] < amount : false} />
      ))}
    </span>
  );
}

export function IconCount({
  id,
  value,
  cap,
  size = 22,
  label,
  short = false,
}: {
  id: GameIconId | string;
  value: number | string;
  cap?: number | string;
  size?: number;
  label?: string;
  short?: boolean;
}) {
  return (
    <span className={short ? `yk-icon-count ${shortage.short}` : "yk-icon-count"} aria-label={label} data-short={short || undefined}>
      <GameIcon id={id} size={size} />
      <strong>
        {value}
        {cap != null ? `/${cap}` : ""}
      </strong>
    </span>
  );
}

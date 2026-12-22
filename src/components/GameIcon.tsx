const ICON_SRC = {
  dirt: "/images/icons/dirt.svg",
  gravel: "/images/icons/gravel.svg",
  steel: "/images/icons/steel.svg",
  gold: "/images/icons/gold.svg",
  diamond: "/images/icons/diamond.svg",
  stamina: "/images/icons/stamina.svg",
  ticket: "/images/icons/ticket.svg",
  heavyCoin: "/images/icons/heavyCoin.svg",
  part: "/images/icons/part.svg",
  truck: "/images/icons/truck.svg",
  salvage: "/images/icons/gravel.svg",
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
  size = 16,
}: {
  cost: { dirt?: number; gravel?: number; steel?: number };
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
        <IconCount key={id} id={id} value={amount} size={size} />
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
}: {
  id: GameIconId | string;
  value: number | string;
  cap?: number | string;
  size?: number;
  label?: string;
}) {
  return (
    <span className="yk-icon-count" aria-label={label}>
      <GameIcon id={id} size={size} />
      <strong>
        {value}
        {cap != null ? `/${cap}` : ""}
      </strong>
    </span>
  );
}

type ResourceBarProps = {
  dirt: number;
  gravel: number;
  steel: number;
  cap?: number;
  gold: number;
  diamonds: number;
};

export function ResourceBar({
  dirt,
  gravel,
  steel,
  cap,
  gold,
  diamonds,
}: ResourceBarProps) {
  const capLabel = cap != null ? `/${cap}` : "";
  return (
    <div className="yk-resource-bar" aria-label="보유 자원과 재화">
      <div className="yk-resource-row">
        <span>흙 {dirt}{capLabel}</span>
        <span>골재 {gravel}{capLabel}</span>
        <span>철근 {steel}{capLabel}</span>
      </div>
      <div className="yk-currency-row">
        <span className="yk-currency-chip is-gold">골드 {gold}</span>
        <span className="yk-currency-chip is-diamond">다이아 {diamonds}</span>
      </div>
    </div>
  );
}

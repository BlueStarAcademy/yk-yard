import { IconCount } from "./GameIcon";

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
  return (
    <div className="yk-resource-bar" aria-label="보유 자원과 재화">
      <div className="yk-resource-row">
        <IconCount id="dirt" value={dirt} cap={cap} label={`흙 ${dirt}${cap != null ? `/${cap}` : ""}`} />
        <IconCount id="gravel" value={gravel} cap={cap} label={`골재 ${gravel}${cap != null ? `/${cap}` : ""}`} />
        <IconCount id="steel" value={steel} cap={cap} label={`철근 ${steel}${cap != null ? `/${cap}` : ""}`} />
      </div>
      <div className="yk-currency-row">
        <span className="yk-currency-chip is-gold">
          <IconCount id="gold" value={gold} label={`골드 ${gold}`} />
        </span>
        <span className="yk-currency-chip is-diamond">
          <IconCount id="diamond" value={diamonds} label={`다이아 ${diamonds}`} />
        </span>
      </div>
    </div>
  );
}

import { MATERIAL_META, type MaterialId } from "./materials";

export type TradeSide = "sell" | "buy";

export type TradeOffer = {
  material: MaterialId;
  name: string;
  /** 재료 1개의 기준 가치(골드). 판매·구매 배율의 기준이다. */
  unitWorth: number;
  unlock: "always" | "workshop" | "hangar";
};

/** 판매는 기준 가치의 1/10만 받는다. */
export const TRADE_SELL_RATE = 0.1;
/** 구매는 기준 가치의 10배를 낸다. */
export const TRADE_BUY_RATE = 10;
/** 예전 수수료 필드와 맞춰 두되, 실제 스프레드는 판매/구매 배율로 계산한다. */
export const TRADE_FEE_RATE = 1 - TRADE_SELL_RATE;

export const TRADE_OFFERS: TradeOffer[] = [
  { material: "dirt", name: MATERIAL_META.dirt.name, unitWorth: 1, unlock: "always" },
  { material: "gravel", name: MATERIAL_META.gravel.name, unitWorth: 2, unlock: "workshop" },
  { material: "steel", name: MATERIAL_META.steel.name, unitWorth: 3, unlock: "hangar" },
];

export function isTradeSide(value: string): value is TradeSide {
  return value === "sell" || value === "buy";
}

export function tradeOffer(material: string) {
  return TRADE_OFFERS.find((item) => item.material === material) ?? null;
}

export function tradeFeePercent() {
  return Math.round((1 - TRADE_SELL_RATE) * 100);
}

export function parseTradeAmount(value: unknown) {
  const amount = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(amount) || amount <= 0 || amount > 1_000_000) return null;
  return amount;
}

export function tradeWorth(offer: TradeOffer, amount: number) {
  return offer.unitWorth * Math.max(0, Math.floor(amount));
}

/** 서버가 수량만 받아 골드를 계산한다. 클라이언트가 보낸 골드는 쓰지 않는다. */
export function tradeGold(side: TradeSide, offer: TradeOffer, amount: number) {
  const worth = tradeWorth(offer, amount);
  if (side === "sell") return Math.floor(worth * TRADE_SELL_RATE);
  return Math.ceil(worth * TRADE_BUY_RATE);
}

export function minSellAmount(offer: TradeOffer) {
  const unitGain = offer.unitWorth * TRADE_SELL_RATE;
  return Math.max(1, Math.ceil(1 / unitGain));
}

export function maxBuyAmount(offer: TradeOffer, gold: number, room: number) {
  const unitCost = tradeGold("buy", offer, 1);
  if (unitCost <= 0) return 0;
  return Math.max(0, Math.min(Math.floor(room), Math.floor(gold / unitCost)));
}

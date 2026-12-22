import { MATERIAL_META, type MaterialId } from "./materials";

export type TradeSide = "sell" | "buy";

export type TradeOffer = {
  material: MaterialId;
  name: string;
  amount: number;
  sellGold: number;
  buyGold: number;
  unlock: "always" | "workshop" | "hangar";
};

/** 판매가는 구매가보다 낮게 두어 되팔기로 골드가 늘지 않게 한다. */
export const TRADE_OFFERS: TradeOffer[] = [
  { material: "dirt", name: MATERIAL_META.dirt.name, amount: 10, sellGold: 3, buyGold: 8, unlock: "always" },
  { material: "gravel", name: MATERIAL_META.gravel.name, amount: 5, sellGold: 4, buyGold: 12, unlock: "workshop" },
  { material: "steel", name: MATERIAL_META.steel.name, amount: 4, sellGold: 5, buyGold: 16, unlock: "hangar" },
];

export function isTradeSide(value: string): value is TradeSide {
  return value === "sell" || value === "buy";
}

export function tradeOffer(material: string) {
  return TRADE_OFFERS.find((offer) => offer.material === material) ?? null;
}

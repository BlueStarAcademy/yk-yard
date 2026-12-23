import { MATERIAL_META, type MaterialId } from "./materials";

export type TradeSide = "sell" | "buy";

export type TradeOffer = {
  material: MaterialId;
  name: string;
  amount: number;
  baseGold: number;
  sellGold: number;
  buyGold: number;
  unlock: "always" | "workshop" | "hangar";
};

/** 판매는 기준가에서 수수료를 빼고, 구매는 기준가에 수수료를 더한다. 되팔수록 골드가 줄어든다. */
export const TRADE_FEE_RATE = 0.3;

function priced(baseGold: number) {
  return {
    sellGold: Math.max(1, Math.floor(baseGold * (1 - TRADE_FEE_RATE))),
    buyGold: Math.max(2, Math.ceil(baseGold * (1 + TRADE_FEE_RATE))),
  };
}

function offer(
  material: MaterialId,
  amount: number,
  baseGold: number,
  unlock: TradeOffer["unlock"],
): TradeOffer {
  return {
    material,
    name: MATERIAL_META[material].name,
    amount,
    baseGold,
    ...priced(baseGold),
    unlock,
  };
}

export const TRADE_OFFERS: TradeOffer[] = [
  offer("dirt", 10, 6, "always"),
  offer("gravel", 5, 8, "workshop"),
  offer("steel", 4, 10, "hangar"),
];

export function isTradeSide(value: string): value is TradeSide {
  return value === "sell" || value === "buy";
}

export function tradeOffer(material: string) {
  return TRADE_OFFERS.find((item) => item.material === material) ?? null;
}

export function tradeFeePercent() {
  return Math.round(TRADE_FEE_RATE * 100);
}

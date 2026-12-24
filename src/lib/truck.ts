import { cost, type Cost } from "./materials";
import { tradeOffer } from "./trade";

export const TRUCK_RETURN_MS = 60 * 60 * 1000;
export const TRUCK_GOLD_MUL = 4;
export const TRUCK_DIAMOND_CHANCE = 0.18;

export type TruckPhase = "order" | "away" | "ready";
export type TruckTrip = "" | "deliver" | "skip";

export type TruckSnapshot = {
  officeLevel: number;
  unlockedRegions: string[];
  truckPhase: string;
  truckTrip: string;
  truckWantDirt: number;
  truckWantGravel: number;
  truckWantSteel: number;
  truckRewardGold: number;
  truckRewardDiamonds: number;
  truckReturnAt: Date | null;
};

export type TruckOrder = {
  want: Cost;
  rewardGold: number;
  rewardDiamonds: number;
};

export function isTruckPhase(value: string): value is TruckPhase {
  return value === "order" || value === "away" || value === "ready";
}

export function truckUnlocked(yard: { workshopBuilt: boolean; workshopLevel: number }) {
  return yard.workshopBuilt && yard.workshopLevel >= 2;
}

export function truckWant(yard: TruckSnapshot): Cost {
  return cost(yard.truckWantDirt, yard.truckWantGravel, yard.truckWantSteel);
}

export function truckOrderOpen(yard: Pick<TruckSnapshot, "unlockedRegions">) {
  return {
    gravel: yard.unlockedRegions.includes("workshop"),
    steel: yard.unlockedRegions.includes("hangar"),
  };
}

function jitter(base: number) {
  const span = Math.max(1, Math.round(base * 0.2));
  return Math.max(1, base + Math.floor(Math.random() * (span * 2 + 1)) - span);
}

function unitSellGold(material: "dirt" | "gravel" | "steel") {
  const offer = tradeOffer(material);
  if (!offer) return 0;
  return offer.sellGold / offer.amount;
}

export function truckSellGold(want: Cost) {
  return (
    want.dirt * unitSellGold("dirt") +
    want.gravel * unitSellGold("gravel") +
    want.steel * unitSellGold("steel")
  );
}

export function truckRewardGoldOf(want: Cost) {
  return Math.max(12, Math.round(truckSellGold(want) * TRUCK_GOLD_MUL));
}

function rollDiamonds() {
  if (Math.random() >= TRUCK_DIAMOND_CHANCE) return 0;
  return 1 + Math.floor(Math.random() * 3);
}

export function rollTruckOrder(yard: Pick<TruckSnapshot, "officeLevel" | "unlockedRegions">): TruckOrder {
  const office = Math.max(1, Math.floor(yard.officeLevel) || 1);
  const open = truckOrderOpen(yard);
  const pool: Array<"dirt" | "gravel" | "steel"> = ["dirt"];
  if (open.gravel) pool.push("gravel");
  if (open.steel) pool.push("steel");

  const picked = new Set<"dirt" | "gravel" | "steel">();
  if (pool.length === 1) {
    picked.add("dirt");
  } else {
    const count = 1 + Math.floor(Math.random() * pool.length);
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    for (const id of shuffled.slice(0, count)) picked.add(id);
  }

  const want = cost(
    picked.has("dirt") ? jitter(10 + office * 4) : 0,
    picked.has("gravel") ? jitter(4 + office * 2) : 0,
    picked.has("steel") ? jitter(3 + office * 2) : 0,
  );
  if (want.dirt + want.gravel + want.steel <= 0) want.dirt = jitter(10 + office * 4);

  return {
    want,
    rewardGold: truckRewardGoldOf(want),
    rewardDiamonds: rollDiamonds(),
  };
}

function orderPatch(order: TruckOrder) {
  return {
    truckPhase: "order" as const,
    truckTrip: "" as const,
    truckWantDirt: order.want.dirt,
    truckWantGravel: order.want.gravel,
    truckWantSteel: order.want.steel,
    truckRewardGold: order.rewardGold,
    truckRewardDiamonds: order.rewardDiamonds,
    truckReturnAt: null,
  };
}

export function orderIsValid(yard: TruckSnapshot) {
  const want = truckWant(yard);
  if (want.dirt + want.gravel + want.steel <= 0) return false;
  const open = truckOrderOpen(yard);
  if (want.gravel > 0 && !open.gravel) return false;
  if (want.steel > 0 && !open.steel) return false;
  if (yard.truckRewardGold <= 0 && yard.truckRewardDiamonds <= 0) return false;
  return true;
}

/** 복귀 시각이 지났거나, 주문이 비어 있으면 트럭 상태를 맞춘다. */
export function settleTruck(yard: TruckSnapshot, now: Date) {
  const phase = isTruckPhase(yard.truckPhase) ? yard.truckPhase : "order";

  if (phase === "away") {
    const due = yard.truckReturnAt?.getTime() ?? 0;
    if (due > now.getTime()) return null;
    if (yard.truckTrip === "skip") return orderPatch(rollTruckOrder(yard));
    return {
      truckPhase: "ready" as const,
      truckTrip: "deliver" as const,
      truckReturnAt: null,
    };
  }

  if (phase === "ready") {
    if (yard.truckRewardGold > 0 || yard.truckRewardDiamonds > 0) return null;
    return orderPatch(rollTruckOrder(yard));
  }

  if (!orderIsValid(yard)) return orderPatch(rollTruckOrder(yard));
  if (phase !== "order" || yard.truckTrip !== "" || yard.truckReturnAt) {
    return {
      truckPhase: "order" as const,
      truckTrip: "" as const,
      truckReturnAt: null,
    };
  }
  return null;
}

export function truckReturnAt(now: Date) {
  return new Date(now.getTime() + TRUCK_RETURN_MS);
}

/** 복귀 예정 시각은 약 1시간 뒤다. +9시간으로 읽히면 되돌린다. */
export function unskewTruckReturnAt(date: Date | null | undefined, now: Date) {
  if (!date) return date ?? null;
  const delta = date.getTime() - now.getTime();
  if (delta > TRUCK_RETURN_MS + 5 * 60 * 1000 && delta < TRUCK_RETURN_MS + 14 * 60 * 60 * 1000) {
    return new Date(date.getTime() - 9 * 60 * 60 * 1000);
  }
  return date;
}

export function nextTruckOrderPatch(yard: Pick<TruckSnapshot, "officeLevel" | "unlockedRegions">) {
  return orderPatch(rollTruckOrder(yard));
}

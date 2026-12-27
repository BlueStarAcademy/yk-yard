"use client";

import { useEffect, useRef, useState } from "react";
import { GameIcon, IconCount } from "./GameIcon";
import {
  minSellAmount,
  tradeGold,
  tradeOffer,
  type TradeSide,
} from "@/src/lib/trade";

type MarketItem = {
  material: "dirt" | "gravel" | "steel";
  name: string;
  unitWorth: number;
  open: boolean;
  held: number;
  room: number;
  maxSell: number;
  maxBuy: number;
  canSell: boolean;
  canBuy: boolean;
  lockHint: string;
};

function ExchangeAmountBar({
  value,
  max,
  disabled,
  label,
  onChange,
}: {
  value: number;
  max: number;
  disabled?: boolean;
  label: string;
  onChange: (next: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;

  function applyClientX(clientX: number) {
    const el = trackRef.current;
    if (!el || disabled || max <= 0) return;
    const rect = el.getBoundingClientRect();
    const nextRatio = rect.width <= 0 ? 0 : Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    onChange(Math.round(nextRatio * max));
  }

  return (
    <div
      ref={trackRef}
      className={`yk-exchange-bar${disabled ? " is-off" : ""}`}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-disabled={disabled || max <= 0}
      onPointerDown={(event) => {
        if (disabled || max <= 0) return;
        dragging.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        applyClientX(event.clientX);
      }}
      onPointerMove={(event) => {
        if (!dragging.current) return;
        applyClientX(event.clientX);
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
      onPointerCancel={() => {
        dragging.current = false;
      }}
      onKeyDown={(event) => {
        if (disabled || max <= 0) return;
        if (event.key === "ArrowRight" || event.key === "ArrowUp") {
          event.preventDefault();
          onChange(Math.min(max, value + 1));
        } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
          event.preventDefault();
          onChange(Math.max(0, value - 1));
        } else if (event.key === "Home") {
          event.preventDefault();
          onChange(0);
        } else if (event.key === "End") {
          event.preventDefault();
          onChange(max);
        }
      }}
    >
      <div className="yk-exchange-bar-fill" style={{ width: `${ratio * 100}%` }} />
      <div className="yk-exchange-bar-thumb" style={{ left: `${ratio * 100}%` }} />
    </div>
  );
}

export function ExchangeTradeCard({
  item,
  gold,
  onTrade,
}: {
  item: MarketItem;
  gold: number;
  onTrade: (side: TradeSide, material: string, name: string, amount: number, gold: number) => void;
}) {
  const offer = tradeOffer(item.material);
  const [sellAmount, setSellAmount] = useState(0);
  const [buyAmount, setBuyAmount] = useState(0);

  useEffect(() => {
    setSellAmount((current) => Math.min(current, item.maxSell));
    setBuyAmount((current) => Math.min(current, item.maxBuy));
  }, [item.maxSell, item.maxBuy]);

  if (!offer) return null;

  const sellGold = tradeGold("sell", offer, sellAmount);
  const buyGold = tradeGold("buy", offer, buyAmount);
  const sellMin = minSellAmount(offer);
  const canConfirmSell = item.canSell && sellAmount >= sellMin && sellGold >= 1;
  const canConfirmBuy = item.canBuy && buyAmount >= 1 && buyGold >= 1 && gold >= buyGold;

  return (
    <div className="yk-market-card yk-exchange-card">
      <p className="text-xs font-black">
        <IconCount id={item.material} value={item.held} label={`${item.name} 보유 ${item.held}`} />
      </p>
      <p className="mt-1 text-[11px] font-bold text-slate-600">
        가치 {item.name} 1개 = 골드 {item.unitWorth} · 판매 1/10 · 구매 10배
      </p>
      {item.open ? (
        <div className="mt-2 grid gap-2">
          <div className="yk-exchange-side">
            <div className="yk-exchange-side-head">
              <strong>판매</strong>
              <span>
                {item.name} {sellAmount} → <GameIcon id="gold" size={14} /> {sellGold}
              </span>
            </div>
            <ExchangeAmountBar
              value={Math.min(sellAmount, item.maxSell)}
              max={item.maxSell}
              disabled={!item.canSell}
              label={`${item.name} 판매 수량`}
              onChange={setSellAmount}
            />
            <button
              type="button"
              className="yk-btn text-[11px]"
              disabled={!canConfirmSell}
              onClick={() => onTrade("sell", item.material, item.name, sellAmount, sellGold)}
            >
              판매 {sellAmount} · <GameIcon id="gold" size={14} /> {sellGold}
            </button>
          </div>
          <div className="yk-exchange-side">
            <div className="yk-exchange-side-head">
              <strong>구매</strong>
              <span>
                <GameIcon id="gold" size={14} /> {buyGold} → {item.name} {buyAmount}
              </span>
            </div>
            <ExchangeAmountBar
              value={Math.min(buyAmount, item.maxBuy)}
              max={item.maxBuy}
              disabled={!item.canBuy}
              label={`${item.name} 구매 수량`}
              onChange={setBuyAmount}
            />
            <button
              type="button"
              className="yk-btn text-[11px]"
              disabled={!canConfirmBuy}
              onClick={() => onTrade("buy", item.material, item.name, buyAmount, buyGold)}
            >
              구매 {buyAmount} · <GameIcon id="gold" size={14} /> {buyGold}
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-1 text-[11px] font-bold text-slate-600">{item.lockHint}</p>
      )}
    </div>
  );
}

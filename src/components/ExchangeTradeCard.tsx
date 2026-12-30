"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { GameIcon } from "./GameIcon";
import {
  exchangeReceiveAmount,
  maxExchangeGiveAmount,
  minExchangeGiveAmount,
  minSellAmount,
  tradeGold,
  tradeOffer,
  type TradeSide,
} from "@/src/lib/trade";
import styles from "./ExchangeTradeCard.module.css";
import shortage from "./CostShortage.module.css";

export type ExchangeMarketItem = {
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

type ShopTab = "buy" | "sell" | "exchange";
type MaterialId = ExchangeMarketItem["material"];

function clampAmount(value: number, max: number) {
  if (max <= 0) return 0;
  return Math.min(max, Math.max(0, Math.floor(value)));
}

function fillStep(max: number) {
  if (max >= 120) return 10;
  if (max >= 40) return 5;
  return 1;
}

function MaterialTile({
  item,
  selected,
  disabled,
  stock,
  amount,
  max,
  compact,
  onPick,
}: {
  item: ExchangeMarketItem;
  selected: boolean;
  disabled?: boolean;
  stock: number;
  amount?: number;
  max?: number;
  compact?: boolean;
  onPick: () => void;
}) {
  const locked = !item.open;
  const ratio = selected && max && max > 0 ? Math.min(1, Math.max(0, (amount ?? 0) / max)) : 0;
  return (
    <button
      type="button"
      className={`${styles.tile}${compact ? ` ${styles.tileCompact}` : ""}${selected ? ` ${styles.tileOn}` : ""}${
        locked ? ` ${styles.tileLocked}` : ""
      }${disabled && !locked ? ` ${styles.tileOff}` : ""}`}
      disabled={disabled && !locked}
      aria-pressed={selected}
      aria-label={`${item.name}${locked ? " 잠김" : ""} ${stock}`}
      onClick={onPick}
    >
      {locked ? <span className={styles.lock}>잠김</span> : null}
      {selected && (amount ?? 0) > 0 ? <span className={styles.badge}>{amount}</span> : null}
      <span className={styles.tileIcon}>
        <GameIcon id={item.material} size={compact ? 22 : 30} label={item.name} />
      </span>
      <span className={styles.tileStock}>{locked ? "—" : stock}</span>
      <span className={styles.tileTrack} aria-hidden="true">
        <span className={styles.tileFill} style={{ width: `${ratio * 100}%` }} />
      </span>
    </button>
  );
}

function DealSlot({
  icon,
  name,
  amount,
  short = false,
}: {
  icon?: string;
  name?: string;
  amount?: number | null;
  short?: boolean;
}) {
  const empty = !icon;
  return (
    <div className={`${styles.dealSlot}${empty ? ` ${styles.dealSlotEmpty}` : ""}`}>
      {icon ? <GameIcon id={icon} size={24} label={name} /> : <span className={styles.dealGhost} />}
      <strong className={short ? `${styles.dealAmount} ${shortage.short}` : styles.dealAmount} data-short={short || undefined}>{empty || amount == null ? "—" : amount}</strong>
    </div>
  );
}

function AmountGauge({
  label,
  value,
  max,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  disabled?: boolean;
  onChange: (next: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const off = Boolean(disabled) || max <= 0;

  function setFromClientX(clientX: number) {
    const track = trackRef.current;
    if (!track || off) return;
    const rect = track.getBoundingClientRect();
    const next = rect.width <= 0 ? 0 : ((clientX - rect.left) / rect.width) * max;
    onChange(clampAmount(Math.round(next), max));
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (off) return;
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    setFromClientX(event.clientX);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!dragging.current) return;
    setFromClientX(event.clientX);
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    dragging.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  return (
    <div className={styles.gaugeCard}>
      <div className={styles.gaugeHead}>
        <strong>
          {value} / {max}
        </strong>
      </div>
      <div
        ref={trackRef}
        className={`${styles.gaugeTrack}${off ? ` ${styles.gaugeOff}` : ""}`}
        role="slider"
        tabIndex={off ? -1 : 0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-disabled={off}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={(event) => {
          if (off) return;
          if (event.key === "ArrowRight" || event.key === "ArrowUp") {
            event.preventDefault();
            onChange(clampAmount(value + 1, max));
          } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
            event.preventDefault();
            onChange(clampAmount(value - 1, max));
          } else if (event.key === "Home") {
            event.preventDefault();
            onChange(0);
          } else if (event.key === "End") {
            event.preventDefault();
            onChange(max);
          }
        }}
      >
        <div className={styles.gaugeFill} style={{ width: `${ratio * 100}%` }} />
        <div className={styles.gaugeThumb} style={{ left: `${ratio * 100}%` }} />
      </div>
      <div className={styles.stepper}>
        <button
          type="button"
          className={styles.stepBtn}
          disabled={off || value <= 0}
          aria-label="수량 줄이기"
          onClick={() => onChange(clampAmount(value - 1, max))}
        >
          −
        </button>
        <div className={styles.amount}>{value}</div>
        <button
          type="button"
          className={styles.stepBtn}
          disabled={off || value >= max}
          aria-label="수량 늘리기"
          onClick={() => onChange(clampAmount(value + 1, max))}
        >
          +
        </button>
        <button
          type="button"
          className={styles.stepBtn}
          disabled={off || value >= max}
          aria-label="수량 10 늘리기"
          onClick={() => onChange(clampAmount(value + 10, max))}
        >
          +10
        </button>
        <button
          type="button"
          className={styles.maxBtn}
          disabled={off || value >= max}
          onClick={() => onChange(max)}
        >
          최대
        </button>
      </div>
    </div>
  );
}

export function ExchangeShop({
  items,
  gold,
  onTrade,
  onExchange,
}: {
  items: ExchangeMarketItem[];
  gold: number;
  onTrade: (side: TradeSide, material: string, name: string, amount: number, gold: number) => void;
  onExchange: (from: string, to: string, fromName: string, toName: string, give: number, receive: number) => void;
}) {
  const [tab, setTab] = useState<ShopTab>("buy");
  const [buyMaterial, setBuyMaterial] = useState<MaterialId | null>(null);
  const [sellMaterial, setSellMaterial] = useState<MaterialId | null>(null);
  const [giveMaterial, setGiveMaterial] = useState<MaterialId | null>(null);
  const [receiveMaterial, setReceiveMaterial] = useState<MaterialId | null>(null);
  const [buyAmount, setBuyAmount] = useState(0);
  const [sellAmount, setSellAmount] = useState(0);
  const [giveAmount, setGiveAmount] = useState(0);
  const bodyRef = useRef<HTMLDivElement>(null);

  const buyItem = items.find((item) => item.material === buyMaterial) ?? null;
  const sellItem = items.find((item) => item.material === sellMaterial) ?? null;
  const giveItem = items.find((item) => item.material === giveMaterial) ?? null;
  const receiveItem = items.find((item) => item.material === receiveMaterial) ?? null;
  const buyOffer = buyItem ? tradeOffer(buyItem.material) : null;
  const sellOffer = sellItem ? tradeOffer(sellItem.material) : null;
  const giveOffer = giveItem ? tradeOffer(giveItem.material) : null;
  const receiveOffer = receiveItem ? tradeOffer(receiveItem.material) : null;

  const buyMax = buyItem?.maxBuy ?? 0;
  const sellMax = sellItem?.maxSell ?? 0;
  const exchangeMax =
    giveItem && receiveItem && giveOffer && receiveOffer && giveItem.open && receiveItem.open
      ? maxExchangeGiveAmount(giveOffer, receiveOffer, giveItem.held, receiveItem.room)
      : 0;
  const giveMax = receiveItem ? exchangeMax : (giveItem?.held ?? 0);
  const buyQty = clampAmount(buyAmount, buyMax);
  const sellQty = clampAmount(sellAmount, sellMax);
  const giveQty = clampAmount(giveAmount, giveMax);

  const buyGold = buyOffer ? tradeGold("buy", buyOffer, buyQty) : 0;
  const buyUnitGold = buyOffer ? tradeGold("buy", buyOffer, 1) : 0;
  const buyShort = Boolean(buyItem?.open && buyItem.room > 0 && gold < buyUnitGold);
  const sellGold = sellOffer ? tradeGold("sell", sellOffer, sellQty) : 0;
  const sellMin = sellOffer ? minSellAmount(sellOffer) : 1;
  const receiveAmount =
    giveOffer && receiveOffer ? exchangeReceiveAmount(giveOffer, receiveOffer, giveQty) : 0;
  const exchangeMin = giveOffer && receiveOffer ? minExchangeGiveAmount(giveOffer, receiveOffer) : 0;

  const canConfirmBuy = Boolean(
    buyItem?.canBuy && buyQty >= 1 && buyGold >= 1 && gold >= buyGold && buyQty <= buyMax,
  );
  const canConfirmSell = Boolean(
    sellItem?.canSell && sellQty >= sellMin && sellGold >= 1 && sellQty <= sellMax,
  );
  const canConfirmExchange = Boolean(
    giveItem?.open &&
      receiveItem?.open &&
      giveMaterial &&
      receiveMaterial &&
      giveMaterial !== receiveMaterial &&
      giveQty >= exchangeMin &&
      receiveAmount >= 1 &&
      giveQty <= (giveItem?.held ?? 0) &&
      receiveAmount <= (receiveItem?.room ?? 0),
  );

  useEffect(() => {
    setBuyAmount((current) => clampAmount(current, buyMax));
  }, [buyMax]);
  useEffect(() => {
    setSellAmount((current) => clampAmount(current, sellMax));
  }, [sellMax]);
  useEffect(() => {
    setGiveAmount((current) => clampAmount(current, giveMax));
  }, [giveMax]);
  useEffect(() => {
    bodyRef.current?.scrollTo(0, 0);
  }, [tab]);

  function pickBuy(item: ExchangeMarketItem) {
    if (!item.open || !item.canBuy) {
      setBuyMaterial(item.material);
      setBuyAmount(0);
      return;
    }
    if (buyMaterial !== item.material) {
      setBuyMaterial(item.material);
      setBuyAmount(clampAmount(1, item.maxBuy));
      return;
    }
    setBuyAmount((current) => clampAmount(current + fillStep(item.maxBuy), item.maxBuy));
  }

  function pickSell(item: ExchangeMarketItem) {
    const offer = tradeOffer(item.material);
    const min = offer ? minSellAmount(offer) : 1;
    if (!item.open || !item.canSell) {
      setSellMaterial(item.material);
      setSellAmount(0);
      return;
    }
    if (sellMaterial !== item.material) {
      setSellMaterial(item.material);
      setSellAmount(clampAmount(Math.max(min, 1), item.maxSell));
      return;
    }
    setSellAmount((current) => clampAmount(current + fillStep(item.maxSell), item.maxSell));
  }

  function pickGive(item: ExchangeMarketItem) {
    if (!item.open) {
      setGiveMaterial(item.material);
      setGiveAmount(0);
      return;
    }
    if (giveMaterial !== item.material) {
      setGiveMaterial(item.material);
      if (receiveMaterial === item.material) setReceiveMaterial(null);
      const nextReceive = receiveMaterial === item.material ? null : receiveItem;
      const nextOffer = nextReceive ? tradeOffer(nextReceive.material) : null;
      const fromOffer = tradeOffer(item.material);
      const start =
        fromOffer && nextOffer && nextReceive
          ? minExchangeGiveAmount(fromOffer, nextOffer)
          : 1;
      const max =
        fromOffer && nextOffer && nextReceive
          ? maxExchangeGiveAmount(fromOffer, nextOffer, item.held, nextReceive.room)
          : item.held;
      setGiveAmount(clampAmount(Math.max(start, 1), max || item.held));
      return;
    }
    const nextMax =
      receiveOffer && giveOffer && receiveItem
        ? maxExchangeGiveAmount(tradeOffer(item.material)!, receiveOffer, item.held, receiveItem.room)
        : item.held;
    setGiveAmount((current) => clampAmount(current + fillStep(nextMax || item.held), nextMax || item.held));
  }

  function pickReceive(item: ExchangeMarketItem) {
    if (!item.open || item.material === giveMaterial) return;
    setReceiveMaterial(item.material);
    if (!giveItem || !giveOffer) return;
    const toOffer = tradeOffer(item.material);
    if (!toOffer) return;
    const min = minExchangeGiveAmount(giveOffer, toOffer);
    const max = maxExchangeGiveAmount(giveOffer, toOffer, giveItem.held, item.room);
    setGiveAmount((current) => {
      const next = current < min ? min : current;
      return clampAmount(next, max);
    });
  }

  return (
    <div className={`yk-exchange-shop ${styles.shop}`}>
      <div className={styles.wallet}>
        <GameIcon id="gold" size={14} />
        <strong>{gold.toLocaleString("ko-KR")}</strong>
      </div>
      <div className={styles.tabs} role="tablist" aria-label="교환소 거래 종류">
        {(
          [
            ["buy", "구매"],
            ["sell", "판매"],
            ["exchange", "교환"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={`${styles.tab}${tab === id ? ` ${styles.tabOn}` : ""}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        ref={bodyRef}
        data-modal-scroll
        className={`${styles.body}${tab === "exchange" ? ` ${styles.bodyExchange}` : ""}`}
      >
        {tab === "buy" ? (
          <div className={styles.grid}>
            {items.map((item) => (
              <MaterialTile
                key={item.material}
                item={item}
                selected={buyMaterial === item.material}
                stock={item.room}
                amount={buyMaterial === item.material ? buyQty : 0}
                max={item.maxBuy}
                onPick={() => pickBuy(item)}
              />
            ))}
          </div>
        ) : null}

        {tab === "sell" ? (
          <div className={styles.grid}>
            {items.map((item) => (
              <MaterialTile
                key={item.material}
                item={item}
                selected={sellMaterial === item.material}
                stock={item.held}
                amount={sellMaterial === item.material ? sellQty : 0}
                max={item.maxSell}
                onPick={() => pickSell(item)}
              />
            ))}
          </div>
        ) : null}

        {tab === "exchange" ? (
          <div className={styles.exchangeBoard}>
            <p className={styles.sectionLabel}>줄 재료</p>
            <div className={styles.grid}>
              {items.map((item) => (
                <MaterialTile
                  key={`give-${item.material}`}
                  item={item}
                  selected={giveMaterial === item.material}
                  compact
                  stock={item.held}
                  amount={giveMaterial === item.material ? giveQty : 0}
                  max={giveMax || item.held}
                  onPick={() => pickGive(item)}
                />
              ))}
            </div>
            <p className={styles.sectionLabel}>받을 재료</p>
            <div className={styles.grid}>
              {items.map((item) => (
                <MaterialTile
                  key={`receive-${item.material}`}
                  item={item}
                  selected={receiveMaterial === item.material}
                  disabled={item.material === giveMaterial}
                  compact
                  stock={item.room}
                  amount={receiveMaterial === item.material ? receiveAmount : 0}
                  max={Math.max(item.room, receiveAmount, 1)}
                  onPick={() => pickReceive(item)}
                />
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className={styles.deal}>
        {tab === "buy" ? (
          <>
            <DealSlot
              icon="gold"
              name="골드"
              amount={buyShort ? buyUnitGold : buyItem && buyQty > 0 ? buyGold : null}
              short={buyShort}
            />
            <span className={styles.arrow}>→</span>
            <DealSlot
              icon={buyItem?.open ? buyItem.material : undefined}
              name={buyItem?.open ? buyItem.name : undefined}
              amount={buyShort ? 1 : buyItem?.open && buyQty > 0 ? buyQty : null}
            />
          </>
        ) : null}
        {tab === "sell" ? (
          <>
            <DealSlot
              icon={sellItem?.open ? sellItem.material : undefined}
              name={sellItem?.open ? sellItem.name : undefined}
              amount={sellItem?.open && sellQty > 0 ? sellQty : null}
            />
            <span className={styles.arrow}>→</span>
            <DealSlot icon="gold" name="골드" amount={sellItem && sellQty > 0 ? sellGold : null} />
          </>
        ) : null}
        {tab === "exchange" ? (
          <>
            <DealSlot
              icon={giveItem?.open ? giveItem.material : undefined}
              name={giveItem?.open ? giveItem.name : undefined}
              amount={giveItem?.open && giveQty > 0 ? giveQty : null}
            />
            <span className={styles.arrow}>→</span>
            <DealSlot
              icon={receiveItem?.open ? receiveItem.material : undefined}
              name={receiveItem?.open ? receiveItem.name : undefined}
              amount={receiveItem?.open && receiveAmount > 0 ? receiveAmount : null}
            />
          </>
        ) : null}
      </div>

      {tab === "buy" ? (
        <AmountGauge
          label={buyItem ? `${buyItem.name} 구매` : "구매 수량"}
          value={buyQty}
          max={buyMax}
          disabled={!buyItem?.canBuy}
          onChange={setBuyAmount}
        />
      ) : null}
      {tab === "sell" ? (
        <AmountGauge
          label={sellItem ? `${sellItem.name} 판매` : "판매 수량"}
          value={sellQty}
          max={sellMax}
          disabled={!sellItem?.canSell}
          onChange={setSellAmount}
        />
      ) : null}
      {tab === "exchange" ? (
        <AmountGauge
          label={giveItem ? `${giveItem.name} 지급` : "지급 수량"}
          value={giveQty}
          max={giveMax}
          disabled={!giveItem?.open || (Boolean(receiveItem) && exchangeMax <= 0)}
          onChange={setGiveAmount}
        />
      ) : null}

      {tab === "buy" ? (
        <button
          type="button"
          className={styles.action}
          disabled={!canConfirmBuy || !buyItem}
          onClick={() => {
            if (!buyItem || !canConfirmBuy) return;
            onTrade("buy", buyItem.material, buyItem.name, buyQty, buyGold);
          }}
        >
          구매
        </button>
      ) : null}
      {tab === "sell" ? (
        <button
          type="button"
          className={styles.action}
          disabled={!canConfirmSell || !sellItem}
          onClick={() => {
            if (!sellItem || !canConfirmSell) return;
            onTrade("sell", sellItem.material, sellItem.name, sellQty, sellGold);
          }}
        >
          판매
        </button>
      ) : null}
      {tab === "exchange" ? (
        <button
          type="button"
          className={styles.action}
          disabled={!canConfirmExchange}
          onClick={() => {
            if (!giveItem || !receiveItem || !canConfirmExchange) return;
            onExchange(
              giveItem.material,
              receiveItem.material,
              giveItem.name,
              receiveItem.name,
              giveQty,
              receiveAmount,
            );
          }}
        >
          교환
        </button>
      ) : null}
    </div>
  );
}

/** 이전 카드형 API를 유지하되, 실제 교환소는 ExchangeShop을 쓴다. */
export function ExchangeTradeCard({
  item,
  gold,
  onTrade,
}: {
  item: ExchangeMarketItem;
  gold: number;
  onTrade: (side: TradeSide, material: string, name: string, amount: number, gold: number) => void;
}) {
  return <ExchangeShop items={[item]} gold={gold} onTrade={onTrade} onExchange={() => undefined} />;
}

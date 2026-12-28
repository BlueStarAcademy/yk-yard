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
  caption,
  amount,
  max,
  step,
  onPick,
}: {
  item: ExchangeMarketItem;
  selected: boolean;
  disabled?: boolean;
  caption: string;
  amount?: number;
  max?: number;
  step?: number;
  onPick: () => void;
}) {
  const locked = !item.open;
  const ratio = selected && max && max > 0 ? Math.min(1, Math.max(0, (amount ?? 0) / max)) : 0;
  return (
    <button
      type="button"
      className={`${styles.tile}${selected ? ` ${styles.tileOn}` : ""}${locked ? ` ${styles.tileLocked}` : ""}${
        disabled && !locked ? ` ${styles.tileOff}` : ""
      }`}
      disabled={disabled && !locked}
      aria-pressed={selected}
      aria-label={`${item.name} ${locked ? "잠김" : caption}`}
      onClick={onPick}
    >
      {locked ? <span className={styles.lock}>잠김</span> : null}
      {selected && (amount ?? 0) > 0 ? <span className={styles.badge}>{amount}</span> : null}
      <GameIcon id={item.material} size={40} label={item.name} />
      <span className={styles.tileName}>{item.name}</span>
      <span className={styles.tileMeta}>{locked ? item.lockHint : caption}</span>
      <span className={styles.tileTrack} aria-hidden="true">
        <span className={styles.tileFill} style={{ width: `${ratio * 100}%` }} />
      </span>
      {selected && !locked && step ? <span className={styles.tileStep}>누를 때마다 +{step}</span> : null}
    </button>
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
        <span>{label}</span>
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
  const buyStep = fillStep(buyMax);
  const sellStep = fillStep(sellMax);
  const giveStep = fillStep(giveMax);

  const buyGold = buyOffer ? tradeGold("buy", buyOffer, buyQty) : 0;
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
        <span>보유 골드</span>
        <strong>
          <GameIcon id="gold" size={16} /> {gold.toLocaleString("ko-KR")}
        </strong>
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

      <div data-modal-scroll className={styles.body}>
        {tab === "buy" ? (
          <>
            <p className={styles.hint}>재료를 누르면 게이지가 찹니다. 게이지를 밀어 수량을 맞춘 뒤 구매하세요.</p>
            <div className={styles.grid}>
              {items.map((item) => (
                <MaterialTile
                  key={item.material}
                  item={item}
                  selected={buyMaterial === item.material}
                  caption={`여유 ${item.room}`}
                  amount={buyMaterial === item.material ? buyQty : 0}
                  max={item.maxBuy}
                  step={buyMaterial === item.material ? buyStep : undefined}
                  onPick={() => pickBuy(item)}
                />
              ))}
            </div>
            <AmountGauge
              label={buyItem ? `${buyItem.name} 구매` : "구매 수량"}
              value={buyQty}
              max={buyMax}
              disabled={!buyItem?.canBuy}
              onChange={setBuyAmount}
            />
            <div className={styles.summary}>
              {buyItem && buyQty > 0 ? (
                <>
                  <span className={styles.summarySide}>
                    <GameIcon id="gold" size={22} />
                    <b>{buyGold}</b>
                  </span>
                  <span className={styles.arrow}>→</span>
                  <span className={styles.summarySide}>
                    <GameIcon id={buyItem.material} size={22} label={buyItem.name} />
                    <b>
                      {buyItem.name} {buyQty}
                    </b>
                  </span>
                </>
              ) : (
                <span className={styles.summaryEmpty}>구매할 재료를 고르세요.</span>
              )}
            </div>
            {buyItem && !buyItem.open ? <p className={styles.note}>{buyItem.lockHint}</p> : null}
            {buyItem?.open && !buyItem.canBuy ? (
              <p className={styles.note}>골드가 부족하거나 창고에 빈칸이 없습니다.</p>
            ) : null}
          </>
        ) : null}

        {tab === "sell" ? (
          <>
            <p className={styles.hint}>재료를 누르면 팔 수 있는 최소 수량부터 게이지가 찹니다.</p>
            <div className={styles.grid}>
              {items.map((item) => (
                <MaterialTile
                  key={item.material}
                  item={item}
                  selected={sellMaterial === item.material}
                  caption={`보유 ${item.held}`}
                  amount={sellMaterial === item.material ? sellQty : 0}
                  max={item.maxSell}
                  step={sellMaterial === item.material ? sellStep : undefined}
                  onPick={() => pickSell(item)}
                />
              ))}
            </div>
            <AmountGauge
              label={sellItem ? `${sellItem.name} 판매` : "판매 수량"}
              value={sellQty}
              max={sellMax}
              disabled={!sellItem?.canSell}
              onChange={setSellAmount}
            />
            <div className={styles.summary}>
              {sellItem && sellQty > 0 ? (
                <>
                  <span className={styles.summarySide}>
                    <GameIcon id={sellItem.material} size={22} label={sellItem.name} />
                    <b>
                      {sellItem.name} {sellQty}
                    </b>
                  </span>
                  <span className={styles.arrow}>→</span>
                  <span className={styles.summarySide}>
                    <GameIcon id="gold" size={22} />
                    <b>{sellGold}</b>
                  </span>
                </>
              ) : (
                <span className={styles.summaryEmpty}>판매할 재료를 고르세요.</span>
              )}
            </div>
            {sellItem && !sellItem.open ? <p className={styles.note}>{sellItem.lockHint}</p> : null}
            {sellItem?.open && sellQty > 0 && sellQty < sellMin ? (
              <p className={styles.note}>
                {sellItem.name}은 {sellMin}개부터 골드 1 이상으로 팔 수 있습니다.
              </p>
            ) : null}
            {sellItem?.open && !sellItem.canSell ? (
              <p className={styles.note}>팔 수 있는 수량이 부족합니다.</p>
            ) : null}
          </>
        ) : null}

        {tab === "exchange" ? (
          <>
            <p className={styles.hint}>줄 재료를 눌러 게이지를 채우고, 받을 재료를 고른 뒤 교환하세요.</p>
            <p className={styles.sectionLabel}>줄 재료</p>
            <div className={styles.grid}>
              {items.map((item) => (
                <MaterialTile
                  key={`give-${item.material}`}
                  item={item}
                  selected={giveMaterial === item.material}
                  caption={`보유 ${item.held}`}
                  amount={giveMaterial === item.material ? giveQty : 0}
                  max={giveMax || item.held}
                  step={giveMaterial === item.material ? giveStep : undefined}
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
                  caption={`여유 ${item.room}`}
                  amount={receiveMaterial === item.material ? receiveAmount : 0}
                  max={Math.max(item.room, receiveAmount, 1)}
                  onPick={() => pickReceive(item)}
                />
              ))}
            </div>
            <AmountGauge
              label={giveItem ? `${giveItem.name} 지급` : "지급 수량"}
              value={giveQty}
              max={giveMax}
              disabled={!giveItem?.open || (Boolean(receiveItem) && exchangeMax <= 0)}
              onChange={setGiveAmount}
            />
            <div className={styles.summary}>
              {giveItem && receiveItem && giveQty > 0 ? (
                <>
                  <span className={styles.summarySide}>
                    <GameIcon id={giveItem.material} size={22} label={giveItem.name} />
                    <b>
                      {giveItem.name} {giveQty}
                    </b>
                  </span>
                  <span className={styles.arrow}>→</span>
                  <span className={styles.summarySide}>
                    <GameIcon id={receiveItem.material} size={22} label={receiveItem.name} />
                    <b>
                      {receiveItem.name} {receiveAmount}
                    </b>
                  </span>
                </>
              ) : (
                <span className={styles.summaryEmpty}>줄 재료와 받을 재료를 고르세요.</span>
              )}
            </div>
            {giveItem && receiveItem && exchangeMin > 0 ? (
              <p className={styles.note}>
                {receiveItem.name} 1개에는 {giveItem.name} {exchangeMin}개가 필요합니다. 남는 가치는 돌려주지
                않습니다.
              </p>
            ) : null}
            {giveItem && !giveItem.open ? <p className={styles.note}>{giveItem.lockHint}</p> : null}
            {receiveItem && !receiveItem.open ? <p className={styles.note}>{receiveItem.lockHint}</p> : null}
            {giveItem?.open && receiveItem?.open && exchangeMax <= 0 ? (
              <p className={styles.note}>보유량이 부족하거나 받을 창고에 빈칸이 없습니다.</p>
            ) : null}
          </>
        ) : null}
      </div>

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
          구매하기 · {buyItem?.name ?? "재료"} {buyQty} · 골드 {buyGold}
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
          판매하기 · {sellItem?.name ?? "재료"} {sellQty} · 골드 {sellGold}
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
          교환하기 · {giveItem?.name ?? "재료"} {giveQty} → {receiveItem?.name ?? "재료"} {receiveAmount}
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

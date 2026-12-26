"use client";

import { useId } from "react";

function TicketArt({ faceId }: { faceId: string }) {
  return (
    <svg className="yk-expo-start-ticket-art" viewBox="0 0 48 32" aria-hidden>
      <defs>
        <linearGradient id={faceId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff6c8" />
          <stop offset="45%" stopColor="#f0c14a" />
          <stop offset="100%" stopColor="#c98412" />
        </linearGradient>
      </defs>
      <rect x="2" y="4" width="44" height="24" rx="5" fill="#7a4b08" />
      <rect x="3" y="3" width="42" height="24" rx="5" fill={`url(#${faceId})`} stroke="#8a5608" strokeWidth="1.4" />
      <circle cx="3" cy="15" r="3.2" fill="#122a5c" />
      <circle cx="45" cy="15" r="3.2" fill="#122a5c" />
      <path d="M16 8.5 V21.5" stroke="#8a5608" strokeWidth="1.2" strokeDasharray="1.6 1.8" />
      <rect x="21" y="10" width="16" height="2.4" rx="1.2" fill="#fff8e0" />
      <rect x="21" y="15" width="12" height="2" rx="1" fill="#ffe7a0" />
      <path d="M8 8.2 H13.5" stroke="#fff8e0" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function waitLabel(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(total / 60);
  const sec = total % 60;
  return `${min}:${String(sec).padStart(2, "0")}`;
}

export function ExpoTicketChip({
  tickets,
  ticketMax,
  nextMs,
}: {
  tickets: number;
  ticketMax: number;
  nextMs?: number;
}) {
  const faceId = useId().replace(/:/g, "");
  const recovering = tickets < ticketMax && typeof nextMs === "number";
  return (
    <span
      className="yk-expo-ticket-chip"
      aria-label={recovering ? `티켓 ${tickets}/${ticketMax}, 회복 ${waitLabel(nextMs)}` : `티켓 ${tickets}/${ticketMax}`}
    >
      <TicketArt faceId={faceId} />
      <b>
        {tickets}/{ticketMax}
      </b>
      {recovering ? <i>{waitLabel(nextMs)}</i> : null}
    </span>
  );
}

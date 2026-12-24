"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { yardMonthNow, type YardMonth } from "./yardSeason";

const YardMonthContext = createContext<YardMonth | null>(null);

export function YardMonthProvider({
  month,
  children,
}: {
  month?: YardMonth | null;
  children: ReactNode;
}) {
  const [clock, setClock] = useState(0);

  useEffect(() => {
    if (month) return;
    const id = window.setInterval(() => setClock((value) => value + 1), 60_000);
    return () => window.clearInterval(id);
  }, [month]);

  const live = month ?? yardMonthNow();
  void clock;

  return <YardMonthContext.Provider value={live}>{children}</YardMonthContext.Provider>;
}

export function useYardMonth() {
  return useContext(YardMonthContext) ?? yardMonthNow();
}

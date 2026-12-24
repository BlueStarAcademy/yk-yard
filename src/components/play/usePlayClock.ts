"use client";

import { useEffect, useRef, useState } from "react";

export function usePlayClock(paused: boolean) {
  const elapsedRef = useRef(0);
  const lastRef = useRef(Date.now());
  const paintedRef = useRef(0);
  const pausedRef = useRef(paused);
  const [elapsed, setElapsed] = useState(0);
  pausedRef.current = paused;

  useEffect(() => {
    lastRef.current = Date.now();
    let raf = 0;
    const tick = () => {
      const now = Date.now();
      const delta = now - lastRef.current;
      lastRef.current = now;
      if (!pausedRef.current) {
        elapsedRef.current += delta;
        if (elapsedRef.current - paintedRef.current >= 50) {
          paintedRef.current = elapsedRef.current;
          setElapsed(elapsedRef.current);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return { elapsed, elapsedRef, pausedRef };
}

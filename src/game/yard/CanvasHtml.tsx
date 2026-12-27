"use client";

import {
  createContext,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type CSSProperties,
  type MutableRefObject,
  type ReactNode,
  type RefObject,
} from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3, type Group } from "three";

type OverlaySpec = {
  group: RefObject<Group | null>;
  center: boolean;
  pointerEvents: CSSProperties["pointerEvents"];
  children: ReactNode;
};

type OverlaySlot = {
  group: RefObject<Group | null>;
  el: HTMLDivElement | null;
  center: boolean;
};

type OverlayApi = {
  slots: MutableRefObject<Map<string, OverlaySlot>>;
  upsert: (id: string, spec: OverlaySpec) => void;
  remove: (id: string) => void;
  subscribe: (listener: () => void) => () => void;
  getItems: () => Record<string, OverlaySpec>;
};

const OverlayApiContext = createContext<OverlayApi | null>(null);
const EMPTY_ITEMS: Record<string, OverlaySpec> = {};
const worldPos = new Vector3();

function OverlayLayer({ api }: { api: OverlayApi }) {
  const items = useSyncExternalStore(api.subscribe, api.getItems, () => EMPTY_ITEMS);

  return (
    <div
      className="yk-canvas-overlay"
      ref={(el) => {
        if (!el) return;
        if (el.scrollLeft !== 0) el.scrollLeft = 0;
        if (el.scrollTop !== 0) el.scrollTop = 0;
      }}
      onScroll={(event) => {
        const el = event.currentTarget;
        if (el.scrollLeft !== 0) el.scrollLeft = 0;
        if (el.scrollTop !== 0) el.scrollTop = 0;
      }}
    >
      {Object.entries(items).map(([id, spec]) => (
        <div
          key={id}
          className="yk-canvas-html"
          style={{ pointerEvents: spec.pointerEvents }}
          ref={(el) => {
            const slot = api.slots.current.get(id) ?? {
              group: spec.group,
              el: null,
              center: spec.center,
            };
            slot.group = spec.group;
            slot.center = spec.center;
            slot.el = el;
            if (el) api.slots.current.set(id, slot);
            else api.slots.current.delete(id);
          }}
        >
          {spec.children}
        </div>
      ))}
    </div>
  );
}

export function CanvasOverlay({ children }: { children: ReactNode }) {
  const slots = useRef(new Map<string, OverlaySlot>());
  const itemsRef = useRef<Record<string, OverlaySpec>>(EMPTY_ITEMS);
  const listeners = useRef(new Set<() => void>());
  const api = useMemo<OverlayApi>(
    () => ({
      slots,
      upsert: (id, spec) => {
        itemsRef.current = { ...itemsRef.current, [id]: spec };
        listeners.current.forEach((listener) => listener());
      },
      remove: (id) => {
        slots.current.delete(id);
        if (!(id in itemsRef.current)) return;
        const next = { ...itemsRef.current };
        delete next[id];
        itemsRef.current = next;
        listeners.current.forEach((listener) => listener());
      },
      subscribe: (listener) => {
        listeners.current.add(listener);
        return () => {
          listeners.current.delete(listener);
        };
      },
      getItems: () => itemsRef.current,
    }),
    [],
  );

  return (
    <OverlayApiContext.Provider value={api}>
      <div className="yk-canvas-shell">
        {children}
        <OverlayLayer api={api} />
      </div>
    </OverlayApiContext.Provider>
  );
}

export function CanvasHtml({
  position = [0, 0, 0],
  center = false,
  pointerEvents = "auto",
  children,
}: {
  position?: [number, number, number];
  center?: boolean;
  pointerEvents?: CSSProperties["pointerEvents"];
  children?: ReactNode;
}) {
  const api = useContext(OverlayApiContext);
  const id = useId();
  const group = useRef<Group>(null);

  useLayoutEffect(() => {
    api?.upsert(id, { group, center, pointerEvents, children });
  });

  useLayoutEffect(() => {
    return () => api?.remove(id);
  }, [api, id]);

  useFrame(({ camera, size }) => {
    const node = group.current;
    const slot = api?.slots.current.get(id);
    const dom = slot?.el;
    if (!node || !dom || size.width <= 0 || size.height <= 0) return;
    node.getWorldPosition(worldPos);
    const dist = camera.position.distanceTo(worldPos);
    const scale = Math.min(1, Math.max(0.48, 78 / Math.max(dist, 1)));
    worldPos.project(camera);
    const behind = worldPos.z < -1 || worldPos.z > 1;
    const x = (worldPos.x * 0.5 + 0.5) * size.width;
    const y = (-worldPos.y * 0.5 + 0.5) * size.height;
    const origin = slot.center ? "translate(-50%, -50%)" : "translate(0, 0)";
    dom.style.visibility = behind ? "hidden" : "visible";
    dom.style.transform = `translate3d(${x}px, ${y}px, 0) ${origin} scale(${scale.toFixed(3)})`;
  });

  return <group ref={group} position={position} />;
}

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
  clamp: boolean;
  pointerEvents: CSSProperties["pointerEvents"];
  children: ReactNode;
};

type OverlaySlot = {
  group: RefObject<Group | null>;
  el: HTMLDivElement | null;
  center: boolean;
  clamp: boolean;
  pointerEvents: CSSProperties["pointerEvents"];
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
    <div className="yk-canvas-overlay">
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
              clamp: spec.clamp,
              pointerEvents: spec.pointerEvents,
            };
            slot.group = spec.group;
            slot.center = spec.center;
            slot.clamp = spec.clamp;
            slot.pointerEvents = spec.pointerEvents;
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
  clamp = false,
  pointerEvents = "none",
  children,
}: {
  position?: [number, number, number];
  center?: boolean;
  clamp?: boolean;
  pointerEvents?: CSSProperties["pointerEvents"];
  children?: ReactNode;
}) {
  const api = useContext(OverlayApiContext);
  const id = useId();
  const group = useRef<Group>(null);

  useLayoutEffect(() => {
    api?.upsert(id, { group, center, clamp, pointerEvents, children });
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
    worldPos.project(camera);
    const behind = worldPos.z < -1 || worldPos.z > 1;
    let x = (worldPos.x * 0.5 + 0.5) * size.width;
    let y = (-worldPos.y * 0.5 + 0.5) * size.height;
    const origin = slot.center ? "translate(-50%, -50%)" : "translate(0, 0)";
    const apply = (px: number, py: number) => {
      dom.style.transform = `translate3d(${px}px, ${py}px, 0) ${origin}`;
    };
    apply(x, y);
    const offscreen = x < -24 || y < -24 || x > size.width + 24 || y > size.height + 24;
    const hidden = behind || offscreen;
    dom.style.visibility = hidden ? "hidden" : "visible";
    dom.style.pointerEvents = hidden ? "none" : String(slot.pointerEvents ?? "none");
  });

  return <group ref={group} position={position} />;
}

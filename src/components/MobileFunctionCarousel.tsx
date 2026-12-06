import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { LucideIcon } from "lucide-react";
import {
  CAROUSEL_HOLD_MS,
  CAROUSEL_TAP_TOLERANCE_PX,
  carouselGesture,
  carouselReleaseIndex,
  carouselRelativeIndex,
} from "@/lib/mobile-carousel";

const ITEM_SPACING_PX = 112;

export interface MobileFunctionItem {
  id: string;
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  disabled?: boolean;
}

interface GestureState {
  pointerId: number;
  startX: number;
  startY: number;
  startedAt: number;
  held: boolean;
  cancelled: boolean;
}

export function MobileFunctionCarousel({ items }: { items: MobileFunctionItem[] }) {
  const [current, setCurrent] = useState(0);
  const [offset, setOffset] = useState(0);
  const [holding, setHolding] = useState(false);
  const gesture = useRef<GestureState | null>(null);
  const holdTimer = useRef<number | null>(null);
  const suppressClick = useRef(false);

  const clearHoldTimer = () => {
    if (holdTimer.current !== null) window.clearTimeout(holdTimer.current);
    holdTimer.current = null;
  };

  useEffect(() => () => {
    if (holdTimer.current !== null) window.clearTimeout(holdTimer.current);
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0 || items.length === 0) return;
    clearHoldTimer();
    suppressClick.current = false;
    gesture.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startedAt: performance.now(),
      held: false,
      cancelled: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    holdTimer.current = window.setTimeout(() => {
      if (!gesture.current || gesture.current.cancelled) return;
      gesture.current.held = true;
      setHolding(true);
    }, CAROUSEL_HOLD_MS);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const active = gesture.current;
    if (!active || active.pointerId !== event.pointerId) return;
    const dx = event.clientX - active.startX;
    const dy = event.clientY - active.startY;
    const distance = Math.hypot(dx, dy);
    if (!active.held) {
      if (distance > CAROUSEL_TAP_TOLERANCE_PX) {
        active.cancelled = true;
        clearHoldTimer();
      }
      return;
    }
    if (Math.abs(dx) > Math.abs(dy)) event.preventDefault();
    setOffset(dx);
  };

  const finishGesture = (event: PointerEvent<HTMLDivElement>, cancelled = false) => {
    const active = gesture.current;
    if (!active || active.pointerId !== event.pointerId) return;
    clearHoldTimer();
    const dx = event.clientX - active.startX;
    const dy = event.clientY - active.startY;
    const gestureKind = cancelled
      ? "cancel"
      : carouselGesture(active.held, performance.now() - active.startedAt, Math.hypot(dx, dy));
    if (gestureKind === "settle") {
      setCurrent(index => carouselReleaseIndex(index, dx, ITEM_SPACING_PX, items.length));
      suppressClick.current = true;
    }
    gesture.current = null;
    setHolding(false);
    setOffset(0);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const selectItem = (index: number) => {
    if (suppressClick.current) return;
    if (index !== current) {
      setCurrent(index);
      return;
    }
    const item = items[index];
    if (item && !item.disabled) item.onSelect();
  };

  return (
    <div className="select-none" data-no-drag-scroll>
      <div
        role="region"
        aria-label="Funções principais"
        aria-roledescription="carrossel"
        className={`relative h-[68px] overflow-hidden rounded-xl border border-border/50 bg-card/40 ${holding ? "cursor-grabbing touch-none" : "cursor-grab touch-pan-y"}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={event => finishGesture(event)}
        onPointerCancel={event => finishGesture(event, true)}
      >
        <div className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-28 -translate-x-1/2 rounded-xl border border-primary/25" />
        {items.map((item, index) => {
          const relative = carouselRelativeIndex(index, current, items.length);
          const centered = index === current;
          const visible = Math.abs(relative) <= 2;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              aria-label={centered ? `${item.label}, função central; toque para abrir` : `Centralizar ${item.label}`}
              aria-current={centered ? "page" : undefined}
              disabled={item.disabled}
              className={`absolute left-1/2 top-1/2 flex h-12 w-24 flex-col items-center justify-center gap-0.5 rounded-lg border px-1 text-[11px] font-medium ${holding ? "transition-none" : "transition-[transform,opacity,background-color] duration-200"} ${centered ? "z-20 border-primary bg-primary text-primary-foreground shadow-lg" : "border-border/60 bg-input/80 text-muted-foreground"} disabled:opacity-50`}
              style={{
                transform: `translate3d(calc(-50% + ${relative * ITEM_SPACING_PX + offset}px), -50%, 0) scale(${centered ? 1 : 0.88})`,
                opacity: visible ? (centered ? 1 : Math.max(0.35, 0.8 - Math.abs(relative) * 0.2)) : 0,
                pointerEvents: visible ? "auto" : "none",
              }}
              onClick={() => selectItem(index)}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="max-w-full truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-1 text-center text-[10px] text-muted-foreground">
        Segure e arraste para girar · toque na função central para abrir
      </p>
    </div>
  );
}

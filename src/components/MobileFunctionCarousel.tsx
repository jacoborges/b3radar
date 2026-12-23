import { useRef, useState, type PointerEvent } from "react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CAROUSEL_TAP_TOLERANCE_PX,
  carouselGesture,
  carouselReleaseSelection,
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
  dragged: boolean;
  cancelled: boolean;
  itemIndex: number | null;
}

export function MobileFunctionCarousel({ items, initialIndex = 0 }: { items: MobileFunctionItem[]; initialIndex?: number }) {
  const [current, setCurrent] = useState(initialIndex);
  const [offset, setOffset] = useState(0);
  const [holding, setHolding] = useState(false);
  const gesture = useRef<GestureState | null>(null);
  const suppressClick = useRef(false);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0 || items.length === 0) return;
    suppressClick.current = false;
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-carousel-index]") : null;
    gesture.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startedAt: performance.now(),
      dragged: false,
      cancelled: false,
      itemIndex: target ? Number(target.dataset['carouselIndex']) : null,
    };
    setHolding(true);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const active = gesture.current;
    if (!active || active.pointerId !== event.pointerId || active.cancelled) return;
    const dx = event.clientX - active.startX;
    const dy = event.clientY - active.startY;
    const distance = Math.hypot(dx, dy);
    if (!active.dragged && Math.abs(dy) > Math.abs(dx) && distance > CAROUSEL_TAP_TOLERANCE_PX) {
      active.cancelled = true;
      setOffset(0);
      return;
    }
    if (Math.abs(dx) >= Math.abs(dy) || active.dragged) {
      if (Math.abs(dx) > CAROUSEL_TAP_TOLERANCE_PX) {
        active.dragged = true;
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      event.preventDefault();
      setOffset(dx);
    }
  };

  const finishGesture = (event: PointerEvent<HTMLDivElement>, cancelled = false) => {
    const active = gesture.current;
    if (!active || active.pointerId !== event.pointerId) return;
    const dx = event.clientX - active.startX;
    const dy = event.clientY - active.startY;
    const gestureKind = cancelled || active.cancelled
      ? "cancel"
      : carouselGesture(active.dragged, performance.now() - active.startedAt, Math.hypot(dx, dy));
    suppressClick.current = gestureKind !== "tap";
    const releasedIndex = carouselReleaseSelection(gestureKind, current, dx, ITEM_SPACING_PX, items.length);
    if (releasedIndex !== null) setCurrent(releasedIndex);
    if (gestureKind === "tap" && active.itemIndex !== null) selectItem(active.itemIndex);
    suppressClick.current = true;
    gesture.current = null;
    setHolding(false);
    setOffset(0);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (releasedIndex !== null) {
      const item = items[releasedIndex];
      if (item && !item.disabled) item.onSelect();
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
        className={`relative h-[68px] touch-pan-y overflow-hidden rounded-xl border border-border/50 bg-card/40 ${holding ? "cursor-grabbing" : "cursor-grab"}`}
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
            <Button
              variant="ghost"
              key={item.id}
              type="button"
              data-carousel-index={index}
              aria-label={centered ? `${item.label}, função central; toque para abrir` : `Centralizar ${item.label}`}
              aria-current={centered ? "page" : undefined}
              disabled={item.disabled}
              className={`absolute left-1/2 top-1/2 flex h-12 w-24 flex-col items-center justify-center gap-0.5 rounded-lg border px-1 text-[11px] font-medium text-foreground hover:text-foreground ${holding ? "transition-none" : "transition-[transform,opacity,background-color] duration-200"} ${centered ? "z-20 border-primary bg-primary shadow-lg" : "border-border/60 bg-input/80"} disabled:opacity-50`}
              style={{
                transform: `translate3d(calc(-50% + ${relative * ITEM_SPACING_PX + offset}px), -50%, 0) scale(${centered ? 1 : 0.88})`,
                opacity: visible ? 1 : 0,
                pointerEvents: visible ? "auto" : "none",
              }}
              onClick={event => {
                if (event.detail === 0) suppressClick.current = false;
                selectItem(index);
              }}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="max-w-full truncate">{item.label}</span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}

import React, { useCallback, useEffect, useRef, useState } from 'react';

export interface UseHorizontalDragScrollOptions {
  dragThresholdPx?: number;
}

export function useHorizontalDragScroll<T extends HTMLElement = HTMLDivElement>(
  options: UseHorizontalDragScrollOptions = {}
) {
  const { dragThresholdPx = 6 } = options;
  const scrollRef = useRef<T | null>(null);

  const isMouseDownRef = useRef(false);
  const startXRef = useRef(0);
  const startScrollLeftRef = useRef(0);
  const hasDraggedRef = useRef(false);
  const suppressClickUntilRef = useRef(0);

  const [isDragging, setIsDragging] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollEdges = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    if (maxScrollLeft <= 2) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft < maxScrollLeft - 2);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const rafId = window.requestAnimationFrame(updateScrollEdges);

    const handleScroll = () => updateScrollEdges();
    const handleWheel = (e: WheelEvent) => {
      if (e.shiftKey && Math.abs(e.deltaY) > 0 && Math.abs(e.deltaX) === 0) {
        const maxScrollLeft = el.scrollWidth - el.clientWidth;
        if (maxScrollLeft > 1) {
          el.scrollLeft += e.deltaY;
          e.preventDefault();
          updateScrollEdges();
        }
      }
    };

    el.addEventListener('scroll', handleScroll, { passive: true });
    el.addEventListener('wheel', handleWheel, { passive: false });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => updateScrollEdges());
      resizeObserver.observe(el);
    }

    let mutationObserver: MutationObserver | null = null;
    if (typeof MutationObserver !== 'undefined') {
      mutationObserver = new MutationObserver(() => {
        window.requestAnimationFrame(updateScrollEdges);
      });
      mutationObserver.observe(el, { childList: true, subtree: false });
    }

    window.addEventListener('resize', updateScrollEdges, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      el.removeEventListener('scroll', handleScroll);
      el.removeEventListener('wheel', handleWheel);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      window.removeEventListener('resize', updateScrollEdges);
    };
  }, [updateScrollEdges]);

  const stopMouseDrag = useCallback(() => {
    if (!isMouseDownRef.current) return;
    isMouseDownRef.current = false;
    if (hasDraggedRef.current) {
      suppressClickUntilRef.current = Date.now() + 180;
    }
    hasDraggedRef.current = false;
    setIsDragging(false);
  }, []);

  useEffect(() => {
    const handleWindowMouseMove = (e: MouseEvent) => {
      if (!isMouseDownRef.current) return;
      const el = scrollRef.current;
      if (!el) return;
      const dx = e.clientX - startXRef.current;
      if (!hasDraggedRef.current && Math.abs(dx) > dragThresholdPx) {
        hasDraggedRef.current = true;
        setIsDragging(true);
      }
      if (hasDraggedRef.current) {
        e.preventDefault();
        el.scrollLeft = startScrollLeftRef.current - dx;
      }
    };

    const handleWindowMouseUp = () => {
      stopMouseDrag();
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
    window.addEventListener('blur', handleWindowMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
      window.removeEventListener('blur', handleWindowMouseUp);
    };
  }, [dragThresholdPx, stopMouseDrag]);

  const onMouseDown = useCallback((e: React.MouseEvent<T>) => {
    // Only primary mouse button initiates drag-to-scroll
    if (e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
      return;
    }
    const el = scrollRef.current;
    if (!el || el.scrollWidth <= el.clientWidth + 2) return;

    isMouseDownRef.current = true;
    hasDraggedRef.current = false;
    startXRef.current = e.clientX;
    startScrollLeftRef.current = el.scrollLeft;
  }, []);

  const onMouseLeave = useCallback(() => {
    // Keep dragging if mouse button is still held outside; window mouseup finishes it cleanly.
  }, []);

  const onClickCapture = useCallback((e: React.MouseEvent<T>) => {
    if (Date.now() < suppressClickUntilRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, []);

  const onDragStart = useCallback((e: React.DragEvent<T>) => {
    // Prevent native image/link ghost-dragging so mouse drag-to-scroll stays smooth
    e.preventDefault();
  }, []);

  const scrollByAmount = useCallback((delta: number) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  }, []);

  return {
    scrollRef,
    isDragging,
    canScrollLeft,
    canScrollRight,
    scrollByAmount,
    updateScrollEdges,
    dragHandlers: {
      onMouseDown,
      onMouseLeave,
      onClickCapture,
      onDragStart
    }
  };
}

interface HorizontalScrollerProps {
  children: React.ReactNode;
  className?: string;
  wrapperClassName?: string;
  scrollStep?: number;
  showArrows?: boolean;
  ariaLabel?: string;
}

export const HorizontalScroller: React.FC<HorizontalScrollerProps> = ({
  children,
  className = '',
  wrapperClassName = '',
  scrollStep = 260,
  showArrows = true,
  ariaLabel
}) => {
  const {
    scrollRef,
    isDragging,
    canScrollLeft,
    canScrollRight,
    scrollByAmount,
    dragHandlers
  } = useHorizontalDragScroll<HTMLDivElement>();

  return (
    <div className={`relative group/scroller ${wrapperClassName}`}>
      <div
        ref={scrollRef}
        aria-label={ariaLabel}
        {...dragHandlers}
        className={`overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch] touch-pan-x touch-pan-y no-scrollbar select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab active:cursor-grabbing'
        } ${className}`}
      >
        {children}
      </div>

      {showArrows && canScrollLeft && (
        <button
          type="button"
          aria-label="Sola kaydır"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            scrollByAmount(-scrollStep);
          }}
          className="absolute left-1 top-1/2 -translate-y-1/2 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#0d0e12]/80 hover:bg-[#1a1b20]/95 text-white hover:text-[#62f9ee] border border-white/15 backdrop-blur-md shadow-[0_2px_10px_rgba(0,0,0,0.55)] flex items-center justify-center active:scale-95 transition-all cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px] leading-none">chevron_left</span>
        </button>
      )}

      {showArrows && canScrollRight && (
        <button
          type="button"
          aria-label="Sağa kaydır"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            scrollByAmount(scrollStep);
          }}
          className="absolute right-1 top-1/2 -translate-y-1/2 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#0d0e12]/80 hover:bg-[#1a1b20]/95 text-white hover:text-[#62f9ee] border border-white/15 backdrop-blur-md shadow-[0_2px_10px_rgba(0,0,0,0.55)] flex items-center justify-center active:scale-95 transition-all cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px] leading-none">chevron_right</span>
        </button>
      )}
    </div>
  );
};

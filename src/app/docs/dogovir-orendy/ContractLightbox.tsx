"use client";

// Лайтбокс сторінок договору з pinch-zoom і свайпами (логіка перенесена без змін)
import { useCallback, useEffect, useRef } from "react";
import { motion, animate, useMotionValue } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { PAGE_IMAGE } from "./contractData";

export function useSwipe({
                      onSwipeLeft,
                      onSwipeRight,
                      enabled = true,
                      threshold = 45,
                  }: {
    onSwipeLeft: () => void;
    onSwipeRight: () => void;
    enabled?: boolean;
    threshold?: number;
}) {
    const startRef = useRef<{ x: number; y: number } | null>(null);
    const movedRef = useRef(false);

    const onTouchStart = useCallback(
        (e: React.TouchEvent) => {
            if (!enabled || e.touches.length !== 1) {
                startRef.current = null;
                return;
            }
            startRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            movedRef.current = false;
        },
        [enabled]
    );

    const onTouchMove = useCallback((e: React.TouchEvent) => {
        if (!startRef.current || e.touches.length !== 1) return;
        const dx = e.touches[0].clientX - startRef.current.x;
        const dy = e.touches[0].clientY - startRef.current.y;
        if (Math.abs(dx) > 8 || Math.abs(dy) > 8) movedRef.current = true;
    }, []);

    const onTouchEnd = useCallback(
        (e: React.TouchEvent) => {
            if (!startRef.current) return;
            const dx = e.changedTouches[0].clientX - startRef.current.x;
            const dy = e.changedTouches[0].clientY - startRef.current.y;
            startRef.current = null;
            if (Math.abs(dx) > threshold && Math.abs(dx) > Math.abs(dy) * 1.4) {
                if (dx < 0) onSwipeLeft();
                else onSwipeRight();
            }
        },
        [onSwipeLeft, onSwipeRight, threshold]
    );

    const wasDragged = useCallback(() => movedRef.current, []);

    return { onTouchStart, onTouchMove, onTouchEnd, wasDragged };
}

function ZoomableLightboxImage({
                                   src,
                                   alt,
                                   onSwipe,
                               }: {
    src: string;
    alt: string;
    onSwipe: (dir: 1 | -1) => void;
}) {
    const scale = useMotionValue(1);
    const x = useMotionValue(0);
    const y = useMotionValue(0);
    const containerRef = useRef<HTMLDivElement>(null);

    const pinchState = useRef<{ initialDistance: number; initialScale: number } | null>(null);
    const panState = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(
        null
    );
    const swipeState = useRef<{ x: number; y: number } | null>(null);
    const lastTapRef = useRef(0);

    useEffect(() => {
        scale.set(1);
        x.set(0);
        y.set(0);
    }, [src, scale, x, y]);

    const clamp = (val: number, min: number, max: number) => Math.min(Math.max(val, min), max);

    const getBounds = (currentScale: number) => {
        const container = containerRef.current;
        if (!container) return { maxX: 0, maxY: 0 };
        const rect = container.getBoundingClientRect();
        return {
            maxX: Math.max(0, (rect.width * (currentScale - 1)) / 2),
            maxY: Math.max(0, (rect.height * (currentScale - 1)) / 2),
        };
    };

    const distanceBetween = (t1: React.Touch, t2: React.Touch) =>
        Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

    const animateTo = (s: number, tx: number, ty: number) => {
        animate(scale, s, { type: "spring", stiffness: 300, damping: 30 });
        animate(x, tx, { type: "spring", stiffness: 300, damping: 30 });
        animate(y, ty, { type: "spring", stiffness: 300, damping: 30 });
    };

    const toggleZoom = () => {
        const targetScale = scale.get() > 1.05 ? 1 : 2.4;
        animateTo(targetScale, 0, 0);
    };

    const handleTouchStart = (e: React.TouchEvent) => {
        if (e.touches.length === 2) {
            pinchState.current = {
                initialDistance: distanceBetween(e.touches[0], e.touches[1]),
                initialScale: scale.get(),
            };
            panState.current = null;
            swipeState.current = null;
            return;
        }

        if (e.touches.length === 1) {
            const now = Date.now();
            if (now - lastTapRef.current < 280) {
                lastTapRef.current = 0;
                toggleZoom();
                return;
            }
            lastTapRef.current = now;

            if (scale.get() > 1.05) {
                panState.current = {
                    startX: e.touches[0].clientX,
                    startY: e.touches[0].clientY,
                    originX: x.get(),
                    originY: y.get(),
                };
                swipeState.current = null;
            } else {
                swipeState.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
                panState.current = null;
            }
        }
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        if (e.touches.length === 2 && pinchState.current) {
            e.preventDefault();
            const dist = distanceBetween(e.touches[0], e.touches[1]);
            const ratio = dist / pinchState.current.initialDistance;
            const newScale = clamp(pinchState.current.initialScale * ratio, 1, 4);
            scale.set(newScale);
            const { maxX, maxY } = getBounds(newScale);
            x.set(clamp(x.get(), -maxX, maxX));
            y.set(clamp(y.get(), -maxY, maxY));
            return;
        }

        if (e.touches.length === 1 && panState.current) {
            e.preventDefault();
            const dx = e.touches[0].clientX - panState.current.startX;
            const dy = e.touches[0].clientY - panState.current.startY;
            const { maxX, maxY } = getBounds(scale.get());
            x.set(clamp(panState.current.originX + dx, -maxX, maxX));
            y.set(clamp(panState.current.originY + dy, -maxY, maxY));
        }
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
        pinchState.current = null;
        panState.current = null;

        if (scale.get() < 1) {
            animateTo(1, 0, 0);
        }

        if (swipeState.current && e.changedTouches.length === 1 && scale.get() <= 1.05) {
            const dx = e.changedTouches[0].clientX - swipeState.current.x;
            const dy = e.changedTouches[0].clientY - swipeState.current.y;
            if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                onSwipe(dx < 0 ? 1 : -1);
            }
        }
        swipeState.current = null;
    };

    return (
        <div
            ref={containerRef}
            className="relative w-full h-full flex items-center justify-center touch-none select-none"
            // клік по фону навколо сторінки закриває лайтбокс, по самій сторінці — ні
            onClick={(e) => { if (e.target !== e.currentTarget) e.stopPropagation(); }}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
        >
            <motion.img
                src={src}
                alt={alt}
                style={{ scale, x, y }}
                className="max-h-[calc(100vh-150px)] sm:max-h-[88vh] max-w-[94vw] sm:max-w-[92vw] w-auto h-auto rounded-lg shadow-2xl cursor-default select-none"
                draggable={false}
                onDoubleClick={(e) => {
                    e.stopPropagation();
                    toggleZoom();
                }}
            />
        </div>
    );
}

export function LightboxModal({
                           index,
                           total,
                           onClose,
                           onPrev,
                           onNext,
                       }: {
    index: number;
    total: number;
    onClose: () => void;
    onPrev: () => void;
    onNext: () => void;
}) {
    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={`Сторінка ${index + 1} з ${total}`}
            className="fixed inset-0 z-[300] bg-ink/95 flex items-center justify-center p-2 sm:p-8"
            onClick={onClose}
        >
            <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onClose(); }}
                aria-label="Закрити"
                className="absolute top-3 right-3 sm:top-6 sm:right-6 z-20 w-12 h-12 rounded-full bg-white text-ink shadow-lg hover:bg-peach-tint flex items-center justify-center transition-colors"
            >
                <X className="w-5 h-5" strokeWidth={2.5} />
            </button>

            <span className="absolute top-5 left-1/2 -translate-x-1/2 z-10 text-xs font-bold text-white/60">
                Сторінка {index + 1} з {total}
            </span>

            <button
                onClick={(e) => {
                    e.stopPropagation();
                    onPrev();
                }}
                aria-label="Попередня сторінка"
                className="hidden sm:flex absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 z-10 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-white items-center justify-center transition-colors"
            >
                <ChevronLeft className="w-5 h-5" strokeWidth={2.5} />
            </button>

            <ZoomableLightboxImage
                key={index}
                src={PAGE_IMAGE(index + 1)}
                alt={`Договір найму житла — сторінка ${index + 1} з ${total}, збільшено`}
                onSwipe={(dir) => (dir === 1 ? onNext() : onPrev())}
            />

            <button
                onClick={(e) => {
                    e.stopPropagation();
                    onNext();
                }}
                aria-label="Наступна сторінка"
                className="hidden sm:flex absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 z-10 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-white items-center justify-center transition-colors"
            >
                <ChevronRight className="w-5 h-5" strokeWidth={2.5} />
            </button>

            <div className="sm:hidden absolute bottom-4 inset-x-0 z-20 flex flex-col items-center gap-2 px-6 pointer-events-none">
                <span className="text-[11px] font-bold text-white/60 text-center">
                    Гортайте пальцем · Двічі торкніться, щоб наблизити
                </span>
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onClose(); }}
                    className="pointer-events-auto h-11 px-6 rounded-full bg-white text-ink text-[15px] font-medium shadow-lg"
                >
                    Закрити
                </button>
            </div>
        </div>
    );
}

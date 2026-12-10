"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import * as gTag from "@/lib/gtag";
import { LightboxModal, useSwipe } from "./ContractLightbox";
import { PAGE_IMAGE, QUICK_JUMP, TOTAL_PAGES } from "./contractData";
import type { ContractFormat } from "./ContractModals";

/** Перегляд 9 сторінок шаблону: вкладки розділів, стрілки, крапки, свайп і збільшення. */
export default function ContractPreview({
    index, onIndex, format, onDownload, downloading,
}: {
    index: number;
    onIndex: (i: number) => void;
    /** Формат, обраний у блоці завантаження — клік по сторінці завантажує саме його */
    format: ContractFormat;
    onDownload: () => void;
    downloading: boolean;
}) {
    const [direction, setDirection] = useState(1);
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [mounted, setMounted] = useState(false);

    useEffect(() => setMounted(true), []);

    const goTo = (i: number, label?: string) => {
        const clamped = (i + TOTAL_PAGES) % TOTAL_PAGES;
        setDirection(clamped > index ? 1 : -1);
        onIndex(clamped);
        gTag.event({
            action: "preview_page_view", category: "contract_page", label: label ?? `page_${clamped + 1}`,
            params: { page_number: clamped + 1, ui_source: label ? "quick_jump" : "preview_nav" },
        });
    };
    const prev = () => goTo(index - 1);
    const next = () => goTo(index + 1);

    useEffect(() => {
        if (!lightboxOpen) return;
        document.body.style.overflow = "hidden";
        document.body.style.touchAction = "none";
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setLightboxOpen(false);
            if (e.key === "ArrowLeft") prev();
            if (e.key === "ArrowRight") next();
        };
        window.addEventListener("keydown", onKey);
        return () => {
            document.body.style.overflow = "";
            document.body.style.touchAction = "";
            window.removeEventListener("keydown", onKey);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [lightboxOpen, index]);

    const swipe = useSwipe({ onSwipeLeft: next, onSwipeRight: prev, enabled: !lightboxOpen });

    const downloadFromPreview = () => {
        if (swipe.wasDragged() || downloading) return;
        gTag.event({
            action: "preview_download_click", category: "contract_page", label: `${format}_page_${index + 1}`,
            params: { format, page_number: index + 1 },
        });
        onDownload();
    };

    const openLightbox = () => {
        setLightboxOpen(true);
        gTag.event({ action: "preview_zoom_open", category: "contract_page", label: `page_${index + 1}`, params: { page_number: index + 1 } });
    };

    return (
        <section aria-label="Перегляд шаблону" className="bg-surface border border-line rounded-[24px] p-3 md:p-4 flex flex-col gap-3.5">
            <div role="tablist" aria-label="Розділи документа" className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] md:flex-wrap">
                {QUICK_JUMP.map((q) => {
                    const on = index + 1 >= q.from && index + 1 <= q.to;
                    return (
                        <button
                            key={q.page}
                            type="button"
                            role="tab"
                            aria-selected={on}
                            onClick={() => goTo(q.page - 1, q.label)}
                            className={`shrink-0 min-h-10 px-3.5 rounded-full text-sm md:text-[15px] transition-colors ${
                                on ? "bg-ink text-white font-bold" : "bg-page text-ink font-medium hover:bg-line"
                            }`}
                        >
                            {q.label}
                        </button>
                    );
                })}
            </div>

            <div className="relative bg-[#F3F0EE] rounded-2xl p-3 md:p-7">
                <div
                    className="relative bg-white shadow-[0_8px_24px_rgba(34,34,46,0.10)] aspect-[1/1.414] overflow-hidden touch-pan-y"
                    onTouchStart={swipe.onTouchStart}
                    onTouchMove={swipe.onTouchMove}
                    onTouchEnd={swipe.onTouchEnd}
                >
                    <AnimatePresence initial={false} custom={direction}>
                        <motion.img
                            key={index}
                            src={PAGE_IMAGE(index + 1)}
                            alt={`Договір найму житла — сторінка ${index + 1} з ${TOTAL_PAGES}`}
                            custom={direction}
                            initial={{ opacity: 0, x: 40 * direction }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -40 * direction }}
                            transition={{ duration: 0.25, ease: "easeInOut" }}
                            onClick={downloadFromPreview}
                            title={`Завантажити ${format === "pdf" ? "PDF" : "Word"}`}
                            className="absolute inset-0 w-full h-full object-contain cursor-pointer"
                            loading={index === 0 ? "eager" : "lazy"}
                            draggable={false}
                        />
                    </AnimatePresence>
                    <span className="absolute top-3 right-3 z-10 text-xs font-medium text-muted bg-white/90 px-2 py-1 rounded-full pointer-events-none">
                        {index + 1} / {TOTAL_PAGES}
                    </span>
                    <button
                        type="button"
                        onClick={openLightbox}
                        className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1 min-h-9 text-xs font-medium text-ink bg-white/95 hover:bg-white px-3 py-1.5 rounded-full shadow-sm border border-line"
                    >
                        Наблизити
                    </button>
                    <span className="md:hidden absolute bottom-3 left-3 z-10 text-xs font-medium text-muted bg-white/90 px-2 py-1 rounded-full pointer-events-none">
                        Гортай ⇆
                    </span>
                </div>

                <button type="button" onClick={prev} aria-label="Попередня сторінка"
                        className="absolute left-1.5 md:left-2.5 top-1/2 -mt-[22px] w-11 h-11 rounded-full bg-ink/70 hover:bg-ink text-white text-[22px] leading-none flex items-center justify-center">
                    ‹
                </button>
                <button type="button" onClick={next} aria-label="Наступна сторінка"
                        className="absolute right-1.5 md:right-2.5 top-1/2 -mt-[22px] w-11 h-11 rounded-full bg-ink/70 hover:bg-ink text-white text-[22px] leading-none flex items-center justify-center">
                    ›
                </button>
            </div>

            <div className="flex justify-center gap-1.5">
                {Array.from({ length: TOTAL_PAGES }, (_, i) => (
                    <button
                        key={i}
                        type="button"
                        onClick={() => goTo(i)}
                        aria-label={`Сторінка ${i + 1}`}
                        aria-current={i === index ? "true" : undefined}
                        className="p-1.5 -m-0.5"
                    >
                        <span className={`block h-2 rounded-full transition-all ${i === index ? "w-6 bg-accent" : "w-2 bg-line-strong hover:bg-subtle"}`} />
                    </button>
                ))}
            </div>

            {mounted && lightboxOpen && createPortal(
                <LightboxModal index={index} total={TOTAL_PAGES} onClose={() => setLightboxOpen(false)} onPrev={prev} onNext={next} />,
                document.body
            )}
        </section>
    );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import type { Review } from "@/src/app/reviews/page";

const VISIBLE = 3;

function formatDate(date: string | null) {
    if (!date) return "—";
    return new Date(date).toLocaleDateString("uk-UA", { day: "numeric", month: "long", year: "numeric" });
}

function StarRating({ rating }: { rating: number }) {
    return (
        <span className="flex items-center gap-1" role="img" aria-label={`Оцінка ${rating} з 5`}>
            {Array.from({ length: 5 }).map((_, i) => (
                <svg key={i} width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                        d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z"
                        fill={i < rating ? "#FF6833" : "transparent"}
                        stroke={i < rating ? "#FF6833" : "#D9D4D0"}
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
            ))}
        </span>
    );
}

function ReviewCard({ review, className = "" }: { review: Review; className?: string }) {
    const initial = review.name?.trim()?.[0]?.toUpperCase() || "?";
    return (
        <figure className={`m-0 bg-surface border border-line rounded-card p-6 flex-col gap-3.5 ${className}`}>
            <div className="flex justify-between items-start">
                <span aria-hidden="true" className="text-[40px] leading-[0.6] text-peach font-serif">“</span>
                <StarRating rating={review.rating} />
            </div>
            <blockquote className="m-0 text-base leading-[1.6] flex-1 break-words">{review.text}</blockquote>
            <figcaption className="flex gap-2.5 items-center">
                <span aria-hidden="true" className="w-10 h-10 shrink-0 rounded-full bg-peach-tint text-accent-text font-bold flex items-center justify-center">
                    {initial}
                </span>
                <span className="flex flex-col">
                    <span className="text-[15px] font-bold">{review.name}</span>
                    <span className="text-[13px] text-subtle">{formatDate(review.date)}</span>
                </span>
            </figcaption>
        </figure>
    );
}

export default function ClientReviewsHome({ reviews }: { reviews: Review[] }) {
    const [current, setCurrent] = useState(0);
    const total = reviews.length;
    const go = (dir: number) => setCurrent((c) => (c + dir + total) % total);

    // 1 картка на мобільній, 2 на планшеті, 3 на десктопі — зайві ховаються CSS
    const visible = Array.from({ length: Math.min(VISIBLE, total) }, (_, i) => reviews[(current + i) % total]);
    const slotClass = ["flex", "hidden md:flex", "hidden lg:flex"];

    return (
        <section className="max-w-container mx-auto px-4 md:px-6 pt-14 md:pt-[72px] flex flex-col gap-7">
            <div className="flex flex-wrap gap-3 justify-between items-end">
                <div className="flex flex-col gap-2">
                    <h2 className="m-0 text-[26px] md:text-[34px] font-bold tracking-[-0.01em]">Що кажуть про FoxFlat</h2>
                    <p className="m-0 text-base md:text-[17px] text-muted">Реальні відгуки людей, які вже знайшли квартиру через FoxFlat</p>
                </div>
                {total > 1 && (
                    <div className="flex gap-2">
                        <button type="button" onClick={() => go(-1)} aria-label="Попередній відгук"
                                className="w-12 h-12 rounded-full border border-line-strong bg-surface text-xl hover:border-ink transition-colors">‹</button>
                        <button type="button" onClick={() => go(1)} aria-label="Наступний відгук"
                                className="w-12 h-12 rounded-full border border-line-strong bg-surface text-xl hover:border-ink transition-colors">›</button>
                    </div>
                )}
            </div>

            {total === 0 ? (
                <p className="text-subtle py-8">Поки що немає відгуків</p>
            ) : (
                <div aria-live="polite" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {visible.map((review, i) => (
                        <ReviewCard key={`${review.id}-${i}`} review={review} className={slotClass[i]} />
                    ))}
                </div>
            )}

            <div className="flex justify-between items-center gap-4 flex-wrap">
                <div className="flex gap-1.5 flex-wrap">
                    {total > 1 && reviews.map((r, i) => (
                        <button
                            key={r.id}
                            type="button"
                            onClick={() => setCurrent(i)}
                            aria-label={`Перейти до відгуку ${i + 1}`}
                            aria-current={current === i ? "true" : undefined}
                            // Візуально 10px, зона натискання — 24px заввишки
                            className="h-6 flex items-center rounded-full"
                        >
                            <span
                                className="block h-2.5 rounded-[5px] transition-all duration-300"
                                style={{ width: current === i ? 24 : 10, background: current === i ? "#FF6833" : "#E6E2DF" }}
                            />
                        </button>
                    ))}
                </div>
                <Link href="/reviews" className="text-base font-bold text-ink hover:text-accent-text-2 underline underline-offset-2">
                    Залишити відгук →
                </Link>
            </div>
        </section>
    );
}

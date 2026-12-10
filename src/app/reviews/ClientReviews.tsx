'use client';

import { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import HeaderFoxFlat from '@/src/components/HeaderFoxFlat';
import Breadcrumbs from '@/src/components/ui/Breadcrumbs';
import Select from '@/src/components/ui/Select';
import { Review } from './page';
import AddReviewForm from '@/src/components/reviews/AddReviewForm';

interface ClientReviewsProps {
    reviews: Review[];
    schemaData: Record<string, unknown>;
}

type SortMode = 'new' | 'high' | 'low';

const SORT_OPTIONS: { value: SortMode; label: string }[] = [
    { value: 'new', label: 'Спочатку нові' },
    { value: 'high', label: 'Спочатку найвищі' },
    { value: 'low', label: 'Спочатку найнижчі' },
];

const STAR_PATH = 'M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z';

function StarRating({ rating, size = 16 }: { rating: number; size?: number }) {
    return (
        <span className="flex items-center gap-0.5" role="img" aria-label={`Оцінка ${rating} з 5`}>
            {Array.from({ length: 5 }).map((_, i) => (
                <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
                    <path d={STAR_PATH} fill={i < Math.round(rating) ? '#F2A33A' : '#DCD7D3'} />
                </svg>
            ))}
        </span>
    );
}

const time = (r: Review) => (r.date ? new Date(r.date).getTime() : 0);

function ReviewCard({ review }: { review: Review }) {
    const initial = review.name?.trim()?.[0]?.toUpperCase() ?? '?';

    return (
        <article className="bg-surface border border-line rounded-card p-5 md:p-7 flex flex-col gap-3.5">
            <div className="flex items-center gap-3">
                <span aria-hidden="true" className="w-11 h-11 md:w-12 md:h-12 shrink-0 rounded-full bg-peach-tint text-accent-text text-lg font-bold flex items-center justify-center">
                    {initial}
                </span>
                <div className="flex-1 min-w-0 flex flex-col">
                    <span className="text-base md:text-[17px] font-bold leading-tight truncate">{review.name}</span>
                    <span className="text-sm text-subtle">
                        {review.date
                            ? new Date(review.date).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' })
                            : '—'}
                    </span>
                </div>
                <StarRating rating={review.rating} size={15} />
            </div>
            <p className="m-0 text-base md:text-[17px] leading-[1.6] text-ink break-words">«{review.text}»</p>
        </article>
    );
}

export default function ClientReviews({ reviews, schemaData }: ClientReviewsProps) {
    const [allReviews, setAllReviews] = useState<Review[]>(reviews);
    // Відгуки з сервера вже є в HTML — спінер лише якщо їх немає
    const [loading, setLoading] = useState(reviews.length === 0);
    const [sort, setSort] = useState<SortMode>('new');

    useEffect(() => {
        const q = query(collection(db, 'reviews'), orderBy('date', 'desc'));
        const unsubscribe = onSnapshot(q,
            (snapshot) => {
                setAllReviews(snapshot.docs.map((doc) => ({
                    id: doc.id,
                    name: doc.data().name || '',
                    text: doc.data().text || '',
                    rating: doc.data().rating || 0,
                    date: doc.data().date?.toDate().toISOString() || '',
                })));
                setLoading(false);
            },
            (error) => { console.error(error); setLoading(false); }
        );
        return () => unsubscribe();
    }, []);

    const handleNewReview = (review: Review) => setAllReviews((prev) => [review, ...prev]);

    const avgRating = allReviews.length
        ? (allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length).toFixed(1)
        : '—';

    const sorted = useMemo(() => {
        const list = [...allReviews];
        if (sort === 'new') list.sort((a, b) => time(b) - time(a));
        if (sort === 'high') list.sort((a, b) => b.rating - a.rating || time(b) - time(a));
        if (sort === 'low') list.sort((a, b) => a.rating - b.rating || time(b) - time(a));
        return list;
    }, [allReviews, sort]);

    const jsonLdData = {
        ...schemaData,
        '@type': 'SoftwareApplication',
        operatingSystem: 'Telegram',
        applicationCategory: 'BusinessApplication',
        // Google відхиляє aggregateRating з reviewCount 0, тож без відгуків розмітку рейтингу не віддаємо
        aggregateRating: allReviews.length > 0 ? {
            '@type': 'AggregateRating',
            ratingValue: avgRating,
            reviewCount: allReviews.length,
            bestRating: '5',
            worstRating: '1',
        } : undefined,
        review: allReviews.length > 0 ? allReviews.map((r) => ({
            '@type': 'Review',
            author: { '@type': 'Person', name: r.name },
            reviewBody: r.text,
            reviewRating: { '@type': 'Rating', ratingValue: r.rating, bestRating: '5', worstRating: '1' },
            datePublished: r.date ?? undefined,
        })) : undefined,
    };

    const count = allReviews.length;
    const countWord = count % 10 === 1 && count % 100 !== 11
        ? 'відгук'
        : [2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100) ? 'відгуки' : 'відгуків';

    return (
        <main className="relative w-full text-ink">
            <HeaderFoxFlat />

            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdData) }}
            />

            <div className="max-w-container mx-auto px-4 md:px-6 pt-4 md:pt-7 pb-14 md:pb-[72px] flex flex-col gap-6 md:gap-8">
                <div className="flex flex-col gap-5">
                    <Breadcrumbs items={[{ name: 'Головна', href: '/' }, { name: 'Відгуки' }]} />
                    <div className="flex flex-col gap-2.5 max-w-[820px]">
                        <h1 className="m-0 text-[30px] md:text-[44px] leading-[1.15] font-bold tracking-[-0.02em]">
                            Відгуки про FoxFlat — Telegram-бот для оренди квартир
                        </h1>
                        <p className="m-0 text-base md:text-lg text-muted">Чесні історії та реальні відгуки про FoxFlat</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:gap-5 lg:gap-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start">
                    <div className="contents lg:flex lg:flex-col lg:gap-4">
                        {/* Рейтинг + сортування */}
                        <div className="order-1 lg:order-none bg-surface border border-line rounded-card p-5 md:p-7 flex flex-wrap items-center gap-x-6 gap-y-4">
                            <div className="flex flex-col gap-1">
                                <span className="text-[44px] md:text-[52px] leading-none font-bold tracking-[-0.02em]">
                                    {avgRating.replace('.', ',')}
                                </span>
                                <StarRating rating={Number(avgRating) || 0} />
                            </div>
                            <p className="m-0 flex-1 min-w-[160px] text-base text-muted">
                                Середній рейтинг · <span className="font-bold text-ink">{count}</span> {countWord}
                            </p>
                            <Select
                                label="Сортувати"
                                value={sort}
                                options={SORT_OPTIONS}
                                onChange={setSort}
                                className="hidden sm:flex min-w-[220px]"
                                align="right"
                            />
                        </div>

                        {/* Список */}
                        <section aria-labelledby="reviews-list" className="order-3 lg:order-none flex flex-col gap-3 md:gap-4">
                            <div className="flex items-center justify-between gap-3 mt-2 lg:mt-0">
                                <h2 id="reviews-list" className="m-0 text-xl font-bold lg:sr-only">Відгуки користувачів</h2>
                                <Select
                                    label="Сортувати"
                                    hideLabel
                                    size="sm"
                                    value={sort}
                                    options={SORT_OPTIONS}
                                    onChange={setSort}
                                    className="sm:hidden"
                                    align="right"
                                />
                            </div>
                            {loading ? (
                                <div className="flex items-center justify-center py-16 gap-3 text-accent-text-2" role="status">
                                    <svg className="animate-spin" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" strokeOpacity="0.25" />
                                        <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                    </svg>
                                    <span className="text-sm font-medium">Завантаження відгуків...</span>
                                </div>
                            ) : sorted.length === 0 ? (
                                <p className="m-0 text-center text-muted py-12">Поки що немає відгуків</p>
                            ) : (
                                sorted.map((review) => <ReviewCard key={review.id} review={review} />)
                            )}
                        </section>
                    </div>

                    {/* Форма */}
                    <aside className="order-2 lg:order-none lg:sticky lg:top-24">
                        <AddReviewForm onNewReview={handleNewReview} />
                    </aside>
                </div>
            </div>

        </main>
    );
}

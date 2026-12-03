'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import HeaderFoxFlat from '@/src/components/HeaderFoxFlat';
import HeroFoxFlat from '@/src/components/main/HeroFoxFlat';
import FeatureFoxFlat from '@/src/components/main/FeatureFoxFlat';
import PricingFoxFlat from '@/src/components/main/PricingFoxFlat';
import CtaFoxFlat from '@/src/components/main/CtaFoxFlat';
import { Review } from '@/src/app/reviews/page';
import ClientReviewsHome from "@/src/components/main/ReviewsFoxFlat";
import HowItWorksFoxFlat from '@/src/components/main/HowItWorksFoxFlat';
import FaqFoxFlat from '@/src/components/main/FAQFoxFlat';
import CitiesFoxFlat from "@/src/components/main/CitiesFoxFlat";
import BlogPreviewFoxFlat from "@/src/components/main/BlogPreviewFoxFlat";
import ResourcesStripFoxFlat from "@/src/components/main/ResourcesStripFoxFlat";
// TODO(redesign): повернути, коли буде редизайн блоку екосистеми
// import EcosystemFoxFlat from "@/src/components/main/EcosystemFoxFlat";

interface BlogPost {
    slug: string;
    title: string;
    excerpt: string;
    category: 'tips' | 'news' | 'guide';
    created_at: string;
    read_time: number;
    cover_image?: string;
}

export default function ClientHome({
                                       blogPosts = [],
                                       initialReviews = [],
                                   }: {
    blogPosts?: BlogPost[];
    initialReviews?: Review[];
}) {
    const [reviews, setReviews] = useState<Review[]>(initialReviews);
    const [loading, setLoading] = useState(initialReviews.length === 0);

    useEffect(() => {
        if (initialReviews.length > 0) return;
        const fetchReviews = async () => {
            try {
                const querySnapshot = await getDocs(collection(db, 'reviews'));
                const reviewsData = querySnapshot.docs.map((doc) => ({
                    id: doc.id,
                    name: doc.data().name || '',
                    text: doc.data().text || '',
                    rating: doc.data().rating || 0,
                    date: doc.data().date?.toDate().toISOString() || '',
                }));
                setReviews(reviewsData);
            } catch (error) {
                console.error('Помилка при завантаженні відгуків:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchReviews();
    }, [initialReviews.length]);

    const avgRating = reviews.length
        ? (reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length).toLocaleString('uk-UA', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
        : null;

    return (
        <main className="relative w-full bg-page-mobile md:bg-page text-ink">
            <HeaderFoxFlat />
            <HeroFoxFlat />

            <HowItWorksFoxFlat />
            <FeatureFoxFlat />
            <PricingFoxFlat />
            <ResourcesStripFoxFlat />

            {loading ? (
                <p className="max-w-container mx-auto px-4 md:px-6 pt-14 text-subtle">Завантаження відгуків...</p>
            ) : (
                <ClientReviewsHome reviews={reviews} />
            )}

            <BlogPreviewFoxFlat posts={blogPosts} />
            <FaqFoxFlat />
            <CtaFoxFlat />

            {/* ── Екосистема Fox — тимчасово прихована до редизайну блоку ──
            <EcosystemFoxFlat />
            */}

            <CitiesFoxFlat />

            {/* «Ще» — швидкі переходи як у мобільному макеті */}
            <nav aria-label="Ще" className="md:hidden px-4 pb-8 flex flex-col gap-2">
                <span className="px-1.5 text-[13px] font-bold text-subtle uppercase tracking-[0.04em]">Ще</span>
                <ul className="bg-surface rounded-2xl overflow-hidden">
                    {[
                        { href: '/blog', label: 'Блог' },
                        { href: '/reviews', label: 'Відгуки', extra: avgRating ? `${avgRating} ★` : null },
                        { href: '/contacts', label: 'Контакти' },
                    ].map((l) => (
                        <li key={l.href} className="border-t border-[#EEEEF2] first:border-t-0">
                            <Link href={l.href} className="flex items-center min-h-12 px-3.5 py-3.5 no-underline text-ink hover:text-ink">
                                <span className="flex-1 text-base font-medium">{l.label}</span>
                                {l.extra && <span className="text-sm text-subtle mr-2">{l.extra}</span>}
                                <span aria-hidden="true" className="text-[#A8A8B4] text-xl">›</span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </nav>
        </main>
    );
}

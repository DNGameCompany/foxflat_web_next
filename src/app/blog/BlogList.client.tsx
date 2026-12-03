"use client";

/* eslint-disable @next/next/no-img-element */
import { useMemo, useState } from "react";
import Link from "next/link";
import Breadcrumbs from "@/src/components/ui/Breadcrumbs";
import { buttonClass } from "@/src/components/ui/Button";
import * as gTag from "@/lib/gtag";
import type { Post, Category } from "./page";

const CATEGORY_LABEL: Record<Category, string> = {
    tips: "Поради",
    news: "Новини",
    guide: "Гайд",
};

const FILTERS = [["all", "Всі"], ["tips", "Поради"], ["news", "Новини"], ["guide", "Гайди"]] as const;

// Пошук з урахуванням відмінків: «київ» знаходить «Києві», «львів» — «Львові».
// Голосні, що чергуються, зводимо до однієї літери, а в слів від 4 літер відкидаємо закінчення.
const normalize = (t: string) => t.toLowerCase().replace(/[іїєиеоё]/g, "е").replace(/[ʼ'’]/g, "");
const searchWords = (q: string) =>
    normalize(q).split(/[^a-zа-яґ0-9]+/i).filter(Boolean).map((w) => (w.length >= 4 ? w.slice(0, -1) : w));

const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString("uk-UA", { day: "2-digit", month: "long", year: "numeric" });

function Cover({ post, className, eager = false }: { post: Post; className: string; eager?: boolean }) {
    return post.cover_image ? (
        <img src={post.cover_image} alt={post.title} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined}
             className={`${className} object-cover transition-transform duration-500 group-hover:scale-[1.03]`} />
    ) : (
        <div aria-hidden="true" className={`${className} bg-peach-tint flex items-center justify-center text-accent-text text-5xl font-bold`}>
            {post.title[0]}
        </div>
    );
}

function Meta({ post, withDate = false }: { post: Post; withDate?: boolean }) {
    return (
        <span className="flex flex-wrap items-center gap-x-1.5 text-[13px] text-subtle">
            <span className="font-medium text-accent-text">{CATEGORY_LABEL[post.category] ?? post.category}</span>
            <span aria-hidden="true">·</span>
            <span>{post.read_time} хв</span>
            {withDate && (<><span aria-hidden="true">·</span><time dateTime={post.created_at}>{fmtDate(post.created_at)}</time></>)}
        </span>
    );
}

export default function BlogList({ posts }: { posts: Post[] }) {
    const [filter, setFilter] = useState<Category | "all">("all");
    const [q, setQ] = useState("");

    const filtered = useMemo(() => {
        const words = searchWords(q);
        return posts.filter((p) => {
            if (filter !== "all" && p.category !== filter) return false;
            if (!words.length) return true;
            const hay = normalize(`${p.title} ${p.excerpt}`);
            return words.every((w) => hay.includes(w));
        });
    }, [posts, filter, q]);

    // Велика картка — лише в загальному списку без пошуку
    const showFeatured = filter === "all" && !q.trim() && filtered.length > 0;
    const featured = showFeatured ? filtered[0] : null;
    const rest = showFeatured ? filtered.slice(1) : filtered;

    return (
        <main className="relative w-full text-ink">
            <div className="max-w-container mx-auto px-4 md:px-6 pt-4 md:pt-7 pb-14 md:pb-[72px] flex flex-col gap-6 md:gap-8">
                <div className="flex flex-col gap-5">
                    <Breadcrumbs items={[{ name: "Головна", href: "/" }, { name: "Блог" }]} />
                    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
                        <div className="flex flex-col gap-2.5 max-w-[640px]">
                            <h1 className="m-0 text-[32px] md:text-[44px] leading-[1.1] font-bold tracking-[-0.02em]">Поради з оренди квартир</h1>
                            <p className="m-0 text-base md:text-lg leading-[1.6] text-muted">
                                Корисні статті про пошук житла в Україні — від практичних порад до детальних гайдів
                            </p>
                        </div>
                        <label className="relative w-full md:w-[340px]">
                            <span className="sr-only">Пошук статей</span>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"
                                 className="absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle pointer-events-none">
                                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                                <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                            </svg>
                            <input
                                type="search"
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                                onBlur={() => q.trim() && gTag.event({ action: "blog_search", category: "blog", label: q.trim().slice(0, 80) })}
                                placeholder="Пошук статей"
                                className="w-full h-12 pl-11 pr-4 rounded-btn border border-line-strong bg-surface text-base text-ink placeholder:text-subtle focus:outline-none focus:border-accent"
                            />
                        </label>
                    </div>
                </div>

                <div role="group" aria-label="Категорії"
                     className="grid grid-cols-4 gap-1 p-1 rounded-btn bg-[#E9E6E3] sm:flex sm:gap-2 sm:p-0 sm:bg-transparent">
                    {FILTERS.map(([key, label]) => {
                        const on = filter === key;
                        return (
                            <button key={key} type="button" aria-pressed={on} onClick={() => setFilter(key)}
                                    className={`min-h-10 sm:min-h-11 px-4 rounded-[10px] sm:rounded-full text-[15px] font-medium transition-colors ${
                                        on
                                            ? "bg-surface text-ink font-bold shadow-sm sm:bg-ink sm:text-white sm:shadow-none"
                                            : "text-muted hover:text-ink sm:bg-surface sm:border sm:border-line-strong sm:text-ink sm:hover:border-subtle"
                                    }`}>
                                {label}
                            </button>
                        );
                    })}
                </div>

                {filtered.length === 0 ? (
                    <p className="m-0 text-center text-muted py-16" role="status">
                        {q.trim() ? "Нічого не знайдено. Спробуйте інший запит." : "Статей поки немає"}
                    </p>
                ) : (
                    <>
                        {featured && (
                            <Link href={`/blog/${featured.slug}`}
                                  className="group grid md:grid-cols-2 bg-surface border border-line rounded-block overflow-hidden no-underline text-ink hover:text-ink hover:border-line-strong">
                                <div className="overflow-hidden">
                                    <Cover post={featured} eager className="w-full h-full aspect-[16/9] md:aspect-auto md:min-h-[320px]" />
                                </div>
                                <div className="p-5 md:p-8 flex flex-col justify-center gap-3">
                                    <Meta post={featured} withDate />
                                    <h2 className="m-0 text-[22px] md:text-[30px] leading-tight font-bold">{featured.title}</h2>
                                    <p className="m-0 text-[15px] md:text-base leading-[1.6] text-muted line-clamp-3">{featured.excerpt}</p>
                                    <span className="text-base font-medium text-accent-text-2 group-hover:text-accent-text">Читати статтю →</span>
                                </div>
                            </Link>
                        )}

                        {rest.length > 0 && (
                            <ul className="m-0 p-0 list-none grid gap-3 md:gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {rest.map((post) => (
                                    <li key={post.id}>
                                        <Link href={`/blog/${post.slug}`}
                                              className="group h-full flex flex-col bg-surface border border-line rounded-card overflow-hidden no-underline text-ink hover:text-ink hover:border-line-strong">
                                            <div className="overflow-hidden">
                                                <Cover post={post} className="w-full aspect-[16/9]" />
                                            </div>
                                            <div className="flex flex-col flex-1 p-4 md:p-5 gap-2">
                                                <Meta post={post} />
                                                <h2 className="m-0 text-[17px] md:text-lg leading-snug font-bold">{post.title}</h2>
                                                <p className="m-0 text-[15px] leading-[1.55] text-muted flex-1 line-clamp-3">{post.excerpt}</p>
                                                <time dateTime={post.created_at} className="text-[13px] text-subtle mt-1">{fmtDate(post.created_at)}</time>
                                            </div>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </>
                )}

                <section className="bg-peach-tint rounded-block px-5 md:px-8 py-5 md:py-7 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-col gap-1">
                        <h2 className="m-0 text-xl md:text-2xl font-bold">Готовий спробувати FoxFlat?</h2>
                        <p className="m-0 text-base text-muted">Запусти бота і отримуй нові квартири першим</p>
                    </div>
                    <a href="https://t.me/FoxFlat_bot?start=website_blog" target="_blank" rel="noopener noreferrer"
                       onClick={() => gTag.event({ action: "click_telegram_bot", category: "blog", label: "blog_cta" })}
                       className={buttonClass("primary", "lg", "w-full sm:w-auto px-7")}>
                        Запустити бота
                    </a>
                </section>
            </div>
        </main>
    );
}

"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import Link from "next/link";
import { buttonClass } from "@/src/components/ui/Button";
import ContractBuilderLink from "@/src/components/ContractBuilderLink";
import type { PostFull, TocItem } from "./page";

const CATEGORY_LABEL = {
    tips: "Поради",
    news: "Новини",
    guide: "Гайд",
} as const;

/** Статті, після яких логічно запропонувати конструктор договору (за назвою та slug). */
const CONTRACT_TOPIC = /догов|dogovir|dohovir|застав|zastav|депозит|deposit|акт |akt-|заселен|zaselen|виселен|власник|vlasnyk|орендодав|розірв|rozirv/i;

export default function BlogPost({ post, html, toc }: { post: PostFull; html: string; toc: TocItem[] }) {
    const [readProgress, setReadProgress] = useState(0);

    useEffect(() => {
        const onScroll = () => {
            const el = document.documentElement;
            const total = el.scrollHeight - el.clientHeight;
            setReadProgress(total > 0 ? Math.min(100, (el.scrollTop / total) * 100) : 0);
        };
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    return (
        <article className="min-w-0">
            {/* Прогрес читання */}
            <div aria-hidden="true" className="fixed top-0 left-0 right-0 h-[3px] z-[60] pointer-events-none">
                <div className="h-full bg-accent transition-[width] duration-100 ease-linear" style={{ width: `${readProgress}%` }} />
            </div>

            <Link href="/blog" className="inline-flex items-center gap-1.5 min-h-11 text-[15px] font-medium text-accent-text-2 hover:text-accent-text no-underline">
                ← Всі статті
            </Link>

            <header className="flex flex-col gap-3.5 mt-2 mb-7 md:mb-8">
                <p className="m-0 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-subtle">
                    <span className="text-[13px] font-medium text-accent-text bg-peach-tint rounded-full px-2.5 py-0.5">
                        {CATEGORY_LABEL[post.category] ?? post.category}
                    </span>
                    <span>{post.read_time} хв читання</span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={post.created_at}>
                        {new Date(post.created_at).toLocaleDateString("uk-UA", { day: "2-digit", month: "long", year: "numeric" })}
                    </time>
                </p>
                <h1 className="m-0 text-[30px] md:text-[44px] leading-[1.15] font-bold tracking-[-0.02em]">{post.title}</h1>
                <p className="m-0 text-lg md:text-[19px] leading-[1.6] text-muted">{post.excerpt}</p>
            </header>

            {post.cover_image && (
                <img src={post.cover_image} alt={post.title} fetchPriority="high"
                     className="w-full h-auto rounded-block mb-7 md:mb-9" />
            )}

            {/* Зміст — на мобільній і планшеті (на десктопі він у сайдбарі) */}
            {toc.length > 1 && (
                <details className="lg:hidden group bg-surface border border-line rounded-card mb-8">
                    <summary className="min-h-14 px-5 flex items-center justify-between gap-3 cursor-pointer list-none text-base font-bold">
                        Зміст статті
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-muted transition-transform group-open:rotate-180">
                            <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </summary>
                    <ol className="m-0 px-5 pb-4 list-none flex flex-col">
                        {toc.map((t) => (
                            <li key={t.id} className="border-t border-[#F3F0EE]">
                                <a href={`#${t.id}`} className="block py-2.5 text-[15px] leading-snug text-ink no-underline hover:text-accent-text-2">{t.text}</a>
                            </li>
                        ))}
                    </ol>
                </details>
            )}

            <div className="blog-content" dangerouslySetInnerHTML={{ __html: html }} />

            {CONTRACT_TOPIC.test(`${post.title} ${post.slug}`) && (
                <aside className="mt-12 bg-surface border border-line rounded-block px-5 md:px-7 py-5 md:py-6 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-col gap-1 min-w-0 sm:max-w-[60%]">
                        <p className="m-0 text-lg font-bold">Договір оренди — онлайн за кілька хвилин</p>
                        <p className="m-0 text-[15px] text-muted">Заповніть поля й завантажте готовий PDF або Word з описом майна та актами.</p>
                    </div>
                    <ContractBuilderLink placement="article_card" className={buttonClass("secondary", "md", "w-full sm:w-auto px-6")}>
                        Заповнити договір →
                    </ContractBuilderLink>
                </aside>
            )}

            <aside className="mt-12 bg-peach-tint rounded-block px-5 md:px-7 py-5 md:py-6 flex flex-wrap items-center justify-between gap-4">
                <p className="m-0 text-lg font-bold">Шукаєш квартиру в оренду? Спробуй FoxFlat</p>
                <a href="https://t.me/FoxFlat_bot?start=website_article" target="_blank" rel="noopener noreferrer"
                   data-ga-placement="article_cta"
                   className={buttonClass("primary", "md", "w-full sm:w-auto px-6")}>
                    Запустити бота →
                </a>
            </aside>
        </article>
    );
}

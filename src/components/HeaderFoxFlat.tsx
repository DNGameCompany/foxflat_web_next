'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { buttonClass } from '@/src/components/ui/Button';
import { BUILDER_PATH } from '@/src/components/ContractBuilderLink';
import * as gTag from '@/lib/gtag';

const BOT_URL = 'https://t.me/FoxFlat_bot?start=website_header';
const brandClass = 'text-ink font-bold tracking-[-0.02em] text-[30px] lg:text-xl lg:tracking-normal select-none';

type NavLink = { href: string; label: string; inTabBar?: boolean; sub?: { href: string; label: string; hint: string }[] };

// Порядок як у макеті. inTabBar — пункт уже є в нижній панелі на телефоні,
// тож у бургері його показуємо лише там, де панелі немає (md…lg).
const NAV_LINKS: NavLink[] = [
    { href: '/tools/calculator',    label: 'Калькулятор оренди', inTabBar: true },
    { href: '/tools/checklist',     label: 'Чек лист огляду',    inTabBar: true },
    {
        href: '/docs/dogovir-orendy', label: 'Договір оренди', inTabBar: true,
        sub: [
            { href: '/docs/dogovir-orendy', label: 'Шаблон договору', hint: 'PDF і Word, заповнити від руки' },
            { href: '/docs/prostyi-dohovir-orendy', label: 'Простий договір', hint: '3 сторінки, PDF і Word' },
            { href: BUILDER_PATH,           label: 'Конструктор договору', hint: 'Заповнити онлайн і завантажити' },
        ],
    },
    { href: '/blog',                label: 'Блог' },
    { href: '/reviews',             label: 'Відгуки' },
    { href: '/contacts',            label: 'Контакти' },
];

function trackBuilder(href: string, placement: string) {
    if (href === BUILDER_PATH) gTag.event({ action: 'builder_entry_click', category: 'contract_builder', label: placement, params: { placement } });
}

export default function HeaderFoxFlat() {
    const pathname = usePathname() || '/';
    const [open, setOpen] = useState(false);
    const menuId = useId();
    const menuRef = useRef<HTMLDivElement>(null);
    const toggleRef = useRef<HTMLButtonElement>(null);

    const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

    // Закрити меню при переході на іншу сторінку
    useEffect(() => { setOpen(false); }, [pathname]);

    // Escape і клік поза меню закривають його
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setOpen(false);
                toggleRef.current?.focus();
            }
        };
        const onClick = (e: MouseEvent) => {
            const t = e.target as Node;
            if (!menuRef.current?.contains(t) && !toggleRef.current?.contains(t)) setOpen(false);
        };
        document.addEventListener('keydown', onKey);
        document.addEventListener('mousedown', onClick);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.removeEventListener('mousedown', onClick);
        };
    }, [open]);

    return (
        <header className="relative z-50 lg:sticky lg:top-0 lg:bg-surface lg:border-b lg:border-line">
            <div className="max-w-container mx-auto px-4 pt-[calc(env(safe-area-inset-top,0px)+20px)] pb-2 lg:px-6 lg:py-3 flex flex-wrap gap-4 items-center justify-between">

                {/* Лише слово — логотипа в шапці свідомо немає */}
                {pathname === '/' ? (
                    <span className={brandClass}>FoxFlat</span>
                ) : (
                    <Link href="/" className={`${brandClass} no-underline hover:text-ink`}>FoxFlat</Link>
                )}

                {/* Десктоп */}
                <nav aria-label="Головне меню" className="hidden lg:flex flex-wrap gap-1 items-center text-[15px] font-medium">
                    {NAV_LINKS.map(({ href, label, sub }) => {
                        const active = isActive(href) || !!sub?.some((s) => isActive(s.href));
                        if (sub) {
                            // Пункт лишається посиланням на сторінку договору; під ним — випадна панель (hover / фокус)
                            return (
                                <div key={href} className="relative group">
                                    <Link
                                        href={href}
                                        aria-current={isActive(href) ? 'page' : undefined}
                                        className={`flex items-center gap-1 px-3 py-2.5 rounded-btn no-underline transition-colors ${
                                            active ? 'bg-peach-tint text-accent-text' : 'text-ink hover:text-accent-text-2'
                                        }`}
                                    >
                                        {label}
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="transition-transform group-hover:rotate-180 group-focus-within:rotate-180"><path d="M6 9l6 6 6-6" /></svg>
                                    </Link>
                                    <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition-opacity absolute left-0 top-full pt-2 z-50">
                                        <ul className="m-0 p-2 list-none w-[290px] bg-surface border border-line rounded-card shadow-card">
                                            {sub.map((s) => (
                                                <li key={s.href}>
                                                    <Link
                                                        href={s.href}
                                                        aria-current={isActive(s.href) ? 'page' : undefined}
                                                        onClick={() => trackBuilder(s.href, 'header')}
                                                        className="flex flex-col gap-0.5 px-3 py-2.5 rounded-btn no-underline text-ink hover:bg-page"
                                                    >
                                                        <span className="text-[15px] font-medium">{s.label}</span>
                                                        <span className="text-[13px] font-normal text-subtle">{s.hint}</span>
                                                    </Link>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            );
                        }
                        return (
                            <Link
                                key={href}
                                href={href}
                                aria-current={active ? 'page' : undefined}
                                className={`px-3 py-2.5 rounded-btn no-underline transition-colors ${
                                    active ? 'bg-peach-tint text-accent-text' : 'text-ink hover:text-accent-text-2'
                                }`}
                            >
                                {label}
                            </Link>
                        );
                    })}
                    <a
                        href={BOT_URL}
                        data-ga-placement="header"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonClass('primary', 'sm', 'ml-2')}
                    >
                        Запустити бота
                    </a>
                </nav>

                {/* Бургер — мобільний і планшет */}
                <button
                    ref={toggleRef}
                    type="button"
                    onClick={() => setOpen((v) => !v)}
                    aria-label={open ? 'Закрити меню' : 'Відкрити меню'}
                    aria-expanded={open}
                    aria-controls={menuId}
                    className="lg:hidden w-11 h-11 rounded-full bg-surface shadow-card flex items-center justify-center text-ink"
                >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        {open ? (
                            <path d="M6 6l12 12M18 6L6 18" />
                        ) : (
                            <path d="M4 7h16M4 12h16M4 17h16" />
                        )}
                    </svg>
                </button>
            </div>

            {/* Випадне меню */}
            <div
                ref={menuRef}
                id={menuId}
                hidden={!open}
                className="lg:hidden absolute left-4 right-4 top-full mt-1 bg-surface border border-line rounded-card shadow-card p-2"
            >
                <nav aria-label="Меню">
                    <ul className="flex flex-col">
                        {NAV_LINKS.flatMap(({ href, label, inTabBar, sub }) => {
                            const active = isActive(href);
                            // простого договору й конструктора немає в нижній панелі — у бургері вони видимі й на телефоні
                            const subItems = (sub ?? []).filter((s) => s.href !== href).map((s) => (
                                <li key={s.href}>
                                    <Link
                                        href={s.href}
                                        aria-current={isActive(s.href) ? 'page' : undefined}
                                        onClick={() => trackBuilder(s.href, 'header_menu')}
                                        className={`flex items-center justify-between min-h-12 px-3.5 rounded-btn no-underline text-base font-medium ${
                                            isActive(s.href) ? 'bg-peach-tint text-accent-text' : 'text-ink hover:bg-page'
                                        }`}
                                    >
                                        {s.label}
                                        <span aria-hidden="true" className="text-[#A8A8B4] text-xl">›</span>
                                    </Link>
                                </li>
                            ));
                            return [(
                                <li key={href} className={inTabBar ? 'hidden md:block' : undefined}>
                                    <Link
                                        href={href}
                                        aria-current={active ? 'page' : undefined}
                                        className={`flex items-center justify-between min-h-12 px-3.5 rounded-btn no-underline text-base font-medium ${
                                            active ? 'bg-peach-tint text-accent-text' : 'text-ink hover:bg-page'
                                        }`}
                                    >
                                        {label}
                                        <span aria-hidden="true" className="text-[#A8A8B4] text-xl">›</span>
                                    </Link>
                                </li>
                            ), ...subItems];
                        })}
                    </ul>
                    <a
                        href={BOT_URL}
                        data-ga-placement="header_menu"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonClass('primary', 'md', 'w-full mt-2')}
                    >
                        Запустити бота
                    </a>
                </nav>
            </div>
        </header>
    );
}

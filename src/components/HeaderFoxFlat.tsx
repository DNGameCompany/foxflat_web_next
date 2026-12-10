'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { buttonClass } from '@/src/components/ui/Button';

const BOT_URL = 'https://t.me/FoxFlat_bot?start=website_header';
const brandClass = 'text-ink font-bold tracking-[-0.02em] text-[30px] lg:text-xl lg:tracking-normal select-none';

type NavLink = { href: string; label: string; inTabBar?: boolean };

// Порядок як у макеті. inTabBar — пункт уже є в нижній панелі на телефоні,
// тож у бургері його показуємо лише там, де панелі немає (md…lg).
const NAV_LINKS: NavLink[] = [
    { href: '/tools/calculator',    label: 'Калькулятор оренди', inTabBar: true },
    { href: '/tools/checklist',     label: 'Чек лист огляду',    inTabBar: true },
    { href: '/docs/dogovir-orendy', label: 'Договір оренди',     inTabBar: true },
    { href: '/blog',                label: 'Блог' },
    { href: '/reviews',             label: 'Відгуки' },
    { href: '/contacts',            label: 'Контакти' },
];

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
                    {NAV_LINKS.map(({ href, label }) => {
                        const active = isActive(href);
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
                        {NAV_LINKS.map(({ href, label, inTabBar }) => {
                            const active = isActive(href);
                            return (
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
                            );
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

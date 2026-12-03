'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

type Tab = { href: string; label: string; icon: ReactNode };

const TABS: Tab[] = [
    {
        href: '/',
        label: 'Головна',
        icon: <path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z" />,
    },
    {
        href: '/tools/calculator',
        label: 'Калькулятор',
        icon: (
            <>
                <rect x="5" y="3" width="14" height="18" rx="2" />
                <path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2" />
            </>
        ),
    },
    {
        href: '/tools/checklist',
        label: 'Чеклист',
        icon: <path d="M4 6l2 2 3-3M4 13l2 2 3-3M12 7h8M12 14h8M12 20h8" />,
    },
    {
        href: '/docs/dogovir-orendy',
        label: 'Договір',
        icon: (
            <>
                <path d="M6 3h9l4 4v14H6z" />
                <path d="M14 3v5h5M9 13h7M9 17h5" />
            </>
        ),
    },
];

/** Плаваюча нижня панель вкладок — лише на мобільних (< md). */
export default function MobileTabBar() {
    const pathname = usePathname() || '/';
    if (pathname.startsWith('/admin')) return null;

    const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

    return (
        <nav
            aria-label="Розділи"
            className="md:hidden fixed left-4 right-4 z-40 h-16 p-1.5 flex gap-1 rounded-[32px]
                       bg-white/[0.32] backdrop-blur-[6px] backdrop-saturate-[1.4]
                       border border-white/75 shadow-tabbar"
            style={{ bottom: 'calc(24px + env(safe-area-inset-bottom, 0px))' }}
        >
            {TABS.map(({ href, label, icon }) => {
                const active = isActive(href);
                return (
                    <Link
                        key={href}
                        href={href}
                        aria-current={active ? 'page' : undefined}
                        className={`flex-1 rounded-[26px] flex flex-col items-center justify-center gap-0.5 no-underline transition-colors ${
                            active ? 'bg-accent-soft text-accent-text' : 'text-muted hover:text-ink'
                        }`}
                    >
                        <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={active ? 2.2 : 1.8}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            {icon}
                        </svg>
                        <span className={`text-[11px] ${active ? 'font-bold' : 'font-medium'}`}>{label}</span>
                    </Link>
                );
            })}
        </nav>
    );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { event } from "@/lib/gtag";
import { buttonClass } from "@/src/components/ui/Button";
import { CITIES } from "@/src/components/main/cities";
import { BUILDER_PATH } from "@/src/components/ContractBuilderLink";
import { SOCIAL_LINKS } from "@/src/lib/social";


const TOOLS = [
    { href: "/tools/calculator",    label: "Калькулятор оренди" },
    { href: "/tools/checklist",     label: "Чеклист огляду квартири" },
    { href: "/docs/dogovir-orendy", label: "Договір оренди — шаблон" },
    { href: "/docs/prostyi-dohovir-orendy", label: "Простий договір оренди" },
    { href: BUILDER_PATH,           label: "Конструктор договору онлайн" },
];

const PROJECTS = [
    { href: "https://t.me/FoxFlat_bot",   label: "FoxFlat — оренда квартир",   action: "ecosystem_foxflat_click", gaLabel: "Footer — FoxFlat link" },
    { href: "https://t.me/FoxHunts_bot",  label: "FoxHunt — фріланс-проєкти",  action: "ecosystem_foxhunt_click", gaLabel: "Footer — FoxHunt link" },
];

const LEGAL = [
    { href: "/legal/terms-of-service",      label: "Договір публічної оферти" },
    { href: "/legal/privacy-policy",        label: "Політика конфіденційності" },
    { href: "/legal/acceptable-use-policy", label: "Політика прийнятного використання" },
];

const PAGES = [
    { href: "/reviews",  label: "Відгуки" },
    { href: "/contacts", label: "Контакти" },
    { href: "/blog",     label: "Блог" },
];

const BOT_URL = "https://t.me/FoxFlat_bot?start=website_footer";
const SUPPORT_URL = "https://t.me/FoxFlatSupport";
const DESCRIPTION = "Це бот-сповіщувач, а не каталог: він надсилає лише нові оголошення, без архіву й перегляду бази.";

/** Клік у конструктор договору — та сама подія, що й з інших місць (builder_entry_click). */
function trackBuilderEntry(href: string, placement: string) {
    if (href === BUILDER_PATH) event({ action: "builder_entry_click", category: "contract_builder", label: placement, params: { placement } });
}

const colTitle = "text-[13px] font-bold tracking-[.06em] uppercase text-peach";
const colLink = "text-footer-text hover:text-white no-underline text-[15px] leading-[1.4] transition-colors";

function Chevron() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFB49A" strokeWidth="2" strokeLinecap="round" aria-hidden="true"
             className="transition-transform group-open:rotate-180">
            <path d="M6 9l6 6 6-6" />
        </svg>
    );
}

const SOCIAL_ICONS: Record<(typeof SOCIAL_LINKS)[number]["network"], ReactNode> = {
    instagram: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="5" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
        </svg>
    ),
    tiktok: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M16.6 2h-3.3v13.4a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9.2a6.2 6.2 0 1 0 5.3 6.2V8.6a7.6 7.6 0 0 0 4.4 1.4V6.7a4.4 4.4 0 0 1-4.4-4.4z" />
        </svg>
    ),
};

/** Іконки соцмереж; клік — подія social_click з мережею і місцем. */
function Socials({ placement }: { placement: string }) {
    return (
        <ul aria-label="FoxFlat у соцмережах" className="m-0 p-0 list-none flex gap-2.5">
            {SOCIAL_LINKS.map((s) => (
                <li key={s.network}>
                    <a
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`FoxFlat в ${s.label}`}
                        title={s.label}
                        onClick={() => event({ action: "social_click", category: "engagement", label: s.network, params: { network: s.network, placement } })}
                        className="w-11 h-11 rounded-full bg-footer-chip text-white hover:bg-accent hover:text-ink flex items-center justify-center transition-colors"
                    >
                        {SOCIAL_ICONS[s.network]}
                    </a>
                </li>
            ))}
        </ul>
    );
}

function Brand({ size }: { size: "sm" | "lg" }) {
    const lg = size === "lg";
    return (
        <span className="flex gap-2.5 items-center">
            <Image
                src="/images/foxflat-logo.png"
                alt=""
                width={lg ? 36 : 32}
                height={lg ? 43 : 39}
                className="object-contain [filter:drop-shadow(0_0_1px_rgba(255,255,255,0.6))]"
            />
            <span className={`${lg ? "text-[22px]" : "text-xl"} font-bold`}>FoxFlat</span>
        </span>
    );
}

export default function FooterFoxFlat() {
    const track = (action: string, label: string) => event({ action, category: "engagement", label });
    const year = new Date().getFullYear();

    return (
        <footer className="relative z-10 mt-auto bg-ink text-white rounded-t-[28px] md:rounded-t-block-lg">

            {/* ── Десктоп / планшет ── */}
            <div className="hidden md:block">
                <div className="max-w-container mx-auto px-6 pt-14 grid gap-12 md:grid-cols-2 xl:grid-cols-[280px_1fr_200px_210px]">
                    <div className="flex flex-col gap-4">
                        <Brand size="lg" />
                        <p className="text-[15px] leading-[1.55] text-footer-text">{DESCRIPTION}</p>
                        <a
                            href={BOT_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-ga-placement="footer"
                            className={buttonClass("primary", "md", "self-start h-12")}
                        >
                            Запустити бота
                        </a>
                        <p className="text-sm text-footer-muted">
                            Не знайшов відповідь?{" "}
                            <a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" className="text-peach underline hover:text-white">
                                Напиши в підтримку
                            </a>
                        </p>
                        <Socials placement="footer" />
                    </div>

                    <nav aria-label="Оренда по містах" className="flex flex-col gap-3">
                        <span className={colTitle}>Оренда по містах</span>
                        <div className="grid grid-cols-[repeat(3,auto)] justify-start gap-x-[22px] gap-y-2.5 whitespace-nowrap">
                            {CITIES.map((c) => (
                                <Link key={c.slug} href={`/misto/${c.slug}`} className={colLink}>{c.name}</Link>
                            ))}
                        </div>
                    </nav>

                    <nav aria-label="Інструменти" className="flex flex-col gap-3">
                        <span className={colTitle}>Інструменти</span>
                        {TOOLS.map((t) => (
                            <Link key={t.href} href={t.href} className={colLink} onClick={() => trackBuilderEntry(t.href, "footer")}>{t.label}</Link>
                        ))}
                    </nav>

                    <nav aria-label="Наші проєкти" className="flex flex-col gap-3">
                        <span className={colTitle}>Наші проєкти</span>
                        {PROJECTS.map((p) => (
                            <a key={p.href} href={p.href} target="_blank" rel="noopener noreferrer"
                               onClick={() => track(p.action, p.gaLabel)} className={colLink}>
                                {p.label}
                            </a>
                        ))}
                    </nav>
                </div>

                <div className="max-w-container mx-auto mt-12 px-6 pt-[22px] pb-7 border-t border-footer-line flex flex-wrap gap-x-6 gap-y-3 justify-between text-sm text-footer-muted">
                    <span>© {year} FoxFlat. Всі права захищено.</span>
                    <div className="flex flex-wrap gap-x-[22px] gap-y-2.5">
                        {[...LEGAL, ...PAGES].map((l) => (
                            <Link key={l.href} href={l.href} className="text-footer-muted hover:text-white no-underline">{l.label}</Link>
                        ))}
                    </div>
                </div>
            </div>

            {/* ── Мобільна: розділи згорнуті в <details> ── */}
            {/* pb враховує плаваючу панель вкладок */}
            <div className="md:hidden px-4 pt-7 pb-[calc(120px+env(safe-area-inset-bottom,0px))] flex flex-col gap-[18px]">
                <div className="flex flex-col gap-2.5">
                    <Brand size="sm" />
                    <p className="text-sm leading-normal text-footer-text">{DESCRIPTION}</p>
                    <Socials placement="footer_mobile" />
                </div>

                <div className="bg-footer-panel rounded-[18px] overflow-hidden">
                    <details className="group">
                        <summary className="flex items-center justify-between min-h-12 px-4 text-base font-medium cursor-pointer list-none">
                            Оренда по містах<Chevron />
                        </summary>
                        <div className="px-4 pb-3.5 flex flex-wrap gap-2">
                            {CITIES.map((c) => (
                                <Link key={c.slug} href={`/misto/${c.slug}`}
                                      className="text-sm text-white hover:text-white no-underline px-3 py-2 rounded-full bg-footer-chip">
                                    {c.name}
                                </Link>
                            ))}
                        </div>
                    </details>
                    <details className="group border-t border-footer-line">
                        <summary className="flex items-center justify-between min-h-12 px-4 text-base font-medium cursor-pointer list-none">
                            Інструменти<Chevron />
                        </summary>
                        <div className="px-4 pb-3.5">
                            {TOOLS.map((t) => (
                                <Link key={t.href} href={t.href} className={`${colLink} min-h-10 flex items-center`} onClick={() => trackBuilderEntry(t.href, "footer_mobile")}>{t.label}</Link>
                            ))}
                        </div>
                    </details>
                    <details className="group border-t border-footer-line">
                        <summary className="flex items-center justify-between min-h-12 px-4 text-base font-medium cursor-pointer list-none">
                            Наші проєкти<Chevron />
                        </summary>
                        <div className="px-4 pb-3.5">
                            {PROJECTS.map((p) => (
                                <a key={p.href} href={p.href} target="_blank" rel="noopener noreferrer"
                                   onClick={() => track(p.action, p.gaLabel)}
                                   className={`${colLink} min-h-10 flex items-center`}>
                                    {p.label}
                                </a>
                            ))}
                        </div>
                    </details>
                </div>

                <div className="flex flex-wrap gap-x-4 text-[15px]">
                    {PAGES.map((l) => (
                        <Link key={l.href} href={l.href} className="text-white hover:text-white no-underline min-h-11 flex items-center">{l.label}</Link>
                    ))}
                    <a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer"
                       className="text-peach hover:text-white no-underline min-h-11 flex items-center">
                        Напиши в підтримку
                    </a>
                </div>

                <p className="text-[13px] leading-[1.7] text-footer-muted">
                    {LEGAL.map((l, i) => (
                        <span key={l.href}>
                            {i > 0 && " · "}
                            <Link href={l.href} className="text-footer-muted hover:text-white no-underline">{l.label}</Link>
                        </span>
                    ))}
                    <br />© {year} FoxFlat. Всі права захищено.
                </p>
            </div>
        </footer>
    );
}

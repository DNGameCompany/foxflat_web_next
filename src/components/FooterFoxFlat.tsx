"use client";

import Image from "next/image";
import Link from "next/link";
import { event } from "@/lib/gtag";
import { buttonClass } from "@/src/components/ui/Button";

const CITIES = [
    { slug: "kyiv",            name: "Київ" },
    { slug: "lviv",            name: "Львів" },
    { slug: "odesa",           name: "Одеса" },
    { slug: "kharkiv",         name: "Харків" },
    { slug: "dnipro",          name: "Дніпро" },
    { slug: "zaporizhzhia",    name: "Запоріжжя" },
    { slug: "vinnytsia",       name: "Вінниця" },
    { slug: "mykolaiv",        name: "Миколаїв" },
    { slug: "kherson",         name: "Херсон" },
    { slug: "chernihiv",       name: "Чернігів" },
    { slug: "poltava",         name: "Полтава" },
    { slug: "cherkasy",        name: "Черкаси" },
    { slug: "sumy",            name: "Суми" },
    { slug: "zhytomyr",        name: "Житомир" },
    { slug: "rivne",           name: "Рівне" },
    { slug: "lutsk",           name: "Луцьк" },
    { slug: "ternopil",        name: "Тернопіль" },
    { slug: "khmelnytskyi",    name: "Хмельницький" },
    { slug: "kropyvnytskyi",   name: "Кропивницький" },
    { slug: "uzhhorod",        name: "Ужгород" },
    { slug: "ivano-frankivsk", name: "Івано-Франківськ" },
    { slug: "chernivtsi",      name: "Чернівці" },
];

const TOOLS = [
    { href: "/tools/calculator",    label: "Калькулятор оренди" },
    { href: "/tools/checklist",     label: "Чеклист огляду квартири" },
    { href: "/docs/dogovir-orendy", label: "Договір оренди — шаблон" },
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
                <div className="max-w-container mx-auto px-6 pt-14 grid gap-12 md:grid-cols-2 lg:grid-cols-[280px_1fr_200px_210px]">
                    <div className="flex flex-col gap-4">
                        <Brand size="lg" />
                        <p className="text-[15px] leading-[1.55] text-footer-text">{DESCRIPTION}</p>
                        <a
                            href={BOT_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => track("bot_click", "Footer — Запустити бота")}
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
                            <Link key={t.href} href={t.href} className={colLink}>{t.label}</Link>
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
                                <Link key={t.href} href={t.href} className={`${colLink} min-h-10 flex items-center`}>{t.label}</Link>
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
                        Підтримка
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

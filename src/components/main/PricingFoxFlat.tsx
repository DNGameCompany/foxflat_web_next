"use client";

import { useState } from "react";
import { event } from "@/lib/gtag";
import { buttonClass } from "@/src/components/ui/Button";

const freeFeatures = [
    "Моніторинг нових квартир у вибраному місті",
    "Фільтр за ціною та площею — стандартні діапазони",
    "Кількість кімнат — лише одне значення",
    "Район і поверх недоступні без підписки",
    "Нові оголошення приходять підбіркою, не частіше ніж раз на 30 хвилин",
    "До 3 переходів на оголошення щодня",
];

const premiumFeatures = [
    "Повний набір фільтрів (район, поверх, площа)",
    "Власні діапазони ціни та площі",
    "Кілька значень у фільтрах одночасно",
    "Нові оголошення приходять кожні 15 хвилин",
    "Необмежена кількість переходів",
    "Збереження обраних квартир",
    "Перегляд поточних фільтрів",
    "Повний доступ до налаштувань",
    "Підтримка + можливість залишити відгук",
];

const PERIODS = {
    w: { label: "7 днів", price: 99,  note: "за 7 днів", action: "tier-weekly",  gaLabel: "Тижнева підписка" },
    m: { label: "Місяць", price: 199, note: "за місяць", action: "tier-premium", gaLabel: "Місячна підписка" },
} as const;
type Period = keyof typeof PERIODS;

export default function PricingFoxFlat() {
    const [period, setPeriod] = useState<Period>("m");
    const p = PERIODS[period];
    const track = (action: string, label: string) => event({ action, category: "engagement", label });

    return (
        <section id="price" className="max-w-container mx-auto px-4 md:px-6 pt-14 md:pt-[72px] flex flex-col gap-7 scroll-mt-20">
            <div className="flex flex-col gap-2">
                <h2 className="m-0 text-[26px] md:text-[34px] font-bold tracking-[-0.01em]">Тарифи FoxFlat</h2>
                <p className="m-0 text-base md:text-[17px] text-muted">Обери план і отримуй нові оголошення першим</p>
            </div>

            <div className="flex flex-wrap gap-5 items-stretch">
                {/* Free */}
                <div className="flex-[1_1_360px] min-w-0 bg-surface border border-line rounded-3xl p-6 md:p-[30px] flex flex-col gap-[18px]">
                    <div className="flex flex-col gap-1">
                        <h3 className="m-0 text-[17px] font-bold">Безкоштовно</h3>
                        <span className="text-[15px] text-muted">Спробуй сервіс і подивись, як працюють сповіщення.</span>
                        <span className="text-[44px] font-bold mt-2 leading-tight">0 грн</span>
                    </div>
                    <ul className="flex flex-col gap-2.5">
                        {freeFeatures.map((f) => (
                            <li key={f} className="flex gap-2.5 text-base leading-normal text-[#3D3D4D]">
                                <span aria-hidden="true" className="text-[#8C8C9C]">•</span>{f}
                            </li>
                        ))}
                    </ul>
                    <a
                        href="https://t.me/FoxFlat_bot?start=website"
                        data-ga-placement="pricing_free"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => track("tier-free", "Безкоштовно")}
                        className={buttonClass("secondary", "md", "mt-auto w-full")}
                    >
                        Відкрити у Telegram
                    </a>
                </div>

                {/* Premium */}
                <div className="flex-[1_1_360px] min-w-0 bg-surface border-2 border-accent rounded-3xl p-6 md:p-[30px] flex flex-col gap-[18px] shadow-[0_12px_32px_rgba(255,104,51,0.12)]">
                    <div className="flex justify-between items-center gap-3">
                        <h3 className="m-0 text-[17px] font-bold">Преміум</h3>
                        <span className="text-[13px] font-bold text-accent-text bg-peach-tint rounded-full px-2.5 py-[5px]">Рекомендуємо</span>
                    </div>

                    <div role="radiogroup" aria-label="Період" className="flex bg-[#F3F0EE] rounded-btn p-1 gap-1">
                        {(Object.keys(PERIODS) as Period[]).map((key) => {
                            const on = period === key;
                            return (
                                <button
                                    key={key}
                                    type="button"
                                    role="radio"
                                    aria-checked={on}
                                    onClick={() => setPeriod(key)}
                                    className={`flex-1 h-11 rounded-[9px] text-[15px] font-medium transition-colors ${
                                        on ? "bg-surface text-ink shadow-[0_2px_6px_rgba(0,0,0,0.1)]" : "bg-transparent text-muted hover:text-ink"
                                    }`}
                                >
                                    {PERIODS[key].label}
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex gap-2.5 items-baseline" aria-live="polite">
                        <span className="text-[44px] font-bold leading-tight">{p.price} грн</span>
                        <span className="text-base text-muted">{p.note}</span>
                    </div>
                    <span className="text-[15px] text-muted">Усі можливості нижче доступні в обох тарифах.</span>
                    <ul className="flex flex-col gap-2.5">
                        {premiumFeatures.map((f) => (
                            <li key={f} className="flex gap-2.5 text-base leading-normal">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#B8461C" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 mt-0.5">
                                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                                </svg>
                                {f}
                            </li>
                        ))}
                    </ul>
                    <a
                        href="https://t.me/FoxFlat_bot?start=website_premium"
                        data-ga-placement="pricing_premium"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => track(p.action, p.gaLabel)}
                        className={buttonClass("primary", "md", "mt-auto w-full")}
                    >
                        Обрати
                    </a>
                </div>
            </div>
        </section>
    );
}

"use client";

import Link from "next/link";
import { event } from "@/lib/gtag";
import { buttonClass } from "@/src/components/ui/Button";
import HeroScene from "./hero/HeroScene";
import HeroPhoneMini from "./hero/HeroPhoneMini";
import StatsCounterFoxFlat from "./StatsCounterFoxFlat";

/**
 * Hero головної.
 * ≥ xl (1280): текст зліва поверх анімованої сцени (мапа → платформи → лис → чат).
 * < xl: текст + CTA, під ними статичний міні-телефон з чатом бота; md–xl — у дві колонки.
 * Текст (H1, H2, абзац) у DOM один раз — для SEO.
 */
export default function HeroFoxFlat() {
    const handleBotClick = () => {
        event({ action: "telegram_bot_click", category: "engagement", label: "Hero section bot link" });
    };

    return (
        <section className="relative overflow-hidden">
            <div className="relative mx-auto max-w-[1440px] xl:h-[840px]">
                <div className="hidden xl:block">
                    <HeroScene />
                </div>

                <div
                    className="relative z-[1] px-4 pt-2 pb-4 md:px-6 md:pt-8 md:pb-12
                               grid gap-5 md:grid-cols-2 md:gap-x-10
                               xl:absolute xl:top-14 xl:w-[520px] xl:p-0 xl:flex xl:flex-col xl:gap-[22px]
                               xl:left-[clamp(24px,calc((100vw-1200px)/2),120px)]"
                >
                    {/* H2 збережено з поточної версії — візуально бейдж */}
                    <h2 className="md:col-start-1 justify-self-start self-start text-sm font-medium text-accent-text bg-peach-tint rounded-[14px] md:rounded-full px-3 py-1.5 leading-snug">
                        Працює у 22 містах України: Київ, Львів, Одеса, Харків та інших
                    </h2>

                    <h1 className="md:col-start-1 m-0 text-[28px] leading-[1.18] md:text-4xl xl:text-[44px] xl:leading-[1.14] font-bold tracking-[-0.02em]">
                        FoxFlat — Telegram-бот, який сповіщує про нові оголошення оренди квартир
                    </h1>

                    <p className="md:col-start-1 m-0 text-base md:text-lg xl:text-[19px] leading-[1.6] text-muted">
                        Налаштуй фільтри один раз — і FoxFlat надсилатиме тобі в Telegram нові оголошення з популярних платформ. Не потрібно самому оновлювати сайти.
                    </p>

                    <div className="md:col-start-1 flex flex-wrap gap-3 items-center">
                        <a
                            href="https://t.me/FoxFlat_bot?start=website"
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={handleBotClick}
                            className={buttonClass("primary", "lg", "w-full sm:w-auto")}
                        >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                <path d="M3 11.5L21 4l-3 16-5.5-4.5L9 19l-.5-5L18 7 7.5 13z" />
                            </svg>
                            Налаштувати сповіщення
                        </a>
                        <Link href="/tools/calculator" className="min-h-11 px-1.5 flex items-center text-accent-text-2 hover:text-accent-text font-medium underline underline-offset-2">
                            Калькулятор витрат на оренду →
                        </Link>
                    </div>

                    <p className="md:col-start-1 m-0 text-[15px] text-subtle">
                        Це бот-сповіщувач, а не каталог: він надсилає лише нові оголошення, без архіву й перегляду бази.
                    </p>

                    <div className="md:col-start-2 md:row-start-1 md:row-span-5 md:self-center xl:hidden">
                        <HeroPhoneMini />
                    </div>

                    <StatsCounterFoxFlat className="md:col-span-2 xl:mt-0" />
                </div>
            </div>
        </section>
    );
}

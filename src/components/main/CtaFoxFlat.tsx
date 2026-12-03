"use client";

import Image from "next/image";
import { event } from "@/lib/gtag";
import { buttonClass } from "@/src/components/ui/Button";

export default function CtaFoxFlat() {
    const handleBotClick = () => {
        event({ action: "telegram_bot_click", category: "engagement", label: "CTA section bot link" });
    };

    return (
        <section className="max-w-container mx-auto px-4 md:px-6 pt-14 md:pt-[72px]">
            <div className="relative overflow-hidden bg-ink rounded-[28px] md:rounded-block-lg px-6 py-10 md:p-14 min-h-[340px] flex items-center">
                {/* Крапкова мапа України (#3A3A4E на #22222E), без градієнтів */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src="/images/cta-ua-dots.svg"
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover object-right-bottom pointer-events-none"
                />
                {/* Великий лис, обрізаний нижнім краєм */}
                <Image
                    src="/images/foxflat-logo.png"
                    alt=""
                    aria-hidden="true"
                    width={330}
                    height={398}
                    className="hidden md:block absolute right-6 lg:right-[70px] -bottom-[90px] w-[260px] lg:w-[330px] h-auto object-contain pointer-events-none"
                />
                <div className="relative flex flex-col gap-3.5 max-w-[600px]">
                    <h2 className="m-0 text-[28px] md:text-4xl font-bold text-white leading-tight">Почни моніторинг квартир зараз</h2>
                    <p className="m-0 text-base md:text-[17px] leading-[1.6] text-footer-text">
                        FoxFlat надсилає актуальні оголошення про квартири в Києві, Львові, Одесі, Харкові та ще 18 містах України.
                        Запусти Telegram-бота та отримуй найсвіжіші пропозиції щодня, швидко знаходь квартири та будь першим, хто дізнається про нові оголошення.
                    </p>
                    <a
                        href="https://t.me/FoxFlat_bot?start=website"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={handleBotClick}
                        className={buttonClass("primary", "lg", "self-start mt-1.5")}
                    >
                        Запустити бота
                    </a>
                </div>
            </div>
        </section>
    );
}

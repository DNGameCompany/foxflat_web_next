'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { buttonClass } from '@/src/components/ui/Button';

const steps = [
    {
        num: '01',
        title: 'Обери місто',
        highlight: 'Старт за кілька секунд',
        desc: 'Відкрий бота в Telegram і обери місто. Реєстрація на сайтах не потрібна, моніторинг стартує одразу.',
        detail: 'Працює в Telegram на iOS, Android та десктопі',
    },
    {
        num: '02',
        title: 'Налаштуй фільтри',
        highlight: 'Налаштуй один раз',
        desc: 'Вкажи ціну та кількість кімнат — бот запамʼятає і надсилатиме лише відповідні оголошення. У Premium також доступні район, площа та поверх.',
        detail: 'Фільтри можна змінювати будь-коли — скільки завгодно разів',
    },
    {
        num: '03',
        title: 'Отримуй сповіщення',
        highlight: 'Лише нові',
        desc: 'Бот моніторить платформи кожні 15 хвилин і надсилає нові оголошення, що підходять під твої фільтри. У Premium вони приходять кожні 15 хвилин, у Free — підбіркою не частіше ніж раз на 30 хвилин. Якщо нових немає, сповіщень не буде.',
        detail: 'Без архіву й перегляду бази — тільки нові оголошення',
    },
    {
        num: '04',
        title: 'Звʼяжись з автором',
        highlight: 'Напряму',
        desc: 'Перейди за посиланням до оголошення на сайті-джерелі й звʼяжись з автором оголошення напряму.',
        detail: 'FoxFlat не є посередником і не бере участі в угоді',
    },
];

const AUTO_MS = 6000;
// Крок кнопок: min-h 76px + gap 8px
const STEP_PITCH = 84;

function Paw({ on, left, top, rotate }: { on: boolean; left: number; top: number; rotate: number }) {
    return (
        <span
            aria-hidden="true"
            className="absolute z-[2] pointer-events-none w-3.5 h-3.5"
            style={{ left, top, transform: `rotate(${rotate}deg) rotate(180deg)` }}
        >
            <svg
                width="14" height="14" viewBox="0 0 24 24"
                style={{ fill: on ? '#FF6833' : '#E9D8CF', opacity: on ? 1 : 0.8, transition: 'fill .4s, opacity .4s' }}
            >
                <ellipse cx="12" cy="16" rx="5.2" ry="4.4" />
                <ellipse cx="5.5" cy="10" rx="2.2" ry="2.8" />
                <ellipse cx="10" cy="6.5" rx="2.2" ry="2.8" />
                <ellipse cx="14.5" cy="6.5" rx="2.2" ry="2.8" />
                <ellipse cx="18.8" cy="10" rx="2.2" ry="2.8" />
            </svg>
        </span>
    );
}

export default function HowItWorksFoxFlat() {
    const [step, setStep] = useState(0);
    const paused = useRef(false);
    const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const uid = useId();

    // Автоперемикання кожні 6 с, доки користувач не обрав крок сам
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const iv = window.setInterval(() => {
            if (!paused.current && !document.hidden) setStep((s) => (s + 1) % steps.length);
        }, AUTO_MS);
        return () => clearInterval(iv);
    }, []);

    const pick = (i: number, focus = false) => {
        paused.current = true;
        setStep(i);
        if (focus) tabRefs.current[i]?.focus();
    };

    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        const keys: Record<string, number> = {
            ArrowDown: step + 1, ArrowRight: step + 1, ArrowUp: step - 1, ArrowLeft: step - 1,
            Home: 0, End: steps.length - 1,
        };
        if (!(e.key in keys)) return;
        e.preventDefault();
        pick((keys[e.key] + steps.length) % steps.length, true);
    };

    const cur = steps[step];

    return (
        <section id="how" className="max-w-container mx-auto px-4 md:px-6 pt-10 md:pt-14 flex flex-col gap-7 scroll-mt-20">
            <div className="flex flex-col gap-2 max-w-[640px]">
                <h2 className="m-0 text-[26px] md:text-[34px] font-bold tracking-[-0.01em] leading-tight">Як працює FoxFlat: 4 прості кроки</h2>
                <p className="m-0 text-base md:text-[17px] leading-[1.6] text-muted">Без реєстрації на сайтах — тільки нові оголошення прямо в Telegram</p>
            </div>

            <div className="flex flex-wrap gap-6 items-stretch">
                <div
                    role="tablist"
                    aria-label="Кроки"
                    aria-orientation="vertical"
                    onKeyDown={onKeyDown}
                    className="relative flex-[1_1_380px] min-w-0 flex flex-col gap-2"
                >
                    {/* Доріжка слідів лап між номерами — зафарбовується до активного кроку */}
                    {[0, 1, 2].flatMap((i) =>
                        [0, 1].map((j) => (
                            <Paw
                                key={`${i}-${j}`}
                                on={i < step}
                                left={j ? 39 : 27}
                                top={66 + i * STEP_PITCH + j * 14}
                                rotate={j ? 12 : -12}
                            />
                        )),
                    )}

                    {steps.map((s, i) => {
                        const on = step === i;
                        return (
                            <button
                                key={s.num}
                                ref={(el) => { tabRefs.current[i] = el; }}
                                id={`${uid}-tab-${i}`}
                                type="button"
                                role="tab"
                                aria-selected={on}
                                aria-controls={`${uid}-panel`}
                                tabIndex={on ? 0 : -1}
                                onClick={() => pick(i)}
                                className={`relative overflow-hidden w-full min-h-[76px] px-[18px] py-3.5 rounded-[18px] flex gap-3.5 items-center text-left transition-colors border ${
                                    on ? 'bg-surface border-[#FFD3C0] shadow-[0_8px_24px_rgba(34,34,46,0.06)]' : 'bg-transparent border-transparent hover:bg-surface/60'
                                }`}
                            >
                                <span className={`w-11 h-11 shrink-0 rounded-btn text-[15px] font-bold flex items-center justify-center transition-colors ${
                                    on ? 'bg-accent text-ink' : 'bg-[#F3F0EE] text-muted'
                                }`}>
                                    {s.num}
                                </span>
                                <span className="flex-1 flex flex-col gap-0.5">
                                    <span className="text-[17px] font-bold text-ink">{s.title}</span>
                                    <span className="text-sm text-muted">{s.highlight}</span>
                                </span>
                                <span
                                    aria-hidden="true"
                                    className="absolute left-0 bottom-0 h-[3px] bg-accent transition-[width] duration-300"
                                    style={{ width: on ? '100%' : 0 }}
                                />
                            </button>
                        );
                    })}
                </div>

                <div
                    id={`${uid}-panel`}
                    role="tabpanel"
                    aria-labelledby={`${uid}-tab-${step}`}
                    className="flex-[1.2_1_440px] min-w-0 bg-surface border border-line rounded-3xl shadow-card p-6 md:p-8 flex flex-col gap-3.5 relative overflow-hidden"
                >
                    <span aria-hidden="true" className="absolute right-5 top-1 text-[120px] font-bold text-peach-tint leading-none select-none">{cur.num}</span>
                    <span className="relative text-[13px] font-bold tracking-[0.06em] text-accent-text">КРОК {cur.num}</span>
                    <h3 className="relative m-0 text-[22px] md:text-[26px] font-bold">{cur.title}</h3>
                    <p className="relative m-0 text-base md:text-[17px] leading-[1.65] text-[#3D3D4D]">{cur.desc}</p>
                    <div className="mt-auto pt-4 border-t border-[#F3F0EE] flex gap-2.5 items-center text-[15px] text-muted">
                        <span aria-hidden="true" className="w-2 h-2 shrink-0 rounded-full bg-accent" />
                        {cur.detail}
                    </div>
                    <div className="flex justify-between items-center">
                        <div aria-hidden="true" className="flex gap-1.5">
                            {steps.map((s, i) => (
                                <span
                                    key={s.num}
                                    className="h-1.5 rounded-[3px] transition-all duration-300"
                                    style={{ width: step === i ? 28 : 10, background: step === i ? '#FF6833' : '#E6E2DF' }}
                                />
                            ))}
                        </div>
                        <button
                            type="button"
                            onClick={() => pick((step + 1) % steps.length)}
                            className={buttonClass('secondary', 'sm', 'font-medium')}
                        >
                            Далі →
                        </button>
                    </div>
                </div>
            </div>

            <div className="flex flex-wrap gap-5 items-center">
                <a
                    href="https://t.me/FoxFlat_bot?start=website"
                    data-ga-placement="home_steps"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClass('primary', 'md', 'w-full sm:w-auto')}
                >
                    Налаштувати сповіщення →
                </a>
                <Link href="/tools/calculator" className="text-base font-medium text-ink hover:text-accent-text-2 underline underline-offset-2">
                    Калькулятор витрат на оренду →
                </Link>
            </div>
        </section>
    );
}

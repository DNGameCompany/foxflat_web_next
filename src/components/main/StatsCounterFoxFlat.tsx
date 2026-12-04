'use client';

import { useEffect, useState } from 'react';

const STATS = [
    // mobileOrder / tint — порядок і підсвітка плиток 2×2 у мобільному макеті
    { value: 2400, suffix: '+',   label: 'активних користувачів',       mobileOrder: 'order-4', tint: true },
    { value: 22,   suffix: '',    label: 'міст України',                mobileOrder: 'order-3', tint: false },
    { value: 180,  suffix: '+',   label: 'нових оголошень щодня',       mobileOrder: 'order-1', tint: true },
    { value: 15,   suffix: ' хв', label: 'інтервал моніторингу платформ', mobileOrder: 'order-2', tint: false },
];

const DURATION = 1000; // мс, ease-out cubic

/**
 * Прогрес лічильника 0→1. Перший рендер (SSR) — 1: Google і боти без JS
 * бачать фінальні числа в HTML; після гідратації рахуємо від 0.
 */
function useCountProgress() {
    const [t, setT] = useState(1);

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        let raf = 0;
        let start: number | null = null;
        const step = (now: number) => {
            if (start === null) start = now;
            const p = Math.min((now - start) / DURATION, 1);
            setT(p);
            if (p < 1) raf = requestAnimationFrame(step);
        };
        setT(0);
        raf = requestAnimationFrame(step);
        return () => cancelAnimationFrame(raf);
    }, []);

    return 1 - Math.pow(1 - t, 3);
}

const fmt = (n: number) => Math.round(n).toLocaleString('uk-UA');

/** Цифри: на мобільній — плитки 2×2, з md — рядок з 4 карток. */
export default function StatsCounterFoxFlat({ className = '' }: { className?: string }) {
    const ease = useCountProgress();

    return (
        <ul className={`grid grid-cols-2 md:grid-cols-4 gap-2.5 ${className}`}>
            {STATS.map((s) => (
                <li
                    key={s.label}
                    className={`${s.mobileOrder} md:order-none rounded-[18px] md:rounded-2xl p-3.5 flex flex-col gap-0.5
                                md:bg-surface md:border md:border-line ${s.tint ? 'bg-peach-tint' : 'bg-surface'}`}
                >
                    <span className="text-2xl md:text-[26px] font-bold tabular-nums">{fmt(s.value * ease)}{s.suffix}</span>
                    <span className={`text-[13px] font-medium md:font-normal leading-[1.35] md:text-muted ${s.tint ? 'text-ink' : 'text-[#4A4A5C]'}`}>
                        {s.label}
                    </span>
                </li>
            ))}
        </ul>
    );
}

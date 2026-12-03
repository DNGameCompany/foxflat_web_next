'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { MOBILE_DEMO_LISTINGS as MD, prefersReducedMotion, shortTitle } from './demoListings';

type Phase = 'scan' | 'found' | 'fly' | 'got';

const STEPS = ['Сайти оголошень', 'FoxFlat перевіряє', 'Тобі в Telegram'];

/**
 * Компактна схема hero для мобільної/планшета: вікно сайту → літачок → чат.
 * Цикл 6 с, три кроки під схемою підсвічуються синхронно.
 */
export default function HowItWorksCard() {
    const [k, setK] = useState(0);
    const [ph, setPh] = useState<Phase>('scan');
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const reduce = prefersReducedMotion();
        const timers: number[] = [];
        let visible = true;
        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
        if (ref.current) io.observe(ref.current);

        const run = () => {
            if (document.hidden || !visible) return;
            setPh('found');
            timers.push(window.setTimeout(() => setPh(reduce ? 'got' : 'fly'), 1000));
            timers.push(window.setTimeout(() => setPh('got'), 2200));
            timers.push(window.setTimeout(() => { setPh('scan'); setK((x) => (x + 1) % MD.length); }, 4800));
        };
        timers.push(window.setTimeout(run, 1200));
        const iv = window.setInterval(run, 6000);
        return () => { timers.forEach(clearTimeout); clearInterval(iv); io.disconnect(); };
    }, []);

    const d = MD[k];
    const stepOn = ph === 'scan' ? 0 : ph === 'found' ? 1 : 2;

    return (
        <div ref={ref} className="bg-surface rounded-[22px] shadow-[0_1px_3px_rgba(34,34,46,0.06)] p-4 flex flex-col gap-3">
            <span className="text-[13px] font-bold tracking-[0.06em] text-accent-text uppercase">Як це працює</span>

            <div aria-hidden="true" className="relative w-[326px] max-w-full h-[262px] mx-auto rounded-2xl bg-[#FCFAF8] overflow-hidden select-none">
                <Image src="/images/hero-ua-dots-mobile.svg" alt="" width={326} height={262} unoptimized className="absolute inset-0" />

                {/* Вікно сайту */}
                <div
                    className="absolute left-7 right-7 top-3.5 h-[90px] overflow-hidden bg-white/[0.96] rounded-xl shadow-[0_6px_18px_rgba(34,34,46,0.07)] transition-[border-color] duration-300"
                    style={{ border: `1.5px solid ${ph === 'found' ? '#FF8A5E' : '#EFEBE8'}` }}
                >
                    <div className="h-[22px] flex items-center gap-1 px-[9px] border-b border-[#F0EBE7]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#F0B9A3]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#EBDDD5]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#EBDDD5]" />
                        <span className="ml-1.5 text-[10px] text-[#8A8797]">Сайт оголошень</span>
                    </div>
                    <div className="px-[9px] py-[7px] flex flex-col gap-1.5">
                        {ph !== 'scan' && (
                            <div key={k} className="ff-in flex gap-[7px] items-center bg-peach-tint rounded-[7px] p-0.5">
                                <span className="w-[26px] h-[26px] rounded-md bg-gradient-to-br from-[#FFD9C6] to-[#FFB49A]" />
                                <span className="flex-1 text-[11.5px] leading-[1.3]">
                                    <strong>{shortTitle(d.title)} · {d.city}</strong><br />
                                    <span className="text-muted">{d.price} грн</span>
                                </span>
                                <span className="text-[9px] font-bold text-white bg-accent rounded-full px-1.5 py-0.5">НОВЕ</span>
                            </div>
                        )}
                        <div className="flex gap-[7px] items-center">
                            <span className="w-[26px] h-[26px] rounded-md bg-[#F3EFEC]" />
                            <span className="flex-1 flex flex-col gap-1">
                                <span className="h-1.5 w-3/4 rounded-[3px] bg-[#EEE8E4]" />
                                <span className="h-1.5 w-2/5 rounded-[3px] bg-[#F3EFEC]" />
                            </span>
                        </div>
                    </div>
                    <span className="ff-scan" style={{ animationDuration: '2.2s' }} />
                </div>

                {/* Пунктир і літачок */}
                <span className="absolute left-[162px] top-[104px] h-[52px] border-l-[1.5px] border-dashed border-peach" />
                <span
                    className="absolute left-[153px] z-[2]"
                    style={{
                        transition: ph === 'fly' ? 'top 1.1s ease-in-out, opacity .2s' : 'none',
                        top: ph === 'fly' ? 146 : 96,
                        opacity: ph === 'fly' ? 1 : 0,
                    }}
                >
                    <svg width="20" height="20" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#FF6833" /><path d="M6 12l11-5-3 11-3-4-5-2z" fill="#FFFFFF" /></svg>
                </span>

                {/* Чат */}
                <div className="absolute left-7 right-7 top-[158px] h-[94px] flex flex-col justify-end">
                    <div className="flex gap-2 items-center mb-1.5">
                        <Image src="/images/foxflat-bot-avatar.jpg" alt="" width={22} height={22} className="w-[22px] h-[22px] rounded-full object-cover" />
                        <span className="text-xs font-bold">FoxFlat</span>
                        <span className="text-[9px] font-bold text-accent-text bg-peach-tint rounded-full px-1.5 py-px">ДЕМО</span>
                    </div>
                    {ph === 'got' ? (
                        <div key={k} className="ff-in bg-surface rounded-[14px_14px_14px_4px] shadow-[0_4px_14px_rgba(34,34,46,0.08)] px-[11px] py-2 text-[12.5px] leading-[1.45] text-[#3D3D4D]">
                            <strong className="text-ink">🏠 {d.title}</strong><br />
                            📍 {d.city}, {d.district} · <strong className="text-ink">{d.price} грн</strong>
                            <span className="block text-[11.5px] text-accent-text-2 font-medium mt-0.5">Відкрити оголошення ↗</span>
                        </div>
                    ) : (
                        <div className="self-start bg-surface rounded-[14px] px-3 py-[9px] text-xs text-[#8A8797] shadow-[0_4px_14px_rgba(34,34,46,0.06)]">
                            Чекаю нові оголошення…
                        </div>
                    )}
                </div>
            </div>

            <ol className="flex gap-1.5" aria-label="Етапи">
                {STEPS.map((t, i) => (
                    <li
                        key={t}
                        aria-current={stepOn === i ? 'step' : undefined}
                        className={`flex-1 text-center text-[11.5px] font-bold rounded-full px-1 py-1.5 transition-colors duration-300 ${
                            stepOn === i ? 'bg-accent text-ink' : 'bg-[#F3F0EE] text-subtle'
                        }`}
                    >
                        {t}
                    </li>
                ))}
            </ol>
        </div>
    );
}

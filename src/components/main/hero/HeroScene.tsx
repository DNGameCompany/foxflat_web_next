'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { DEMO_LISTINGS as D, prefersReducedMotion, shortTitle } from './demoListings';

// Координати в кадрі 1440×840 (як у макеті)
const TX = 1160, TY = 620;          // куди летить літачок (чат у телефоні)
const SX = 805, SY = [140, 300, 460]; // вікна «Платформа 1/2/3»

const CYCLE = 4600, FLY_AT = 900, DONE_AT = 2300;

type Phase = 'idle' | 'ping' | 'fly' | 'done';
type Msg = { id: number; k: number };

/**
 * Десктопна сцена hero: крапкова мапа → 3 «платформи» → лис → чат у телефоні.
 * Кадр 1440×840 притиснутий праворуч; на вужчих екранах (1280–1440) ліва
 * частина мапи ховається за краєм — там текст.
 */
export default function HeroScene() {
    const [k, setK] = useState(-1);
    const [phase, setPhase] = useState<Phase>('idle');
    // Одне оголошення вже в чаті, щоб телефон не був порожнім до першого циклу
    const [msgs, setMsgs] = useState<Msg[]>([{ id: 0, k: 4 }]);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const reduce = prefersReducedMotion();
        const timers: number[] = [];
        let cur = -1;
        let nextId = 1;
        let visible = true;

        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
        if (ref.current) io.observe(ref.current);

        const run = () => {
            if (document.hidden || !visible) return;
            cur = (cur + 1) % D.length;
            const kk = cur;
            setK(kk);
            setPhase('ping');
            timers.push(window.setTimeout(() => setPhase('fly'), reduce ? 0 : FLY_AT));
            timers.push(window.setTimeout(() => {
                setPhase('done');
                setMsgs((m) => [...m.slice(-2), { id: nextId++, k: kk }]);
            }, reduce ? 0 : DONE_AT));
        };

        timers.push(window.setTimeout(run, 600));
        const iv = window.setInterval(run, CYCLE);
        return () => {
            timers.forEach(clearTimeout);
            clearInterval(iv);
            io.disconnect();
        };
    }, []);

    const c = D[Math.max(0, k)];
    const win = k < 0 ? 0 : k % 3;
    const active = k >= 0 && phase !== 'idle';
    const ping = phase === 'ping';

    const planeStyle: CSSProperties =
        phase === 'fly'
            ? { left: TX, top: TY, opacity: 1, transition: 'left 1.3s ease-in-out, top 1.3s ease-in-out, opacity .3s' }
            : ping
                ? { left: SX + 196, top: SY[win] + 50, opacity: 1 }
                : { left: TX, top: TY, opacity: 0 };

    return (
        <div ref={ref} aria-hidden="true" className="absolute top-0 right-0 w-[1440px] h-[840px] select-none">
            {/* Крапкова мапа України + 22 міста */}
            <Image src="/images/hero-ua-dots.svg" alt="" width={1440} height={840} unoptimized className="absolute inset-0" />

            {/* Пунктир від міста до вікна */}
            <svg width="1440" height="840" className="absolute inset-0">
                <line
                    x1={c.x} y1={c.y} x2={SX} y2={SY[win] + 50}
                    stroke="#FF8A5E" strokeWidth="1.4" strokeDasharray="3 6"
                    style={{ transition: 'opacity .4s', opacity: ping ? 1 : 0 }}
                />
            </svg>

            {/* Мапа ховається під кольором фону зліва — під текстом */}
            <div
                className="absolute inset-0"
                style={{
                    background:
                        'linear-gradient(90deg,#FAF8F6 0px,rgba(250,248,246,0.92) calc(1958px - min(100vw,1440px)),rgba(250,248,246,0) calc(2074px - min(100vw,1440px)))',
                }}
            />

            {/* Пульс і мітка міста */}
            {active && (
                <div className="absolute w-0 h-0" style={{ left: c.x, top: c.y }}>
                    <span className="ff-ring" />
                </div>
            )}
            <div
                className="absolute z-[3] flex gap-1.5 items-center -translate-x-[13px] -translate-y-10"
                style={{ left: c.x, top: c.y, transition: 'opacity .4s', opacity: active ? 1 : 0 }}
            >
                <span className="w-[26px] h-[26px] rounded-full bg-accent flex items-center justify-center shadow-[0_4px_10px_rgba(255,104,51,0.35)]">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="#FFFFFF"><path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z" /></svg>
                </span>
                <span className="text-xs font-bold bg-surface rounded-lg px-2 py-[3px] shadow-[0_2px_8px_rgba(34,34,46,0.12)] whitespace-nowrap">{c.city}</span>
            </div>

            {/* Літачок Telegram */}
            <div className="absolute w-[22px] h-[22px] -ml-[11px] -mt-[11px] z-[9]" style={planeStyle}>
                <svg width="22" height="22" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#FF6833" /><path d="M6 12l11-5-3 11-3-4-5-2z" fill="#FFFFFF" /></svg>
            </div>

            {/* Лис над вікнами */}
            <div className="absolute flex gap-2.5 items-center" style={{ left: SX, top: 72 }}>
                <span className="relative w-[52px] h-[52px] flex items-center justify-center">
                    <span
                        className="absolute -inset-0.5 rounded-full transition-all duration-[400ms]"
                        style={ping ? { background: '#FFE3D6', boxShadow: '0 0 0 6px rgba(255,104,51,0.12)' } : { background: '#FFF1EA' }}
                    />
                    <Image
                        src="/images/foxflat-logo.png" alt="" width={44} height={53}
                        className="relative object-contain origin-[50%_80%]"
                        style={{
                            transition: 'transform .35s cubic-bezier(.3,1.6,.5,1)',
                            transform: ping ? 'rotate(-8deg) scale(1.08)' : 'none',
                        }}
                    />
                </span>
                <span className="flex flex-col gap-px">
                    <span className="text-[15px] font-bold">FoxFlat перевіряє</span>
                    <span className="text-[13px] text-accent-text">сайти з оголошеннями</span>
                </span>
            </div>

            {/* Вікна «Платформа 1/2/3» */}
            {[0, 1, 2].map((i) => {
                const isNew = k >= 0 && win === i && phase !== 'idle';
                const hot = isNew && ping;
                return (
                    <div
                        key={i}
                        className="absolute overflow-hidden w-[210px] h-[118px] bg-white/[0.94] rounded-[14px] shadow-[0_10px_30px_rgba(34,34,46,0.08)] transition-[border-color] duration-300"
                        style={{ left: SX, top: SY[i], border: `1.5px solid ${hot ? '#FF8A5E' : '#EFEBE8'}` }}
                    >
                        <div className="h-[26px] flex items-center gap-[5px] px-2.5 border-b border-[#F0EBE7]">
                            <span className="w-[7px] h-[7px] rounded-full bg-[#F0B9A3]" />
                            <span className="w-[7px] h-[7px] rounded-full bg-[#EBDDD5]" />
                            <span className="w-[7px] h-[7px] rounded-full bg-[#EBDDD5]" />
                            <span className="ml-2 flex-1 h-3 rounded-md bg-[#F3EFEC] text-[9px] leading-3 text-footer-muted pl-1.5">Платформа {i + 1}</span>
                        </div>
                        <div className="px-2.5 py-2 flex flex-col gap-[7px]">
                            {isNew && (
                                <div key={k} className="ff-in flex gap-2 items-center rounded-lg p-0.5 transition-colors duration-[400ms]" style={{ background: hot ? '#FFF1EA' : 'transparent' }}>
                                    <span className="w-[30px] h-[30px] rounded-[7px] bg-gradient-to-br from-[#FFD9C6] to-[#FFB49A] shrink-0" />
                                    <span className="flex-1 min-w-0 flex flex-col text-[11.5px] leading-[1.3]">
                                        <strong className="truncate">{shortTitle(c.title)} · {c.city}</strong>
                                        <span className="text-muted">{c.price} грн</span>
                                    </span>
                                    <span className="text-[9px] font-bold text-white bg-accent rounded-full px-1.5 py-0.5">НОВЕ</span>
                                </div>
                            )}
                            <SkeletonRow w1="80%" w2="45%" />
                            {!isNew && <SkeletonRow w1="70%" w2="40%" />}
                        </div>
                        <span className="ff-scan" style={{ animationDelay: `${i * 0.8}s` }} />
                    </div>
                );
            })}

            {/* Статус перевірки */}
            <div className="absolute z-[2] flex gap-2.5 items-center bg-surface border border-line rounded-full px-3.5 py-2 text-[13px] text-muted shadow-[0_6px_18px_rgba(34,34,46,0.06)]" style={{ left: 770, top: 628 }}>
                <span className="ff-blink w-2 h-2 rounded-full bg-accent" />
                <span><strong className="text-ink">Перевірка платформ</strong> · кожні 15 хв</span>
            </div>

            {/* Телефон з демо-чатом бота */}
            <div className="absolute w-[340px] h-[720px] rounded-[52px] bg-ink p-[11px] shadow-[0_40px_80px_rgba(34,34,46,0.18)]" style={{ left: 1040, top: 60 }}>
                <div className="relative w-full h-full rounded-[42px] overflow-hidden bg-[#EFE6DE] flex flex-col">
                    <div className="h-11 shrink-0 flex justify-between items-center px-[26px] text-sm font-bold bg-surface">
                        <span>12:46</span>
                        <span className="w-24 h-7 rounded-2xl bg-ink" />
                        <span className="text-xs">5G ▮</span>
                    </div>
                    <div className="shrink-0 flex items-center gap-2.5 px-3 pt-1.5 pb-2.5 bg-surface border-b border-[#E9E2DC]">
                        <span className="text-[22px] text-accent w-5">‹</span>
                        <span className="flex-1 flex flex-col items-center">
                            <span className="text-[15px] font-bold flex gap-1.5 items-center">
                                FoxFlat
                                <span className="text-[10px] font-bold text-accent-text bg-peach-tint rounded-full px-[7px] py-0.5">ДЕМО</span>
                            </span>
                            <span className="text-xs text-[#8A8797]">бот</span>
                        </span>
                        <Image src="/images/foxflat-bot-avatar.jpg" alt="" width={34} height={34} className="w-[34px] h-[34px] rounded-full object-cover shrink-0" />
                    </div>

                    <div className="flex-1 min-h-0 overflow-hidden flex flex-col justify-end gap-2 px-2.5 py-3">
                        <div className="self-start max-w-[86%] bg-surface rounded-[16px_16px_16px_4px] px-3 py-[9px] text-[13.5px] leading-normal text-[#3D3D4D]">
                            <strong className="text-ink">Мої фільтри:</strong><br />
                            🏙 Місто: усі обрані<br />
                            💰 Ціна: від 0грн до 20000грн<br />
                            🛏 Кількість кімнат: 1, 2
                        </div>
                        {msgs.map(({ id, k: mk }) => {
                            const m = D[mk];
                            return (
                                <div key={id} className="ff-in self-start w-[86%] flex flex-col gap-1">
                                    <div className="bg-surface rounded-[16px_16px_16px_4px] overflow-hidden">
                                        <div className="h-[84px] bg-gradient-to-br from-[#FFE3D6] to-[#FFC9B2] flex items-center justify-center">
                                            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="1.8"><path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z" /></svg>
                                        </div>
                                        <div className="px-3 py-2 text-[13.5px] leading-normal text-[#3D3D4D]">
                                            <strong className="text-ink">🏠 {m.title}</strong><br />
                                            📍 {m.addr}<br />
                                            💰 <strong className="text-ink">{m.price} грн</strong><br />
                                            📐 {m.area}
                                            <span className="block text-right text-[11px] text-[#9A97A3]">щойно</span>
                                        </div>
                                    </div>
                                    <span className="h-[34px] rounded-[10px] bg-white/70 text-[13px] font-medium text-accent-text-2 flex items-center justify-center">
                                        Відкрити оголошення ↗
                                    </span>
                                </div>
                            );
                        })}
                    </div>

                    <div className="shrink-0 bg-[#F6F1EC] border-t border-[#E9E2DC] px-2 pt-2 pb-5 grid grid-cols-2 gap-1.5 text-[12.5px] font-medium">
                        <span className="h-9 rounded-[10px] bg-surface flex items-center justify-center">Останні релевантні</span>
                        <span className="h-9 rounded-[10px] bg-surface flex items-center justify-center">Обрані квартири(0)</span>
                        <span className="col-span-2 h-9 rounded-[10px] bg-surface flex items-center justify-center">👤 Профіль</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

function SkeletonRow({ w1, w2 }: { w1: string; w2: string }) {
    return (
        <div className="flex gap-2 items-center">
            <span className="w-[30px] h-[30px] rounded-[7px] bg-[#F3EFEC] shrink-0" />
            <span className="flex-1 flex flex-col gap-[5px]">
                <span className="h-[7px] rounded bg-[#EEE8E4]" style={{ width: w1 }} />
                <span className="h-[7px] rounded bg-[#F3EFEC]" style={{ width: w2 }} />
            </span>
        </div>
    );
}

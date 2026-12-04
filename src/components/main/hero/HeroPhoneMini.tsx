import Image from 'next/image';
import { DEMO_LISTINGS } from './demoListings';

const L = DEMO_LISTINGS[0];

/**
 * Статична ілюстрація hero для мобільної/планшета (< xl):
 * зменшений телефон з десктопної сцени, обрізаний знизу, + два бейджі.
 * Без анімацій і таймерів.
 */
export default function HeroPhoneMini() {
    return (
        <div
            aria-hidden="true"
            className="relative h-[340px] md:h-[400px] rounded-[24px] overflow-hidden select-none
                       bg-gradient-to-b from-peach-tint to-[#FFF7F2]"
        >
            <Image
                src="/images/hero-ua-dots-mobile.svg" alt="" width={326} height={262} unoptimized
                className="absolute inset-x-0 top-6 mx-auto w-full max-w-[420px] opacity-70"
            />

            {/* Телефон */}
            <div className="absolute left-1/2 -translate-x-1/2 top-7 w-[238px] h-[480px] rounded-[38px] bg-ink p-2 shadow-[0_24px_50px_rgba(34,34,46,0.18)]">
                <div className="w-full h-full rounded-[31px] overflow-hidden bg-[#EFE6DE] flex flex-col">
                    <div className="h-8 shrink-0 flex justify-between items-center px-5 text-[11px] font-bold bg-surface">
                        <span>12:46</span>
                        <span className="w-16 h-[18px] rounded-xl bg-ink" />
                        <span className="text-[10px]">5G ▮</span>
                    </div>
                    <div className="shrink-0 flex items-center gap-2 px-2.5 pt-1 pb-2 bg-surface border-b border-[#E9E2DC]">
                        <span className="text-lg leading-none text-accent w-4">‹</span>
                        <span className="flex-1 flex flex-col items-center">
                            <span className="text-[12.5px] font-bold flex gap-1 items-center">
                                FoxFlat
                                <span className="text-[8.5px] font-bold text-accent-text bg-peach-tint rounded-full px-1.5 py-px">ДЕМО</span>
                            </span>
                            <span className="text-[10px] text-[#8A8797]">бот</span>
                        </span>
                        <Image src="/images/foxflat-bot-avatar.jpg" alt="" width={26} height={26} className="w-[26px] h-[26px] rounded-full object-cover shrink-0" />
                    </div>

                    <div className="flex flex-col gap-1.5 px-2 py-2.5">
                        <div className="self-start max-w-[90%] bg-surface rounded-[13px_13px_13px_4px] px-2.5 py-[7px] text-[11px] leading-[1.45] text-[#3D3D4D]">
                            <strong className="text-ink">Мої фільтри:</strong><br />
                            🏙 Місто: усі обрані<br />
                            🛏 Кількість кімнат: 1, 2
                        </div>
                        <div className="self-start w-[90%] flex flex-col gap-1">
                            <div className="bg-surface rounded-[13px_13px_13px_4px] overflow-hidden">
                                <div className="h-[62px] bg-gradient-to-br from-[#FFE3D6] to-[#FFC9B2] flex items-center justify-center">
                                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="1.8"><path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z" /></svg>
                                </div>
                                <div className="px-2.5 py-1.5 text-[11px] leading-[1.45] text-[#3D3D4D]">
                                    <strong className="text-ink">🏠 {L.title}</strong><br />
                                    📍 {L.addr}<br />
                                    💰 <strong className="text-ink">{L.price} грн</strong><br />
                                    📐 {L.area}
                                    <span className="block text-right text-[9.5px] text-[#9A97A3]">щойно</span>
                                </div>
                            </div>
                            <span className="h-7 rounded-lg bg-white/70 text-[11px] font-medium text-accent-text-2 flex items-center justify-center">
                                Відкрити оголошення ↗
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Бейдж «нове оголошення» */}
            <div className="absolute right-3 top-[196px] md:right-6 flex items-center gap-1.5 bg-surface rounded-full pl-1.5 pr-3 py-1.5 text-[12px] font-bold shadow-[0_6px_18px_rgba(34,34,46,0.12)]">
                <span className="w-6 h-6 rounded-full bg-accent flex items-center justify-center">
                    <svg width="13" height="13" viewBox="0 0 24 24"><path d="M6 12l11-5-3 11-3-4-5-2z" fill="#FFFFFF" /></svg>
                </span>
                Нове оголошення
            </div>

            {/* Бейдж моніторингу */}
            <div className="absolute left-3 top-[86px] md:left-6 flex items-center gap-2 bg-surface border border-line rounded-full px-3 py-1.5 text-[12px] text-muted shadow-[0_6px_18px_rgba(34,34,46,0.08)]">
                <Image src="/images/foxflat-logo.png" alt="" width={16} height={19} className="object-contain" />
                <span><strong className="text-ink">Моніторинг</strong> кожні 15 хвилин</span>
            </div>
        </div>
    );
}

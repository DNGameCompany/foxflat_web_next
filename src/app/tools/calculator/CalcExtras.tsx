"use client";

import { useEffect, useRef, useState } from "react";
import ContractBuilderLink from "@/src/components/ContractBuilderLink";
import * as gTag from "@/lib/gtag";
import { buttonClass } from "@/src/components/ui/Button";
import { fmt } from "./calcData";

/* ───────────── Платежі по місяцях ───────────── */

const MONTH_SHORT = ["Січ", "Лют", "Бер", "Кві", "Тра", "Чер", "Лип", "Сер", "Вер", "Жов", "Лис", "Гру"];
const MONTH_LETTER = ["С", "Л", "Б", "К", "Т", "Ч", "Л", "С", "В", "Ж", "Л", "Г"];

export function MonthlyChart({ months, className = "" }: { months: { month: number; cost: number; heating: boolean }[]; className?: string }) {
    const costs = months.map(m => m.cost);
    const max = Math.max(...costs, 1);
    const peak = Math.max(...costs);
    const low = Math.min(...costs);

    return (
        <section className={`${className} bg-surface rounded-[18px] md:rounded-card md:border md:border-line p-4 md:p-7 flex flex-col gap-2.5 md:gap-4`}>
            <div className="flex flex-wrap gap-x-3 gap-y-1 justify-between items-baseline">
                <h2 className="m-0 text-base md:text-xl font-bold">Платежі по місяцях</h2>
                <span className="hidden md:inline text-sm text-muted">
                    <span aria-hidden="true" className="inline-block w-3 h-3 rounded-[3px] bg-[#FF8A5E] align-[-1px]" /> з опаленням
                    <span aria-hidden="true" className="inline-block w-3 h-3 rounded-[3px] bg-[#FFD3C0] align-[-1px] ml-3" /> без опалення
                </span>
            </div>

            <div aria-hidden="true" className="grid grid-cols-12 gap-1 md:gap-2 h-[110px] md:h-[170px] items-end">
                {months.map((m, i) => (
                    <div key={i} className="flex flex-col gap-1 md:gap-1.5 h-full justify-end">
                        <div
                            className={`rounded md:rounded-[8px_8px_4px_4px] transition-[height] duration-300 ${
                                m.heating ? "bg-accent md:bg-[#FF8A5E]" : "bg-peach md:bg-[#FFD3C0]"
                            }`}
                            style={{ height: `${Math.max(6, Math.round((m.cost / max) * 100) * 0.82)}%` }}
                        />
                        <span className="text-[9px] md:text-xs font-bold md:font-normal text-center text-ink md:text-muted">
                            <span className="md:hidden">{MONTH_LETTER[m.month]}</span>
                            <span className="hidden md:inline">{MONTH_SHORT[m.month]}</span>
                        </span>
                    </div>
                ))}
            </div>

            <p className="m-0 text-[13px] md:text-[15px] text-[#4A4A5C] md:text-muted">
                Найдорожчий місяць — <strong className="text-ink">{fmt(peak)} грн</strong>, найдешевший — <strong className="text-ink">{fmt(low)} грн</strong>.
            </p>
        </section>
    );
}

/* ───────────── Чи вистачить бюджету? ───────────── */

function verdictFor(share: number) {
    if (share <= 30) return { label: "Комфортно", text: "text-[#15803D]", bar: "#4CAF7A", note: "Лишається запас на інші витрати." };
    if (share <= 40) return { label: "На межі", text: "text-[#A15C07]", bar: "#F2A93B", note: "Добре мати запас хоча б на 3 місяці." };
    return { label: "Ризиковано", text: "text-[#B42318]", bar: "#E5604D", note: "Варто розглянути варіанти дешевше." };
}

export function BudgetCheck({ avgMonthly }: { avgMonthly: number }) {
    const [income, setIncome] = useState(45000);
    const [text, setText] = useState("45000");
    const first = useRef(true);

    useEffect(() => {
        if (first.current) { first.current = false; return; }
        const t = setTimeout(() => {
            gTag.event({ action: "budget_income_updated", category: "calculator_page", label: `Income: ${income} UAH`, value: income });
        }, 1000);
        return () => clearTimeout(t);
    }, [income]);

    const share = income > 0 ? Math.round((avgMonthly / income) * 100) : 0;
    const v = verdictFor(share);
    const filled = Math.min(10, Math.ceil(share / 10));

    const commit = (raw: string) => {
        const n = Number(raw.replace(/\s/g, ""));
        const val = Number.isNaN(n) || n < 0 ? 0 : Math.round(n);
        setIncome(val);
        return val;
    };

    return (
        <section className="bg-surface rounded-[18px] md:rounded-card md:border md:border-line p-4 md:p-6 flex flex-col gap-2.5 md:gap-3">
            <h2 className="m-0 text-base md:text-lg font-bold">Чи вистачить бюджету?</h2>
            <div className="flex items-center justify-between gap-3 md:flex-col md:items-stretch md:gap-3">
                <label htmlFor="calc-income" className="text-[15px] text-muted">Дохід сім’ї на місяць</label>
                <div className="flex items-center h-11 md:h-12 rounded-[10px] md:rounded-btn bg-page-mobile border border-transparent focus-within:border-accent focus-within:bg-surface md:bg-surface md:border-line-strong px-2.5 md:px-3.5 md:focus-within:border-accent">
                    <input
                        id="calc-income"
                        onFocus={(e) => e.currentTarget.select()}
                        type="text"
                        inputMode="numeric"
                        value={text}
                        onChange={(e) => { setText(e.target.value); commit(e.target.value); }}
                        onBlur={() => setText(String(commit(text)))}
                        onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                        className="w-[100px] md:w-auto md:flex-1 min-w-0 bg-transparent text-right md:text-left font-bold md:font-normal text-base md:text-[17px] tabular-nums outline-none md:focus-visible:outline-none"
                    />
                    <span className="pl-1.5 text-[15px] text-subtle">грн</span>
                </div>
            </div>

            {/* Шкала: мобільна — 10 сегментів, з md — суцільна смуга */}
            <div aria-hidden="true" className="md:hidden grid grid-cols-10 gap-[3px]">
                {Array.from({ length: 10 }, (_, i) => (
                    <span key={i} className="h-4 rounded-[3px]" style={{ background: i < filled ? v.bar : "#EEEEF2" }} />
                ))}
            </div>
            <div aria-hidden="true" className="hidden md:block h-2.5 rounded-[5px] bg-[#F3F0EE] overflow-hidden">
                <div className="h-full rounded-[5px] transition-[width] duration-300" style={{ width: `${Math.min(100, share)}%`, background: v.bar }} />
            </div>

            <p className="m-0 text-sm md:text-[15px] leading-[1.55]" aria-live="polite">
                {income > 0 ? (
                    <>
                        <strong className={v.text}>{v.label}.</strong> Житло забирає {share}% доходу. {v.note}
                    </>
                ) : (
                    "Вкажіть дохід, щоб порівняти його з витратами на житло."
                )}
            </p>
        </section>
    );
}

/* ───────────── Бот ───────────── */

export function BotSearchCard({ rent }: { rent: number }) {
    return (
        <section className="bg-peach-tint rounded-[18px] md:rounded-card p-4 md:p-6 flex flex-col gap-3">
            <h2 className="m-0 text-base md:text-lg font-bold">Нові квартири до {fmt(rent)} грн — у Telegram</h2>
            <p className="m-0 text-[15px] leading-[1.55] text-muted">
                🏠 FoxFlat моніторить платформи кожні 15 хвилин і надсилає нові оголошення — налаштуйте фільтри та отримуйте сповіщення відразу.
            </p>
            <a
                href="https://t.me/FoxFlat_bot?start=website_calc"
                target="_blank"
                rel="noopener noreferrer"
                data-ga-placement="calc_banner"
                className={buttonClass("primary", "md", "w-full h-12 text-[15px]")}
            >
                Запустити @FoxFlat_bot
            </a>
        </section>
    );
}

/* ───────────── Конструктор договору ───────────── */

/** Наступний крок після розрахунку: договір із уже вписаними сумами оренди й застави. */
export function ContractBuilderCard({ rent, deposit }: { rent: number; deposit: number }) {
    return (
        <section className="bg-surface border border-line rounded-[18px] md:rounded-card p-4 md:p-6 flex flex-col gap-3">
            <h2 className="m-0 text-base md:text-lg font-bold">Порахували? Оформіть договір</h2>
            <p className="m-0 text-[15px] leading-[1.55] text-muted">
                Заповніть договір оренди онлайн — суму {fmt(rent)} грн{deposit > 0 ? ` і заставу ${fmt(deposit)} грн` : ""} ми підставимо самі. Готовий PDF або Word за кілька хвилин.
            </p>
            <ContractBuilderLink
                placement="calc_card"
                prefill={{ rent: Math.round(rent), deposit: Math.round(deposit) }}
                className={buttonClass("secondary", "md", "w-full h-12 text-[15px]")}
            >
                Заповнити договір онлайн
            </ContractBuilderLink>
        </section>
    );
}

/* ───────────── Реклама ───────────── */

/**
 * Рекламний слот. Поки CALC_AD = null — блок не показується.
 * Щоб увімкнути, заповніть реальні дані рекламодавця.
 */
export const CALC_AD: { title: string; provider: string; href: string } | null = null;

export function AdSlot() {
    if (!CALC_AD) return null;
    return (
        <aside aria-label="Реклама" className="bg-surface border border-line rounded-2xl px-5 py-4 flex gap-3.5 items-center">
            <div className="flex-1 flex flex-col gap-0.5">
                <span className="text-xs text-subtle">Реклама</span>
                <span className="text-[15px] font-medium">{CALC_AD.title}</span>
                <span className="text-[13px] text-muted">{CALC_AD.provider}</span>
            </div>
            <a
                href={CALC_AD.href}
                target="_blank"
                rel="sponsored noopener noreferrer"
                onClick={() => gTag.event({ action: "ad_click", category: "calculator_page", label: CALC_AD?.provider ?? "" })}
                className="text-[15px] font-medium text-accent-text-2 hover:text-accent-text underline underline-offset-2"
            >
                Детальніше
            </a>
        </aside>
    );
}

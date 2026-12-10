"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import HeaderFoxFlat from "@/src/components/HeaderFoxFlat";
import Breadcrumbs from "@/src/components/ui/Breadcrumbs";
import { buttonClass } from "@/src/components/ui/Button";
import * as gTag from "@/lib/gtag";
import {
    AGENT_FEE, DEPOSIT_MULTIPLIER, FIELDS, MONTH_NAMES, faqs, fmt, isHeatingMonth, pluralizeMonths,
    type CalcField,
} from "./calcData";
import { generatePdfReport } from "./pdfReport";
import { AdSlot, BotSearchCard, BudgetCheck, ContractBuilderCard, MonthlyChart } from "./CalcExtras";

const CATEGORY_LABEL = { tips: "Поради", news: "Новини", guide: "Гайд" } as const;

interface BlogPost {
    slug: string;
    title: string;
    category: keyof typeof CATEGORY_LABEL;
    created_at: string;
    read_time: number;
    cover_image?: string;
}

// Кольори частин на смузі структури витрат (мобільна)
const SPLIT_COLORS: Record<string, string> = {
    rent: "#FF6833", electric: "#FFB49A", gas: "#FFB49A", water: "#FFB49A",
    heating: "#FFD3C0", building: "#6E6E80", internet: "#6E6E80",
};

/* ───────────────────────── дрібні компоненти ───────────────────────── */

function AnimatedNumber({ value, className }: { value: number; className?: string }) {
    const [display, setDisplay] = useState(value);
    const prev = useRef(value);

    useEffect(() => {
        const from = prev.current; const to = value; prev.current = value;
        if (from === to) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setDisplay(to); return; }
        const steps = 12; let i = 0;
        const timer = setInterval(() => {
            i++; const ease = 1 - Math.pow(1 - i / steps, 3);
            setDisplay(Math.round(from + (to - from) * ease));
            if (i >= steps) { clearInterval(timer); setDisplay(to); }
        }, 16);
        return () => clearInterval(timer);
    }, [value]);

    return <span className={className}>{fmt(display)}</span>;
}

/**
 * Числове поле. Мобільна — рядок «назва · число · одиниця», з md — поле з рамкою і підказкою.
 * Значення в межах [min, max] застосовується одразу, решта — обрізається при виході з поля.
 */
function NumberField({
    id, label, value, min, max, unit, hint, onChange, gaField,
}: {
    id: string; label: string; value: number; min: number; max: number; unit: string; hint?: ReactNode;
    onChange: (v: number) => void;
    gaField?: CalcField;
}) {
    const [text, setText] = useState(String(value));
    const first = useRef(true);

    useEffect(() => { setText(String(value)); }, [value]);

    // Аналітика: як раніше для слайдерів — подія через 1 с після зміни
    useEffect(() => {
        if (!gaField) return;
        if (first.current) { first.current = false; return; }
        const t = setTimeout(() => {
            gTag.event({
                action: `slider_${gaField.id}_updated`,
                category: "calculator_page",
                label: `${gaField.label}: ${value} ${gaField.unit}`,
                value,
            });
        }, 1000);
        return () => clearTimeout(t);
    }, [value, gaField]);

    const parse = (raw: string) => Number(raw.replace(/\s/g, "").replace(",", "."));
    const clamp = (n: number) => Math.min(max, Math.max(min, n));

    return (
        <div className="flex items-center gap-1.5 px-3.5 min-h-[50px] border-t border-[#EEEEF2] first:border-t-0
                        md:border-0 md:p-0 md:min-h-0 md:min-w-0 md:grid md:grid-cols-[minmax(0,1fr)] md:gap-1.5">
            <label htmlFor={id} className="flex-1 py-2 text-base font-medium md:flex-none md:py-0 md:self-end md:text-[15px]">{label}</label>
            <div className="flex items-center w-[136px] h-11 shrink-0 rounded-[10px] bg-page-mobile border border-transparent px-2.5 focus-within:border-accent focus-within:bg-surface cursor-text
                            md:w-auto md:h-12 md:border-line-strong md:rounded-btn md:px-3.5 md:bg-surface">
                <input
                    id={id}
                    type="text"
                    inputMode="numeric"
                    value={text}
                    onChange={(e) => {
                        setText(e.target.value);
                        const n = parse(e.target.value);
                        if (!Number.isNaN(n) && n >= min && n <= max) onChange(n);
                    }}
                    onBlur={() => {
                        let n = parse(text);
                        if (Number.isNaN(n)) n = value;
                        n = clamp(n);
                        onChange(n);
                        setText(String(n));
                    }}
                    onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                    onFocus={(e) => e.currentTarget.select()}
                    className="flex-1 min-w-0 h-full bg-transparent text-right font-bold text-base tabular-nums text-ink outline-none
                               md:w-auto md:flex-1 md:min-w-0 md:text-left md:font-normal md:text-[17px] md:focus-visible:outline-none"
                />
                <span className="pl-1.5 text-[15px] text-subtle md:pl-2">{unit}</span>
            </div>
            {hint && <span className="hidden md:block text-[13px] text-subtle">{hint}</span>}
        </div>
    );
}

/** Вибір з варіантів: мобільна — сегментований перемикач, з md — чипи. */
function Choice<T extends string | number>({
    label, options, value, onPick,
}: {
    label: string;
    options: { label: string; value: T }[];
    value: T;
    onPick: (v: T, label: string) => void;
}) {
    return (
        <div role="radiogroup" aria-label={label}
             className="flex bg-[#E4E2E6] rounded-[10px] p-[3px] md:bg-transparent md:p-0 md:gap-2 md:flex-wrap">
            {options.map((o) => {
                const on = o.value === value;
                return (
                    <button
                        key={String(o.value)}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => onPick(o.value, o.label)}
                        className={`flex-1 h-10 rounded-lg text-sm transition-colors
                                    md:flex-none md:h-11 md:px-[18px] md:rounded-full md:border md:text-[15px] md:font-medium ${
                            on
                                ? "bg-surface text-ink font-bold shadow-[0_2px_6px_rgba(0,0,0,0.12)] md:bg-ink md:text-white md:border-ink md:shadow-none"
                                : "bg-transparent text-[#4A4A5C] font-medium md:bg-surface md:text-ink md:border-line-strong md:hover:border-ink"
                        }`}
                    >
                        {o.label}
                    </button>
                );
            })}
        </div>
    );
}

/** Секція форми: на мобільній — підпис над білим списком, з md — картка із заголовком. */
function FormSection({ title, children, listClassName = "", className = "" }: { title: string; children: ReactNode; listClassName?: string; className?: string }) {
    return (
        <section className={`${className} flex flex-col gap-2 md:gap-5 md:bg-surface md:border md:border-line md:rounded-card md:p-7`}>
            <h2 className="m-0 px-1.5 text-[13px] font-bold uppercase tracking-[0.04em] text-subtle
                           md:px-0 md:text-xl md:normal-case md:tracking-normal md:text-ink">
                {title}
            </h2>
            <div className={listClassName}>{children}</div>
        </section>
    );
}

function FaqItem({ item }: { item: typeof faqs[0] }) {
    const [open, setOpen] = useState(false);
    const uid = useId();

    const toggle = () => {
        const next = !open;
        setOpen(next);
        if (next) gTag.event({ action: "faq_open", category: "calculator_page", label: item.q });
    };

    return (
        <div className="bg-surface border border-line rounded-2xl">
            <h3 className="m-0">
                <button
                    type="button"
                    onClick={toggle}
                    aria-expanded={open}
                    aria-controls={`${uid}-a`}
                    className="w-full min-h-[58px] px-5 py-3.5 flex justify-between items-center gap-4 text-left text-base md:text-[17px] font-medium text-ink rounded-2xl"
                >
                    <span>{item.q}</span>
                    <span aria-hidden="true" className="text-[22px] text-subtle shrink-0">{open ? "−" : "+"}</span>
                </button>
            </h3>
            {/* Відповідь завжди в DOM, як і раніше (текст для пошуковиків) */}
            <div id={`${uid}-a`} hidden={!open} className="px-5 pb-[18px] text-base leading-[1.6] text-muted">
                <p className="m-0">{item.a}</p>
            </div>
        </div>
    );
}

/* ───────────────────────── сторінка ───────────────────────── */

export default function RentalCalculatorClient({ initialPosts }: { initialPosts: BlogPost[] }) {
    const [values, setValues] = useState<Record<string, number>>(Object.fromEntries(FIELDS.map(f => [f.id, f.defaultValue])));
    const [depositMul, setDepositMul] = useState(1);
    const [agentFee, setAgentFee] = useState(0);
    const [isCustomAgentFee, setIsCustomAgentFee] = useState(false);
    const [customAgentFeePct, setCustomAgentFeePct] = useState(30);
    const [isGenerating, setIsGenerating] = useState(false);
    const [pdfError, setPdfError] = useState<string | null>(null);

    // Тривалість опалювального сезону (скільки місяців на рік топлять) — регулюється, бо відрізняється по регіонах
    const [heatingSeasonMonths, setHeatingSeasonMonths] = useState(5);
    // На скільки місяців орендуємо — типово рік, але можна звузити хоч до 1 місяця
    const [rentalMonths, setRentalMonths] = useState(12);

    // Поточний місяць визначаємо лише після монтування (на сервері дата рендеру може відрізнятись від дати клієнта).
    // До монтування — липень: він поза опалювальним сезоном за будь-якої його тривалості (макс. 8 міс.).
    const [currentMonthIndex, setCurrentMonthIndex] = useState(6);
    useEffect(() => { setCurrentMonthIndex(new Date().getMonth()); }, []);

    const heatingValue = values.heating;
    const monthlyBase = FIELDS.filter(f => f.id !== "heating").reduce((sum, f) => sum + values[f.id], 0);
    // Чи опалюється поточний місяць — визначається автоматично з дати та тривалості сезону
    const isHeatingNow = isHeatingMonth(currentMonthIndex, heatingSeasonMonths);
    const monthly = monthlyBase + (isHeatingNow ? heatingValue : 0);
    const deposit = values.rent * depositMul;
    const effectiveAgentFeeRatio = isCustomAgentFee ? customAgentFeePct / 100 : agentFee;
    const agent = values.rent * effectiveAgentFeeRatio;
    const moveIn = deposit + agent + values.rent;
    const overpay = monthly - values.rent;
    const overpayPct = values.rent > 0 ? ((overpay / values.rent) * 100).toFixed(0) : "0";

    // Обраний період оренди — конкретні календарні місяці від поточного; скільки з них в опалювальному сезоні
    const monthsInPeriod = Array.from({ length: rentalMonths }, (_, i) => (currentMonthIndex + i) % 12);
    const heatingMonthsInPeriod = monthsInPeriod.filter(m => isHeatingMonth(m, heatingSeasonMonths)).length;
    const periodRecurring = monthlyBase * rentalMonths + heatingValue * heatingMonthsInPeriod;
    const periodTotal = periodRecurring + moveIn;
    // Середній платіж за обраний період — для оцінки навантаження на дохід
    const avgMonthly = rentalMonths > 0 ? periodRecurring / rentalMonths : monthly;

    // 12 місяців від поточного — для графіка платежів
    const yearMonths = Array.from({ length: 12 }, (_, i) => {
        const month = (currentMonthIndex + i) % 12;
        const heating = isHeatingMonth(month, heatingSeasonMonths) && heatingValue > 0;
        return { month, heating, cost: monthlyBase + (heating ? heatingValue : 0) };
    });

    // Деталізація: опалення показується, лише коли зараз сезон (як і раніше)
    const segments = FIELDS
        .filter(f => f.id !== "heating" || isHeatingNow)
        .map(f => ({ id: f.id, label: f.label, value: values[f.id] }));

    const moveInRows = [
        { label: "Перший місяць", val: values.rent },
        { label: "Застава", val: deposit },
        { label: "Комісія рієлтора", val: agent },
    ];

    const setField = (id: string) => (v: number) => setValues(prev => ({ ...prev, [id]: v }));

    const pickDeposit = (v: number, label: string) => {
        setDepositMul(v);
        gTag.event({ action: "change_deposit", category: "calculator_page", label, value: v });
    };

    const pickAgentFee = (v: number | "custom", label: string) => {
        if (v === "custom") {
            setIsCustomAgentFee(true);
            gTag.event({ action: "change_agent_fee", category: "calculator_page", label: "Своя %", value: customAgentFeePct });
            return;
        }
        setIsCustomAgentFee(false);
        setAgentFee(v);
        gTag.event({ action: "change_agent_fee", category: "calculator_page", label, value: v });
    };

    const handleDownloadPDF = async () => {
        if (isGenerating) return;
        setIsGenerating(true);
        setPdfError(null);
        gTag.event({ action: "export_pdf_click", category: "calculator_page", label: `Rent total monthly: ${monthly} UAH`, value: monthly });

        try {
            await generatePdfReport({
                values, monthly, overpay, overpayPct, heatingSeasonMonths, isHeatingNow,
                isCustomAgentFee, customAgentFeePct, agentFee, depositMul, deposit, agent, moveIn,
                rentalMonths, currentMonthIndex, heatingMonthsInPeriod, periodRecurring, periodTotal,
            });
            gTag.event({ action: "export_pdf_success", category: "calculator_page", label: "File generated successfully" });
        } catch (error) {
            console.error("Помилка генерації PDF:", error);
            const message = error instanceof Error ? error.message : "UNKNOWN";
            setPdfError(
                message === "FONT_NOT_FOUND" || message === "FONT_READ_FAILED"
                    ? "Не вдалося завантажити шрифт для звіту. Спробуйте оновити сторінку та повторити ще раз."
                    : "Не вдалося сформувати PDF. Спробуйте, будь ласка, ще раз за хвилину."
            );
            gTag.event({ action: "export_pdf_error", category: "calculator_page", label: message });
        } finally {
            setIsGenerating(false);
        }
    };

    const agentValue: number | "custom" = isCustomAgentFee ? "custom" : agentFee;

    return (
        <main className="relative w-full text-ink">
            <HeaderFoxFlat />

            <div className="max-w-container mx-auto px-4 md:px-6 pt-4 md:pt-7 pb-14 md:pb-[72px] flex flex-col gap-6 md:gap-7">
                <Breadcrumbs items={[{ name: "Головна", href: "/" }, { name: "Калькулятор оренди" }]} />

                <div className="flex flex-col gap-2.5 max-w-[720px]">
                    <h1 className="m-0 text-[28px] md:text-[40px] leading-[1.15] font-bold tracking-[-0.01em]">
                        Калькулятор вартості оренди квартири
                    </h1>
                    <p className="m-0 text-base md:text-lg leading-[1.6] text-muted">
                        Дізнайтесь реальну суму витрат — не лише ціну з оголошення, а всі додаткові платежі.
                    </p>
                </div>

                {/* Мобільна: результат → форма → бот. З lg: форма зліва, результат і бот справа. */}
                <div className="grid gap-5 md:gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:grid-rows-[auto_1fr] lg:items-start">

                    {/* ── Результат ── */}
                    <aside aria-label="Результат" className="order-2 lg:order-none lg:col-start-2 lg:row-start-1 bg-surface border border-line rounded-[22px] md:rounded-card shadow-card p-[18px] md:p-7 flex flex-col gap-[18px]">
                        <div className="flex flex-col gap-1.5" aria-live="polite">
                            <span className="text-xs md:text-[15px] font-bold md:font-normal uppercase md:normal-case tracking-[0.06em] md:tracking-normal text-accent-text md:text-muted">
                                Реальна вартість на місяць
                            </span>
                            <span className="text-[38px] md:text-[44px] font-bold tracking-[-0.01em] leading-tight tabular-nums">
                                <AnimatedNumber value={monthly} /> грн
                            </span>
                            <span className="self-start text-sm font-medium text-accent-text bg-peach-tint rounded-full px-2.5 py-1">
                                +{overpayPct}% до ціни з оголошення (+{fmt(overpay)} грн/міс)
                            </span>
                        </div>

                        {/* Структура витрат — смуга (мобільна) */}
                        <div aria-hidden="true" className="md:hidden flex h-2.5 rounded-[5px] overflow-hidden">
                            {segments.filter(s => s.value > 0).map(s => (
                                <span key={s.id} style={{ flex: s.value, background: SPLIT_COLORS[s.id] }} />
                            ))}
                        </div>

                        <dl className="m-0 flex flex-col border-t border-line">
                            {segments.map(s => (
                                <div key={s.id} className="flex justify-between gap-3 py-2.5 border-b border-[#F3F0EE] text-[15px]">
                                    <dt className="text-muted">{s.label}</dt>
                                    <dd className="m-0 font-medium tabular-nums">{fmt(s.value)} грн</dd>
                                </div>
                            ))}
                            <div className="flex justify-between gap-3 py-2.5 text-[15px]">
                                <dt className="font-bold">Разом / місяць</dt>
                                <dd className="m-0 font-bold text-accent-text tabular-nums">{fmt(monthly)} грн</dd>
                            </div>
                        </dl>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-page rounded-[14px] p-3.5 flex flex-col justify-between gap-1">
                                <span className="text-[13px] text-muted">Потрібно мати</span>
                                <span className="text-lg md:text-xl font-bold tabular-nums"><AnimatedNumber value={moveIn} /> грн</span>
                            </div>
                            <div className="bg-page rounded-[14px] p-3.5 flex flex-col justify-between gap-1">
                                <span className="text-[13px] text-muted">Повна сума з заселенням</span>
                                <span className="text-lg md:text-xl font-bold tabular-nums"><AnimatedNumber value={periodTotal} /> грн</span>
                            </div>
                        </div>

                        <div className="flex flex-col gap-1 text-[15px]">
                            <div className="flex justify-between gap-3">
                                <span className="text-muted">Сума за {rentalMonths} {pluralizeMonths(rentalMonths)}</span>
                                <span className="font-medium tabular-nums"><AnimatedNumber value={periodRecurring} /> грн</span>
                            </div>
                            <p className="m-0 text-[13px] text-subtle">
                                Період від {MONTH_NAMES[currentMonthIndex]?.toLowerCase()}
                                {heatingMonthsInPeriod > 0
                                    ? ` · опалення враховано за ${heatingMonthsInPeriod} з ${rentalMonths} ${pluralizeMonths(rentalMonths)}`
                                    : " · опалювальний сезон у цей період не потрапляє"}
                            </p>
                        </div>

                        <button type="button" onClick={handleDownloadPDF} disabled={isGenerating} className={buttonClass("secondary", "md", "w-full h-12 font-medium")}>
                            {isGenerating ? "Формування..." : "Експорт у PDF"}
                        </button>
                        {pdfError && <p role="alert" className="m-0 -mt-2 text-sm text-[#B42318] leading-relaxed">{pdfError}</p>}
                    </aside>

                    {/* ── Форма ── */}
                    <div className="contents lg:flex lg:col-start-1 lg:row-start-1 lg:row-span-2 flex-col gap-5">
                        <FormSection
                            className="order-1 lg:order-none"
                            title="Щомісячні витрати"
                            listClassName="bg-surface rounded-2xl overflow-hidden md:bg-transparent md:rounded-none md:overflow-visible
                                           md:grid md:grid-cols-[repeat(auto-fit,minmax(200px,1fr))] md:gap-x-5 md:gap-y-[18px]
                                           md:[&>*]:row-span-3 md:[&>*]:grid-rows-subgrid"
                        >
                            {FIELDS.map(f => (
                                <NumberField
                                    key={f.id}
                                    id={`calc-${f.id}`}
                                    label={f.label}
                                    value={values[f.id]}
                                    min={f.min}
                                    max={f.max}
                                    unit={f.unit}
                                    hint={f.hint}
                                    onChange={setField(f.id)}
                                    gaField={f}
                                />
                            )).flatMap((el, i) =>
                                // Після «Опалення» — тривалість опалювального сезону
                                FIELDS[i].id === "heating"
                                    ? [el, (
                                        <NumberField
                                            key="heating-season"
                                            id="calc-heating-season"
                                            label="Тривалість опалювального сезону"
                                            value={heatingSeasonMonths}
                                            min={3}
                                            max={8}
                                            unit="міс/рік"
                                            onChange={setHeatingSeasonMonths}
                                        />
                                    )]
                                    : [el]
                            )}
                        </FormSection>

                        {/* Пояснення про опалювальний сезон — як і раніше */}
                        <div className="order-1 lg:order-none -mt-2 md:-mt-1 px-1.5 md:px-0 flex flex-col gap-1.5 text-[13px] leading-relaxed text-subtle">
                            <p className="m-0">
                                {isHeatingNow
                                    ? `Зараз (${MONTH_NAMES[currentMonthIndex]}) опалювальний сезон — ця сума вже входить у щомісячну вартість вище.`
                                    : `Зараз (${MONTH_NAMES[currentMonthIndex]}) не опалювальний сезон — ця сума не входить у щомісячну вартість вище, але буде додана в розрахунок періоду оренди нижче, якщо він захопить холодні місяці.`}
                                {" "}Визначається автоматично за поточним місяцем.
                            </p>
                            {heatingValue === 0 && (
                                <p className="m-0 text-accent-text">
                                    ⚠ Сума опалення зараз 0 грн — тривалість сезону вище ні на що не вплине, поки не вкажете суму рахунку на слайдері опалення.
                                </p>
                            )}
                        </div>

                        <FormSection className="order-1 lg:order-none" title="Витрати при заселенні" listClassName="flex flex-col gap-5">
                            <div className="flex flex-col gap-2">
                                <span className="px-1.5 md:px-0 text-[15px] font-medium">Застава (депозит)</span>
                                <Choice label="Застава (депозит)" options={DEPOSIT_MULTIPLIER} value={depositMul} onPick={pickDeposit} />
                            </div>

                            <div className="flex flex-col gap-2">
                                <span className="px-1.5 md:px-0 text-[15px] font-medium">Комісія рієлтора</span>
                                <Choice<number | "custom">
                                    label="Комісія рієлтора"
                                    options={[...AGENT_FEE, { label: "Своя %", value: "custom" }]}
                                    value={agentValue}
                                    onPick={pickAgentFee}
                                />
                                {isCustomAgentFee && (
                                    <div className="bg-surface rounded-2xl overflow-hidden md:bg-transparent md:overflow-visible md:max-w-[260px]">
                                        <NumberField
                                            id="calc-agent-pct"
                                            label="Своя комісія рієлтора"
                                            value={customAgentFeePct}
                                            min={0}
                                            max={100}
                                            unit="%"
                                            hint="% від орендної плати"
                                            onChange={setCustomAgentFeePct}
                                        />
                                    </div>
                                )}
                            </div>

                            <div className="bg-surface rounded-2xl overflow-hidden md:bg-transparent md:overflow-visible md:max-w-[260px]">
                                <NumberField
                                    id="calc-period"
                                    label="Скільки місяців орендуєте"
                                    value={rentalMonths}
                                    min={1}
                                    max={36}
                                    unit={pluralizeMonths(rentalMonths)}
                                    onChange={setRentalMonths}
                                />
                            </div>

                            {/* При заселенні (одноразово) */}
                            <dl className="m-0 bg-surface rounded-2xl px-3.5 md:p-0 md:bg-transparent flex flex-col">
                                {moveInRows.map(row => (
                                    <div key={row.label} className="flex justify-between gap-3 py-2.5 border-b border-[#F3F0EE] text-[15px]">
                                        <dt className="text-muted">{row.label}</dt>
                                        <dd className="m-0 font-medium tabular-nums">{fmt(row.val)} грн</dd>
                                    </div>
                                ))}
                                <div className="flex justify-between gap-3 py-2.5 text-[15px]">
                                    <dt className="font-bold">Потрібно мати</dt>
                                    <dd className="m-0 font-bold tabular-nums">{fmt(moveIn)} грн</dd>
                                </div>
                            </dl>
                        </FormSection>

                        <MonthlyChart className="order-3 lg:order-none" months={yearMonths} />
                    </div>

                    {/* ── Бюджет, бот, реклама ── */}
                    <div className="order-4 lg:order-none lg:col-start-2 lg:row-start-2 lg:self-start flex flex-col gap-5">
                        <BudgetCheck avgMonthly={avgMonthly} />
                        <BotSearchCard rent={values.rent} />
                        <ContractBuilderCard rent={values.rent} deposit={deposit} />
                        <AdSlot />
                    </div>
                </div>

                {/* ── Експертна порада і SEO-тексти ── */}
                <section className="flex flex-col gap-4">
                    <div className="bg-peach-tint rounded-card p-6 md:p-7 flex flex-col gap-2.5">
                        <h2 className="m-0 text-xl md:text-[22px] font-bold">⭐ Експертна порада від FoxFlat</h2>
                        <p className="m-0 text-base leading-[1.65] text-[#3D3D4D]">
                            Щоб отримати ідеальну точність розрахунку, перед підписанням договору обов’язково попросіть власника квартири показати <strong>реальні квитанції за минулі місяці</strong>. Окремо подивіться на платіжки за січень (коли працює опалення) та липень (коли кондиціонери крутять світло). Введіть ці суми у калькулятор — і ви вбережете себе від раптового фінансового стресу.
                        </p>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        <div className="bg-surface border border-line rounded-card p-6 flex flex-col gap-2.5">
                            <h2 className="m-0 text-lg md:text-xl font-bold">Як правильно розрахувати бюджет на оренду квартири у 2026 році</h2>
                            <p className="m-0 text-[15px] leading-[1.65] text-muted">
                                Планування бюджету — це перший і найважливіший крок у пошуку житла. Багато орендарів припускаються помилки, орієнтуючись лише на &#34;чисту&#34; ціну оренди, зазначену в оголошенні. Проте реальна вартість оренди квартири в Києві чи інших містах України складається з декількох факторів. Окрім щомісячних платежів, важливо враховувати одноразові витрати при заселенні: страховий депозит, комісію рієлтора та витрати на облаштування. Наш калькулятор дозволяє побачити повну картину витрат і обрати житло, яке не стане фінансовим тягарем.
                            </p>
                        </div>
                        <div className="bg-surface border border-line rounded-card p-6 flex flex-col gap-2.5">
                            <h2 className="m-0 text-lg md:text-xl font-bold">Приховані платежі при оренді житла</h2>
                            <p className="m-0 text-[15px] leading-[1.65] text-muted">
                                Досвідчені орендарі знають, що комунальні послуги — це лише частина витрат. Часто орендарі забувають про додаткові витрати, які можуть суттєво вплинути на гаманець:
                            </p>
                            <ul className="m-0 pl-5 list-disc flex flex-col gap-1.5 text-[15px] leading-[1.6] text-[#3D3D4D]">
                                <li><strong>Обслуговування будинку (ОСББ/ЖЕК):</strong> у новобудовах ці платежі можуть сягати 1000+ грн на місяць.</li>
                                <li><strong>Послуги інтернет-провайдерів:</strong> інколи інтернет та ТБ підключені до дорогих пакетів, які не можна змінити.</li>
                                <li><strong>Опалення:</strong> в зимовий період це найбільша стаття витрат, яку часто не враховують при літньому перегляді квартири.</li>
                            </ul>
                        </div>
                        <div className="md:col-span-2 bg-surface border border-line rounded-card p-6 flex flex-col gap-2.5">
                            <h2 className="m-0 text-lg md:text-xl font-bold">Чому FoxFlat — ваш головний інструмент моніторингу</h2>
                            <p className="m-0 text-[15px] leading-[1.65] text-muted">
                                Самостійний моніторинг сайтів оголошень забирає надто багато часу, особливо в умовах дефіциту якісних квартир. FoxFlat автоматизує цей процес: бот моніторить популярні платформи кожні 15 хвилин. Налаштуйте фільтри в Telegram-боті й отримуйте сповіщення про нові квартири, які вписуються у ваш розрахований бюджет. Економте свій час та гроші, обираючи житло ефективно.
                            </p>
                        </div>
                    </div>
                </section>

                {/* ── Статті блогу ── */}
                {initialPosts.length > 0 && (
                    <section className="flex flex-col gap-4">
                        <h2 className="m-0 text-2xl md:text-[28px] font-bold">Корисні гайди з оренди житла</h2>
                        <ul className="grid gap-4 sm:grid-cols-3">
                            {initialPosts.map((post) => (
                                <li key={post.slug}>
                                    <Link
                                        href={`/blog/${post.slug}`}
                                        onClick={() => gTag.event({ action: "blog_card_click", category: "calculator_page", label: post.title })}
                                        className="group h-full bg-surface border border-line rounded-card overflow-hidden no-underline text-ink hover:text-ink flex flex-col hover:shadow-card transition-shadow"
                                    >
                                        <div className="aspect-video w-full bg-peach-tint">
                                            {post.cover_image && (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img src={post.cover_image} alt={post.title} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                                            )}
                                        </div>
                                        <div className="p-4 flex flex-col gap-1.5 flex-1">
                                            <span className="text-[13px] font-medium text-accent-text">{CATEGORY_LABEL[post.category]}</span>
                                            <p className="m-0 text-base font-bold leading-snug line-clamp-2 group-hover:text-accent-text">{post.title}</p>
                                            <span className="mt-auto pt-1 text-[13px] text-subtle">{post.read_time} хв читання</span>
                                        </div>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {/* ── FAQ ── */}
                <section className="flex flex-col gap-2.5 max-w-[820px]">
                    <h2 className="m-0 mb-2 text-2xl md:text-[28px] font-bold">Часті запитання</h2>
                    {faqs.map((item) => <FaqItem key={item.q} item={item} />)}
                </section>
            </div>
        </main>
    );
}

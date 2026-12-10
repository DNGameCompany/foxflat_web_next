"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import HeaderFoxFlat from "@/src/components/HeaderFoxFlat";
import Breadcrumbs from "@/src/components/ui/Breadcrumbs";
import { buttonClass } from "@/src/components/ui/Button";
import * as gTag from "@/lib/gtag";
import ContractBuilderLink from "@/src/components/ContractBuilderLink";
import { SECTIONS, normalizeChecked, type Checked, type ChecklistItem, type ItemState } from "./checklistData";
import { exportToPdf, importFromPdf } from "./checklistPdf";

const STORAGE_KEY = "foxflat-checklist";
const ALL_ITEMS = SECTIONS.flatMap(s => s.items);
const CRITICAL_IDS = ALL_ITEMS.filter(i => i.critical).map(i => i.id);

const IconCheck = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="md:hidden">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
);
const IconWarn = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="md:hidden">
        <path d="M12 4l9 16H3z" /><path d="M12 10v4M12 17.5v.01" />
    </svg>
);

/* ───────────────────────── пункт ───────────────────────── */

function CheckRow({ item, state, onSet }: { item: ChecklistItem; state?: ItemState; onSet: (v: ItemState) => void }) {
    const ok = state === 1;
    const bad = state === 2;

    // Мобільна — круглі кнопки-іконки, з md — текстові кнопки
    const btn = (on: boolean, kind: "ok" | "bad") =>
        `shrink-0 inline-flex items-center justify-center w-11 h-11 rounded-full border-[1.5px] transition-colors
         md:w-auto md:min-h-11 md:h-auto md:px-3.5 md:rounded-btn md:border md:text-sm md:font-medium md:whitespace-nowrap ${
            on
                ? kind === "ok"
                    ? "bg-[#E6F4EC] text-[#14532D] border-[#9C9590] md:border-[#9AD3B0]"
                    : "bg-[#FDECEA] text-[#8A1C12] border-[#9C9590] md:border-[#F2B0A8]"
                : "bg-surface text-ink border-[#D4D4DC] md:border-line-strong hover:border-ink"
        }`;

    return (
        <li className={`flex items-center gap-2 py-2.5 pr-2.5 pl-3.5 border-t border-[#EEEEF2] first:border-t-0
                        md:flex-wrap md:gap-x-4 md:gap-y-3 md:py-4 md:px-5 md:border-[#F3F0EE] ${bad ? "bg-[#FFF4EE] md:bg-transparent" : ""}`}>
            <div className="flex-1 flex flex-col gap-1 md:gap-1.5 md:min-w-[240px]">
                <span className={`text-[15px] md:text-[17px] font-medium md:font-normal leading-[1.4] md:leading-[1.45] ${ok ? "text-subtle line-through md:text-ink md:no-underline" : "text-ink"}`}>
                    {item.text}
                </span>
                {(item.critical || item.link) && (
                    <div className="flex flex-wrap gap-2.5 items-center">
                        {item.critical && (
                            <span className="text-[10px] md:text-[13px] font-bold md:font-medium text-accent-text bg-peach-tint rounded-full px-2 md:px-2.5 py-0.5 md:py-[3px]">
                                Критично
                            </span>
                        )}
                        {item.link && (
                            <Link href={item.link.href} className="text-[13px] md:text-sm font-bold md:font-medium text-accent-text-2 hover:text-accent-text underline underline-offset-2">
                                {item.link.label}
                            </Link>
                        )}
                    </div>
                )}
            </div>
            <div className="flex gap-2">
                <button type="button" aria-pressed={ok} onClick={() => onSet(1)} className={btn(ok, "ok")}>
                    <IconCheck />
                    <span className="sr-only md:not-sr-only">Все гаразд</span>
                </button>
                <button type="button" aria-pressed={bad} onClick={() => onSet(2)} className={btn(bad, "bad")}>
                    <IconWarn />
                    <span className="sr-only md:not-sr-only">Є проблема</span>
                </button>
            </div>
        </li>
    );
}

/* ───────────────────────── сторінка ───────────────────────── */

export default function ChecklistClient() {
    const uid = useId();
    const [checked, setChecked] = useState<Checked>({});
    const [sel, setSel] = useState(0);
    const [critOnly, setCritOnly] = useState(false);
    const [showReset, setShowReset] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [importError, setImportError] = useState<string | null>(null);
    const [importSuccess, setImportSuccess] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const panelTopRef = useRef<HTMLDivElement>(null);
    const loaded = useRef(false);

    useEffect(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) setChecked(normalizeChecked(JSON.parse(saved)));
        } catch {}
        loaded.current = true;
    }, []);

    useEffect(() => {
        if (!loaded.current) return;
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(checked)); } catch {}
    }, [checked]);

    // Повторне натискання тієї самої кнопки знімає позначку
    const setItem = (id: string, v: ItemState) =>
        setChecked(prev => {
            const next = { ...prev };
            if (next[id] === v) delete next[id];
            else next[id] = v;
            return next;
        });

    const doneCount = ALL_ITEMS.filter(i => checked[i.id]).length;
    const criticalDone = CRITICAL_IDS.filter(id => checked[id] === 1).length;
    const allCritical = criticalDone === CRITICAL_IDS.length;
    const issues = ALL_ITEMS.filter(i => checked[i.id] === 2);

    const goTo = (i: number, focus = false) => {
        const n = Math.max(0, Math.min(SECTIONS.length - 1, i));
        setSel(n);
        if (focus) tabRefs.current[n]?.focus();
        tabRefs.current[n]?.scrollIntoView({ block: "nearest", inline: "nearest" });
    };

    const goToAndScroll = (i: number) => {
        goTo(i);
        const top = panelTopRef.current?.getBoundingClientRect().top ?? 0;
        if (top < 0) panelTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
        const map: Record<string, number> = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: SECTIONS.length - 1 };
        if (e.key in map) { e.preventDefault(); goTo(map[e.key], true); }
    };

    const handleExport = async () => {
        setExporting(true);
        gTag.event({ action: "checklist_export_pdf", category: "checklist_page", label: `${doneCount}/${ALL_ITEMS.length}`, value: doneCount });
        try { await exportToPdf(checked); } finally { setExporting(false); }
    };

    const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setImportError(null);
        setImportSuccess(false);

        const result = await importFromPdf(file);
        if (result) {
            setChecked(result);
            setImportSuccess(true);
            setTimeout(() => setImportSuccess(false), 3000);
        } else {
            setImportError("Файл не є чеклистом FoxFlat або пошкоджений.");
            setTimeout(() => setImportError(null), 4000);
        }
        // скидаємо input щоб можна було завантажити той самий файл знову
        e.target.value = "";
    };

    const shareHref = (() => {
        const text = ["Що обговорити з власником квартири:", ...issues.map(i => `• ${i.text}`)].join("\n");
        return `https://t.me/share/url?url=${encodeURIComponent("https://foxflat.com.ua/tools/checklist")}&text=${encodeURIComponent(text)}`;
    })();

    // Закриття модалки скидання по Escape
    useEffect(() => {
        if (!showReset) return;
        const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") setShowReset(false); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [showReset]);

    const critNote = allCritical
        ? "Всі обов'язкові пункти виконано. Можна переходити до підписання договору."
        : "Не підписуй договір, поки не перевірив усі пункти з позначкою «критично». Це захистить від фінансових та юридичних ризиків.";

    return (
        <main className="relative w-full text-ink">
            <HeaderFoxFlat />

            <div className="max-w-container mx-auto px-4 md:px-6 pt-4 md:pt-7 pb-14 md:pb-[72px] flex flex-col gap-[18px] md:gap-6">
                <Breadcrumbs items={[{ name: "Головна", href: "/" }, { name: "Чеклист огляду квартири" }]} />

                <div className="flex flex-col gap-2.5 max-w-[760px]">
                    <h1 className="m-0 text-[28px] md:text-[40px] leading-[1.15] font-bold tracking-[-0.01em]">Чеклист огляду квартири</h1>
                    <p className="m-0 text-base md:text-lg leading-[1.6] text-muted">
                        Відкрий під час перегляду і не пропустиш жодного важливого пункту. Прогрес зберігається автоматично.
                    </p>
                </div>

                {/* ── Критичні пункти ── */}
                <div className="bg-surface md:border md:border-line rounded-[22px] md:rounded-card shadow-card md:shadow-none p-[18px] md:px-7 md:py-6 flex flex-col md:flex-row md:flex-wrap gap-2.5 md:gap-6 md:items-center">
                    <div className="md:flex-[999_1_420px] flex flex-col gap-2.5">
                        <div className="flex justify-between items-baseline gap-3">
                            <span className="text-xs md:text-[17px] font-bold uppercase md:normal-case tracking-[0.06em] md:tracking-normal text-accent-text md:text-ink">
                                Критичні пункти<span className="hidden md:inline">: {criticalDone} / {CRITICAL_IDS.length}</span>
                            </span>
                            <span className="md:hidden text-[26px] font-bold">{criticalDone}<span className="text-base"> / {CRITICAL_IDS.length}</span></span>
                            <span className="hidden md:inline text-[15px] text-muted">{doneCount}/{ALL_ITEMS.length}</span>
                        </div>
                        <div role="progressbar" aria-label="Критичні пункти" aria-valuemin={0} aria-valuemax={CRITICAL_IDS.length} aria-valuenow={criticalDone}>
                            <div className="md:hidden grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${CRITICAL_IDS.length}, minmax(0, 1fr))` }}>
                                {CRITICAL_IDS.map((_, i) => (
                                    <span key={i} className={`h-2.5 rounded-sm ${i < criticalDone ? "bg-accent" : "bg-line"}`} />
                                ))}
                            </div>
                            <div className="hidden md:block h-2.5 rounded-[5px] bg-[#F3F0EE] overflow-hidden">
                                <div className={`h-full rounded-[5px] transition-[width] duration-300 ${allCritical ? "bg-[#4CAF7A]" : "bg-[#FF8A5E]"}`}
                                     style={{ width: `${Math.round((criticalDone / CRITICAL_IDS.length) * 100)}%` }} />
                            </div>
                        </div>
                    </div>
                    <p aria-live="polite" className={`m-0 md:flex-[1_1_300px] md:rounded-[14px] md:px-4 md:py-3.5 text-sm leading-[1.4] ${
                        allCritical ? "text-[#1F7A4A] md:bg-[#E6F4EC] md:text-[#14532D]" : "text-muted md:bg-peach-tint md:text-accent-text"
                    }`}>
                        {critNote}
                    </p>
                </div>

                {/* ── Розділи ── */}
                <div ref={panelTopRef} className="scroll-mt-4 lg:scroll-mt-24 flex flex-col md:flex-row md:flex-wrap gap-[18px] md:gap-6 md:items-start">
                    <div role="tablist" aria-label="Розділи чеклиста" aria-orientation="vertical"
                         className="-mx-4 px-4 flex gap-2 overflow-x-auto [scrollbar-width:none]
                                    md:mx-0 md:p-2.5 md:flex-[1_1_240px] md:max-w-[280px] md:flex-col md:gap-1 md:overflow-visible md:bg-surface md:border md:border-line md:rounded-card">
                        {SECTIONS.map((s, i) => {
                            const on = i === sel;
                            const sd = s.items.filter(it => checked[it.id]).length;
                            const full = sd === s.items.length;
                            return (
                                <button
                                    key={s.id}
                                    ref={el => { tabRefs.current[i] = el; }}
                                    id={`${uid}-tab-${s.id}`}
                                    role="tab"
                                    type="button"
                                    aria-selected={on}
                                    aria-controls={`${uid}-panel-${s.id}`}
                                    tabIndex={on ? 0 : -1}
                                    onClick={() => goTo(i)}
                                    onKeyDown={(e) => onTabKey(e, i)}
                                    className={`shrink-0 h-10 px-3.5 rounded-[20px] text-sm whitespace-nowrap flex items-center gap-2.5 transition-colors
                                                md:h-auto md:min-h-12 md:rounded-btn md:text-base md:text-left md:whitespace-normal ${
                                        on
                                            ? "bg-ink text-white font-bold md:bg-peach-tint md:text-ink"
                                            : `${full ? "bg-peach" : "bg-surface"} text-ink font-medium md:bg-transparent hover:md:bg-page`
                                    }`}
                                >
                                    <span className="md:flex-1">{s.title}<span className="md:hidden"> · {sd} з {s.items.length}</span></span>
                                    <span className={`hidden md:inline text-[13px] font-medium rounded-full px-2 py-[3px] ${full ? "bg-[#E6F4EC] text-[#14532D]" : "bg-[#F3F0EE] text-muted"}`}>
                                        {sd}/{s.items.length}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="md:flex-[999_1_520px] min-w-0 flex flex-col gap-3 md:gap-4">
                        {/* Фільтр: мобільна — сегменти, з md — чекбокс */}
                        <div role="radiogroup" aria-label="Які пункти показати" className="md:hidden flex bg-[#E4E2E6] rounded-[10px] p-[3px]">
                            {[{ v: false, l: "Усі пункти" }, { v: true, l: "Тільки критичні" }].map(o => (
                                <button key={o.l} type="button" role="radio" aria-checked={critOnly === o.v} onClick={() => setCritOnly(o.v)}
                                        className={`flex-1 h-9 rounded-lg text-sm ${critOnly === o.v ? "bg-surface font-bold shadow-[0_2px_6px_rgba(0,0,0,0.12)]" : "font-medium text-[#4A4A5C]"}`}>
                                    {o.l}
                                </button>
                            ))}
                        </div>

                        {SECTIONS.map((s, i) => {
                            const items = critOnly ? s.items.filter(it => it.critical) : s.items;
                            return (
                                // Усі розділи в DOM (неактивні — hidden): заголовки й пункти доступні пошуковикам
                                <section key={s.id} id={`${uid}-panel-${s.id}`} role="tabpanel" aria-labelledby={`${uid}-tab-${s.id}`} hidden={i !== sel}
                                         className={`${i === sel ? "flex" : "hidden"} flex-col gap-3 md:gap-4`}>
                                    <div className="flex flex-wrap gap-3.5 justify-between items-center">
                                        <h2 className="m-0 text-xl md:text-[26px] font-bold">{s.title}</h2>
                                        <label className="hidden md:flex gap-2.5 items-center text-[15px] cursor-pointer min-h-11">
                                            <input type="checkbox" checked={critOnly} onChange={() => setCritOnly(v => !v)} className="w-5 h-5 accent-ink" />
                                            Показати лише критичні
                                        </label>
                                    </div>
                                    <ul className="m-0 p-0 list-none bg-surface md:border md:border-line rounded-2xl md:rounded-card overflow-hidden">
                                        {items.map(it => (
                                            <CheckRow key={it.id} item={it} state={checked[it.id]} onSet={(v) => setItem(it.id, v)} />
                                        ))}
                                    </ul>
                                </section>
                            );
                        })}

                        <div className="flex justify-between gap-3">
                            <button type="button" onClick={() => goToAndScroll(sel - 1)} disabled={sel === 0}
                                    className={buttonClass("secondary", "md", "hidden md:inline-flex h-12 px-5 font-medium disabled:opacity-40")}>
                                ← Попередній розділ
                            </button>
                            <button type="button" onClick={() => goToAndScroll(sel + 1)} disabled={sel === SECTIONS.length - 1}
                                    className="w-full md:w-auto h-[50px] md:h-12 px-5 rounded-[14px] md:rounded-btn bg-accent md:bg-ink text-ink md:text-white font-bold md:font-medium text-[15px] disabled:opacity-40">
                                Наступний розділ →
                            </button>
                        </div>
                    </div>
                </div>

                {/* ── Обговорити з власником + CTA ── */}
                <div className="grid gap-[18px] md:gap-5 md:grid-cols-2">
                    <section className="bg-surface md:border md:border-line rounded-[18px] md:rounded-card p-4 md:p-6 flex flex-col gap-2.5 md:gap-3">
                        <h2 className="m-0 text-base md:text-xl font-bold">Що обговорити з власником ({issues.length})</h2>
                        {issues.length === 0 ? (
                            <p className="m-0 text-sm md:text-[15px] leading-[1.6] text-muted">
                                Тут з’являться пункти, позначені «Є проблема». Список можна надіслати власнику або вписати в акт прийому-передачі.
                            </p>
                        ) : (
                            <ul className="m-0 pl-0 md:pl-5 list-none md:list-disc flex flex-col gap-1.5 text-sm md:text-[15px] leading-[1.5]">
                                {issues.map(i => (
                                    <li key={i.id} className="flex gap-2 md:list-item">
                                        <span aria-hidden="true" className="md:hidden w-[7px] h-[7px] mt-[7px] shrink-0 rounded-sm bg-accent" />
                                        <span>{i.text}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <div className="flex flex-col md:flex-row md:flex-wrap gap-2.5">
                            {issues.length > 0 && (
                                <a href={shareHref} target="_blank" rel="noopener noreferrer"
                                   onClick={() => gTag.event({ action: "checklist_share_telegram", category: "checklist_page", label: `issues: ${issues.length}`, value: issues.length })}
                                   className="inline-flex items-center justify-center h-[46px] px-[18px] rounded-btn font-bold text-[15px] no-underline bg-ink text-white hover:text-white md:bg-accent md:text-ink md:hover:text-ink">
                                    Надіслати в Telegram
                                </a>
                            )}
                            <button type="button" onClick={handleExport} disabled={exporting}
                                    className={buttonClass("secondary", "md", "h-[46px] font-medium")}>
                                {exporting ? "Генерація..." : "Зберегти PDF"}
                            </button>
                        </div>
                    </section>

                    <section className="bg-peach-tint rounded-[18px] md:rounded-card p-4 md:p-6 flex flex-col gap-3">
                        <h2 className="m-0 text-base md:text-xl font-bold">Шукаєш квартиру?</h2>
                        <p className="m-0 text-sm md:text-[15px] leading-[1.6] text-muted">
                            FoxFlat моніторить сайти оголошень кожні 15 хвилин і надсилає нові оголошення напряму в Telegram.
                        </p>
                        <a href="https://t.me/FoxFlat_bot?start=checklist" target="_blank" rel="noopener noreferrer"
                           data-ga-placement="checklist_cta"
                           className={buttonClass("primary", "md", "self-stretch md:self-start h-[46px]")}>
                            Відкрити FoxFlat
                        </a>
                    </section>
                </div>

                {/* ── Наступний крок — договір ── */}
                <section className="bg-surface md:border md:border-line rounded-[18px] md:rounded-card p-4 md:p-6 flex flex-col md:flex-row md:items-center gap-3 md:gap-6">
                    <div className="flex-1 flex flex-col gap-1">
                        <h2 className="m-0 text-base md:text-lg font-bold">Квартира підходить? Наступний крок — договір</h2>
                        <p className="m-0 text-sm md:text-[15px] leading-[1.6] text-muted">
                            Заповни договір оренди онлайн і впиши те, що перевірив на огляді, в опис майна (додаток 1): стан приміщення, техніку, показники лічильників.
                        </p>
                    </div>
                    <ContractBuilderLink placement="checklist_card" className={buttonClass("primary", "md", "h-[46px] text-[15px] shrink-0")}>
                        Заповнити договір
                    </ContractBuilderLink>
                </section>

                {/* ── Збережи та повернись пізніше ── */}
                <section className="bg-surface md:border md:border-line rounded-[18px] md:rounded-card p-4 md:p-6 flex flex-col md:flex-row md:items-center gap-3 md:gap-6">
                    <div className="flex-1 flex flex-col gap-1">
                        <h2 className="m-0 text-base md:text-lg font-bold">Збережи та повернись пізніше</h2>
                        <p className="m-0 text-sm md:text-[15px] leading-[1.6] text-muted">
                            Зберігай PDF після кожного огляду — він містить твій прогрес. Завантаж збережений файл назад на сторінку і продовж відмічати з того місця, де зупинився.
                        </p>
                        {(importSuccess || importError) && (
                            <p role="status" className={`m-0 mt-1 text-sm font-medium ${importSuccess ? "text-[#1F7A4A]" : "text-[#B42318]"}`}>
                                {importSuccess ? "Прогрес відновлено з PDF" : importError}
                            </p>
                        )}
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                        <input ref={fileInputRef} type="file" accept=".pdf" className="hidden" onChange={handleImport} />
                        <button type="button" onClick={() => fileInputRef.current?.click()} className={buttonClass("secondary", "sm", "font-medium")}>
                            Імпорт PDF
                        </button>
                        <button type="button" onClick={handleExport} disabled={exporting} className={buttonClass("secondary", "sm", "font-medium")}>
                            {exporting ? "Генерація..." : "Зберегти PDF"}
                        </button>
                        {doneCount > 0 && (
                            <button type="button" onClick={() => setShowReset(true)} className={buttonClass("secondary", "sm", "font-medium text-[#B42318]")}>
                                Скинути
                            </button>
                        )}
                    </div>
                </section>

                {/* ── Також корисно ── */}
                <nav aria-label="Також корисно" className="flex flex-wrap gap-2 items-center">
                    <span className="w-full md:w-auto text-sm text-subtle md:mr-1">Також корисно:</span>
                    {([
                        ["Калькулятор вартості оренди", "/tools/calculator"],
                        ["Блог про оренду", "/blog"],
                    ] as [string, string][]).map(([label, href]) => (
                        <Link key={href} href={href}
                              className="min-h-11 inline-flex items-center px-4 rounded-full border border-line-strong bg-surface text-[15px] font-medium text-ink no-underline hover:border-ink hover:text-ink">
                            {label}
                        </Link>
                    ))}
                </nav>
            </div>

            {/* ── Модалка скидання ── */}
            {showReset && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/50 px-4" onClick={() => setShowReset(false)}>
                    <div role="dialog" aria-modal="true" aria-labelledby={`${uid}-reset-title`}
                         onClick={e => e.stopPropagation()}
                         className="w-full max-w-sm rounded-card bg-surface p-7 flex flex-col gap-4 shadow-card">
                        <p id={`${uid}-reset-title`} className="m-0 text-lg font-bold">Скинути прогрес?</p>
                        <p className="m-0 text-[15px] leading-relaxed text-muted">Всі відмітки будуть видалені. Дія не скасовується.</p>
                        <div className="flex gap-3 pt-1">
                            <button type="button" autoFocus onClick={() => setShowReset(false)} className={buttonClass("secondary", "md", "flex-1 font-medium")}>
                                Скасувати
                            </button>
                            <button type="button" onClick={() => { setChecked({}); setShowReset(false); }}
                                    className="flex-1 h-[52px] rounded-btn bg-[#FDECEA] border border-[#F2B0A8] text-[#8A1C12] font-bold">
                                Скинути
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}

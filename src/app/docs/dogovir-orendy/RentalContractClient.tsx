"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import HeaderFoxFlat from "@/src/components/HeaderFoxFlat";
import Breadcrumbs from "@/src/components/ui/Breadcrumbs";
import { buttonClass } from "@/src/components/ui/Button";
import * as gTag from "@/lib/gtag";
import { addDoc, collection, doc, increment, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import ContractBuilderLink from "@/src/components/ContractBuilderLink";
import ContractPreview from "./ContractPreview";
import { AfterDownloadModal, DownloadWaitModal, type ContractFormat } from "./ContractModals";
import { CHECKLIST, DOC_SECTIONS, LEGAL_ARTICLES, QUICK_JUMP, RELATED_ARTICLES, faqs } from "./contractData";
import { CITIES } from "@/src/components/main/cities";

// найбільші міста — контекстні посилання зі сторінки, яка дає основний пошуковий трафік
const TOP_CITIES = CITIES.slice(0, 5);

// ─────────────────────────────────────────────────────────────
// Логування завантажень договору у Firestore
// ─────────────────────────────────────────────────────────────
async function logContractDownload() {
    try {
        await Promise.all([
            setDoc(
                doc(db, "stats", "contract_downloads"),
                { count: increment(1), lastDownloadAt: serverTimestamp() },
                { merge: true }
            ),
            addDoc(collection(db, "contract_downloads_log"), {
                createdAt: serverTimestamp(),
            }),
        ]);
    } catch (error) {
        console.error("Не вдалося залогувати завантаження договору:", error);
    }
}

const FORMAT_OPTIONS: { value: ContractFormat; label: string; hint: string }[] = [
    { value: "pdf", label: "PDF", hint: "для друку" },
    { value: "docx", label: "Word", hint: "можна редагувати" },
];

const FILE_NAME: Record<ContractFormat, string> = {
    pdf: "dogovir-najmu-zhytla.pdf",
    docx: "dogovir-najmu-zhytla.docx",
};

// Ліміт завантажень: не більше 5 за годину (зберігається в браузері)
const LIMIT_KEY = "foxflat-contract-downloads";
const LIMIT_MAX = 5;
const LIMIT_WINDOW_MS = 60 * 60 * 1000;

function readRecentDownloads(): number[] {
    try {
        const raw = JSON.parse(localStorage.getItem(LIMIT_KEY) ?? "[]");
        const now = Date.now();
        return Array.isArray(raw) ? raw.filter((t): t is number => typeof t === "number" && now - t < LIMIT_WINDOW_MS) : [];
    } catch {
        return [];
    }
}

/** Час (мс), коли звільниться наступне завантаження, або null, якщо ліміт не вичерпано. */
function limitResetAt(list = readRecentDownloads()): number | null {
    return list.length >= LIMIT_MAX ? Math.min(...list) + LIMIT_WINDOW_MS : null;
}

function rememberDownload(): number | null {
    const list = [...readRecentDownloads(), Date.now()];
    try { localStorage.setItem(LIMIT_KEY, JSON.stringify(list)); } catch {}
    return limitResetAt(list);
}

// Пауза перед завантаженням — місце під рекламу у вікні очікування
const DOWNLOAD_WAIT_SECONDS = 10;

function FaqItem({ item }: { item: (typeof faqs)[0] }) {
    const [open, setOpen] = useState(false);
    const uid = useId();

    const toggle = () => {
        const next = !open;
        setOpen(next);
        if (next) gTag.event({ action: "faq_open", category: "contract_page", label: item.q });
    };

    return (
        <div className="bg-surface border border-line rounded-2xl">
            <h3 className="m-0">
                <button type="button" onClick={toggle} aria-expanded={open} aria-controls={`${uid}-a`}
                        className="w-full min-h-[58px] px-5 py-3.5 flex justify-between items-center gap-4 text-left text-base md:text-[17px] font-medium text-ink rounded-2xl">
                    <span>{item.q}</span>
                    <span aria-hidden="true" className="text-[22px] text-subtle shrink-0">{open ? "−" : "+"}</span>
                </button>
            </h3>
            {/* Відповідь завжди в DOM — текст FAQPage з JSON-LD */}
            <div id={`${uid}-a`} hidden={!open} className="px-5 pb-[18px] text-base leading-[1.6] text-muted">
                <p className="m-0">{item.a}</p>
            </div>
        </div>
    );
}

/** Звідки натиснули «Завантажити»: кнопка в блоці завантаження чи клік по превʼю. */
type DownloadSource = "main_button" | "preview";
/** Як людина отримала файл: автоматично після очікування, вручну «Натисніть сюди» чи «Завантажити ще раз». */
type DownloadMethod = "auto" | "manual" | "retry";
/** Чим віддали файл: збереження blob чи відкриття в новій вкладці (якщо fetch упав). */
type DownloadDelivery = "blob" | "new_tab";

const METHOD_LABEL: Record<DownloadMethod, string> = {
    auto: "download",
    manual: "manual fallback click",
    retry: "retry from modal",
};

const IconDownload = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </svg>
);
const IconCheck = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1F7A4A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 mt-0.5">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
);

export default function RentalContractClient({ pdfUrl }: { pdfUrl: string }) {
    const [pageIndex, setPageIndex] = useState(0);
    const [downloading, setDownloading] = useState<ContractFormat | null>(null);
    const [lastFormat, setLastFormat] = useState<ContractFormat>("pdf");
    // формат, обраний плашками в блоці завантаження (за замовчуванням PDF)
    const [format, setFormat] = useState<ContractFormat>("pdf");
    // звідки був останній клік «Завантажити» — для параметра ui_source у подіях (не source: GA4 трактує його як джерело трафіку)
    const lastSource = useRef<DownloadSource>("main_button");
    const [showDownloadModal, setShowDownloadModal] = useState(false);
    const [showThanksModal, setShowThanksModal] = useState(false);
    const [secondsLeft, setSecondsLeft] = useState(DOWNLOAD_WAIT_SECONDS);
    const [showManualFallback, setShowManualFallback] = useState(false);
    const [mounted, setMounted] = useState(false);

    // коли ліміт вичерпано — момент, коли знову можна завантажити
    const [limitUntil, setLimitUntil] = useState<number | null>(null);
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        setMounted(true);
        setLimitUntil(limitResetAt());
    }, []);

    // оновлюємо хвилини до зняття ліміту
    useEffect(() => {
        if (!limitUntil) return;
        const t = setInterval(() => {
            setNow(Date.now());
            if (Date.now() >= limitUntil) setLimitUntil(limitResetAt());
        }, 30_000);
        return () => clearInterval(t);
    }, [limitUntil]);

    const limited = limitUntil !== null && now < limitUntil;
    const minutesLeft = limitUntil ? Math.max(1, Math.ceil((limitUntil - now) / 60_000)) : 0;

    /** Перевіряє ліміт і, якщо можна, рахує завантаження. */
    const takeDownloadSlot = (fmt: ContractFormat, method: DownloadMethod): boolean => {
        const reset = limitResetAt();
        if (reset) {
            setNow(Date.now());
            setLimitUntil(reset);
            gTag.event({
                action: "contract_download_limit", category: "contract_page", label: "blocked",
                params: { format: fmt, method, ui_source: lastSource.current },
            });
            return false;
        }
        setNow(Date.now());
        setLimitUntil(rememberDownload());
        return true;
    };

    const urlFor = (format: ContractFormat) => (format === "docx" ? `${pdfUrl}?format=docx` : pdfUrl);

    // Відлік під час очікування + поява ручного фолбеку, якщо файл сам не завантажився
    useEffect(() => {
        if (!showDownloadModal) return;
        setSecondsLeft(DOWNLOAD_WAIT_SECONDS);
        setShowManualFallback(false);
        const tick = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
        const fallbackTimer = setTimeout(() => setShowManualFallback(true), DOWNLOAD_WAIT_SECONDS * 1000);
        return () => { clearInterval(tick); clearTimeout(fallbackTimer); };
    }, [showDownloadModal]);

    const saveBlob = (blob: Blob, format: ContractFormat) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = FILE_NAME[format];
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    };

    /** Файл отримано. label лишаємо старого вигляду, щоб не ламати історію в GA; структуровані дані — у params. */
    const trackDownload = (format: ContractFormat, method: DownloadMethod, delivery: DownloadDelivery) => {
        logContractDownload();
        let label = METHOD_LABEL[method];
        if (delivery === "new_tab") label += method === "auto" ? " fallback" : " window.open";
        gTag.event({
            action: "download_contract_template",
            category: "contract_page",
            label: format === "docx" ? `Word ${label}` : `PDF template ${label}`,
            params: { format, method, delivery, ui_source: lastSource.current },
        });
    };

    /** Завантаження без очікування — «Натисніть сюди» і «Завантажити ще раз». */
    const downloadNow = async (format: ContractFormat, method: DownloadMethod) => {
        try {
            const res = await fetch(urlFor(format), { credentials: "same-origin" });
            if (!res.ok) throw new Error("Download failed");
            saveBlob(await res.blob(), format);
            trackDownload(format, method, "blob");
        } catch {
            window.open(urlFor(format), "_blank", "noopener,noreferrer");
            trackDownload(format, method, "new_tab");
        }
    };

    const handleManualDownloadClick = async () => {
        const format = downloading ?? lastFormat;
        await downloadNow(format, "manual");
        setShowDownloadModal(false);
        setDownloading(null);
        setShowThanksModal(true);
    };

    /** «Завантажити ще раз» з вікна після завантаження — теж у межах ліміту. */
    const handleRetry = () => {
        if (!takeDownloadSlot(lastFormat, "retry")) {
            setShowThanksModal(false);
            return;
        }
        downloadNow(lastFormat, "retry");
    };

    const handleDownload = async (format: ContractFormat, source: DownloadSource) => {
        if (downloading) return;
        lastSource.current = source;
        // сам клік — окремо від факту отримання файлу, щоб бачити відвал під час очікування
        gTag.event({
            action: "contract_download_click", category: "contract_page", label: `${format}_${source}`,
            params: { format, ui_source: source },
        });
        if (!takeDownloadSlot(format, "auto")) return;
        setDownloading(format);
        setLastFormat(format);
        setShowDownloadModal(true);

        const minDelay = new Promise((resolve) => setTimeout(resolve, DOWNLOAD_WAIT_SECONDS * 1000));

        try {
            const [res] = await Promise.all([fetch(urlFor(format), { credentials: "same-origin" }), minDelay]);
            if (!res.ok) throw new Error("Download failed");
            saveBlob(await res.blob(), format);
            trackDownload(format, "auto", "blob");
        } catch {
            window.open(urlFor(format), "_blank", "noopener,noreferrer");
            trackDownload(format, "auto", "new_tab");
        } finally {
            setShowDownloadModal(false);
            setDownloading(null);
            // Показуємо вікно «що далі» ПІСЛЯ того, як людина отримала файл
            setShowThanksModal(true);
        }
    };

    const crossLinks = [
        { href: "/tools/calculator", title: "Порахувати реальну вартість оренди", desc: "Комуналка, застава, комісія — в один клік", event: "click_calculator_link" },
        { href: "/tools/checklist", title: "Чек-лист огляду квартири", desc: "Що перевірити ще до підписання цього договору", event: "click_checklist_link" },
    ];

    return (
        <main className="relative w-full text-ink">
            <HeaderFoxFlat />

            <div className="max-w-container mx-auto px-4 md:px-6 pt-4 md:pt-7 pb-14 md:pb-[72px] flex flex-col gap-10 md:gap-12">
                <div className="flex flex-col gap-5">
                    <Breadcrumbs items={[{ name: "Головна", href: "/" }, { name: "Договір оренди" }]} />

                    <div className="flex flex-col gap-2.5 max-w-[820px]">
                        <h1 className="m-0 text-[28px] md:text-[40px] leading-[1.15] font-bold tracking-[-0.01em]">Договір оренди квартири — шаблон PDF і Word</h1>
                        <p className="m-0 text-base md:text-lg leading-[1.6] text-muted">
                            Типова форма за гл. 59 § 2 Цивільного кодексу України: сам договір, опис майна, акти
                            прийому-передачі та повернення — 9 сторінок, готові до заповнення.
                        </p>
                    </div>

                    <div className="grid gap-5 lg:gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
                        {/* ── Завантаження ── */}
                        <aside aria-label="Завантаження" className="contents lg:flex lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:sticky lg:top-24 flex-col gap-4">
                            <div className="order-1 lg:order-none bg-peach-tint lg:bg-surface lg:border lg:border-line rounded-[22px] lg:rounded-[24px] lg:shadow-card p-[18px] lg:p-6 flex flex-col gap-4">
                                <div className="flex gap-3.5 items-center">
                                    <span aria-hidden="true" className="w-12 h-14 shrink-0 rounded-[10px] bg-surface lg:bg-peach-tint text-accent-text text-xs font-bold flex items-end justify-center pb-2">{format === "pdf" ? "PDF" : "DOCX"}</span>
                                    <div className="flex flex-col gap-0.5">
                                        <span className="text-[13px] font-bold text-accent-text">Безкоштовно · без реєстрації</span>
                                        <h2 className="m-0 text-lg lg:text-[19px] font-bold leading-[1.3]">Договір найму житлового приміщення</h2>
                                    </div>
                                </div>
                                <span className="text-sm text-muted">
                                    {format === "pdf" ? "9 сторінок · 3 додатки · Формат A4" : "Договір і 3 додатки · Формат A4 · Можна редагувати"}
                                </span>
                                <div role="radiogroup" aria-label="Формат файлу" className="grid grid-cols-2 gap-1 p-1 rounded-[14px] bg-surface lg:bg-page">
                                    {FORMAT_OPTIONS.map((o) => {
                                        const on = format === o.value;
                                        return (
                                            <button key={o.value} type="button" role="radio" aria-checked={on}
                                                    onClick={() => { setFormat(o.value); gTag.event({ action: "contract_format_select", category: "contract_page", label: o.value, params: { format: o.value } }); }}
                                                    className={`min-h-11 rounded-[10px] flex flex-col items-center justify-center leading-tight transition-colors ${
                                                        on ? "bg-ink text-white" : "text-ink hover:bg-line/60"
                                                    }`}>
                                                <span className="text-[15px] font-bold">{o.label}</span>
                                                <span className={`text-xs ${on ? "text-white/70" : "text-muted"}`}>{o.hint}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                                <button type="button" onClick={() => handleDownload(format, "main_button")} disabled={!!downloading || limited}
                                        className={buttonClass("primary", "lg", "w-full text-[17px] gap-2.5")}>
                                    <IconDownload />
                                    {downloading ? "Завантаження…" : `Завантажити ${format === "pdf" ? "PDF" : "Word"}`}
                                </button>
                                {limited && (
                                    <p role="status" className="m-0 -mt-1 text-sm text-center text-accent-text leading-snug">
                                        Ви вже завантажили договір {LIMIT_MAX} разів за годину. Спробуйте знову через {minutesLeft} хв.
                                    </p>
                                )}
                                <p className="m-0 text-[13px] leading-snug text-muted text-center">
                                    ⚠ Це зразок, а не юридична консультація. Перед підписанням радимо показати договір юристу.
                                </p>
                                <div className="flex flex-col gap-2 pt-1 border-t border-line/70">
                                    <span className="pt-3 text-[13px] text-muted leading-snug text-center">
                                        Заповніть договір онлайн — імена, адреса, суми та дати вже будуть у файлі.
                                    </span>
                                    <ContractBuilderLink placement="contract_page_card" className={buttonClass("secondary", "md", "w-full text-[15px]")}>
                                        Заповнити онлайн
                                    </ContractBuilderLink>
                                    <Link href="/docs/prostyi-dohovir-orendy"
                                          onClick={() => gTag.event({ action: "click_contract_variant_link", category: "contract_page", label: "to_simple" })}
                                          className="self-center inline-flex items-center min-h-11 text-[15px] text-accent-text-2 hover:text-accent-text underline underline-offset-2">
                                        Простий договір — 3 сторінки
                                    </Link>
                                </div>
                            </div>

                            <div className="order-3 lg:order-none bg-surface border border-line rounded-card px-5 lg:px-6 py-4 lg:py-5 flex flex-col">
                                <h2 className="m-0 mb-1.5 text-[15px] font-bold">Що входить у файл</h2>
                                {DOC_SECTIONS.map((s, i) => (
                                    <button key={s.title} type="button"
                                            onClick={() => { setPageIndex(QUICK_JUMP[i].page - 1); gTag.event({ action: "preview_page_view", category: "contract_page", label: s.title, params: { page_number: QUICK_JUMP[i].page, ui_source: "quick_jump" } }); }}
                                            className="min-h-11 py-2 flex justify-between items-center gap-3 text-left border-t border-[#F3F0EE] hover:text-accent-text-2">
                                        <span className="flex flex-col">
                                            <span className="text-[15px] font-medium">{s.title}</span>
                                            <span className="lg:hidden text-[13px] text-subtle">{s.desc}</span>
                                        </span>
                                        <span className="text-[13px] text-subtle whitespace-nowrap">{s.pages}</span>
                                    </button>
                                ))}
                            </div>

                            <div className="order-4 lg:order-none bg-surface border border-line rounded-card px-5 lg:px-6 py-4 lg:py-5 flex flex-col gap-2.5">
                                <h2 className="m-0 text-[15px] font-bold">Перед підписанням перевірте</h2>
                                <ul className="m-0 p-0 list-none flex flex-col gap-2.5">
                                    {CHECKLIST.map((item) => (
                                        <li key={item.text} className="flex gap-2.5 items-start text-[14.5px] leading-[1.5]">
                                            <IconCheck />
                                            {item.href ? (
                                                <Link href={item.href}
                                                      onClick={() => gTag.event({ action: "click_checklist_link", category: "contract_page", label: item.href! })}
                                                      className="text-ink underline decoration-line-strong underline-offset-2 hover:text-accent-text-2">
                                                    {item.text}
                                                </Link>
                                            ) : (
                                                <span>{item.text}</span>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </aside>

                        {/* ── Перегляд ── */}
                        <div className="order-2 lg:order-none lg:col-start-1 lg:row-start-1 min-w-0">
                            <ContractPreview index={pageIndex} onIndex={setPageIndex} format={format}
                                             onDownload={() => handleDownload(format, "preview")} downloading={!!downloading || limited} />
                        </div>
                    </div>
                </div>

                {/* ── Норми ЦКУ ── */}
                <section className="flex flex-col gap-4">
                    <h2 className="m-0 text-2xl md:text-[28px] font-bold">Норми ЦКУ, на які варто спертись</h2>
                    <ul className="m-0 p-0 list-none -mx-4 px-4 md:mx-0 md:px-0 flex gap-3 overflow-x-auto [scrollbar-width:none] md:grid md:grid-cols-3 lg:grid-cols-5 md:overflow-visible">
                        {LEGAL_ARTICLES.map((a) => (
                            <li key={a.art} className="shrink-0 w-[220px] md:w-auto bg-surface border border-line rounded-2xl p-[18px] flex flex-col gap-1.5">
                                <span className="text-sm font-bold text-accent-text">{a.art}</span>
                                <span className="text-[15px] leading-[1.5]">{a.note}</span>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* ── Інструменти ── */}
                <section aria-label="Інструменти" className="grid gap-3 md:gap-4 md:grid-cols-2">
                    {crossLinks.map((l) => (
                        <Link key={l.href} href={l.href}
                              onClick={() => gTag.event({ action: l.event, category: "contract_page", label: "cross_link" })}
                              className="group bg-peach-tint rounded-card px-6 py-[22px] no-underline text-ink hover:text-ink flex justify-between items-center gap-4">
                            <span className="flex flex-col gap-1">
                                <span className="text-lg font-bold">{l.title}</span>
                                <span className="text-[15px] text-muted">{l.desc}</span>
                            </span>
                            <span aria-hidden="true" className="text-[22px] transition-transform group-hover:translate-x-1">→</span>
                        </Link>
                    ))}
                </section>

                {/* ── SEO-тексти ── */}
                <section className="grid gap-4 lg:grid-cols-3">
                    <div className="bg-surface border border-line rounded-card p-6 flex flex-col gap-2.5">
                        <h2 className="m-0 text-xl font-bold">Навіщо оформлювати договір оренди письмово</h2>
                        <p className="m-0 text-[15px] leading-[1.65] text-muted">
                            Усна домовленість про оренду не захищає жодну зі сторін: якщо виникне спір про суму
                            застави, строк попередження про виїзд чи стан техніки при заселенні, довести свою
                            правоту без документа майже неможливо. Письмовий договір фіксує ціну, строк, права та
                            обов&#39;язки обох сторін і дає підставу звернутися до суду, якщо умови порушено.
                        </p>
                    </div>
                    <div className="bg-surface border border-line rounded-card p-6 flex flex-col gap-2.5">
                        <h2 className="m-0 text-xl font-bold">Як користуватись цим шаблоном</h2>
                        <p className="m-0 text-[15px] leading-[1.65] text-muted">
                            Завантажте PDF або Word (його можна заповнити на комп&#39;ютері), роздрукуйте у двох примірниках і заповніть порожні поля разом з другою
                            стороною ще до передачі грошей. Зверніть особливу увагу на три моменти:
                        </p>
                        <ul className="m-0 pl-5 list-disc flex flex-col gap-1.5 text-[15px] leading-[1.6] text-[#3D3D4D]">
                            <li><strong>Опис майна (Додаток 1):</strong> зафіксуйте стан техніки та показники лічильників — це головний доказ у разі спору про заставу.</li>
                            <li><strong>Умови застави (п. 4):</strong> пропишіть конкретний строк повернення коштів і підстави для утримання.</li>
                            <li><strong>Порядок зміни ціни (п. 3.4):</strong> переконайтесь, що підвищення оренди можливе лише за письмовою згодою обох сторін.</li>
                        </ul>
                    </div>
                    <div className="bg-peach-tint rounded-card p-6 flex flex-col gap-2.5">
                        <h2 className="m-0 text-xl font-bold">Шаблон — це відправна точка, не заміна юриста</h2>
                        <p className="m-0 text-[15px] leading-[1.65] text-[#3D3D4D]">
                            Документ складено на основі типових норм глави 59 Цивільного кодексу України та
                            охоплює найчастіші ситуації в оренді житла. Але кожна угода індивідуальна: якщо в
                            об&#39;єкті є співвласники, іпотека чи нестандартні умови, перед підписанням варто
                            показати заповнений договір юристу.
                        </p>
                    </div>
                </section>

                {/* ── FAQ ── */}
                <section className="flex flex-wrap gap-4 md:gap-10">
                    <div className="flex-[1_1_280px]">
                        <h2 className="m-0 text-2xl md:text-[30px] font-bold">Часті запитання</h2>
                    </div>
                    <div className="flex-[999_1_560px] min-w-0 flex flex-col gap-2.5">
                        {faqs.map((item) => <FaqItem key={item.q} item={item} />)}
                    </div>
                </section>

                {/* ── Читайте також ── */}
                <section className="flex flex-col gap-4">
                    <h2 className="m-0 text-2xl font-bold">Читайте також</h2>
                    <ul className="m-0 p-0 list-none grid gap-3 md:grid-cols-2">
                        {RELATED_ARTICLES.map((post) => (
                            <li key={post.href}>
                                <Link href={post.href}
                                      onClick={() => gTag.event({ action: "click_related_article", category: "contract_page", label: post.href })}
                                      className="h-full bg-surface border border-line rounded-2xl px-5 py-[18px] flex justify-between gap-4 items-center no-underline text-ink hover:text-ink hover:border-line-strong">
                                    <span className="flex flex-col gap-1">
                                        <span className="text-[13px] font-medium text-accent-text">Гайд</span>
                                        <span className="text-base font-bold">{post.title}</span>
                                        <span className="text-sm text-muted">{post.desc}</span>
                                    </span>
                                    <span aria-hidden="true" className="text-subtle">→</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <nav aria-label="Оренда квартир у містах" className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="text-[15px] text-muted mr-1">Ще шукаєте квартиру? Оренда квартир у містах:</span>
                        {TOP_CITIES.map((c) => (
                            <Link key={c.slug} href={`/misto/${c.slug}`}
                                  onClick={() => gTag.event({ action: "click_city_link", category: "contract_page", label: c.slug })}
                                  className="inline-flex items-center min-h-11 text-[15px] font-medium no-underline text-ink hover:text-accent-text bg-surface border border-line hover:border-peach rounded-full px-4 transition-colors">
                                {c.name}
                            </Link>
                        ))}
                        <Link href="/"
                              onClick={() => gTag.event({ action: "click_city_link", category: "contract_page", label: "home" })}
                              className="inline-flex items-center min-h-11 text-[15px] font-medium text-accent-text-2 hover:text-accent-text underline underline-offset-2 px-1">
                            Усі 22 міста
                        </Link>
                    </nav>
                    <a href="https://t.me/FoxFlat_bot?start=website_contract" target="_blank" rel="noopener noreferrer"
                       data-ga-placement="contract_banner"
                       className={buttonClass("primary", "md", "self-stretch md:self-center mt-2 px-6")}>
                        Знайти квартиру через @FoxFlat_bot
                    </a>
                </section>
            </div>

            {mounted && showDownloadModal && createPortal(
                <DownloadWaitModal secondsLeft={secondsLeft} showManualFallback={showManualFallback} onManual={handleManualDownloadClick} />,
                document.body
            )}
            {mounted && showThanksModal && createPortal(
                <AfterDownloadModal
                    format={lastFormat}
                    onClose={() => setShowThanksModal(false)}
                    onRetry={handleRetry}
                />,
                document.body
            )}
        </main>
    );
}

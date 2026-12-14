"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import HeaderFoxFlat from "@/src/components/HeaderFoxFlat";
import Breadcrumbs from "@/src/components/ui/Breadcrumbs";
import { buttonClass } from "@/src/components/ui/Button";
import {
    DEFAULT_INVENTORY, PREMISES_ELEMENTS, emptyContract,
    type BuildingFee, type Condition, type ContractData, type MeterUtility, type ObjectKind, type Party, type PayMethod,
} from "@/src/lib/contract/data";
import { addMonthsMinusDay, formatDate, parseAmount, uahInWords } from "@/src/lib/contract/format";
import { downloadContract, type ContractFormat } from "@/src/lib/contract/download";
import type { ContractVariant } from "@/src/lib/contract/document";
import { PREFILL_KEY, type BuilderPrefill } from "@/src/components/ContractBuilderLink";
import BuilderPreview from "./BuilderPreview";
import { fillStats, filledInSection, isSection, track } from "./builderAnalytics";
import { CellInput, Chips, Field, Group, Row } from "./BuilderFields";

const STORAGE_KEY = "foxflat_contract_builder_v1";
/** Хто заповнює договір — лише для аналітики, у документ не потрапляє. */
const ROLE_KEY = "foxflat_contract_builder_role";
type Role = "landlord" | "tenant" | "agent";
const ROLES: { label: string; value: Role }[] = [
    { label: "Орендодавець (власник)", value: "landlord" },
    { label: "Орендар", value: "tenant" },
    { label: "Рієлтор / посередник", value: "agent" },
];
/** Повний (9 стор.) чи простий (3 стор.) договір — зберігаємо окремо від даних форми. */
const VARIANT_KEY = "foxflat_contract_builder_variant";
const VARIANTS: { label: string; value: ContractVariant }[] = [
    { label: "Повний — 9 сторінок", value: "full" },
    { label: "Простий — 3 сторінки", value: "simple" },
];
const loadVariant = (): ContractVariant => {
    try {
        return localStorage.getItem(VARIANT_KEY) === "simple" ? "simple" : "full";
    } catch {
        return "full";
    }
};
const loadRole = (): Role | "" => {
    try {
        const r = localStorage.getItem(ROLE_KEY);
        return r === "landlord" || r === "tenant" || r === "agent" ? r : "";
    } catch {
        return "";
    }
};

const STEPS = [
    { id: "parties", title: "Сторони" },
    { id: "object", title: "Квартира" },
    { id: "terms", title: "Строк і оплата" },
    { id: "conditions", title: "Комуналка й умови" },
    { id: "inventory", title: "Опис майна" },
    { id: "download", title: "Завантаження" },
] as const;

type StepId = (typeof STEPS)[number]["id"];

/* ───────────── чернетка в localStorage ───────────── */

/** Накладає збережену чернетку на порожню форму: нові поля з'являються, зайві відкидаються. */
function mergeDraft(base: unknown, saved: unknown): unknown {
    if (Array.isArray(base)) return Array.isArray(saved) ? saved : base;
    if (base && typeof base === "object") {
        const out: Record<string, unknown> = {};
        const s = (saved && typeof saved === "object" ? saved : {}) as Record<string, unknown>;
        for (const k of Object.keys(base)) out[k] = mergeDraft((base as Record<string, unknown>)[k], s[k]);
        return out;
    }
    return typeof saved === typeof base ? saved : base;
}

function loadDraft(): ContractData | null {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const d = mergeDraft(emptyContract(), JSON.parse(raw)) as ContractData;
        d.inventory = d.inventory
            .filter((r) => r && typeof r === "object")
            .map((r) => ({ name: String(r.name ?? ""), qty: String(r.qty ?? ""), state: String(r.state ?? ""), notes: String(r.notes ?? "") }));
        return d;
    } catch {
        return null;
    }
}

function takePrefill(): BuilderPrefill | null {
    try {
        const p = JSON.parse(sessionStorage.getItem(PREFILL_KEY) ?? "null") as BuilderPrefill | null;
        if (!p || typeof p.from !== "string") return null;
        const ok = (n: unknown) => typeof n === "number" && Number.isInteger(n) && n > 0 && n < 1e9;
        return { from: p.from, rent: ok(p.rent) ? p.rent : undefined, deposit: ok(p.deposit) ? p.deposit : undefined };
    } catch {
        return null;
    }
}

const isEmpty = (d: ContractData) => JSON.stringify(d) === JSON.stringify(emptyContract());

/* ───────────── підказки валідації (не блокують) ───────────── */

const digits = (s: string) => s.replace(/\D/g, "");
const warnTaxId = (v: string) => (v.trim() && digits(v).length !== 10 ? "РНОКПП зазвичай має 10 цифр" : null);
const warnIban = (v: string) => {
    const s = v.replace(/\s/g, "").toUpperCase();
    return s && !/^UA\d{27}$/.test(s) ? "Український IBAN: UA і 27 цифр" : null;
};
const warnAmount = (v: string) => (v.trim() && parseAmount(v) === null ? "Лише ціле число гривень, наприклад 15000" : null);
const warnNumber = (v: string) => (v.trim() && !/^\d{1,4}$/.test(v.trim()) ? "Вкажіть число" : null);

/* ───────────── сторінка ───────────── */

export default function ContractBuilderClient({ intro, below }: { intro: ReactNode; below?: ReactNode }) {
    const [data, setData] = useState<ContractData>(emptyContract);
    const [loaded, setLoaded] = useState(false);
    const [step, setStep] = useState(0);
    const [previewOpen, setPreviewOpen] = useState(false);
    const [busy, setBusy] = useState<ContractFormat | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [downloaded, setDownloaded] = useState(false);
    const [role, setRoleState] = useState<Role | "">("");
    const [variant, setVariantState] = useState<ContractVariant>("full");
    const roleParam = () => ({ role: role || "unknown" });
    const [restored, setRestored] = useState(false);
    const [prefilledFrom, setPrefilledFrom] = useState<string | null>(null);
    const previewRef = useRef<HTMLDivElement>(null);
    const mobilePreviewRef = useRef<HTMLDivElement>(null);
    const formTopRef = useRef<HTMLDivElement>(null);
    const stepRef = useRef(0);
    const roleRef = useRef<Role | "">("");
    const variantRef = useRef<ContractVariant>("full");
    const startedRef = useRef(false);
    stepRef.current = step;
    roleRef.current = role;
    variantRef.current = variant;

    const setVariant = (v: ContractVariant | "") => {
        // повторний клік по обраному не скидає вибір: варіант є завжди
        if (!v || v === variant) return;
        setVariantState(v);
        try {
            if (v === "simple") localStorage.setItem(VARIANT_KEY, v);
            else localStorage.removeItem(VARIANT_KEY);
        } catch { /* ignore */ }
        track("builder_variant_select", v, { variant: v, step_number: stepRef.current + 1 });
    };

    const setRole = (r: Role | "") => {
        setRoleState(r);
        try {
            if (r) localStorage.setItem(ROLE_KEY, r);
            else localStorage.removeItem(ROLE_KEY);
        } catch { /* ignore */ }
        track("builder_role_select", r || "cleared", { role: r || "unknown", step_number: stepRef.current + 1 });
    };

    // чернетка: читаємо після монтування (на сервері localStorage немає)
    useEffect(() => {
        const savedRole = loadRole();
        setRoleState(savedRole);
        const savedVariant = loadVariant();
        setVariantState(savedVariant);
        variantRef.current = savedVariant;
        const d = loadDraft();
        if (d && !isEmpty(d)) {
            setData(d);
            setRestored(true);
            startedRef.current = true; // продовження чернетки — не новий старт
            track("builder_draft_restored", "restored", { ...fillStats(d), role: savedRole || "unknown", variant: savedVariant });
        } else {
            // суми з калькулятора — лише в порожню форму, чернетку не перезаписуємо
            const p = takePrefill();
            if (p) {
                const next = emptyContract();
                if (p.rent) next.rent.amount = String(p.rent);
                if (p.deposit) next.deposit.amount = String(p.deposit);
                setData(next);
                setPrefilledFrom(p.from);
                track("builder_prefill_applied", p.from, { placement: p.from, ...fillStats(next) });
            }
        }
        try { sessionStorage.removeItem(PREFILL_KEY); } catch { /* ignore */ }
        setLoaded(true);
    }, []);

    useEffect(() => {
        if (!loaded) return;
        const t = setTimeout(() => {
            try {
                if (isEmpty(data)) localStorage.removeItem(STORAGE_KEY);
                else localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
            } catch { /* приватний режим / переповнене сховище — просто не зберігаємо */ }
        }, 400);
        return () => clearTimeout(t);
    }, [data, loaded]);

    const update = useCallback((fn: (d: ContractData) => void) => {
        if (!startedRef.current) {
            startedRef.current = true;
            track("builder_start", STEPS[stepRef.current].id, { step_number: stepRef.current + 1, role: roleRef.current || "unknown", variant: variantRef.current });
        }
        setData((prev) => {
            const next = structuredClone(prev);
            fn(next);
            return next;
        });
    }, []);

    // прев'ю: прокрутка до розділу поточного кроку (лише всередині панелі, не всієї сторінки)
    const scrollPreview = useCallback((id: StepId, root = previewRef.current, smooth = true) => {
        const box = root?.closest<HTMLElement>("[data-preview-scroll]");
        if (!root || !box) return;
        const target = id === "download" ? null : root.querySelector<HTMLElement>(`[data-anchor="${id}"]`);
        box.scrollTo({ top: target ? target.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 12 : 0, behavior: smooth ? "smooth" : "auto" });
    }, []);

    useEffect(() => { scrollPreview(STEPS[step].id); }, [step, scrollPreview]);

    // мобільне прев'ю: відкривається на розділі поточного кроку, сторінка під ним не прокручується
    useEffect(() => {
        if (!previewOpen) return;
        scrollPreview(STEPS[step].id, mobilePreviewRef.current, false);
        document.body.style.overflow = "hidden";
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setPreviewOpen(false); };
        window.addEventListener("keydown", onKey);
        return () => {
            document.body.style.overflow = "";
            window.removeEventListener("keydown", onKey);
        };
    }, [previewOpen, step, scrollPreview]);

    const goTo = (i: number, uiSource: "next" | "back" | "stepper" | "clear") => {
        const from = STEPS[step].id;
        setStep(i);
        track("builder_step_view", STEPS[i].id, {
            step_number: i + 1,
            ui_source: uiSource,
            from_step: step + 1,
            // скільки полів заповнено на кроці, з якого пішли (показує, які кроки пропускають)
            from_step_filled: isSection(from) ? filledInSection(data, from) : 0,
        });
        // на мобільній — до початку форми
        const top = formTopRef.current;
        if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const clear = () => {
        if (!window.confirm("Очистити всі поля? Чернетку буде видалено з цього браузера.")) return;
        setData(emptyContract());
        setRestored(false);
        setPrefilledFrom(null);
        setDownloaded(false);
        try { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(ROLE_KEY); localStorage.removeItem(VARIANT_KEY); } catch { /* ignore */ }
        setRoleState("");
        setVariantState("full");
        track("builder_clear", STEPS[step].id, { step_number: step + 1, ...fillStats(data) });
        startedRef.current = false;
        goTo(0, "clear");
    };

    const download = async (format: ContractFormat) => {
        if (busy) return;
        setBusy(format);
        setError(null);
        // у аналітику — лише формат і кількості, без жодних введених даних
        const stats = { format, step_number: step + 1, ...fillStats(data), ...roleParam(), variant };
        track("builder_download_click", format, stats);
        try {
            await downloadContract(data, format, variant);
            setDownloaded(true);
            track("builder_download_success", format, stats);
        } catch (e) {
            console.error("contract builder:", e);
            setError("Не вдалося сформувати файл. Перевірте з'єднання й спробуйте ще раз.");
            track("builder_download_error", format, stats);
        } finally {
            setBusy(null);
        }
    };

    const openPreview = () => {
        setPreviewOpen(true);
        track("builder_preview_open", STEPS[step].id, { step_number: step + 1, ...fillStats(data) });
    };

    const cur = STEPS[step];

    return (
        <main className="relative w-full text-ink">
            <HeaderFoxFlat />

            <div className="max-w-container mx-auto px-4 md:px-6 pt-4 md:pt-7 pb-14 md:pb-[72px] flex flex-col gap-6 md:gap-7">
                <Breadcrumbs
                    items={[
                        { name: "Головна", href: "/" },
                        { name: "Договір оренди", href: "/docs/dogovir-orendy" },
                        { name: "Конструктор договору" },
                    ]}
                />

                {intro}

                <ContractSetup role={role} onRole={setRole} variant={variant} onVariant={setVariant} />

                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,560px)_minmax(0,1fr)] lg:items-start">
                    {/* ── Форма ── */}
                    <section ref={formTopRef} aria-label="Заповнення договору" className="scroll-mt-4 bg-surface border border-line rounded-[22px] md:rounded-card shadow-card p-4 md:p-7 flex flex-col gap-6 min-w-0">
                        <Stepper step={step} onPick={(i) => goTo(i, "stepper")} onClear={clear} />

                        {prefilledFrom && step === 0 && (
                            <p className="m-0 text-sm text-muted bg-page rounded-[14px] px-4 py-3">
                                Суму оренди й застави ми перенесли з калькулятора — їх видно на кроці «Строк і оплата».
                            </p>
                        )}

                        {restored && step === 0 && (
                            <p className="m-0 text-sm text-muted bg-page rounded-[14px] px-4 py-3">
                                Ми відновили вашу чернетку з цього браузера. Почати заново — кнопка «Очистити» вгорі форми.
                            </p>
                        )}

                        <div className="flex flex-col gap-7">
                            {cur.id === "parties" && <StepParties data={data} update={update} />}
                            {cur.id === "object" && <StepObject data={data} update={update} simple={variant === "simple"} />}
                            {cur.id === "terms" && <StepTerms data={data} update={update} simple={variant === "simple"} />}
                            {cur.id === "conditions" && <StepConditions data={data} update={update} simple={variant === "simple"} />}
                            {cur.id === "inventory" && <StepInventory data={data} update={update} simple={variant === "simple"} />}
                            {cur.id === "download" && (
                                <StepDownload busy={busy} error={error} downloaded={downloaded} onDownload={download} simple={variant === "simple"} showBot={role !== "landlord" && role !== "agent"} />
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 pt-5 border-t border-line">
                            {step > 0 && (
                                <button type="button" onClick={() => goTo(step - 1, "back")} className={buttonClass("secondary", "md", "h-12")}>
                                    ← Назад
                                </button>
                            )}
                            {step < STEPS.length - 1 && (
                                <button type="button" onClick={() => goTo(step + 1, "next")} className={buttonClass("primary", "md", "h-12 flex-1 sm:flex-none")}>
                                    {step === STEPS.length - 2 ? "До завантаження →" : "Далі →"}
                                </button>
                            )}
                            <button type="button" onClick={openPreview} className="lg:hidden h-12 px-2 text-[15px] font-medium text-accent-text-2 underline underline-offset-2">
                                Переглянути документ
                            </button>
                        </div>

                        <p className="m-0 -mt-2 text-[13px] leading-relaxed text-subtle">
                            🔒 Дані не надсилаються на сервер: договір формується у вашому браузері, а чернетка зберігається лише на цьому пристрої.
                            Будь-яке поле можна лишити порожнім — у документі буде лінія, щоб дописати від руки.
                        </p>
                    </section>

                    {/* ── Прев'ю (з lg) ── */}
                    <aside aria-label="Перегляд документа" className="hidden lg:flex flex-col gap-3 sticky top-4">
                        <div className="flex items-center justify-between gap-3 px-1">
                            <span className="text-[15px] font-bold">Перегляд договору</span>
                            <span className="text-[13px] text-subtle">
                                <mark className="bg-peach-tint text-ink rounded px-1">так</mark> позначено ваші дані
                            </span>
                        </div>
                        <div data-preview-scroll className="bg-surface border border-line rounded-card shadow-card overflow-y-auto max-h-[calc(100vh-6rem)] px-8 py-7">
                            <BuilderPreview ref={previewRef} data={data} variant={variant} />
                        </div>
                    </aside>
                </div>

                {below}
            </div>

            {/* ── Прев'ю на мобільній: на весь екран ── */}
            {previewOpen && (
                <div role="dialog" aria-modal="true" aria-label="Перегляд договору" className="lg:hidden fixed inset-0 z-[60] bg-page flex flex-col">
                    <div className="flex items-center justify-between gap-3 px-4 h-14 border-b border-line bg-surface">
                        <span className="font-bold">Перегляд договору</span>
                        <button type="button" onClick={() => setPreviewOpen(false)} className={buttonClass("secondary", "sm")}>
                            Закрити
                        </button>
                    </div>
                    <div data-preview-scroll className="flex-1 overflow-y-auto p-3">
                        <div className="bg-surface border border-line rounded-[18px] px-4 py-5">
                            <BuilderPreview ref={mobilePreviewRef} data={data} variant={variant} narrow />
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}

/* ───────────── кроки ───────────── */

function Stepper({ step, onPick, onClear }: { step: number; onPick: (i: number) => void; onClear: () => void }) {
    return (
        // «Очистити» — у рядку з «Крок N з M», над кроками
        <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-3">
                <p className="m-0 flex-1 min-w-0 text-xs font-bold uppercase tracking-[0.06em] text-accent-text">
                    Крок {step + 1} з {STEPS.length} · {STEPS[step].title}
                </p>
                <button type="button" onClick={onClear} className="shrink-0 h-9 px-1 text-[15px] text-subtle hover:text-ink underline underline-offset-2">
                    Очистити
                </button>
            </div>
            <nav aria-label="Кроки">
                <ol className="m-0 p-0 list-none flex gap-1.5 overflow-x-auto [scrollbar-width:none] sm:flex-wrap">
                    {STEPS.map((s, i) => {
                        const on = i === step;
                        return (
                            <li key={s.id} className="shrink-0">
                                <button
                                    type="button"
                                    onClick={() => onPick(i)}
                                    aria-current={on ? "step" : undefined}
                                    className={`h-9 px-3 rounded-full text-sm font-medium border transition-colors flex items-center gap-1.5 ${
                                        on ? "bg-ink text-white border-ink" : "bg-surface text-ink border-line-strong hover:border-ink"
                                    }`}
                                >
                                    <span className={`tabular-nums ${on ? "text-accent" : "text-subtle"}`}>{i + 1}</span>
                                    <span className={on ? "" : "hidden sm:inline"}>{s.title}</span>
                                </button>
                            </li>
                        );
                    })}
                </ol>
            </nav>
        </div>
    );
}

type StepProps = { data: ContractData; update: (fn: (d: ContractData) => void) => void; simple?: boolean };

function PartyFields({ who, data, update }: StepProps & { who: "landlord" | "tenant" }) {
    const p = data[who];
    const set = (k: keyof Party) => (v: string) => update((d) => { d[who][k] = v; });
    return (
        <>
            <Field label="ПІБ" value={p.name} onChange={set("name")} placeholder="Прізвище Ім'я По батькові" />
            <Field
                label="Паспорт / ID-картка"
                value={p.doc}
                onChange={set("doc")}
                placeholder="серія, номер, ким і коли виданий"
            />
            <Row>
                <Field label="РНОКПП (ІПН)" value={p.taxId} onChange={set("taxId")} inputMode="numeric" maxLength={12} warn={warnTaxId(p.taxId)} />
                <Field label="Телефон" type="tel" value={p.phone} onChange={set("phone")} inputMode="tel" placeholder="+380" />
            </Row>
            <Field label="Email" type="email" value={p.email} onChange={set("email")} inputMode="email" />
        </>
    );
}

/** Вибір, що стосується всього договору, — окремо від кроків, тож доступний на кожному з них. */
function ContractSetup({ role, onRole, variant, onVariant }: {
    role: Role | "";
    onRole: (r: Role | "") => void;
    variant: ContractVariant;
    onVariant: (v: ContractVariant | "") => void;
}) {
    return (
        <section aria-label="Вибір договору" className="bg-surface border border-line rounded-[22px] md:rounded-card shadow-card p-4 md:p-7 grid gap-6 lg:gap-10 lg:grid-cols-2 lg:items-start">
            <Chips<ContractVariant>
                label="Який договір складаємо?"
                options={VARIANTS}
                value={variant}
                onChange={onVariant}
                hint={variant === "simple"
                    ? "Коротко: сторони, квартира, строк, оплата, застава, обов'язки, розірвання + акт прийому-передачі з описом майна. Без пені, кадастрового номера й правової довідки."
                    : "Детально: пеня, умови розірвання з компенсацією, опис майна, акти прийому-передачі й повернення, правова довідка."}
            />
            <Chips<Role>
                label="Хто ви в цьому договорі?"
                options={ROLES}
                value={role}
                onChange={onRole}
                hint="Необов'язково. Це лише для нашої статистики — у договір не потрапляє."
            />
        </section>
    );
}

function StepParties({ data, update }: StepProps) {
    return (
        <>
            <Group title="Де й коли підписуєте">
                <Row>
                    <Field label="Місто" value={data.city} onChange={(v) => update((d) => { d.city = v; })} placeholder="Київ" />
                    <Field label="Дата договору" type="date" value={data.date} onChange={(v) => update((d) => { d.date = v; })} />
                </Row>
            </Group>
            <Group title="Орендодавець" note="Власник квартири.">
                <PartyFields who="landlord" data={data} update={update} />
            </Group>
            <Group title="Орендар" note="Той, хто винаймає житло.">
                <PartyFields who="tenant" data={data} update={update} />
            </Group>
        </>
    );
}

function StepObject({ data, update, simple }: StepProps) {
    const o = data.object;
    const set = (k: keyof ContractData["object"]) => (v: string) => update((d) => { (d.object[k] as string) = v; });
    return (
        <>
            <Group title="Об'єкт">
                <Chips<Exclude<ObjectKind, "">>
                    label="Що здається"
                    options={[{ label: "Квартира", value: "квартира" }, { label: "Кімната", value: "кімната" }]}
                    value={o.kind}
                    onChange={(v) => update((d) => { d.object.kind = v; })}
                />
                <Row>
                    <Field label="Місто" value={o.city} onChange={set("city")} placeholder={data.city || "Київ"} />
                    <Field label="Вулиця" value={o.street} onChange={set("street")} />
                </Row>
                {/* у простому договорі немає поверху, житлової площі й кадастрового номера */}
                <Row cols={simple ? 2 : 4}>
                    <Field label="Будинок" value={o.building} onChange={set("building")} />
                    <Field label="Квартира" value={o.apartment} onChange={set("apartment")} />
                    {!simple && <Field label="Поверх" value={o.floor} onChange={set("floor")} inputMode="numeric" />}
                    {!simple && <Field label="Поверхів" value={o.floors} onChange={set("floors")} inputMode="numeric" />}
                </Row>
                <Row cols={simple ? 2 : 3}>
                    <Field label="Загальна площа, м²" value={o.areaTotal} onChange={set("areaTotal")} inputMode="decimal" />
                    {!simple && <Field label="Житлова, м²" value={o.areaLiving} onChange={set("areaLiving")} inputMode="decimal" />}
                    <Field label="Кімнат" value={o.rooms} onChange={set("rooms")} inputMode="numeric" />
                </Row>
                {!simple && <Field label="Кадастровий номер" value={o.cadastral} onChange={set("cadastral")} hint="Необов'язково; для квартир часто відсутній." />}
            </Group>
            <Group title="Право власності та мешканці">
                <Field
                    label="Підстава права власності (п. 1.2)"
                    value={o.ownershipDoc}
                    onChange={set("ownershipDoc")}
                    placeholder="Витяг з Державного реєстру речових прав № …"
                    hint="Свідоцтво про право власності або витяг з реєстру — попросіть показати оригінал."
                />
                <Field
                    label="Хто проживатиме (п. 1.4)"
                    value={data.residents}
                    onChange={(v) => update((d) => { d.residents = v; })}
                    placeholder="ПІБ, кількість осіб"
                />
            </Group>
        </>
    );
}

function StepTerms({ data, update, simple }: StepProps) {
    const { term, rent, deposit } = data;
    const months = Number(term.months);
    const autoEnd = term.start ? addMonthsMinusDay(term.start, months) : null;
    const rentWords = uahInWords(rent.amount);
    const depWords = uahInWords(deposit.amount);
    return (
        <>
            <Group title="Строк оренди">
                <Row cols={2}>
                    <Field label="На скільки місяців" value={term.months} onChange={(v) => update((d) => { d.term.months = v; })} inputMode="numeric" placeholder="11" warn={warnNumber(term.months)} />
                    <Field label="Початок оренди" type="date" value={term.start} onChange={(v) => update((d) => { d.term.start = v; })} />
                </Row>
                <Field
                    label="Дата закінчення"
                    type="date"
                    value={term.end}
                    onChange={(v) => update((d) => { d.term.end = v; })}
                    hint={term.end ? "Вказано вручну. Очистіть поле, щоб рахувати автоматично."
                        : autoEnd ? `Автоматично: ${formatDate(autoEnd)} Змініть, якщо потрібно.`
                            : "Порахуємо самі з початку й кількості місяців."}
                />
            </Group>
            <Group title="Орендна плата">
                <Row>
                    <Field label="Сума на місяць, грн" value={rent.amount} onChange={(v) => update((d) => { d.rent.amount = v; })} inputMode="numeric" placeholder="15000" warn={warnAmount(rent.amount)} hint={rentWords ? `Прописом: ${rentWords}` : undefined} />
                    <Field label="Платити не пізніше … числа" value={rent.payDay} onChange={(v) => update((d) => { d.rent.payDay = v; })} inputMode="numeric" placeholder="5" warn={warnNumber(rent.payDay)} />
                </Row>
                <Chips<Exclude<PayMethod, "">>
                    label="Як платити"
                    options={[
                        { label: "Готівкою", value: "cash" },
                        { label: "Переказом на рахунок", value: "transfer" },
                        { label: "Обидва способи", value: "both" },
                    ]}
                    value={rent.method}
                    onChange={(v) => update((d) => { d.rent.method = v; })}
                />
                {rent.method !== "cash" && (
                    <Field label="IBAN орендодавця" value={rent.iban} onChange={(v) => update((d) => { d.rent.iban = v; })} placeholder="UA00 0000 0000 0000 0000 0000 0000 0" warn={warnIban(rent.iban)} />
                )}
                {!simple && <Row>
                    <Field label="Пеня після … днів прострочення" value={rent.lateDays} onChange={(v) => update((d) => { d.rent.lateDays = v; })} inputMode="numeric" placeholder="5" warn={warnNumber(rent.lateDays)} />
                    <Field label="Пеня, % від боргу за день" value={rent.penaltyPct} onChange={(v) => update((d) => { d.rent.penaltyPct = v; })} inputMode="decimal" placeholder="0,1" />
                </Row>}
            </Group>
            <Group title="Застава (забезпечувальний платіж)">
                <Row>
                    <Field label="Сума застави, грн" value={deposit.amount} onChange={(v) => update((d) => { d.deposit.amount = v; })} inputMode="numeric" placeholder="15000" warn={warnAmount(deposit.amount)} hint={depWords ? `Прописом: ${depWords}` : undefined} />
                    <Field label="Повернути протягом … робочих днів" value={deposit.returnDays} onChange={(v) => update((d) => { d.deposit.returnDays = v; })} inputMode="numeric" placeholder="5" warn={warnNumber(deposit.returnDays)} />
                </Row>
            </Group>
        </>
    );
}

const METER_OPTIONS: { label: string; value: Exclude<MeterUtility, ""> }[] = [
    { label: "Орендар за лічильником", value: "tenant" },
    { label: "Включено в оренду", value: "included" },
];

function StepConditions({ data, update, simple }: StepProps) {
    const u = data.utilities;
    const meter = (k: "electricity" | "gas" | "water", label: string) => (
        <Chips<Exclude<MeterUtility, "">> label={label} options={METER_OPTIONS} value={u[k]} onChange={(v) => update((d) => { d.utilities[k] = v; })} />
    );
    return (
        <>
            <Group title={simple ? "Хто платить комунальні (п. 3.3)" : "Хто платить комунальні (п. 5.1)"} note="Не обрано — у договорі лишаться обидва квадратики, щоб позначити від руки.">
                {meter("electricity", "Електроенергія")}
                {meter("gas", "Газ")}
                {meter("water", "Холодна / гаряча вода")}
                <Chips<Exclude<MeterUtility, "">>
                    label="Інтернет / TV"
                    options={[{ label: "Орендар самостійно", value: "tenant" }, { label: "Включено в оренду", value: "included" }]}
                    value={u.internet}
                    onChange={(v) => update((d) => { d.utilities.internet = v; })}
                />
                <Chips<Exclude<BuildingFee, "">>
                    label="Обслуговування будинку (ОСББ / ЖЕК)"
                    options={[{ label: "Орендар", value: "tenant" }, { label: "Орендодавець", value: "landlord" }]}
                    value={u.building}
                    onChange={(v) => update((d) => { d.utilities.building = v; })}
                />
            </Group>
            <Group title={simple ? "Стан квартири (акт прийому-передачі)" : "Стан квартири (п. 7.1)"}>
                <Chips<Exclude<Condition, "">>
                    label="Стан на момент передачі"
                    options={[
                        { label: "Добрий", value: "добрий" },
                        { label: "Задовільний", value: "задовільний" },
                        { label: "Потребує поточного ремонту", value: "потребує поточного ремонту" },
                    ]}
                    value={data.condition}
                    onChange={(v) => update((d) => { d.condition = v; })}
                />
            </Group>
            {!simple && <Group title="Дострокове розірвання (розд. 8)">
                <Row>
                    <Field
                        label="Попередити за … днів (п. 8.3)"
                        value={data.termination.noticeDays}
                        onChange={(v) => update((d) => { d.termination.noticeDays = v; })}
                        inputMode="numeric"
                        placeholder="30"
                        warn={warnNumber(data.termination.noticeDays)}
                        hint="Якщо орендар розриває через порушення з боку власника."
                    />
                    <Field
                        label="Компенсація орендарю, грн (п. 8.4)"
                        value={data.termination.compensation}
                        onChange={(v) => update((d) => { d.termination.compensation = v; })}
                        inputMode="numeric"
                        warn={warnAmount(data.termination.compensation)}
                        hint="Якщо власник розриває без підстав."
                    />
                </Row>
            </Group>}
        </>
    );
}

function StepInventory({ data, update, simple }: StepProps) {
    const inv = data.inventory;
    const setInv = (i: number, k: keyof ContractData["inventory"][number]) => (v: string) => update((d) => { d.inventory[i][k] = v; });
    const customised = JSON.stringify(inv.map((r) => r.name)) !== JSON.stringify(DEFAULT_INVENTORY);
    return (
        <>
            <Group title="Стан приміщення" note={simple ? "Опишіть, як є: подряпини, сколи, плями. Це захищає заставу при виїзді. Якщо залишити порожнім, в акті буде рядок для зауважень від руки." : "Опишіть, як є: подряпини, сколи, плями. Це захищає заставу при виїзді."}>
                <div className="flex flex-col gap-3">
                    {PREMISES_ELEMENTS.map((el) => (
                        <div key={el} className="grid gap-2 sm:grid-cols-[150px_minmax(0,1fr)_minmax(0,1.3fr)] sm:items-center">
                            <span className="text-[15px] font-medium">{el}</span>
                            <CellInput label={`${el}: стан`} placeholder="Стан" value={data.premises[el]?.state ?? ""} onChange={(v) => update((d) => { d.premises[el] = { ...d.premises[el], state: v }; })} />
                            <CellInput label={`${el}: примітки`} placeholder="Примітки" value={data.premises[el]?.notes ?? ""} onChange={(v) => update((d) => { d.premises[el] = { ...d.premises[el], notes: v }; })} />
                        </div>
                    ))}
                </div>
            </Group>

            <Group title="Майно, що передається" note={`Рядки з порожньою назвою не потрапляють у документ. Під списком завжди лишаються ${simple ? "3 порожні рядки" : "6 порожніх рядків"} для ручного запису.`}>
                <div className="flex flex-col gap-3">
                    {inv.map((r, i) => (
                        <div key={i} className="grid gap-2 grid-cols-[minmax(0,1fr)_64px_44px] sm:grid-cols-[minmax(0,1.4fr)_64px_minmax(0,1fr)_minmax(0,1fr)_44px] items-center pb-3 border-b border-[#F3F0EE] sm:pb-0 sm:border-0">
                            <CellInput label={`Рядок ${i + 1}: найменування`} placeholder="Найменування" value={r.name} onChange={setInv(i, "name")} />
                            <CellInput label={`Рядок ${i + 1}: кількість`} placeholder="К-сть" inputMode="numeric" value={r.qty} onChange={setInv(i, "qty")} className="text-center" />
                            <button
                                type="button"
                                aria-label={`Видалити рядок ${r.name || i + 1}`}
                                onClick={() => update((d) => { d.inventory.splice(i, 1); })}
                                className="sm:order-last h-11 w-11 rounded-[10px] text-subtle hover:text-ink hover:bg-page text-xl"
                            >
                                ×
                            </button>
                            <CellInput label={`Рядок ${i + 1}: стан`} placeholder="Стан" value={r.state} onChange={setInv(i, "state")} className="col-span-2 sm:col-span-1" />
                            <CellInput label={`Рядок ${i + 1}: примітки`} placeholder="Примітки" value={r.notes} onChange={setInv(i, "notes")} className="col-span-3 sm:col-span-1" />
                        </div>
                    ))}
                </div>
                <div className="flex flex-wrap gap-3">
                    <button type="button" onClick={() => update((d) => { d.inventory.push({ name: "", qty: "", state: "", notes: "" }); })} className={buttonClass("secondary", "sm")}>
                        + Додати рядок
                    </button>
                    {customised && (
                        <button
                            type="button"
                            onClick={() => update((d) => { d.inventory = DEFAULT_INVENTORY.map((name) => ({ name, qty: "", state: "", notes: "" })); })}
                            className="h-11 px-2 text-[15px] text-subtle hover:text-ink underline underline-offset-2"
                        >
                            Повернути стандартний перелік
                        </button>
                    )}
                </div>
            </Group>

            <Group title="Показники лічильників">
                <Row>
                    <Field label="Електрика — день, кВт·год" value={data.meters.elDay} onChange={(v) => update((d) => { d.meters.elDay = v; })} inputMode="decimal" />
                    <Field label="Електрика — ніч, кВт·год" value={data.meters.elNight} onChange={(v) => update((d) => { d.meters.elNight = v; })} inputMode="decimal" />
                </Row>
                <Row cols={3}>
                    <Field label="Газ, м³" value={data.meters.gas} onChange={(v) => update((d) => { d.meters.gas = v; })} inputMode="decimal" />
                    <Field label="Холодна вода, м³" value={data.meters.coldWater} onChange={(v) => update((d) => { d.meters.coldWater = v; })} inputMode="decimal" />
                    <Field label="Гаряча вода, м³" value={data.meters.hotWater} onChange={(v) => update((d) => { d.meters.hotWater = v; })} inputMode="decimal" />
                </Row>
            </Group>

            <Group title="Ключі (акт прийому-передачі)">
                <div className="max-w-[220px]">
                    <Field label="Кількість ключів, шт." value={data.keys} onChange={(v) => update((d) => { d.keys = v; })} inputMode="numeric" warn={warnNumber(data.keys)} />
                </div>
            </Group>
        </>
    );
}

function StepDownload({
    busy, error, downloaded, onDownload, showBot, simple,
}: {
    simple?: boolean;
    busy: ContractFormat | null;
    error: string | null;
    downloaded: boolean;
    onDownload: (f: ContractFormat) => void;
    /** Бот потрібен тим, хто шукає житло, — власнику й рієлтору картку не показуємо. */
    showBot: boolean;
}) {
    return (
        <>
            <Group title="Завантажте договір" note={simple ? "Простий договір і акт прийому-передачі з описом майна — 3 сторінки одним файлом. Роздрукуйте у двох примірниках." : "Договір, опис майна, акт прийому-передачі, акт повернення і правова довідка — одним файлом. Роздрукуйте у двох примірниках."}>
                <div className="grid gap-3 sm:grid-cols-2">
                    <button type="button" disabled={!!busy} onClick={() => onDownload("pdf")} className={buttonClass("primary", "lg", "w-full")}>
                        {busy === "pdf" ? "Формуємо PDF…" : "Завантажити PDF"}
                    </button>
                    <button type="button" disabled={!!busy} onClick={() => onDownload("docx")} className={buttonClass("secondary", "lg", "w-full")}>
                        {busy === "docx" ? "Формуємо Word…" : "Завантажити Word"}
                    </button>
                </div>
                <p className="m-0 text-[13px] leading-relaxed text-subtle">
                    PDF — щоб одразу друкувати. Word — якщо хочете ще щось змінити в тексті.
                </p>
                {error && <p role="alert" className="m-0 text-sm text-[#B42318]">{error}</p>}
            </Group>

            {downloaded && showBot && (
                <section className="bg-peach-tint rounded-[18px] md:rounded-card p-4 md:p-6 flex flex-col gap-3">
                    <h2 className="m-0 text-base md:text-lg font-bold">Ще шукаєте квартиру?</h2>
                    <p className="m-0 text-[15px] leading-[1.55] text-muted">
                        🏠 FoxFlat моніторить платформи кожні 15 хвилин і надсилає в Telegram нові оголошення за вашими фільтрами.
                    </p>
                    <a
                        href="https://t.me/FoxFlat_bot?start=website_contract_builder"
                        target="_blank"
                        rel="noopener noreferrer"
                        data-ga-placement="contract_builder_done"
                        className={buttonClass("primary", "md", "w-full sm:w-auto h-12 text-[15px]")}
                    >
                        Запустити @FoxFlat_bot
                    </a>
                </section>
            )}

            <p className="m-0 text-[13px] leading-relaxed text-subtle">
                ⚠ Шаблон є зразком і не замінює юридичну консультацію. Перед підписанням перевірте документи власника й за потреби покажіть договір юристу.
            </p>
        </>
    );
}

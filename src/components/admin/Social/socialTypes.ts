// Контент-план соцмереж. Колекція Firestore `socialMaterials`:
// один документ — один матеріал (відео, слайди), всередині — публікації по мережах.

export const SOCIAL_COLLECTION = "socialMaterials";

export const NETWORKS = [
    { key: "instagram", label: "Instagram", short: "IG" },
    { key: "tiktok", label: "TikTok", short: "TT" },
    { key: "facebook", label: "Facebook", short: "FB" },
    { key: "telegram", label: "Telegram", short: "TG" },
] as const;

export const FORMATS = [
    { key: "reels", label: "Reels / відео" },
    { key: "carousel", label: "Карусель" },
    { key: "post", label: "Пост" },
    { key: "stories", label: "Сторіз" },
] as const;

export const RUBRICS = [
    { key: "tips", label: "Поради" },
    { key: "tactics", label: "Тактика" },
    { key: "contract", label: "Договір" },
    { key: "city", label: "Місто" },
    { key: "product", label: "Продукт" },
    { key: "engagement", label: "Залучення" },
    { key: "holiday", label: "Свято" },
] as const;

/** Статус виробництва матеріалу. */
export const PROD_STATUSES = [
    { key: "idea", label: "Ідея", cls: "bg-neutral-700/60 text-neutral-200", bar: "border-l-neutral-400" },
    { key: "in_progress", label: "В роботі", cls: "bg-amber-500/20 text-amber-300", bar: "border-l-amber-400" },
    { key: "ready", label: "Готово", cls: "bg-emerald-500/20 text-emerald-300", bar: "border-l-emerald-400" },
] as const;

/** Статус публікації в конкретній мережі. */
export const PUB_STATUSES = [
    { key: "draft", label: "Чернетка", hint: "ще не поставлено в планувальник мережі", cls: "bg-neutral-700/60 text-neutral-200" },
    { key: "scheduled", label: "Заплановано", hint: "стоїть у планувальнику мережі", cls: "bg-violet-500/20 text-violet-300" },
    { key: "published", label: "Опубліковано", hint: "вже вийшло", cls: "bg-sky-500/20 text-sky-300" },
    { key: "cancelled", label: "Скасовано", hint: "не виходить", cls: "bg-red-500/15 text-red-300 line-through" },
] as const;

export type NetworkKey = (typeof NETWORKS)[number]["key"];
export type FormatKey = (typeof FORMATS)[number]["key"];
export type RubricKey = (typeof RUBRICS)[number]["key"];
export type ProdStatus = (typeof PROD_STATUSES)[number]["key"];
export type PubStatus = (typeof PUB_STATUSES)[number]["key"];

export interface Placement {
    id: string;
    network: NetworkKey;
    /** "YYYY-MM-DD" або "" — дата ще не визначена. */
    date: string;
    status: PubStatus;
    /** Підпис саме для цієї мережі. */
    caption: string;
    /** Посилання на готові файли саме для цієї мережі (папка на Google Drive). */
    media: string;
}

export interface Material {
    id: string;
    /** Короткий код: P7, R1, TT05… */
    code: string;
    title: string;
    format: FormatKey;
    rubric: RubricKey;
    status: ProdStatus;
    /** "YYYY-MM" — місяць плану; "" — загальний беклог. */
    month: string;
    hook: string;
    notes: string;
    /** Шлях до файлу або посилання. */
    asset: string;
    placements: Placement[];
    createdAt?: string;
    updatedAt?: string;
}

export type MaterialInput = Omit<Material, "id" | "createdAt" | "updatedAt">;

// ── Нормалізація (форма, імпорт, дані з Firestore) ─────────────────────────

const pick = <T extends string>(value: unknown, allowed: readonly { key: T }[], fallback: T): T =>
    allowed.some((a) => a.key === value) ? (value as T) : fallback;

const str = (v: unknown, max: number) => String(v ?? "").slice(0, max);

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export const newId = () => Math.random().toString(36).slice(2, 10);

export function normalizePlacement(raw: Record<string, unknown>): Placement {
    return {
        id: str(raw.id, 20) || newId(),
        network: pick(raw.network, NETWORKS, "instagram"),
        date: DATE_RE.test(String(raw.date ?? "")) ? String(raw.date) : "",
        status: pick(raw.status, PUB_STATUSES, "draft"),
        caption: str(raw.caption, 2200),
        media: str(raw.media, 500),
    };
}

/** Приводить довільний об'єкт до валідного матеріалу. Одна публікація на мережу. */
export function normalizeMaterial(raw: Record<string, unknown>): MaterialInput {
    const seen = new Set<string>();
    const placements = (Array.isArray(raw.placements) ? raw.placements : [])
        .filter((p): p is Record<string, unknown> => !!p && typeof p === "object")
        .map(normalizePlacement)
        .filter((p) => {
            if (seen.has(p.network)) return false;
            seen.add(p.network);
            return true;
        });

    let month = MONTH_RE.test(String(raw.month ?? "")) ? String(raw.month) : "";
    // Без місяця, але з датою публікації — місяць за найранішою датою.
    if (!month) month = placements.map((p) => p.date).filter(Boolean).sort()[0]?.slice(0, 7) ?? "";

    return {
        code: str(raw.code, 20),
        title: str(raw.title, 200),
        format: pick(raw.format, FORMATS, "post"),
        rubric: pick(raw.rubric, RUBRICS, "tips"),
        status: pick(raw.status, PROD_STATUSES, "idea"),
        month,
        hook: str(raw.hook, 300),
        notes: str(raw.notes, 4000),
        asset: str(raw.asset, 500),
        placements,
    };
}

export const emptyMaterial = (month = ""): MaterialInput => ({
    code: "",
    title: "",
    format: "reels",
    rubric: "tips",
    status: "idea",
    month,
    hook: "",
    notes: "",
    asset: "",
    placements: [],
});

export const emptyPlacement = (network: NetworkKey, date = ""): Placement => ({
    id: newId(),
    network,
    date,
    status: "draft",
    caption: "",
    media: "",
});

/** Чи рядок — посилання, яке можна відкрити. */
export const isUrl = (s: string) => /^https?:\/\//i.test(s.trim());

/** Посилання на файли публікації: своє, інакше — посилання матеріалу. */
export const mediaUrl = (m: Pick<Material, "asset">, p?: Pick<Placement, "media">) =>
    p && isUrl(p.media) ? p.media.trim() : isUrl(m.asset) ? m.asset.trim() : "";

// ── Запити до даних ────────────────────────────────────────────────────────

/** Публікація «жива»: не скасована й ще не вийшла. */
export const isOpen = (p: Placement) => p.status === "draft" || p.status === "scheduled";

/** Матеріал стосується місяця: його місяць плану або хоч одна публікація в цьому місяці. */
export const inMonth = (m: Material, month: string) =>
    m.month === month || m.placements.some((p) => p.date.startsWith(month));

/** Загальний беклог: без місяця й без жодної дати. */
export const isGeneralBacklog = (m: Material) => !m.month && !m.placements.some((p) => p.date);

/** Готово, але десь ще не заплановано: немає публікацій або є чернетка. */
export const isReadyNotScheduled = (m: Material) =>
    m.status === "ready" && (m.placements.length === 0 || m.placements.some((p) => p.status === "draft"));

/** Дата публікації за ≤ days днів (або вже минула), а матеріал не готовий. */
export function isAtRisk(m: Material, days = 7) {
    if (m.status === "ready") return false;
    const limit = isoPlusDays(days);
    return m.placements.some((p) => isOpen(p) && !!p.date && p.date <= limit);
}

export const dedupeKey = (m: { month: string; code: string }) => `${m.month}|${m.code}`;

// ── Підписи й дати ─────────────────────────────────────────────────────────

export const labelOf = <T extends string>(list: readonly { key: T; label: string }[], key: T) =>
    list.find((i) => i.key === key)?.label ?? key;

export const netShort = (k: NetworkKey) => NETWORKS.find((n) => n.key === k)?.short ?? k;

const pad = (n: number) => String(n).padStart(2, "0");

export function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function isoPlusDays(days: number) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const MONTH_NAMES = [
    "Січень", "Лютий", "Березень", "Квітень", "Травень", "Червень",
    "Липень", "Серпень", "Вересень", "Жовтень", "Листопад", "Грудень",
];

export function monthLabel(month: string) {
    if (!month) return "Без місяця";
    const [y, m] = month.split("-").map(Number);
    return `${MONTH_NAMES[m - 1]} ${y}`;
}

export function shiftMonth(month: string, delta: number) {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

export function currentMonth() {
    return todayIso().slice(0, 7);
}

const WEEKDAYS = ["Нд", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];

export function dateLabel(date: string) {
    if (!date) return "без дати";
    const [y, m, d] = date.split("-").map(Number);
    const wd = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
    return `${wd} ${pad(d)}.${pad(m)}`;
}

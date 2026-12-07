// Контент-план соцмереж: колекція Firestore `socialPosts`, один документ — один пост.

export const SOCIAL_COLLECTION = "socialPosts";

export const NETWORKS = [
    { key: "instagram", label: "Instagram", short: "IG" },
    { key: "tiktok", label: "TikTok", short: "TT" },
    { key: "facebook", label: "Facebook", short: "FB" },
    { key: "telegram", label: "Telegram", short: "TG" },
] as const;

export const FORMATS = [
    { key: "reels", label: "Reels" },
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

export const STATUSES = [
    { key: "idea", label: "Ідея", cls: "bg-neutral-700/60 text-neutral-200" },
    { key: "in_progress", label: "В роботі", cls: "bg-amber-500/20 text-amber-300" },
    { key: "ready", label: "Готово", cls: "bg-sky-500/20 text-sky-300" },
    { key: "scheduled", label: "Заплановано", cls: "bg-violet-500/20 text-violet-300" },
    { key: "published", label: "Опубліковано", cls: "bg-emerald-500/20 text-emerald-300" },
    { key: "cancelled", label: "Скасовано", cls: "bg-red-500/15 text-red-300 line-through" },
] as const;

export type NetworkKey = (typeof NETWORKS)[number]["key"];
export type FormatKey = (typeof FORMATS)[number]["key"];
export type RubricKey = (typeof RUBRICS)[number]["key"];
export type StatusKey = (typeof STATUSES)[number]["key"];

export interface SocialPost {
    id: string;
    /** "YYYY-MM". З датою — похідне від неї; без дати — беклог місяця; "" — загальний беклог. */
    month: string;
    /** "YYYY-MM-DD" або "" — пост у беклозі (місяця або загальному). */
    date: string;
    /** Короткий код з плану: P1, R4, C2, S03… */
    code: string;
    title: string;
    networks: NetworkKey[];
    format: FormatKey;
    rubric: RubricKey;
    status: StatusKey;
    hook: string;
    caption: string;
    notes: string;
    /** Шлях до креативу або посилання. */
    asset: string;
    createdAt?: string;
    updatedAt?: string;
}

export type SocialPostInput = Omit<SocialPost, "id" | "createdAt" | "updatedAt">;

const pick = <T extends string>(value: unknown, allowed: readonly { key: T }[], fallback: T): T =>
    allowed.some((a) => a.key === value) ? (value as T) : fallback;

const str = (v: unknown, max: number) => String(v ?? "").slice(0, max);

const DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Місяць поста: з дати, інакше з поля month ("" — загальний беклог). */
export const postMonth = (p: { date: string; month: string }) => (p.date ? p.date.slice(0, 7) : p.month || "");

/** Беклог місяця: без дати, але з місяцем. */
export const isMonthBacklog = (p: { date: string; month: string }, month: string) => !p.date && p.month === month;

/** Загальний беклог: ні дати, ні місяця. */
export const isGeneralBacklog = (p: { date: string; month: string }) => !p.date && !p.month;

/** Ключ для пошуку дублікатів під час імпорту: місяць + код. */
export const dedupeKey = (p: { date: string; month: string; code: string }) => `${postMonth(p)}|${p.code}`;

/** Приводить довільний об'єкт (з форми чи JSON-імпорту) до валідного поста. */
export function normalizePost(raw: Record<string, unknown>): SocialPostInput {
    const date = DATE_RE.test(String(raw.date ?? "")) ? String(raw.date) : "";
    const rawMonth = String(raw.month ?? "");
    const month = date ? date.slice(0, 7) : MONTH_RE.test(rawMonth) ? rawMonth : "";

    const networks = Array.isArray(raw.networks)
        ? NETWORKS.map((n) => n.key).filter((k) => (raw.networks as unknown[]).includes(k))
        : [];

    return {
        month,
        date,
        code: str(raw.code, 20),
        title: str(raw.title, 200),
        networks: networks.length ? networks : ["instagram"],
        format: pick(raw.format, FORMATS, "post"),
        rubric: pick(raw.rubric, RUBRICS, "tips"),
        status: pick(raw.status, STATUSES, "idea"),
        hook: str(raw.hook, 300),
        caption: str(raw.caption, 2200),
        notes: str(raw.notes, 3000),
        asset: str(raw.asset, 500),
    };
}

export const emptyPost = (date = "", month = ""): SocialPostInput => ({
    month: date ? date.slice(0, 7) : month,
    date,
    code: "",
    title: "",
    networks: ["instagram"],
    format: "carousel",
    rubric: "tips",
    status: "idea",
    hook: "",
    caption: "",
    notes: "",
    asset: "",
});

export const labelOf = <T extends string>(list: readonly { key: T; label: string }[], key: T) =>
    list.find((i) => i.key === key)?.label ?? key;

const MONTH_NAMES = [
    "Січень", "Лютий", "Березень", "Квітень", "Травень", "Червень",
    "Липень", "Серпень", "Вересень", "Жовтень", "Листопад", "Грудень",
];

export function monthLabel(month: string) {
    const [y, m] = month.split("-").map(Number);
    return `${MONTH_NAMES[m - 1]} ${y}`;
}

export function shiftMonth(month: string, delta: number) {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function currentMonth() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

const WEEKDAYS = ["Нд", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];

export function dateLabel(date: string) {
    if (!date) return "Без дати";
    const [y, m, d] = date.split("-").map(Number);
    const wd = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
    return `${wd} ${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}`;
}

"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    onSnapshot,
    updateDoc,
    writeBatch,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
    FORMATS,
    NETWORKS,
    RUBRICS,
    SOCIAL_COLLECTION,
    STATUSES,
    SocialPost,
    SocialPostInput,
    StatusKey,
    currentMonth,
    dateLabel,
    dedupeKey,
    emptyPost,
    isGeneralBacklog,
    isMonthBacklog,
    postMonth,
    labelOf,
    monthLabel,
    normalizePost,
    shiftMonth,
} from "./socialTypes";
import SocialPostEditor from "./SocialPostEditor";
import SocialImport from "./SocialImport";
import SocialCalendar from "./SocialCalendar";

const MONTH_STORAGE_KEY = "adminSocialMonth";
const SORT_STORAGE_KEY = "adminSocialSort";
const VIEW_STORAGE_KEY = "adminSocialView";

type ViewKey = "list" | "calendar";

function savedView(): ViewKey {
    try { return localStorage.getItem(VIEW_STORAGE_KEY) === "calendar" ? "calendar" : "list"; } catch { return "list"; }
}

type SortKey = "date" | "status";

/** «Активні» — усе, що ще не опубліковано й не скасовано. */
const ACTIVE_STATUSES: StatusKey[] = ["idea", "in_progress", "ready", "scheduled"];
const statusRank = (s: StatusKey) => STATUSES.findIndex((x) => x.key === s);

function savedSort(): SortKey {
    try { return localStorage.getItem(SORT_STORAGE_KEY) === "status" ? "status" : "date"; } catch { return "date"; }
}

const byDate = (a: SocialPost, b: SocialPost) => {
    if (a.date !== b.date) {
        if (!a.date) return 1;
        if (!b.date) return -1;
        return a.date.localeCompare(b.date);
    }
    return a.code.localeCompare(b.code, "uk", { numeric: true });
};

function savedMonth() {
    try {
        const m = localStorage.getItem(MONTH_STORAGE_KEY);
        if (m && /^\d{4}-\d{2}$/.test(m)) return m;
    } catch {}
    return currentMonth();
}

const selectCls =
    "bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-orange-500";

export default function SocialTab() {
    const [posts, setPosts] = useState<SocialPost[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [month, setMonthState] = useState<string>(savedMonth);
    const [network, setNetwork] = useState("");
    const [rubric, setRubric] = useState("");
    const [format, setFormat] = useState("");
    const [statuses, setStatuses] = useState<StatusKey[]>([]);
    const [sort, setSortState] = useState<SortKey>(savedSort);
    const [view, setViewState] = useState<ViewKey>(savedView);
    const [editing, setEditing] = useState<{ id: string | null; data: SocialPostInput } | null>(null);
    const [importOpen, setImportOpen] = useState(false);

    const setView = (v: ViewKey) => {
        setViewState(v);
        try { localStorage.setItem(VIEW_STORAGE_KEY, v); } catch {}
    };

    const openPost = (p: SocialPost) => setEditing({ id: p.id, data: { ...emptyPost(), ...p } });

    const setSort = (v: SortKey) => {
        setSortState(v);
        try { localStorage.setItem(SORT_STORAGE_KEY, v); } catch {}
    };

    const toggleStatus = (k: StatusKey) =>
        setStatuses((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]));

    // Значення випадайки статусів, похідне від вибраних чипів.
    const statusPreset =
        statuses.length === 0 ? ""
        : statuses.length === 1 ? statuses[0]
        : statuses.length === ACTIVE_STATUSES.length && ACTIVE_STATUSES.every((k) => statuses.includes(k)) ? "active"
        : "custom";

    const applyStatusPreset = (v: string) => {
        if (v === "") setStatuses([]);
        else if (v === "active") setStatuses(ACTIVE_STATUSES);
        else if (v !== "custom") setStatuses([v as StatusKey]);
    };

    const setMonth = (m: string) => {
        setMonthState(m);
        try { localStorage.setItem(MONTH_STORAGE_KEY, m); } catch {}
    };

    useEffect(() => {
        const un = onSnapshot(
            collection(db, SOCIAL_COLLECTION),
            (snap) => {
                setPosts(snap.docs.map((d) => ({ ...(d.data() as Omit<SocialPost, "id">), id: d.id })));
                setLoading(false);
            },
            (e) => {
                setError(e.message);
                setLoading(false);
            },
        );
        return () => un();
    }, []);

    // Місяці, у яких є пости, + поточний вибраний — для швидкого переходу.
    const months = useMemo(() => {
        const set = new Set(posts.map(postMonth).filter(Boolean));
        set.add(month);
        set.add(currentMonth());
        return Array.from(set).sort();
    }, [posts, month]);

    /** Усі пости місяця: з датою + беклог місяця. */
    const monthAll = useMemo(() => posts.filter((p) => postMonth(p) === month), [posts, month]);
    const monthPosts = useMemo(() => monthAll.filter((p) => p.date), [monthAll]);
    const monthBacklog = useMemo(() => posts.filter((p) => isMonthBacklog(p, month)), [posts, month]);
    const generalBacklog = useMemo(() => posts.filter(isGeneralBacklog), [posts]);

    const counts = useMemo(() => {
        const c: Record<string, number> = {};
        monthAll.forEach((p) => { c[p.status] = (c[p.status] ?? 0) + 1; });
        return c;
    }, [monthAll]);

    const applyFilters = useMemo(
        () => (list: SocialPost[]) =>
            list
                .filter((p) => !network || p.networks.includes(network as SocialPost["networks"][number]))
                .filter((p) => !rubric || p.rubric === rubric)
                .filter((p) => !format || p.format === format)
                .filter((p) => !statuses.length || statuses.includes(p.status))
                .sort((a, b) =>
                    sort === "status" ? statusRank(a.status) - statusRank(b.status) || byDate(a, b) : byDate(a, b),
                ),
        [network, rubric, format, statuses, sort],
    );

    const visible = useMemo(() => applyFilters(monthPosts), [applyFilters, monthPosts]);
    const monthBacklogVisible = useMemo(() => applyFilters(monthBacklog), [applyFilters, monthBacklog]);
    const generalBacklogVisible = useMemo(() => applyFilters(generalBacklog), [applyFilters, generalBacklog]);

    const save = async (id: string | null, data: SocialPostInput) => {
        const clean = normalizePost(data as unknown as Record<string, unknown>);
        const now = new Date().toISOString();
        if (id) await updateDoc(doc(db, SOCIAL_COLLECTION, id), { ...clean, updatedAt: now });
        else await addDoc(collection(db, SOCIAL_COLLECTION), { ...clean, createdAt: now, updatedAt: now });
        if (clean.month && clean.month !== month) setMonth(clean.month);
    };

    const remove = async (id: string) => {
        await deleteDoc(doc(db, SOCIAL_COLLECTION, id));
    };

    /** Перетягування в календарі: на дату, у беклог місяця або загальний. */
    const moveTo = async (id: string, date: string, toMonth: string) => {
        const post = posts.find((p) => p.id === id);
        if (!post || (post.date === date && (post.month || "") === toMonth)) return;
        try {
            await updateDoc(doc(db, SOCIAL_COLLECTION, id), {
                date,
                month: toMonth,
                updatedAt: new Date().toISOString(),
            });
        } catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        }
    };

    const quickStatus = async (id: string, s: StatusKey) => {
        await updateDoc(doc(db, SOCIAL_COLLECTION, id), { status: s, updatedAt: new Date().toISOString() });
    };

    /** Імпорт: пропускає пости, у яких такий самий місяць + код уже є в базі. */
    const importPosts = async (items: SocialPostInput[]) => {
        const existing = new Set(posts.filter((p) => p.code).map(dedupeKey));
        const fresh = items.filter((i) => !i.code || !existing.has(dedupeKey(i)));
        const now = new Date().toISOString();
        for (let i = 0; i < fresh.length; i += 400) {
            const batch = writeBatch(db);
            fresh.slice(i, i + 400).forEach((p) => {
                batch.set(doc(collection(db, SOCIAL_COLLECTION)), { ...p, createdAt: now, updatedAt: now });
            });
            await batch.commit();
        }
        return { added: fresh.length, skipped: items.length - fresh.length };
    };

    const exportMonth = () => {
        const data = monthAll.map((p) => {
            const rest: Partial<SocialPost> = { ...p };
            delete rest.id;
            delete rest.createdAt;
            delete rest.updatedAt;
            return rest;
        });
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `social-${month}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const renderRow = (p: SocialPost) => (
        <li
            className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4 px-4 py-3 hover:bg-neutral-800/50 cursor-pointer"
            onClick={() => openPost(p)}>
            <div className="flex items-center gap-2 md:w-40 shrink-0 text-sm">
                <span className={p.date ? "text-white" : "text-neutral-500"}>{dateLabel(p.date)}</span>
                {p.code && <span className="font-mono text-orange-300">{p.code}</span>}
            </div>

            <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{p.title || <span className="text-neutral-500">Без назви</span>}</p>
                {p.hook && <p className="text-sm text-neutral-400 truncate">{p.hook}</p>}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs shrink-0">
                <span className="px-2 py-0.5 rounded bg-neutral-800 text-neutral-300">{labelOf(FORMATS, p.format)}</span>
                <span className="px-2 py-0.5 rounded bg-neutral-800 text-neutral-300">{labelOf(RUBRICS, p.rubric)}</span>
                {p.networks.map((n) => (
                    <span key={n} className="px-1.5 py-0.5 rounded bg-orange-500/15 text-orange-300 font-mono">
                        {NETWORKS.find((x) => x.key === n)?.short}
                    </span>
                ))}
            </div>

            <select value={p.status}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => quickStatus(p.id, e.target.value as StatusKey)}
                    className={`text-xs rounded-full px-3 py-1 border-0 cursor-pointer md:w-36 shrink-0
                        ${STATUSES.find((s) => s.key === p.status)?.cls}`}>
                {STATUSES.map((s) => (
                    <option key={s.key} value={s.key} className="bg-neutral-900 text-white no-underline">{s.label}</option>
                ))}
            </select>
        </li>
    );

    const renderList = (list: SocialPost[]) => (
        <ul className="divide-y divide-neutral-800 border border-neutral-800 rounded-xl overflow-hidden">
            {list.map((p, i) => (
                <Fragment key={p.id}>
                    {sort === "status" && p.status !== list[i - 1]?.status && (
                        <li className="px-4 py-2 bg-neutral-800/70 text-xs font-semibold uppercase tracking-wide text-neutral-300">
                            {labelOf(STATUSES, p.status)} · {list.filter((x) => x.status === p.status).length}
                        </li>
                    )}
                    {renderRow(p)}
                </Fragment>
            ))}
        </ul>
    );

    const backlogSection = (title: string, hint: string, list: SocialPost[]) => (
        <div className="pt-2">
            <p className="text-sm font-semibold text-neutral-200 mb-2">
                {title} · {list.length}
                <span className="font-normal text-neutral-500"> — {hint}</span>
            </p>
            {list.length > 0 ? renderList(list) : <p className="text-sm text-neutral-500">Порожньо.</p>}
        </div>
    );

    const filtersActive = network || rubric || format || statuses.length > 0;

    return (
        <div className="space-y-5">
            {/* Місяць */}
            <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1">
                    <button onClick={() => setMonth(shiftMonth(month, -1))}
                            className="px-3 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700" aria-label="Попередній місяць">‹</button>
                    <select value={month} onChange={(e) => setMonth(e.target.value)} className={`${selectCls} min-w-44 font-semibold`}>
                        {months.map((m) => (
                            <option key={m} value={m}>
                                {monthLabel(m)} ({posts.filter((p) => postMonth(p) === m).length})
                            </option>
                        ))}
                    </select>
                    <button onClick={() => setMonth(shiftMonth(month, 1))}
                            className="px-3 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700" aria-label="Наступний місяць">›</button>
                </div>

                <div className="flex rounded-lg bg-neutral-800 p-0.5 text-sm" role="tablist" aria-label="Вигляд">
                    {([["list", "Список"], ["calendar", "Календар"]] as const).map(([k, label]) => (
                        <button key={k} role="tab" aria-selected={view === k} onClick={() => setView(k)}
                                className={`px-3 py-1.5 rounded-md transition ${view === k ? "bg-orange-500 text-white font-semibold" : "text-neutral-300 hover:text-white"}`}>
                            {label}
                        </button>
                    ))}
                </div>

                <div className="flex flex-wrap gap-2 ml-auto">
                    <button onClick={() => setEditing({ id: null, data: emptyPost("", month) })}
                            className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 font-semibold text-sm">
                        + Пост
                    </button>
                    <button onClick={() => setImportOpen(true)}
                            className="px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-sm">Імпорт JSON</button>
                    <button onClick={exportMonth} disabled={!monthAll.length}
                            className="px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-sm disabled:opacity-40">Експорт місяця</button>
                </div>
            </div>

            {/* Статуси: лічильники, клік — фільтр */}
            <div className="flex flex-wrap gap-2">
                {STATUSES.map((s) => (
                    <button key={s.key}
                            onClick={() => toggleStatus(s.key)}
                            aria-pressed={statuses.includes(s.key)}
                            className={`px-3 py-1 rounded-full text-xs font-medium transition ${s.cls}
                                ${statuses.includes(s.key) ? "ring-2 ring-orange-400" : "opacity-80 hover:opacity-100"}`}>
                        {s.label}: {counts[s.key] ?? 0}
                    </button>
                ))}
            </div>

            {/* Фільтри */}
            <div className="flex flex-wrap gap-2 items-center">
                <select value={network} onChange={(e) => setNetwork(e.target.value)} className={selectCls}>
                    <option value="">Усі мережі</option>
                    {NETWORKS.map((n) => <option key={n.key} value={n.key}>{n.label}</option>)}
                </select>
                <select value={rubric} onChange={(e) => setRubric(e.target.value)} className={selectCls}>
                    <option value="">Усі рубрики</option>
                    {RUBRICS.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
                </select>
                <select value={format} onChange={(e) => setFormat(e.target.value)} className={selectCls}>
                    <option value="">Усі формати</option>
                    {FORMATS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
                </select>
                <select value={statusPreset} onChange={(e) => applyStatusPreset(e.target.value)} className={selectCls}>
                    <option value="">Усі статуси</option>
                    <option value="active">Активні (без опубл. і скас.)</option>
                    {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                    {statusPreset === "custom" && <option value="custom">Кілька ({statuses.length})</option>}
                </select>
                {view === "list" && (
                    <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className={selectCls}
                            aria-label="Сортування">
                        <option value="date">Сортувати: за датою</option>
                        <option value="status">Сортувати: за статусом</option>
                    </select>
                )}
                {filtersActive && (
                    <button onClick={() => { setNetwork(""); setRubric(""); setFormat(""); setStatuses([]); }}
                            className="text-sm text-orange-300 hover:text-orange-200 px-2">Скинути</button>
                )}
                <span className="text-sm text-neutral-400 ml-auto">
                    {visible.length} з {monthPosts.length}
                </span>
            </div>

            {error && <p className="text-red-400 text-sm">Помилка Firestore: {error}</p>}
            {loading && <p className="text-neutral-400">Завантаження…</p>}

            {!loading && view === "calendar" && (
                <SocialCalendar
                    month={month}
                    posts={visible}
                    monthBacklog={monthBacklogVisible}
                    generalBacklog={generalBacklogVisible}
                    onOpen={openPost}
                    onCreate={(date, m) => setEditing({ id: null, data: emptyPost(date, m) })}
                    onMove={moveTo}
                />
            )}

            {!loading && view === "list" && !visible.length && (
                <p className="text-neutral-400 py-8 text-center">
                    {monthPosts.length ? "Нічого не підходить під фільтри." : `На ${monthLabel(month).toLowerCase()} постів ще немає.`}
                </p>
            )}

            {/* Список */}
            {view === "list" && visible.length > 0 && renderList(visible)}

            {!loading && view === "list" && backlogSection(
                `Беклог · ${monthLabel(month).toLowerCase()}`, "пости цього місяця без дати", monthBacklogVisible)}
            {!loading && view === "list" && backlogSection(
                "Загальний беклог", "ідеї без місяця", generalBacklogVisible)}

            {editing && (
                <SocialPostEditor
                    initial={editing.data}
                    isNew={!editing.id}
                    onClose={() => setEditing(null)}
                    onSave={async (data) => { await save(editing.id, data); setEditing(null); }}
                    onDelete={editing.id ? async () => { await remove(editing.id!); setEditing(null); } : undefined}
                />
            )}

            {importOpen && (
                <SocialImport
                    onClose={() => setImportOpen(false)}
                    onImport={importPosts}
                />
            )}
        </div>
    );
}

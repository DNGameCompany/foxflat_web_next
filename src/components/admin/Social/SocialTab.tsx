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
    Material,
    MaterialInput,
    NETWORKS,
    NetworkKey,
    PROD_STATUSES,
    PUB_STATUSES,
    Placement,
    ProdStatus,
    PubStatus,
    RUBRICS,
    SOCIAL_COLLECTION,
    currentMonth,
    dateLabel,
    dedupeKey,
    emptyMaterial,
    emptyPlacement,
    inMonth,
    isAtRisk,
    isGeneralBacklog,
    isReadyNotScheduled,
    labelOf,
    mediaUrl,
    monthLabel,
    netShort,
    normalizeMaterial,
    shiftMonth,
} from "./socialTypes";
import SocialMaterialEditor from "./SocialMaterialEditor";
import SocialImport from "./SocialImport";
import SocialCalendar from "./SocialCalendar";

const MONTH_STORAGE_KEY = "adminSocialMonth";
const SORT_STORAGE_KEY = "adminSocialSort";
const VIEW_STORAGE_KEY = "adminSocialView";

type ViewKey = "list" | "calendar";
type SortKey = "date" | "status";
type QuickKey = "" | "readyNotScheduled" | "atRisk";

function load<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
    try {
        const v = localStorage.getItem(key) as T | null;
        return v && allowed.includes(v) ? v : fallback;
    } catch { return fallback; }
}

function save(key: string, value: string) {
    try { localStorage.setItem(key, value); } catch {}
}

function savedMonth() {
    try {
        const m = localStorage.getItem(MONTH_STORAGE_KEY);
        if (m && /^\d{4}-\d{2}$/.test(m)) return m;
    } catch {}
    return currentMonth();
}

const prodRank = (s: ProdStatus) => PROD_STATUSES.findIndex((x) => x.key === s);

/** Найраніша дата публікації в місяці (для сортування); без дат — у кінець. */
const firstDate = (m: Material, month: string) =>
    m.placements.map((p) => p.date).filter((d) => d.startsWith(month)).sort()[0] ?? "9999";

const selectCls =
    "bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-orange-500";

export default function SocialTab() {
    const [materials, setMaterials] = useState<Material[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [month, setMonthState] = useState<string>(savedMonth);
    const [view, setViewState] = useState<ViewKey>(() => load(VIEW_STORAGE_KEY, ["list", "calendar"], "list"));
    const [sort, setSortState] = useState<SortKey>(() => load(SORT_STORAGE_KEY, ["date", "status"], "date"));
    const [network, setNetwork] = useState<"" | NetworkKey>("");
    const [rubric, setRubric] = useState("");
    const [format, setFormat] = useState("");
    const [prodStatus, setProdStatus] = useState<"" | ProdStatus>("");
    const [pubStatus, setPubStatus] = useState<"" | PubStatus>("");
    const [quick, setQuick] = useState<QuickKey>("");
    const [editing, setEditing] = useState<{ id: string | null; data: MaterialInput } | null>(null);
    const [importOpen, setImportOpen] = useState(false);

    const setMonth = (m: string) => { setMonthState(m); save(MONTH_STORAGE_KEY, m); };
    const setView = (v: ViewKey) => { setViewState(v); save(VIEW_STORAGE_KEY, v); };
    const setSort = (v: SortKey) => { setSortState(v); save(SORT_STORAGE_KEY, v); };

    useEffect(() => {
        const un = onSnapshot(
            collection(db, SOCIAL_COLLECTION),
            (snap) => {
                setMaterials(snap.docs.map((d) => {
                    const data = d.data();
                    return { ...normalizeMaterial(data), id: d.id, createdAt: data.createdAt, updatedAt: data.updatedAt };
                }));
                setLoading(false);
            },
            (e) => { setError(e.message); setLoading(false); },
        );
        return () => un();
    }, []);

    // ── Вибірки ──────────────────────────────────────────────────────────

    const months = useMemo(() => {
        const set = new Set<string>([month, currentMonth()]);
        materials.forEach((m) => {
            if (m.month) set.add(m.month);
            m.placements.forEach((p) => { if (p.date) set.add(p.date.slice(0, 7)); });
        });
        return Array.from(set).sort();
    }, [materials, month]);

    const monthMaterials = useMemo(() => materials.filter((m) => inMonth(m, month)), [materials, month]);
    const generalBacklog = useMemo(() => materials.filter(isGeneralBacklog), [materials]);

    /** Публікації, що належать місяцю: з датою в ньому або без дати в матеріалі цього місяця. */
    const monthPlacements = useMemo(
        () => monthMaterials.flatMap((m) =>
            m.placements.filter((p) => p.date.startsWith(month) || (!p.date && m.month === month))),
        [monthMaterials, month],
    );

    const prodCounts = useMemo(() => {
        const c: Record<string, number> = {};
        monthMaterials.forEach((m) => { c[m.status] = (c[m.status] ?? 0) + 1; });
        return c;
    }, [monthMaterials]);

    const pubCounts = useMemo(() => {
        const c: Record<string, number> = {};
        monthPlacements.forEach((p) => { c[p.status] = (c[p.status] ?? 0) + 1; });
        return c;
    }, [monthPlacements]);

    const scope = [...monthMaterials, ...generalBacklog];
    const readyNotScheduledCount = scope.filter(isReadyNotScheduled).length;
    const atRiskCount = scope.filter((m) => isAtRisk(m)).length;

    // ── Фільтри ─────────────────────────────────────────────────────────

    const showPlacement = useMemo(
        () => (p: Placement) => (!network || p.network === network) && (!pubStatus || p.status === pubStatus),
        [network, pubStatus],
    );

    const applyFilters = useMemo(
        () => (list: Material[]) =>
            list
                .filter((m) => !rubric || m.rubric === rubric)
                .filter((m) => !format || m.format === format)
                .filter((m) => !prodStatus || m.status === prodStatus)
                .filter((m) => !(network || pubStatus) || m.placements.some(showPlacement))
                .filter((m) => quick !== "readyNotScheduled" || isReadyNotScheduled(m))
                .filter((m) => quick !== "atRisk" || isAtRisk(m))
                .sort((a, b) =>
                    (sort === "status" ? prodRank(a.status) - prodRank(b.status) : 0) ||
                    firstDate(a, month).localeCompare(firstDate(b, month)) ||
                    a.code.localeCompare(b.code, "uk", { numeric: true })),
        [rubric, format, prodStatus, network, pubStatus, quick, sort, month, showPlacement],
    );

    const visible = useMemo(() => applyFilters(monthMaterials), [applyFilters, monthMaterials]);
    const backlogVisible = useMemo(() => applyFilters(generalBacklog), [applyFilters, generalBacklog]);
    const calendarMaterials = useMemo(() => applyFilters(materials), [applyFilters, materials]);

    const filtersActive = network || rubric || format || prodStatus || pubStatus || quick;
    const resetFilters = () => {
        setNetwork(""); setRubric(""); setFormat(""); setProdStatus(""); setPubStatus(""); setQuick("");
    };

    // ── Запис ───────────────────────────────────────────────────────────

    const write = async (id: string, patch: Partial<MaterialInput>) => {
        try {
            await updateDoc(doc(db, SOCIAL_COLLECTION, id), { ...patch, updatedAt: new Date().toISOString() });
        } catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        }
    };

    const saveMaterial = async (id: string | null, data: MaterialInput) => {
        const clean = normalizeMaterial(data as unknown as Record<string, unknown>);
        const now = new Date().toISOString();
        if (id) await updateDoc(doc(db, SOCIAL_COLLECTION, id), { ...clean, updatedAt: now });
        else await addDoc(collection(db, SOCIAL_COLLECTION), { ...clean, createdAt: now, updatedAt: now });
        if (clean.month && !inMonth({ ...clean, id: "" }, month)) setMonth(clean.month);
    };

    const updatePlacement = (m: Material, placementId: string, patch: Partial<Placement>, extra: Partial<MaterialInput> = {}) =>
        write(m.id, { ...extra, placements: m.placements.map((p) => (p.id === placementId ? { ...p, ...patch } : p)) });

    const movePlacement = (materialId: string, placementId: string, date: string, toMonth: string) => {
        const m = materials.find((x) => x.id === materialId);
        const p = m?.placements.find((x) => x.id === placementId);
        if (!m || !p) return;
        // На день: місяць матеріалу не чіпаємо, якщо він уже є. У беклог: матеріал переїжджає в цей беклог.
        const newMonth = date ? m.month || toMonth : toMonth;
        if (p.date === date && m.month === newMonth) return;
        updatePlacement(m, placementId, { date }, { month: newMonth });
    };

    const moveMaterial = (materialId: string, toMonth: string) => {
        const m = materials.find((x) => x.id === materialId);
        if (m && m.month !== toMonth) write(m.id, { month: toMonth });
    };

    /** Наявний матеріал для імпортованого: той самий код і той самий місяць (за полем або датою публікації). */
    const findExisting = (i: MaterialInput) =>
        i.code
            ? materials.find((m) => m.code === i.code &&
                (i.month ? inMonth(m, i.month) : dedupeKey(m) === dedupeKey(i)))
            : undefined;

    /** Злиття при імпорті: тексти й дати з файлу (порожні не затирають); статуси, формат і рубрика лишаються наявні. */
    const mergeMaterial = (m: Material, i: MaterialInput): Partial<MaterialInput> => {
        const placements = m.placements.map((p) => {
            const inc = i.placements.find((x) => x.network === p.network);
            return inc ? { ...p, date: inc.date || p.date, caption: inc.caption || p.caption, media: inc.media || p.media } : p;
        });
        i.placements.filter((x) => !m.placements.some((p) => p.network === x.network)).forEach((x) => placements.push(x));
        return {
            code: i.code,
            title: i.title || m.title,
            month: i.month || m.month,
            hook: i.hook || m.hook,
            notes: i.notes || m.notes,
            asset: i.asset || m.asset,
            placements,
        };
    };

    const importMaterials = async (items: MaterialInput[], update: boolean) => {
        const now = new Date().toISOString();
        const ops: ((b: ReturnType<typeof writeBatch>) => void)[] = [];
        let added = 0, updated = 0, skipped = 0;
        items.forEach((i) => {
            const m = findExisting(i);
            if (!m) {
                added++;
                ops.push((b) => b.set(doc(collection(db, SOCIAL_COLLECTION)), { ...i, createdAt: now, updatedAt: now }));
            } else if (update) {
                updated++;
                ops.push((b) => b.update(doc(db, SOCIAL_COLLECTION, m.id), { ...mergeMaterial(m, i), updatedAt: now }));
            } else {
                skipped++;
            }
        });
        for (let k = 0; k < ops.length; k += 400) {
            const batch = writeBatch(db);
            ops.slice(k, k + 400).forEach((op) => op(batch));
            await batch.commit();
        }
        return { added, updated, skipped };
    };

    const exportMonth = () => {
        const data = monthMaterials.map((m) => {
            const rest: Partial<Material> = { ...m };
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

    const openMaterial = (m: Material) => {
        const data: Partial<Material> = { ...m };
        delete data.id;
        delete data.createdAt;
        delete data.updatedAt;
        setEditing({ id: m.id, data: data as MaterialInput });
    };

    const createAt = (date: string, toMonth: string) => {
        const base = emptyMaterial(date ? date.slice(0, 7) : toMonth);
        if (date) base.placements = [emptyPlacement(network || "instagram", date)];
        setEditing({ id: null, data: base });
    };

    // ── Рендер списку ───────────────────────────────────────────────────

    const placementPill = (m: Material, p: Placement) => {
        const st = PUB_STATUSES.find((s) => s.key === p.status);
        return (
            <span key={p.id} onClick={(e) => e.stopPropagation()}
                  className={`inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-950/50 pl-2 pr-1 py-0.5 text-xs
                      ${showPlacement(p) ? "" : "opacity-40"}`}>
                <span className="font-mono font-semibold text-orange-300">{netShort(p.network)}</span>
                <span className={p.date ? "text-neutral-200" : "text-neutral-500"}>{dateLabel(p.date)}</span>
                <select value={p.status}
                        onChange={(e) => updatePlacement(m, p.id, { status: e.target.value as PubStatus })}
                        title={st?.hint}
                        className={`rounded-full px-2 py-0.5 border-0 cursor-pointer text-xs ${st?.cls}`}>
                    {PUB_STATUSES.map((s) => (
                        <option key={s.key} value={s.key} className="bg-neutral-900 text-white no-underline">{s.label}</option>
                    ))}
                </select>
                {mediaUrl(m, p) && (
                    <a href={mediaUrl(m, p)} target="_blank" rel="noopener noreferrer" title="Відкрити файли для цієї мережі"
                       className="px-1.5 rounded text-orange-300 hover:bg-orange-500/20">↗</a>
                )}
            </span>
        );
    };

    const renderRow = (m: Material) => (
        <li className="px-4 py-3 hover:bg-neutral-800/50 cursor-pointer space-y-2" onClick={() => openMaterial(m)}>
            <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">
                        {m.code && <span className="font-mono text-orange-300 mr-2">{m.code}</span>}
                        {m.title || <span className="text-neutral-500">Без назви</span>}
                    </p>
                    {m.hook && <p className="text-sm text-neutral-400 truncate">{m.hook}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs shrink-0">
                    <span className="px-2 py-0.5 rounded bg-neutral-800 text-neutral-300">{labelOf(FORMATS, m.format)}</span>
                    <span className="px-2 py-0.5 rounded bg-neutral-800 text-neutral-300">{labelOf(RUBRICS, m.rubric)}</span>
                </div>
                <select value={m.status}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => write(m.id, { status: e.target.value as ProdStatus })}
                        title="Статус виробництва"
                        className={`text-xs rounded-full px-3 py-1 border-0 cursor-pointer md:w-32 shrink-0
                            ${PROD_STATUSES.find((s) => s.key === m.status)?.cls}`}>
                    {PROD_STATUSES.map((s) => (
                        <option key={s.key} value={s.key} className="bg-neutral-900 text-white">{s.label}</option>
                    ))}
                </select>
            </div>
            <div className="flex flex-wrap gap-1.5">
                {m.placements.length
                    ? m.placements
                        .slice()
                        .sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"))
                        .map((p) => placementPill(m, p))
                    : <span className="text-xs text-neutral-500">Ще без мережі</span>}
            </div>
        </li>
    );

    const renderList = (list: Material[]) => (
        <ul className="divide-y divide-neutral-800 border border-neutral-800 rounded-xl overflow-hidden">
            {list.map((m, i) => (
                <Fragment key={m.id}>
                    {sort === "status" && m.status !== list[i - 1]?.status && (
                        <li className="px-4 py-2 bg-neutral-800/70 text-xs font-semibold uppercase tracking-wide text-neutral-300">
                            {labelOf(PROD_STATUSES, m.status)} · {list.filter((x) => x.status === m.status).length}
                        </li>
                    )}
                    {renderRow(m)}
                </Fragment>
            ))}
        </ul>
    );

    const counterBtn = (key: string, active: boolean, onClick: () => void, cls: string, text: string, title?: string) => (
        <button key={key} onClick={onClick} title={title} aria-pressed={active}
                className={`px-3 py-1 rounded-full text-xs font-medium transition ${cls}
                    ${active ? "ring-2 ring-orange-400" : "opacity-80 hover:opacity-100"}`}>
            {text}
        </button>
    );

    return (
        <div className="space-y-5">
            {/* Місяць, вигляд, дії */}
            <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1">
                    <button onClick={() => setMonth(shiftMonth(month, -1))}
                            className="px-3 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700" aria-label="Попередній місяць">‹</button>
                    <select value={month} onChange={(e) => setMonth(e.target.value)} className={`${selectCls} min-w-44 font-semibold`}>
                        {months.map((m) => (
                            <option key={m} value={m}>
                                {monthLabel(m)} ({materials.filter((x) => inMonth(x, m)).length})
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
                    <button onClick={() => createAt("", month)}
                            className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 font-semibold text-sm">+ Матеріал</button>
                    <button onClick={() => setImportOpen(true)}
                            className="px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-sm">Імпорт JSON</button>
                    <button onClick={exportMonth} disabled={!monthMaterials.length}
                            className="px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-sm disabled:opacity-40">Експорт місяця</button>
                </div>
            </div>

            {/* Лічильники = швидкі фільтри */}
            <div className="space-y-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-neutral-500 w-24">Виробництво</span>
                    {PROD_STATUSES.map((s) => counterBtn(s.key, prodStatus === s.key,
                        () => setProdStatus(prodStatus === s.key ? "" : s.key), s.cls, `${s.label}: ${prodCounts[s.key] ?? 0}`))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-neutral-500 w-24">Публікації</span>
                    {PUB_STATUSES.map((s) => counterBtn(s.key, pubStatus === s.key,
                        () => setPubStatus(pubStatus === s.key ? "" : s.key), s.cls, `${s.label}: ${pubCounts[s.key] ?? 0}`, s.hint))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-neutral-500 w-24">Увага</span>
                    {counterBtn("rns", quick === "readyNotScheduled", () => setQuick(quick === "readyNotScheduled" ? "" : "readyNotScheduled"),
                        "bg-emerald-500/15 text-emerald-200", `Готово, не заплановано: ${readyNotScheduledCount}`,
                        "Матеріал готовий, але в якійсь мережі ще чернетка або мережі немає")}
                    {counterBtn("risk", quick === "atRisk", () => setQuick(quick === "atRisk" ? "" : "atRisk"),
                        "bg-red-500/15 text-red-200", `Скоро вихід, не готово: ${atRiskCount}`,
                        "Публікація за ≤ 7 днів (або дата минула), а матеріал ще не готовий")}
                </div>
            </div>

            {/* Фільтри */}
            <div className="flex flex-wrap gap-2 items-center">
                <select value={network} onChange={(e) => setNetwork(e.target.value as "" | NetworkKey)} className={selectCls}>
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
                {view === "list" && (
                    <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className={selectCls} aria-label="Сортування">
                        <option value="date">Сортувати: за датою</option>
                        <option value="status">Сортувати: за виробництвом</option>
                    </select>
                )}
                {filtersActive && (
                    <button onClick={resetFilters} className="text-sm text-orange-300 hover:text-orange-200 px-2">Скинути</button>
                )}
                <span className="text-sm text-neutral-400 ml-auto">{visible.length} з {monthMaterials.length} матеріалів</span>
            </div>

            {error && <p className="text-red-400 text-sm">Помилка Firestore: {error}</p>}
            {loading && <p className="text-neutral-400">Завантаження…</p>}

            {!loading && view === "calendar" && (
                <SocialCalendar
                    month={month}
                    materials={calendarMaterials}
                    showPlacement={showPlacement}
                    onOpen={openMaterial}
                    onCreate={createAt}
                    onMovePlacement={movePlacement}
                    onMoveMaterial={moveMaterial}
                />
            )}

            {!loading && view === "list" && (
                <>
                    {visible.length > 0 ? renderList(visible) : (
                        <p className="text-neutral-400 py-8 text-center">
                            {monthMaterials.length ? "Нічого не підходить під фільтри." : `На ${monthLabel(month).toLowerCase()} матеріалів ще немає.`}
                        </p>
                    )}
                    <div className="pt-2">
                        <p className="text-sm font-semibold text-neutral-200 mb-2">
                            Загальний беклог · {backlogVisible.length}
                            <span className="font-normal text-neutral-500"> — матеріали без місяця й без дат</span>
                        </p>
                        {backlogVisible.length > 0 ? renderList(backlogVisible) : <p className="text-sm text-neutral-500">Порожньо.</p>}
                    </div>
                </>
            )}

            {editing && (
                <SocialMaterialEditor
                    initial={editing.data}
                    isNew={!editing.id}
                    onClose={() => setEditing(null)}
                    onSave={async (data) => { await saveMaterial(editing.id, data); setEditing(null); }}
                    onDelete={editing.id ? async () => { await deleteDoc(doc(db, SOCIAL_COLLECTION, editing.id!)); setEditing(null); } : undefined}
                />
            )}

            {importOpen && <SocialImport onClose={() => setImportOpen(false)} onImport={importMaterials} />}
        </div>
    );
}

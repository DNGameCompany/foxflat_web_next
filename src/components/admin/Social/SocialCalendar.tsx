"use client";

import { useState } from "react";
import {
    FORMATS,
    Material,
    PROD_STATUSES,
    PUB_STATUSES,
    Placement,
    labelOf,
    monthLabel,
    netShort,
    todayIso,
} from "./socialTypes";

interface Props {
    /** "YYYY-MM" */
    month: string;
    /** Матеріали після фільтрів рівня матеріалу. */
    materials: Material[];
    /** Чи показувати публікацію (фільтр мережі й статусу публікації). */
    showPlacement: (p: Placement) => boolean;
    onOpen: (m: Material) => void;
    /** Клік по дню: новий матеріал з публікацією на цю дату. "" — новий у беклог (month або загальний). */
    onCreate: (date: string, month: string) => void;
    /** Публікацію на дату або в беклог (date ""; month — куди перенести матеріал). */
    onMovePlacement: (materialId: string, placementId: string, date: string, month: string) => void;
    /** Матеріал без публікацій — між беклогами. */
    onMoveMaterial: (materialId: string, month: string) => void;
}

const WEEK = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];
const MONTH_BACKLOG = "backlog:month";
const GENERAL_BACKLOG = "backlog:general";
const DND_PLACEMENT = "application/x-foxflat-placement";
const DND_MATERIAL = "application/x-foxflat-material";

const pad = (n: number) => String(n).padStart(2, "0");

/** Комірки сітки: null — порожні клітинки до 1-го числа й після останнього. */
function buildCells(month: string): (string | null)[] {
    const [y, m] = month.split("-").map(Number);
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const firstWeekday = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // Пн = 0
    const cells: (string | null)[] = Array(firstWeekday).fill(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(`${month}-${pad(d)}`);
    while (cells.length % 7) cells.push(null);
    return cells;
}

type Entry = { material: Material; placement: Placement | null };

const byCode = (a: Entry, b: Entry) =>
    a.material.code.localeCompare(b.material.code, "uk", { numeric: true }) ||
    (a.placement?.network ?? "").localeCompare(b.placement?.network ?? "");

export default function SocialCalendar({
    month, materials, showPlacement, onOpen, onCreate, onMovePlacement, onMoveMaterial,
}: Props) {
    const [dragKey, setDragKey] = useState<string | null>(null);
    const [over, setOver] = useState<string | null>(null);

    const cells = buildCells(month);
    const today = todayIso();

    // Публікації з датою в цьому місяці.
    const byDate = new Map<string, Entry[]>();
    materials.forEach((m) =>
        m.placements.filter((p) => p.date.startsWith(month) && showPlacement(p)).forEach((p) => {
            const list = byDate.get(p.date) ?? [];
            list.push({ material: m, placement: p });
            byDate.set(p.date, list);
        }));
    byDate.forEach((list) => list.sort(byCode));

    /** Беклог: публікації без дати (будь-якого статусу) + матеріали без жодної публікації. */
    const backlogOf = (list: Material[]): Entry[] =>
        list.flatMap((m): Entry[] => {
            if (!m.placements.length) return [{ material: m, placement: null }];
            // Усі публікації без дати, будь-якого статусу: інакше опублікована без дати зникла б звідусіль.
            return m.placements.filter((p) => !p.date && showPlacement(p)).map((p) => ({ material: m, placement: p }));
        }).sort(byCode);

    const monthBacklog = backlogOf(materials.filter((m) => m.month === month));
    // Загальний беклог — матеріали без місяця плану (їхні публікації без дати).
    const generalBacklog = backlogOf(materials.filter((m) => !m.month));

    const isDay = (t: string) => t !== MONTH_BACKLOG && t !== GENERAL_BACKLOG;

    const dropZone = (target: string) => ({
        onDragOver: (e: React.DragEvent) => {
            const types = e.dataTransfer.types;
            const ok = types.includes(DND_PLACEMENT) || (types.includes(DND_MATERIAL) && !isDay(target));
            if (!ok) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
            if (over !== target) setOver(target);
        },
        onDragLeave: (e: React.DragEvent) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver((o) => (o === target ? null : o));
        },
        onDrop: (e: React.DragEvent) => {
            e.preventDefault();
            setOver(null);
            setDragKey(null);
            const toMonth = target === GENERAL_BACKLOG ? "" : target === MONTH_BACKLOG ? month : target.slice(0, 7);
            const pl = e.dataTransfer.getData(DND_PLACEMENT);
            if (pl) {
                const [mid, pid] = pl.split(":");
                onMovePlacement(mid, pid, isDay(target) ? target : "", toMonth);
                return;
            }
            const mid = e.dataTransfer.getData(DND_MATERIAL);
            if (mid && !isDay(target)) onMoveMaterial(mid, toMonth);
        },
    });

    const chip = ({ material: m, placement: p }: Entry) => {
        const key = p ? `${m.id}:${p.id}` : m.id;
        const pub = p ? PUB_STATUSES.find((s) => s.key === p.status) : null;
        const prod = PROD_STATUSES.find((s) => s.key === m.status);
        const others = m.placements.filter((x) => x.id !== p?.id).map((x) => netShort(x.network));
        return (
            <button
                key={key}
                type="button"
                draggable
                onDragStart={(e) => {
                    if (p) e.dataTransfer.setData(DND_PLACEMENT, key);
                    else e.dataTransfer.setData(DND_MATERIAL, m.id);
                    e.dataTransfer.effectAllowed = "move";
                    setDragKey(key);
                }}
                onDragEnd={() => { setDragKey(null); setOver(null); }}
                onClick={(e) => { e.stopPropagation(); onOpen(m); }}
                title={[
                    `${m.code ? m.code + " · " : ""}${m.title}`,
                    `${labelOf(FORMATS, m.format)} · виробництво: ${prod?.label}`,
                    p ? `${netShort(p.network)}: ${pub?.label}` : "Ще без мережі — додай у формі",
                    others.length ? `Також: ${others.join(", ")}` : "",
                    p && !p.date && (p.status === "published" || p.status === "scheduled")
                        ? "Без дати — перетягни на день виходу"
                        : "Перетягни, щоб змінити дату",
                ].filter(Boolean).join("\n")}
                className={`w-full text-left rounded-md pl-1.5 pr-1 py-1 text-[11px] leading-tight border-l-4 ${prod?.bar}
                    cursor-grab active:cursor-grabbing hover:ring-1 hover:ring-orange-400 transition
                    ${pub ? pub.cls : "bg-neutral-800 text-neutral-300 border-dashed"} ${dragKey === key ? "opacity-40" : ""}`}
            >
                <span className="flex items-center gap-1">
                    {m.code && <span className="font-mono font-semibold shrink-0">{m.code}</span>}
                    <span className="font-mono shrink-0 px-1 rounded bg-black/30">{p ? netShort(p.network) : "—"}</span>
                    {p && !p.date && (p.status === "published" || p.status === "scheduled") && (
                        <span className="text-amber-300 shrink-0" aria-label="Немає дати">⚠</span>
                    )}
                    {others.length > 0 && <span className="ml-auto font-mono opacity-50 shrink-0">+{others.join(" ")}</span>}
                </span>
                <span className="block truncate">{m.title || "Без назви"}</span>
            </button>
        );
    };

    const dropRing = (target: string) => (over === target ? "ring-2 ring-inset ring-orange-400 bg-orange-500/10" : "");

    const backlogPanel = (target: string, title: string, list: Entry[], create: () => void, hint: string) => (
        <section {...dropZone(target)}
                 className={`border border-neutral-800 rounded-xl bg-neutral-900 p-2 transition ${dropRing(target)}`}>
            <div className="flex items-center justify-between px-1 pb-2">
                <p className="text-sm font-semibold text-neutral-200">{title} · {list.length}</p>
                <button type="button" onClick={create}
                        className="text-orange-300 hover:text-orange-200 text-sm px-1" title="Новий матеріал сюди">+ Ідея</button>
            </div>
            <div className="flex flex-col gap-1 lg:max-h-[40vh] lg:overflow-y-auto min-h-12">
                {list.map(chip)}
                {!list.length && <p className="text-xs text-neutral-500 text-center py-3">{hint}</p>}
            </div>
        </section>
    );

    return (
        <div className="flex flex-col lg:flex-row gap-4 items-start">
            <div className="w-full lg:flex-1 min-w-0 overflow-x-auto">
                <div className="min-w-[700px] grid grid-cols-7 gap-px bg-neutral-800 border border-neutral-800 rounded-xl overflow-hidden">
                    {WEEK.map((d, i) => (
                        <div key={d}
                             className={`bg-neutral-900 px-2 py-1.5 text-xs font-semibold ${i >= 5 ? "text-neutral-500" : "text-neutral-300"}`}>
                            {d}
                        </div>
                    ))}

                    {cells.map((date, i) => {
                        if (!date) return <div key={`e${i}`} className="bg-neutral-950/60 min-h-28" />;
                        const isToday = date === today;
                        return (
                            <div key={date}
                                 {...dropZone(date)}
                                 onClick={() => onCreate(date, month)}
                                 title="Клік по порожньому місцю — новий матеріал на цей день"
                                 className={`group bg-neutral-900 min-h-28 p-1.5 flex flex-col gap-1 cursor-pointer hover:bg-neutral-800/80 transition ${dropRing(date)}`}>
                                <div className="flex items-center justify-between">
                                    <span className={`text-xs ${isToday
                                        ? "bg-orange-500 text-white rounded-full w-5 h-5 flex items-center justify-center font-bold"
                                        : date < today ? "text-neutral-600" : "text-neutral-400"}`}>
                                        {Number(date.slice(8))}
                                    </span>
                                    <span className="text-orange-300 text-sm opacity-0 group-hover:opacity-100">+</span>
                                </div>
                                {(byDate.get(date) ?? []).map(chip)}
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="w-full lg:w-72 shrink-0 lg:sticky lg:top-4 flex flex-col gap-3">
                {backlogPanel(MONTH_BACKLOG, `Без дати · ${monthLabel(month).toLowerCase()}`, monthBacklog,
                    () => onCreate("", month), "Публікації цього місяця без дати. Перетягни сюди")}
                {backlogPanel(GENERAL_BACKLOG, "Загальний беклог", generalBacklog,
                    () => onCreate("", ""), "Ідеї без місяця. Перетягни сюди")}
                <div className="text-[11px] text-neutral-500 px-1 space-y-1">
                    <p>Колір картки — статус публікації, смужка зліва — виробництво:</p>
                    <p className="flex flex-wrap gap-x-3 gap-y-1">
                        {PROD_STATUSES.map((s) => (
                            <span key={s.key} className={`border-l-4 ${s.bar} pl-1`}>{s.label}</span>
                        ))}
                    </p>
                </div>
            </div>
        </div>
    );
}

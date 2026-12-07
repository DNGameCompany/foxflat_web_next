"use client";

import { useState } from "react";
import { FORMATS, NETWORKS, STATUSES, SocialPost, labelOf, monthLabel } from "./socialTypes";

interface Props {
    /** "YYYY-MM" */
    month: string;
    /** Відфільтровані пости цього місяця (з датою). */
    posts: SocialPost[];
    /** Відфільтровані пости без дати цього місяця. */
    monthBacklog: SocialPost[];
    /** Відфільтровані пости без дати й без місяця. */
    generalBacklog: SocialPost[];
    onOpen: (post: SocialPost) => void;
    /** Новий пост: з датою, у беклог місяця (date "", month) або загальний (обидва ""). */
    onCreate: (date: string, month: string) => void;
    /** Перенести пост: на дату, у беклог місяця (date "", month) або загальний (обидва ""). */
    onMove: (id: string, date: string, month: string) => void;
}

const WEEK = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];
const MONTH_BACKLOG = "backlog:month";
const GENERAL_BACKLOG = "backlog:general";
const DND_TYPE = "application/x-foxflat-post";

const pad = (n: number) => String(n).padStart(2, "0");

function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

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

const byCode = (a: SocialPost, b: SocialPost) => a.code.localeCompare(b.code, "uk", { numeric: true });

export default function SocialCalendar({ month, posts, monthBacklog, generalBacklog, onOpen, onCreate, onMove }: Props) {
    const [dragId, setDragId] = useState<string | null>(null);
    const [over, setOver] = useState<string | null>(null);

    const cells = buildCells(month);
    const today = todayIso();

    const byDate = new Map<string, SocialPost[]>();
    posts.forEach((p) => {
        const list = byDate.get(p.date) ?? [];
        list.push(p);
        byDate.set(p.date, list);
    });
    byDate.forEach((list) => list.sort(byCode));
    const byStatus = (list: SocialPost[]) => [...list].sort((a, b) =>
        STATUSES.findIndex((s) => s.key === a.status) - STATUSES.findIndex((s) => s.key === b.status) || byCode(a, b));

    /** Обробники зони скидання: день календаря або беклог. */
    const dropZone = (target: string) => ({
        onDragOver: (e: React.DragEvent) => {
            if (!e.dataTransfer.types.includes(DND_TYPE)) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
            if (over !== target) setOver(target);
        },
        onDragLeave: (e: React.DragEvent) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver((o) => (o === target ? null : o));
        },
        onDrop: (e: React.DragEvent) => {
            e.preventDefault();
            const id = e.dataTransfer.getData(DND_TYPE);
            setOver(null);
            setDragId(null);
            if (!id) return;
            if (target === GENERAL_BACKLOG) onMove(id, "", "");
            else if (target === MONTH_BACKLOG) onMove(id, "", month);
            else onMove(id, target, target.slice(0, 7));
        },
    });

    const chip = (post: SocialPost) => {
        const status = STATUSES.find((s) => s.key === post.status);
        const nets = post.networks.map((n) => NETWORKS.find((x) => x.key === n)?.short).join(" ");
        return (
            <button
                key={post.id}
                type="button"
                draggable
                onDragStart={(e) => {
                    e.dataTransfer.setData(DND_TYPE, post.id);
                    e.dataTransfer.effectAllowed = "move";
                    setDragId(post.id);
                }}
                onDragEnd={() => { setDragId(null); setOver(null); }}
                onClick={(e) => { e.stopPropagation(); onOpen(post); }}
                title={`${post.code ? post.code + " · " : ""}${post.title}\n${labelOf(FORMATS, post.format)} · ${nets} · ${status?.label}\nПеретягни, щоб змінити дату`}
                className={`w-full text-left rounded-md px-1.5 py-1 text-[11px] leading-tight cursor-grab active:cursor-grabbing
                    hover:ring-1 hover:ring-orange-400 transition ${status?.cls} ${dragId === post.id ? "opacity-40" : ""}`}
            >
                <span className="flex items-center gap-1">
                    {post.code && <span className="font-mono font-semibold shrink-0">{post.code}</span>}
                    <span className="opacity-70 shrink-0">{labelOf(FORMATS, post.format)}</span>
                    <span className="ml-auto font-mono opacity-60 shrink-0">{nets}</span>
                </span>
                <span className="block truncate">{post.title || "Без назви"}</span>
            </button>
        );
    };

    const backlogPanel = (target: string, title: string, list: SocialPost[], create: () => void, hint: string) => (
        <section {...dropZone(target)}
                 className={`border border-neutral-800 rounded-xl bg-neutral-900 p-2 transition ${dropRing(target)}`}>
            <div className="flex items-center justify-between px-1 pb-2">
                <p className="text-sm font-semibold text-neutral-200">{title} · {list.length}</p>
                <button type="button" onClick={create}
                        className="text-orange-300 hover:text-orange-200 text-sm px-1" title="Новий пост сюди">+ Ідея</button>
            </div>
            <div className="flex flex-col gap-1 lg:max-h-[40vh] lg:overflow-y-auto min-h-12">
                {byStatus(list).map(chip)}
                {!list.length && <p className="text-xs text-neutral-500 text-center py-3">{hint}. Перетягни сюди пост</p>}
            </div>
        </section>
    );

    const dropRing = (target: string) => (over === target ? "ring-2 ring-inset ring-orange-400 bg-orange-500/10" : "");

    return (
        <div className="flex flex-col lg:flex-row gap-4 items-start">
            {/* Сітка місяця */}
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
                                 title="Клік по порожньому місцю — новий пост на цей день"
                                 className={`group bg-neutral-900 min-h-28 p-1.5 flex flex-col gap-1 cursor-pointer hover:bg-neutral-800/80 transition ${dropRing(date)}`}>
                                <div className="flex items-center justify-between">
                                    <span className={`text-xs ${isToday
                                        ? "bg-orange-500 text-white rounded-full w-5 h-5 flex items-center justify-center font-bold"
                                        : "text-neutral-400"}`}>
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

            {/* Беклоги: місяця і загальний */}
            <div className="w-full lg:w-72 shrink-0 lg:sticky lg:top-4 flex flex-col gap-3">
                {backlogPanel(MONTH_BACKLOG, `Беклог · ${monthLabel(month).toLowerCase()}`, monthBacklog,
                    () => onCreate("", month), "Пости цього місяця без дати")}
                {backlogPanel(GENERAL_BACKLOG, "Загальний беклог", generalBacklog,
                    () => onCreate("", ""), "Ідеї без місяця")}
            </div>
        </div>
    );
}

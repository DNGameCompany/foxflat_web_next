"use client";

import { useEffect, useState } from "react";
import {
    FORMATS,
    MaterialInput,
    NETWORKS,
    NetworkKey,
    PROD_STATUSES,
    PUB_STATUSES,
    Placement,
    RUBRICS,
    emptyPlacement,
    isUrl,
    mediaUrl,
} from "./socialTypes";

interface Props {
    initial: MaterialInput;
    isNew: boolean;
    onClose: () => void;
    onSave: (data: MaterialInput) => Promise<void>;
    onDelete?: () => Promise<void>;
}

const inputCls =
    "w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-orange-500";
const labelCls = "block text-xs text-neutral-400 mb-1";

export default function SocialMaterialEditor({ initial, isNew, onClose, onSave, onDelete }: Props) {
    const [form, setForm] = useState<MaterialInput>(initial);
    const [openCaption, setOpenCaption] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    const set = <K extends keyof MaterialInput>(key: K, value: MaterialInput[K]) =>
        setForm((f) => ({ ...f, [key]: value }));

    const setPlacement = (id: string, patch: Partial<Placement>) =>
        setForm((f) => ({ ...f, placements: f.placements.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));

    const addPlacement = (network: NetworkKey) =>
        setForm((f) => ({ ...f, placements: [...f.placements, emptyPlacement(network)] }));

    const removePlacement = (id: string) =>
        setForm((f) => ({ ...f, placements: f.placements.filter((p) => p.id !== id) }));

    const freeNetworks = NETWORKS.filter((n) => !form.placements.some((p) => p.network === n.key));

    const run = async (fn: () => Promise<void>) => {
        setBusy(true);
        setError("");
        try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); setBusy(false); }
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        run(() => onSave(form));
    };

    return (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto"
             onClick={onClose}>
            <form onSubmit={submit} onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-3xl bg-neutral-900 border border-orange-500/30 rounded-xl p-5 space-y-5 my-8">
                <div className="flex items-center justify-between">
                    <h4 className="text-xl font-bold text-orange-400">{isNew ? "Новий матеріал" : "Матеріал"}</h4>
                    <button type="button" onClick={onClose} className="text-neutral-400 hover:text-white text-2xl leading-none" aria-label="Закрити">×</button>
                </div>

                {/* ── Матеріал ── */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                        <label className={labelCls}>Код</label>
                        <input value={form.code} onChange={(e) => set("code", e.target.value)} placeholder="P7, R1…" className={inputCls} />
                    </div>
                    <div>
                        <label className={labelCls}>Виробництво</label>
                        <select value={form.status} onChange={(e) => set("status", e.target.value as MaterialInput["status"])} className={inputCls}>
                            {PROD_STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className={labelCls}>Формат</label>
                        <select value={form.format} onChange={(e) => set("format", e.target.value as MaterialInput["format"])} className={inputCls}>
                            {FORMATS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className={labelCls}>Рубрика</label>
                        <select value={form.rubric} onChange={(e) => set("rubric", e.target.value as MaterialInput["rubric"])} className={inputCls}>
                            {RUBRICS.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3">
                    <div>
                        <label className={labelCls}>Тема</label>
                        <input value={form.title} onChange={(e) => set("title", e.target.value)} required className={inputCls} />
                    </div>
                    <div>
                        <label className={labelCls}>Місяць плану <span className="text-neutral-500">(порожньо — загальний беклог)</span></label>
                        <div className="flex gap-1">
                            <input type="month" value={form.month} onChange={(e) => set("month", e.target.value)} className={inputCls} />
                            {form.month && (
                                <button type="button" onClick={() => set("month", "")} title="У загальний беклог"
                                        className="px-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300">×</button>
                            )}
                        </div>
                    </div>
                </div>

                <div>
                    <label className={labelCls}>Хук (перші 2 с / перший рядок)</label>
                    <input value={form.hook} onChange={(e) => set("hook", e.target.value)} className={inputCls} />
                </div>

                <div>
                    <label className={labelCls}>Нотатки: сценарій, слайди, що потрібно</label>
                    <textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={4} className={inputCls} />
                </div>

                <div>
                    <label className={labelCls}>Файли матеріалу (посилання на папку або шлях)</label>
                    <div className="flex gap-2">
                        <input value={form.asset} onChange={(e) => set("asset", e.target.value)} placeholder="https://drive.google.com/drive/folders/…" className={inputCls} />
                        {isUrl(form.asset) && (
                            <a href={form.asset.trim()} target="_blank" rel="noopener noreferrer"
                               className="shrink-0 px-3 py-2 rounded-lg bg-orange-500/15 text-orange-200 hover:bg-orange-500/25 text-sm">Відкрити ↗</a>
                        )}
                    </div>
                </div>

                {/* ── Публікації ── */}
                <div className="border-t border-neutral-800 pt-4 space-y-2">
                    <div className="flex items-center justify-between">
                        <p className="font-semibold text-neutral-200">Публікації · {form.placements.length}</p>
                        {freeNetworks.length > 0 && (
                            <div className="flex gap-1 text-sm">
                                {freeNetworks.map((n) => (
                                    <button type="button" key={n.key} onClick={() => addPlacement(n.key)}
                                            className="px-2.5 py-1 rounded-lg border border-neutral-700 text-neutral-300 hover:border-orange-500 hover:text-orange-200">
                                        + {n.label}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {!form.placements.length && (
                        <p className="text-sm text-neutral-500">Ще ні в яку мережу не плануєш. Додай мережу кнопкою вгорі.</p>
                    )}

                    {form.placements.map((p) => (
                        <div key={p.id} className="rounded-lg border border-neutral-800 bg-neutral-950/40 p-3 space-y-2">
                            <div className="grid grid-cols-2 md:grid-cols-[8rem_1fr_1fr_auto_auto] gap-2 items-center">
                                <select value={p.network} aria-label="Мережа"
                                        onChange={(e) => setPlacement(p.id, { network: e.target.value as NetworkKey })}
                                        className={`${inputCls} font-semibold text-orange-300`}>
                                    {NETWORKS.filter((n) => n.key === p.network || !form.placements.some((x) => x.network === n.key))
                                        .map((n) => <option key={n.key} value={n.key}>{n.label}</option>)}
                                </select>
                                <div className="flex gap-1">
                                    <input type="date" value={p.date} onChange={(e) => setPlacement(p.id, { date: e.target.value })}
                                           className={inputCls} aria-label="Дата публікації" />
                                    {p.date && (
                                        <button type="button" onClick={() => setPlacement(p.id, { date: "" })} title="Зняти дату"
                                                className="px-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300">×</button>
                                    )}
                                </div>
                                <select value={p.status} onChange={(e) => setPlacement(p.id, { status: e.target.value as Placement["status"] })}
                                        className={inputCls} aria-label="Статус публікації"
                                        title={PUB_STATUSES.find((s) => s.key === p.status)?.hint}>
                                    {PUB_STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                                </select>
                                <button type="button" onClick={() => setOpenCaption(openCaption === p.id ? null : p.id)}
                                        className="px-3 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-300">
                                    Підпис {p.caption ? `· ${p.caption.length}` : ""}
                                </button>
                                <button type="button" onClick={() => { if (confirm("Прибрати цю мережу з матеріалу?")) removePlacement(p.id); }}
                                        className="px-2 py-2 rounded-lg text-red-400 hover:bg-red-500/15 text-xs" title="Прибрати мережу">✕</button>
                            </div>
                            <div className="flex gap-2">
                                <input value={p.media} onChange={(e) => setPlacement(p.id, { media: e.target.value })}
                                       placeholder="Посилання на файли для цієї мережі" aria-label="Файли для мережі"
                                       className={`${inputCls} text-sm`} />
                                {mediaUrl(form, p) && (
                                    <a href={mediaUrl(form, p)} target="_blank" rel="noopener noreferrer"
                                       className="shrink-0 px-3 py-2 rounded-lg bg-orange-500/15 text-orange-200 hover:bg-orange-500/25 text-sm">Відкрити ↗</a>
                                )}
                            </div>
                            {openCaption === p.id && (
                                <textarea value={p.caption} onChange={(e) => setPlacement(p.id, { caption: e.target.value })}
                                          rows={6} maxLength={2200} placeholder="Підпис саме для цієї мережі"
                                          className={`${inputCls} font-mono`} />
                            )}
                        </div>
                    ))}
                    <p className="text-xs text-neutral-500">
                        «Чернетка» — дата в плані, але в планувальнику мережі ще не стоїть. «Заплановано» — вже поставлено в Meta Business Suite / TikTok.
                    </p>
                </div>

                {error && <p className="text-red-400 text-sm">{error}</p>}

                <div className="flex items-center gap-2 pt-2">
                    {onDelete && (
                        <button type="button" disabled={busy}
                                onClick={() => { if (confirm("Видалити матеріал разом з усіма публікаціями?")) run(onDelete); }}
                                className="px-4 py-2 rounded-lg text-red-400 hover:bg-red-500/15 text-sm">Видалити</button>
                    )}
                    <button type="button" onClick={onClose} className="ml-auto px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-sm">Скасувати</button>
                    <button type="submit" disabled={busy}
                            className="px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 font-semibold text-sm disabled:opacity-50">
                        {busy ? "Збереження…" : "Зберегти"}
                    </button>
                </div>
            </form>
        </div>
    );
}

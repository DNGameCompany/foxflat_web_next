"use client";

import { useEffect, useState } from "react";
import { FORMATS, NETWORKS, NetworkKey, RUBRICS, STATUSES, SocialPostInput } from "./socialTypes";

interface Props {
    initial: SocialPostInput;
    isNew: boolean;
    onClose: () => void;
    onSave: (data: SocialPostInput) => Promise<void>;
    onDelete?: () => Promise<void>;
}

const inputCls =
    "w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-orange-500";
const labelCls = "block text-xs text-neutral-400 mb-1";

export default function SocialPostEditor({ initial, isNew, onClose, onSave, onDelete }: Props) {
    const [form, setForm] = useState<SocialPostInput>(initial);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    const set = <K extends keyof SocialPostInput>(key: K, value: SocialPostInput[K]) =>
        setForm((f) => ({ ...f, [key]: value }));

    // Зняли дату — пост лишається в беклозі того самого місяця.
    const setDate = (date: string) => setForm((f) => ({ ...f, date, month: date ? date.slice(0, 7) : f.month }));

    const toggleNetwork = (n: NetworkKey) =>
        setForm((f) => ({
            ...f,
            networks: f.networks.includes(n) ? f.networks.filter((x) => x !== n) : [...f.networks, n],
        }));

    const run = async (fn: () => Promise<void>) => {
        setBusy(true);
        setError("");
        try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); setBusy(false); }
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.networks.length) { setError("Оберіть хоча б одну мережу"); return; }
        run(() => onSave(form));
    };

    return (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start md:items-center justify-center p-4 overflow-y-auto"
             onClick={onClose}>
            <form onSubmit={submit} onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-2xl bg-neutral-900 border border-orange-500/30 rounded-xl p-5 space-y-4 my-8">
                <div className="flex items-center justify-between">
                    <h4 className="text-xl font-bold text-orange-400">{isNew ? "Новий пост" : "Редагувати пост"}</h4>
                    <button type="button" onClick={onClose} className="text-neutral-400 hover:text-white text-2xl leading-none" aria-label="Закрити">×</button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                        <label className={labelCls}>Дата</label>
                        <div className="flex gap-1">
                            <input type="date" value={form.date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
                            {form.date && (
                                <button type="button" onClick={() => setDate("")} title="Зняти дату — у беклог місяця"
                                        className="px-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300">×</button>
                            )}
                        </div>
                    </div>
                    <div>
                        <label className={labelCls}>Місяць <span className="text-neutral-500">(порожньо — загальний беклог)</span></label>
                        <div className="flex gap-1">
                            <input type="month" value={form.month} disabled={!!form.date}
                                   onChange={(e) => set("month", e.target.value)} className={`${inputCls} disabled:opacity-50`} />
                            {!form.date && form.month && (
                                <button type="button" onClick={() => set("month", "")} title="У загальний беклог"
                                        className="px-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300">×</button>
                            )}
                        </div>
                    </div>
                    <div>
                        <label className={labelCls}>Код</label>
                        <input value={form.code} onChange={(e) => set("code", e.target.value)} placeholder="R1, C2…" className={inputCls} />
                    </div>
                    <div>
                        <label className={labelCls}>Статус</label>
                        <select value={form.status} onChange={(e) => set("status", e.target.value as SocialPostInput["status"])} className={inputCls}>
                            {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                        </select>
                    </div>
                </div>

                <div>
                    <label className={labelCls}>Тема</label>
                    <input value={form.title} onChange={(e) => set("title", e.target.value)} required className={inputCls} />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className={labelCls}>Формат</label>
                        <select value={form.format} onChange={(e) => set("format", e.target.value as SocialPostInput["format"])} className={inputCls}>
                            {FORMATS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className={labelCls}>Рубрика</label>
                        <select value={form.rubric} onChange={(e) => set("rubric", e.target.value as SocialPostInput["rubric"])} className={inputCls}>
                            {RUBRICS.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
                        </select>
                    </div>
                </div>

                <div>
                    <span className={labelCls}>Мережі</span>
                    <div className="flex flex-wrap gap-2">
                        {NETWORKS.map((n) => {
                            const on = form.networks.includes(n.key);
                            return (
                                <button type="button" key={n.key} onClick={() => toggleNetwork(n.key)}
                                        className={`px-3 py-1.5 rounded-lg text-sm border transition
                                            ${on ? "bg-orange-500/25 border-orange-500 text-orange-200" : "border-neutral-700 text-neutral-400 hover:border-neutral-500"}`}>
                                    {n.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div>
                    <label className={labelCls}>Хук (перші 2 с / перший рядок)</label>
                    <input value={form.hook} onChange={(e) => set("hook", e.target.value)} className={inputCls} />
                </div>

                <div>
                    <label className={labelCls}>Підпис до поста <span className="text-neutral-500">({form.caption.length}/2200)</span></label>
                    <textarea value={form.caption} onChange={(e) => set("caption", e.target.value)} rows={7} maxLength={2200}
                              className={`${inputCls} font-mono`} />
                </div>

                <div>
                    <label className={labelCls}>Нотатки: слайди, сценарій, що потрібно</label>
                    <textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={4} className={inputCls} />
                </div>

                <div>
                    <label className={labelCls}>Креатив (шлях або посилання)</label>
                    <input value={form.asset} onChange={(e) => set("asset", e.target.value)} placeholder="png/p1/p1.mp4" className={inputCls} />
                </div>

                {error && <p className="text-red-400 text-sm">{error}</p>}

                <div className="flex items-center gap-2 pt-2">
                    {onDelete && (
                        <button type="button" disabled={busy}
                                onClick={() => { if (confirm("Видалити пост?")) run(onDelete); }}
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

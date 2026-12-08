"use client";

import { useState } from "react";
import { MaterialInput, normalizeMaterial } from "./socialTypes";

interface Props {
    onClose: () => void;
    onImport: (items: MaterialInput[], update: boolean) => Promise<{ added: number; updated: number; skipped: number }>;
}

export default function SocialImport({ onClose, onImport }: Props) {
    const [text, setText] = useState("");
    const [result, setResult] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [update, setUpdate] = useState(true);

    const loadFile = async (file: File | undefined) => {
        if (file) setText(await file.text());
    };

    const submit = async () => {
        setError("");
        setResult("");
        let parsed: unknown;
        try { parsed = JSON.parse(text); } catch { setError("Це не валідний JSON"); return; }
        if (!Array.isArray(parsed)) { setError("Очікую масив постів: [ {...}, {...} ]"); return; }

        const items = parsed
            .filter((r) => r && typeof r === "object")
            .map((r) => normalizeMaterial(r as Record<string, unknown>));
        const invalid = parsed.length - items.length;
        if (!items.length) { setError("У масиві немає жодного матеріалу"); return; }

        setBusy(true);
        try {
            const { added, updated, skipped } = await onImport(items, update);
            setResult(`Додано: ${added}. Оновлено: ${updated}. Пропущено (вже є, оновлення вимкнено): ${skipped}.` +
                (invalid ? ` Не схожі на матеріал: ${invalid}.` : ""));
            setText("");
        } catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
            <div onClick={(e) => e.stopPropagation()}
                 className="w-full max-w-2xl bg-neutral-900 border border-orange-500/30 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                    <h4 className="text-xl font-bold text-orange-400">Імпорт матеріалів</h4>
                    <button onClick={onClose} className="text-neutral-400 hover:text-white text-2xl leading-none" aria-label="Закрити">×</button>
                </div>
                <p className="text-sm text-neutral-400">
                    Масив матеріалів: <code>code</code>, <code>title</code>, <code>format</code>, <code>rubric</code>,{" "}
                    <code>status</code> (idea / in_progress / ready), <code>month</code>, <code>hook</code>, <code>notes</code>,{" "}
                    <code>asset</code> і <code>placements</code>: [{"{"} <code>network</code>, <code>date</code>,{" "}
                    <code>status</code> (draft / scheduled / published / cancelled), <code>caption</code>, <code>media</code> — посилання на файли для мережі {"}"}].
                    Формат той самий, що в «Експорт місяця».
                </p>
                <input type="file" accept="application/json,.json" onChange={(e) => loadFile(e.target.files?.[0])}
                       className="text-sm text-neutral-300 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-neutral-800 file:text-white" />
                <textarea value={text} onChange={(e) => setText(e.target.value)} rows={12} placeholder="[ { ... } ]"
                          className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-orange-500" />
                <label className="flex items-start gap-2 text-sm text-neutral-300 cursor-pointer">
                    <input type="checkbox" checked={update} onChange={(e) => setUpdate(e.target.checked)} className="mt-1 accent-orange-500" />
                    <span>
                        Оновлювати наявні матеріали з тим самим кодом у цьому місяці.
                        <span className="block text-xs text-neutral-500">
                            Тексти й дати беруться з файлу, порожні поля не затирають наявні. Статуси, формат і рубрика
                            лишаються твої. Мережі, яких немає у файлі, не видаляються.
                        </span>
                    </span>
                </label>
                {error && <p className="text-red-400 text-sm">{error}</p>}
                {result && <p className="text-emerald-400 text-sm">{result}</p>}
                <div className="flex justify-end gap-2">
                    <button onClick={onClose} className="px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-sm">Закрити</button>
                    <button onClick={submit} disabled={busy || !text.trim()}
                            className="px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 font-semibold text-sm disabled:opacity-50">
                        {busy ? "Імпорт…" : "Імпортувати"}
                    </button>
                </div>
            </div>
        </div>
    );
}

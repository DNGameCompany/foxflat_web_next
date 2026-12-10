"use client";

import { useId, type ReactNode } from "react";

/** Поля форми конструктора — у стилі калькулятора: рамка line-strong, фокус accent, радіус btn. */

const INPUT =
    "w-full h-12 px-3.5 rounded-btn border border-line-strong bg-surface text-base text-ink placeholder:text-[#A9A6B2] " +
    "outline-none focus:border-accent transition-colors";

export function Field({
    label, value, onChange, placeholder, hint, warn, inputMode, type = "text", autoComplete = "off", className = "", maxLength,
}: {
    label: string;
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
    hint?: ReactNode;
    warn?: string | null;
    inputMode?: "text" | "numeric" | "decimal" | "tel" | "email";
    type?: "text" | "date" | "email" | "tel";
    autoComplete?: string;
    className?: string;
    maxLength?: number;
}) {
    const id = useId();
    return (
        <div className={`flex flex-col gap-1.5 min-w-0 ${className}`}>
            <label htmlFor={id} className="text-[15px] font-medium">{label}</label>
            <input
                id={id}
                type={type}
                value={value}
                inputMode={inputMode}
                placeholder={placeholder}
                autoComplete={autoComplete}
                maxLength={maxLength}
                onChange={(e) => onChange(e.target.value)}
                aria-describedby={hint || warn ? `${id}-h` : undefined}
                className={`${INPUT} ${warn ? "border-[#E0A100]" : ""}`}
            />
            {(warn || hint) && (
                <span id={`${id}-h`} className={`text-[13px] leading-snug ${warn ? "text-[#8A5A00]" : "text-subtle"}`}>
                    {warn || hint}
                </span>
            )}
        </div>
    );
}

/** Вибір варіанта чипами; повторний клік по обраному знімає вибір (лишається лінія в документі). */
export function Chips<T extends string>({
    label, options, value, onChange, hint,
}: {
    label: string;
    options: { label: string; value: T }[];
    value: T | "";
    onChange: (v: T | "") => void;
    hint?: ReactNode;
}) {
    const id = useId();
    return (
        <div className="flex flex-col gap-2 min-w-0">
            <span id={id} className="text-[15px] font-medium">{label}</span>
            <div role="radiogroup" aria-labelledby={id} className="flex flex-wrap gap-2">
                {options.map((o) => {
                    const on = o.value === value;
                    return (
                        <button
                            key={o.value}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            onClick={() => onChange(on ? "" : o.value)}
                            className={`min-h-11 px-4 rounded-full border text-[15px] font-medium transition-colors ${
                                on ? "bg-ink text-white border-ink" : "bg-surface text-ink border-line-strong hover:border-ink"
                            }`}
                        >
                            {o.label}
                        </button>
                    );
                })}
            </div>
            {hint && <span className="text-[13px] leading-snug text-subtle">{hint}</span>}
        </div>
    );
}

/** Група полів усередині кроку. */
export function Group({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
    return (
        <fieldset className="m-0 p-0 border-0 flex flex-col gap-4 min-w-0">
            <legend className="p-0 mb-1 text-lg font-bold">{title}</legend>
            {note && <p className="m-0 -mt-2 text-sm leading-relaxed text-muted">{note}</p>}
            {children}
        </fieldset>
    );
}

export function Row({ children, cols = 2 }: { children: ReactNode; cols?: 2 | 3 | 4 }) {
    const grid = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "grid-cols-2 sm:grid-cols-4" }[cols];
    return <div className={`grid gap-4 ${grid}`}>{children}</div>;
}

/** Компактне поле для таблиць (опис майна). */
export function CellInput({
    label, value, onChange, placeholder, className = "", inputMode,
}: {
    label: string;
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
    className?: string;
    inputMode?: "text" | "numeric";
}) {
    return (
        <input
            aria-label={label}
            value={value}
            placeholder={placeholder}
            inputMode={inputMode}
            autoComplete="off"
            onChange={(e) => onChange(e.target.value)}
            className={`h-11 min-w-0 px-3 rounded-[10px] border border-line-strong bg-surface text-[15px] text-ink placeholder:text-[#A9A6B2] outline-none focus:border-accent ${className}`}
        />
    );
}

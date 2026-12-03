'use client';

import { useEffect, useId, useRef, useState } from 'react';

export type SelectOption<T extends string> = { value: T; label: string };

/**
 * Випадний список у стилі сайту (замість нативного <select>).
 * Клавіатура: ↑/↓, Home/End, Enter/Space — вибір, Esc — закрити.
 */
export default function Select<T extends string>({
    value,
    options,
    onChange,
    label,
    hideLabel = false,
    className = '',
    size = 'md',
    align = 'left',
}: {
    value: T;
    options: SelectOption<T>[];
    onChange: (v: T) => void;
    label: string;
    hideLabel?: boolean;
    className?: string;
    size?: 'sm' | 'md';
    align?: 'left' | 'right';
}) {
    const uid = useId();
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(() => Math.max(0, options.findIndex((o) => o.value === value)));
    const rootRef = useRef<HTMLDivElement>(null);
    const btnRef = useRef<HTMLButtonElement>(null);
    const listRef = useRef<HTMLUListElement>(null);

    const current = options.find((o) => o.value === value) ?? options[0];

    useEffect(() => {
        if (!open) return;
        setActive(Math.max(0, options.findIndex((o) => o.value === value)));
        listRef.current?.focus();
        const onDown = (e: PointerEvent) => {
            if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener('pointerdown', onDown);
        return () => document.removeEventListener('pointerdown', onDown);
    }, [open, options, value]);

    const choose = (i: number) => {
        onChange(options[i].value);
        setOpen(false);
        btnRef.current?.focus();
    };

    const onListKey = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(options.length - 1, a + 1)); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
        else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
        else if (e.key === 'End') { e.preventDefault(); setActive(options.length - 1); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active); }
        else if (e.key === 'Escape' || e.key === 'Tab') { setOpen(false); if (e.key === 'Escape') btnRef.current?.focus(); }
    };

    const onBtnKey = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setOpen(true); }
    };

    const h = size === 'sm' ? 'h-10 text-sm pl-3.5 pr-3' : 'h-11 text-base pl-4 pr-3.5';

    return (
        <div ref={rootRef} className={`relative flex flex-col gap-1.5 ${className}`}>
            <span id={`${uid}-l`} className={hideLabel ? 'sr-only' : 'text-sm text-muted'}>{label}</span>
            <button
                ref={btnRef}
                type="button"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-labelledby={`${uid}-l ${uid}-v`}
                onClick={() => setOpen((o) => !o)}
                onKeyDown={onBtnKey}
                className={`${h} w-full flex items-center justify-between gap-3 rounded-btn border bg-surface text-ink font-medium transition-colors ${
                    open ? 'border-accent' : 'border-line-strong hover:border-subtle'
                }`}
            >
                <span id={`${uid}-v`} className="truncate">{current.label}</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"
                     className={`shrink-0 text-muted transition-transform duration-150 ${open ? 'rotate-180' : ''}`}>
                    <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </button>

            {open && (
                <ul
                    ref={listRef}
                    role="listbox"
                    tabIndex={-1}
                    aria-labelledby={`${uid}-l`}
                    aria-activedescendant={`${uid}-o${active}`}
                    onKeyDown={onListKey}
                    className={`absolute top-full mt-1.5 z-30 min-w-full w-max m-0 p-1.5 list-none bg-surface border border-line rounded-2xl shadow-[0_12px_32px_rgba(34,34,46,0.12)] !outline-none ${
                        align === 'right' ? 'right-0' : 'left-0'
                    }`}
                >
                    {options.map((o, i) => {
                        const selected = o.value === value;
                        return (
                            <li
                                key={o.value}
                                id={`${uid}-o${i}`}
                                role="option"
                                aria-selected={selected}
                                onMouseEnter={() => setActive(i)}
                                onClick={() => choose(i)}
                                className={`min-h-11 px-3 rounded-[10px] flex items-center justify-between gap-4 cursor-pointer text-[15px] ${
                                    i === active ? 'bg-peach-tint' : ''
                                } ${selected ? 'font-bold text-accent-text' : 'text-ink'}`}
                            >
                                {o.label}
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className={selected ? '' : 'invisible'}>
                                    <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}

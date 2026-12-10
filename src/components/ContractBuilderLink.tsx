"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import * as gTag from "@/lib/gtag";

export const BUILDER_PATH = "/docs/konstruktor-dohovoru-orendy";

/** Дані з інших інструментів, якими конструктор заповнить порожню форму (лише суми, без персональних даних). */
export interface BuilderPrefill {
    rent?: number;
    deposit?: number;
    from: string;
}

export const PREFILL_KEY = "foxflat_contract_builder_prefill";

/**
 * Посилання на конструктор договору. Кожне місце на сайті має свій placement —
 * подія builder_entry_click показує, звідки приходять у конструктор.
 */
export default function ContractBuilderLink({
    placement, className, children, prefill, onNavigate,
}: {
    placement: string;
    className?: string;
    children: ReactNode;
    prefill?: Omit<BuilderPrefill, "from">;
    onNavigate?: () => void;
}) {
    return (
        <Link
            href={BUILDER_PATH}
            className={className}
            onClick={() => {
                gTag.event({ action: "builder_entry_click", category: "contract_builder", label: placement, params: { placement } });
                if (prefill) {
                    try {
                        sessionStorage.setItem(PREFILL_KEY, JSON.stringify({ ...prefill, from: placement } satisfies BuilderPrefill));
                    } catch { /* приватний режим — просто без підстановки */ }
                }
                onNavigate?.();
            }}
        >
            {children}
        </Link>
    );
}

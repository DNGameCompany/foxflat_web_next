"use client";

import { forwardRef, Fragment, memo, type ReactNode } from "react";
import type { ContractData } from "@/src/lib/contract/data";
import {
    GRID_WIDTHS, KV_WIDTHS, PARTY_TITLES, flatten, signatureLines,
    type Block, type Part, type Seg,
} from "@/src/lib/contract/template";
import { buildDocument, type ContractVariant } from "@/src/lib/contract/document";

/** Якір блоку для прокрутки прев'ю до розділу поточного кроку. */
function anchorOf(b: Block): string | null {
    if (b.k === "title") {
        const first = b.lines[0]?.[0];
        if (first === "ДОГОВІР НАЙМУ (ОРЕНДИ)" || first === "ДОГОВІР ОРЕНДИ КВАРТИРИ") return "parties";
        if (first === "ДОДАТОК 1" || first === "ДОДАТОК") return "inventory";
    }
    if (b.k === "h") {
        if (b.text.startsWith("1. ")) return "object";
        if (b.text.startsWith("2. ")) return "terms";
        if (b.text.startsWith("5. ")) return "conditions";
    }
    return null;
}

function Segs({ segs }: { segs: Seg[] }) {
    return (
        <>
            {segs.map((s, i) => {
                if ("blank" in s) {
                    return (
                        <span
                            key={i}
                            aria-hidden="true"
                            className="inline-block align-baseline border-b border-[#9A9AA8] max-w-full"
                            style={{ width: `${Math.min(Math.max(s.blank, 3), 45) * 0.42}em` }}
                        >
                            &nbsp;
                        </span>
                    );
                }
                return s.filled ? (
                    <mark key={i} className="bg-peach-tint text-ink rounded-[3px] px-[2px] underline underline-offset-2 decoration-[#C9653F]/60">
                        {s.text}
                    </mark>
                ) : (
                    <Fragment key={i}>{s.text}</Fragment>
                );
            })}
        </>
    );
}

function Cols({ widths, children }: { widths: number[]; children: ReactNode[] }) {
    return (
        <div className="grid border-l border-t border-[#C8C8D0]" style={{ gridTemplateColumns: widths.map((w) => `${w}fr`).join(" ") }}>
            {children}
        </div>
    );
}

const cell = "px-1.5 py-1 border-r border-b border-[#C8C8D0] min-h-[1.9em] break-words";

function BlockView({ b, d }: { b: Block; d: ContractData }) {
    const s = (parts: Part[]) => <Segs segs={flatten(parts, d)} />;
    switch (b.k) {
        case "title":
            return (
                <div className="text-center font-bold text-[1.12em] leading-snug mb-2">
                    {b.lines.map((l, i) => <div key={i}>{s(l)}</div>)}
                </div>
            );
        case "center":
            return <p className="text-center text-[0.9em] text-[#44444F] my-2">{s(b.parts)}</p>;
        case "h":
            return <h3 className="font-bold text-[1em] mt-4 mb-1.5">{b.text}</h3>;
        case "p":
            return <p className={`my-1.5 ${b.bold ? "font-bold" : ""}`}>{s(b.parts)}</p>;
        case "list":
            return (
                <div className="my-1.5">
                    {b.lead && <p className={`my-1 ${b.boldLead ? "font-bold" : ""}`}>{s(b.lead)}</p>}
                    <ul className="m-0 pl-5 list-disc">
                        {b.items.map((it, i) => <li key={i} className="my-0.5">{s(it)}</li>)}
                    </ul>
                </div>
            );
        case "kv":
            return (
                <div className="my-2">
                    <Cols widths={KV_WIDTHS}>
                        {b.rows.flatMap((r, i) => [
                            <div key={`l${i}`} className={`${cell} bg-[#F2F2F2] font-bold`}>{r.label}</div>,
                            <div key={`v${i}`} className={cell}>{s(r.value)}</div>,
                        ])}
                    </Cols>
                </div>
            );
        case "grid": {
            const w = GRID_WIDTHS[b.head.length] ?? b.head.map(() => 1);
            return (
                <div className="my-2">
                    <Cols widths={w}>
                        {[
                            ...b.head.map((h, i) => <div key={`h${i}`} className={`${cell} bg-[#F2F2F2] font-bold`}>{h}</div>),
                            ...b.rows.flatMap((r, ri) => r.map((c, ci) => <div key={`${ri}-${ci}`} className={cell}>{s(c)}</div>)),
                        ]}
                    </Cols>
                </div>
            );
        }
        case "signatures":
            return (
                <div className="grid grid-cols-2 gap-4 mt-3 mb-1">
                    {(["landlord", "tenant"] as const).map((who) => (
                        <div key={who} className="flex flex-col gap-1 min-w-0">
                            <div className="font-bold">{PARTY_TITLES[who]}</div>
                            {signatureLines(who, b.date).map((l, i) => <div key={i} className="break-words">{s(l)}</div>)}
                        </div>
                    ))}
                </div>
            );
        case "pageBreak":
            return <hr className="my-6 border-0 border-t-2 border-dashed border-[#E4E2E6]" />;
    }
}

/** Живий перегляд документа: введені дані підсвічені, порожні поля — лінії, як у файлі. */
const BuilderPreview = memo(forwardRef<HTMLDivElement, { data: ContractData; variant?: ContractVariant; narrow?: boolean }>(function BuilderPreview({ data, variant = "full", narrow }, ref) {
    const blocks = buildDocument(data, variant);
    return (
        <div ref={ref} className={`font-['Times_New_Roman',Georgia,serif] text-[13px] leading-[1.45] text-[#1C1C24] ${narrow ? "text-left" : "text-justify hyphens-auto"}`} lang="uk">
            {blocks.map((b, i) => {
                const a = anchorOf(b);
                return (
                    <div key={i} data-anchor={a ?? undefined} className={a ? "scroll-mt-4" : undefined}>
                        <BlockView b={b} d={data} />
                    </div>
                );
            })}
        </div>
    );
}));

export default BuilderPreview;

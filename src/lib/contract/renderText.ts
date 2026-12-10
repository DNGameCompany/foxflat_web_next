/** Документ конструктора як простий текст: для звірки з еталонним шаблоном і для тестів. */
import { ContractData } from "./data";
import { Block, Part, PARTY_TITLES, resolve, signatureLines } from "./template";
import { buildDocument, type ContractVariant } from "./document";

export interface TextOptions {
    /** Як друкувати порожню лінію; за замовчуванням — «_» потрібної ширини. */
    blank?: (width: number) => string;
    /** Роздільник колонок таблиць; за замовчуванням « | ». */
    cellSep?: string;
    variant?: ContractVariant;
}

export function partsToText(parts: Part[], d: ContractData, o: TextOptions = {}): string {
    const blank = o.blank ?? ((w: number) => "_".repeat(Math.max(w, 3)));
    return parts
        .map((p) => {
            if (typeof p === "string") return p;
            if ("blank" in p) return blank(p.blank);
            return partsToText(resolve(p, d), d, o);
        })
        .join("");
}

function blockToLines(b: Block, d: ContractData, o: TextOptions): string[] {
    const txt = (parts: Part[]) => partsToText(parts, d, o);
    const sep = o.cellSep ?? " | ";
    switch (b.k) {
        case "title":
            return b.lines.map(txt);
        case "center":
        case "p":
            return [txt(b.parts)];
        case "h":
            return [b.text];
        case "list":
            return [...(b.lead ? [txt(b.lead)] : []), ...b.items.map((i) => `• ${txt(i)}`)];
        case "kv":
            return b.rows.map((r) => `${r.label}${sep}${txt(r.value)}`);
        case "grid":
            return [b.head.join(sep), ...b.rows.map((r) => r.map(txt).join(sep))];
        case "signatures":
            return (["landlord", "tenant"] as const).flatMap((who) => [
                PARTY_TITLES[who],
                ...signatureLines(who, b.date).map(txt),
            ]);
        case "pageBreak":
            return ["\f"];
    }
}

export function contractToText(d: ContractData, o: TextOptions = {}): string {
    return buildDocument(d, o.variant).flatMap((b) => blockToLines(b, d, o)).join("\n");
}

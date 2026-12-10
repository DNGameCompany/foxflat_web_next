/**
 * Заповнений договір у Word (.docx). Працює в браузері (Packer.toBlob) і в Node (Packer.toBuffer, для перевірок).
 * Верстка повторює private/docs/dogovir-najmu-zhytla-shablon.docx: Times New Roman, ті самі поля сторінки й колонтитули.
 */
import {
    AlignmentType, BorderStyle, Document, Footer, Header, Packer, PageBreak, PageNumber, Paragraph,
    ShadingType, Table, TableCell, TableRow, TextRun, VerticalAlign, WidthType,
} from "docx";
import { ContractData } from "./data";
import { Block, GRID_WIDTHS, KV_WIDTHS, PARTY_TITLES, Part, Seg, flatten, signatureLines } from "./template";
import { VARIANT_INFO, buildDocument, type ContractVariant } from "./document";

const FONT = "Times New Roman";
const SYMBOL_FONT = "Segoe UI Symbol"; // ■ □ ⚠ — як у шаблоні
const SIZE = 22; // пів-пункти: 11 pt
const GREY = "666666";
const BORDER = { style: BorderStyle.SINGLE, size: 4, color: "8C8C8C" };
const CELL_BORDERS = { top: BORDER, bottom: BORDER, left: BORDER, right: BORDER };
const NO_BORDERS = {
    top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
    bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
    left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
    right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
};
const SYMBOLS = /([■□⚠])/;

interface RunStyle { bold?: boolean; size?: number; italics?: boolean; color?: string }

/** Фрагменти → TextRun-и: символи окремим шрифтом, введені значення підкреслені. */
function runs(segs: Seg[], st: RunStyle = {}): TextRun[] {
    const base = { font: FONT, size: st.size ?? SIZE, bold: st.bold, italics: st.italics, color: st.color };
    return segs.flatMap((s) => {
        if ("blank" in s) return [new TextRun({ ...base, text: "_".repeat(Math.max(s.blank, 3)) })];
        return s.text.split(SYMBOLS).filter(Boolean).map((chunk) =>
            SYMBOLS.test(chunk)
                ? new TextRun({ ...base, text: chunk, font: SYMBOL_FONT })
                : new TextRun({ ...base, text: chunk, underline: s.filled ? {} : undefined }),
        );
    });
}

const para = (children: TextRun[], o: { align?: (typeof AlignmentType)[keyof typeof AlignmentType]; before?: number; after?: number; indent?: number; keepNext?: boolean } = {}) =>
    new Paragraph({
        children,
        alignment: o.align ?? AlignmentType.JUSTIFIED,
        spacing: { before: o.before ?? 0, after: o.after ?? 60, line: 264 },
        indent: o.indent ? { left: o.indent, hanging: 200 } : undefined,
        keepNext: o.keepNext,
    });

function cell(children: Paragraph[], widthPct: number, o: { shade?: boolean; borders?: boolean } = {}) {
    return new TableCell({
        children,
        width: { size: widthPct, type: WidthType.PERCENTAGE },
        borders: o.borders === false ? NO_BORDERS : CELL_BORDERS,
        shading: o.shade ? { type: ShadingType.CLEAR, color: "auto", fill: "F2F2F2" } : undefined,
        margins: { top: 40, bottom: 40, left: 80, right: 80 },
        verticalAlign: VerticalAlign.CENTER,
    });
}

const cellPara = (children: TextRun[]) => para(children, { align: AlignmentType.LEFT, after: 0 });


function table(rows: TableRow[]) {
    return new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } });
}

function blockToDocx(b: Block, d: ContractData, next?: Block): (Paragraph | Table)[] {
    const segs = (parts: Part[]) => flatten(parts, d);
    // абзац перед підписами тримаємо на одній сторінці з ними
    const keep = next?.k === "signatures";
    switch (b.k) {
        case "title":
            return b.lines.map((l, i) => para(runs(segs(l), { bold: true, size: 26 }), {
                align: AlignmentType.CENTER, after: i === b.lines.length - 1 ? 120 : 0,
            }));
        case "center":
            return [para(runs(segs(b.parts), { size: 20 }), { align: AlignmentType.CENTER, after: 160 })];
        case "h":
            return [para(runs([{ text: b.text }], { bold: true }), { before: 160, after: 80, keepNext: true, align: AlignmentType.LEFT })];
        case "p":
            return [para(runs(segs(b.parts), { bold: b.bold }), { keepNext: b.bold || keep })];
        case "list":
            return [
                ...(b.lead ? [para(runs(segs(b.lead), { bold: b.boldLead }), { keepNext: true })] : []),
                ...b.items.map((it) => para([new TextRun({ font: FONT, size: SIZE, text: "•\t" }), ...runs(segs(it))], { indent: 360, after: 40 })),
            ];
        case "kv":
            return [table(b.rows.map((r) => new TableRow({
                cantSplit: true,
                children: [
                    cell([cellPara(runs([{ text: r.label }], { bold: true }))], KV_WIDTHS[0], { shade: true }),
                    cell([cellPara(runs(segs(r.value)))], KV_WIDTHS[1]),
                ],
            }))), para([], { after: 60 })];
        case "grid": {
            const w = GRID_WIDTHS[b.head.length] ?? b.head.map(() => 100 / b.head.length);
            return [table([
                new TableRow({
                    tableHeader: true,
                    children: b.head.map((h, i) => cell([cellPara(runs([{ text: h }], { bold: true }))], w[i], { shade: true })),
                }),
                ...b.rows.map((r) => new TableRow({
                    cantSplit: true,
                    height: { value: 320, rule: "atLeast" },
                    children: r.map((c, i) => cell([cellPara(runs(segs(c)))], w[i])),
                })),
            ]), para([], { after: 60 })];
        }
        case "signatures": {
            const side = (who: "landlord" | "tenant") => [
                para(runs([{ text: PARTY_TITLES[who] }], { bold: true }), { align: AlignmentType.LEFT, after: 80 }),
                ...signatureLines(who, b.date).map((l) => para(runs(segs(l)), { align: AlignmentType.LEFT, after: 80 })),
            ];
            return [
                para([], { after: 120, keepNext: true }),
                table([new TableRow({
                    cantSplit: true,
                    children: [cell(side("landlord"), 50, { borders: false }), cell(side("tenant"), 50, { borders: false })],
                })]),
            ];
        }
        case "pageBreak":
            return [new Paragraph({ children: [new PageBreak()] })];
    }
}

const markRun = (text: string) => new TextRun({ text, font: "Arial", size: 16, italics: true, color: GREY });

export function contractDocument(d: ContractData, variant: ContractVariant = "full"): Document {
    return new Document({
        creator: "FoxFlat.com.ua",
        title: VARIANT_INFO[variant].title,
        styles: { default: { document: { run: { font: FONT, size: SIZE } } } },
        sections: [{
            properties: {
                page: {
                    size: { width: 11904, height: 16838 },
                    margin: { top: 1000, right: 770, bottom: 900, left: 1134, header: 450, footer: 400 },
                },
            },
            headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [markRun("FoxFlat.com.ua")] })] }) },
            footers: {
                default: new Footer({
                    children: [new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [
                            markRun("Сторінка "),
                            new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 16, italics: true, color: GREY }),
                            markRun(" з "),
                            new TextRun({ children: [PageNumber.TOTAL_PAGES], font: "Arial", size: 16, italics: true, color: GREY }),
                            markRun("  |  FoxFlat.com.ua"),
                        ],
                    })],
                }),
            },
            children: buildDocument(d, variant).flatMap((b, i, all) => blockToDocx(b, d, all[i + 1])),
        }],
    });
}

/** Готовий .docx для завантаження в браузері. */
export function contractDocxBlob(d: ContractData, variant: ContractVariant = "full"): Promise<Blob> {
    return Packer.toBlob(contractDocument(d, variant));
}

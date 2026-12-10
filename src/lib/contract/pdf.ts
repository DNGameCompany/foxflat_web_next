/**
 * Заповнений договір у PDF (pdf-lib + fontkit, шрифт Noto Serif із public/fonts/contract).
 * Працює в браузері й у Node. Невелика власна верстка: перенос рядків, вирівнювання по ширині,
 * таблиці, підписи у дві колонки, колонтитули «Сторінка N з M | FoxFlat.com.ua».
 * Символів ■ □ ⚠ у шрифті немає — вони малюються векторно.
 */
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, PDFFont, PDFPage, rgb } from "pdf-lib";
import { ContractData } from "./data";
import { Block, GRID_WIDTHS, KV_WIDTHS, PARTY_TITLES, Part, Seg, flatten, signatureLines } from "./template";
import { VARIANT_INFO, buildDocument, type ContractVariant } from "./document";

export interface ContractFonts {
    regular: ArrayBuffer | Uint8Array;
    bold: ArrayBuffer | Uint8Array;
}

// A4 і поля — як у Word-шаблоні (у twips/20)
const PAGE_W = 595.28;
const PAGE_H = 841.89;
const M = { top: 50, bottom: 50, left: 56.7, right: 38.5 };
const CONTENT_W = PAGE_W - M.left - M.right;

const SIZE = 10;
const LEAD = 1.28; // міжрядковий інтервал
const BLACK = rgb(0, 0, 0);
const GREY = rgb(0.4, 0.4, 0.4);
const LINE = rgb(0.55, 0.55, 0.55);
const SHADE = rgb(0.95, 0.95, 0.95);
const CELL_PAD = 4;

const SYMBOLS = /([■□⚠])/;
type Align = "left" | "center" | "justify";

interface Style { bold?: boolean; size?: number }

interface Token {
    text: string;
    font: PDFFont;
    size: number;
    width: number;
    space?: boolean;
    underline?: boolean;
    sym?: "■" | "□" | "⚠";
}

class Writer {
    pages: PDFPage[] = [];
    page!: PDFPage;
    y = 0;

    constructor(private doc: PDFDocument, private regular: PDFFont, private bold: PDFFont) {
        this.newPage();
    }

    newPage() {
        this.page = this.doc.addPage([PAGE_W, PAGE_H]);
        this.pages.push(this.page);
        this.y = PAGE_H - M.top;
    }

    get atTop() {
        return this.y >= PAGE_H - M.top - 0.5;
    }

    ensure(h: number) {
        if (this.y - h < M.bottom && !this.atTop) this.newPage();
    }

    font(st: Style) {
        return st.bold ? this.bold : this.regular;
    }

    // ── токени й рядки ──

    tokens(segs: Seg[], st: Style = {}): Token[] {
        const size = st.size ?? SIZE;
        const font = this.font(st);
        const out: Token[] = [];
        for (const s of segs) {
            if ("blank" in s) {
                const text = "_".repeat(Math.max(s.blank, 3));
                out.push({ text, font: this.regular, size, width: this.regular.widthOfTextAtSize(text, size) });
                continue;
            }
            for (const piece of s.text.split(/(\s+)/)) {
                if (!piece) continue;
                if (/^\s+$/.test(piece)) {
                    // нерозривний пробіл — частина слова (15 000)
                    out.push({ text: " ", font, size, width: font.widthOfTextAtSize(" ", size), space: true, underline: s.filled });
                    continue;
                }
                for (const chunk of piece.split(SYMBOLS)) {
                    if (!chunk) continue;
                    if (SYMBOLS.test(chunk)) {
                        out.push({ text: chunk, font, size, width: size * (chunk === "⚠" ? 1.0 : 0.72), sym: chunk as Token["sym"] });
                    } else {
                        out.push({ text: chunk, font, size, width: font.widthOfTextAtSize(chunk, size), underline: s.filled });
                    }
                }
            }
        }
        // пробіл підкреслюємо, лише якщо він усередині введеного значення
        out.forEach((t, i) => {
            if (t.space && t.underline) t.underline = !!out[i - 1]?.underline && !!out[i + 1]?.underline;
        });
        return out;
    }

    /** Розбивка на рядки; надто довге слово (IBAN у вузькій колонці) ріжеться по символах. */
    wrap(tokens: Token[], maxW: number): Token[][] {
        const lines: Token[][] = [];
        let line: Token[] = [];
        let w = 0;
        const flush = () => {
            while (line.length && line[line.length - 1].space) line.pop();
            lines.push(line);
            line = [];
            w = 0;
        };
        // «слово» = кілька токенів без пробілу між ними (напр. «15 000» або «гривень)» + символ)
        const words: Token[][] = [];
        let cur: Token[] = [];
        for (const t of tokens) {
            if (t.space) {
                if (cur.length) words.push(cur);
                words.push([t]);
                cur = [];
            } else cur.push(t);
        }
        if (cur.length) words.push(cur);

        for (const word of words) {
            const ww = word.reduce((a, t) => a + t.width, 0);
            if (word[0].space) {
                if (line.length) {
                    line.push(word[0]);
                    w += ww;
                }
                continue;
            }
            if (w + ww <= maxW) {
                line.push(...word);
                w += ww;
                continue;
            }
            if (line.length) flush();
            if (ww <= maxW) {
                line.push(...word);
                w = ww;
                continue;
            }
            for (const t of word) {
                let rest = t.text;
                while (rest) {
                    let n = rest.length;
                    while (n > 1 && w + t.font.widthOfTextAtSize(rest.slice(0, n), t.size) > maxW) n--;
                    const part = rest.slice(0, n);
                    const pw = t.font.widthOfTextAtSize(part, t.size);
                    line.push({ ...t, text: part, width: t.sym ? t.width : pw });
                    w += t.sym ? t.width : pw;
                    rest = t.sym ? "" : rest.slice(n);
                    if (rest) flush();
                }
            }
        }
        if (line.length || !lines.length) flush();
        return lines;
    }

    drawLine(line: Token[], x: number, y: number, maxW: number, align: Align, last: boolean) {
        const lw = line.reduce((a, t) => a + t.width, 0);
        let extra = 0;
        let cx = x;
        if (align === "center") cx = x + (maxW - lw) / 2;
        if (align === "justify" && !last) {
            const spaces = line.filter((t) => t.space).length;
            if (spaces && maxW - lw < maxW * 0.35) extra = (maxW - lw) / spaces;
        }
        for (const t of line) {
            const w = t.width + (t.space ? extra : 0);
            if (t.sym) this.drawSymbol(t, cx, y);
            else if (!t.space) this.page.drawText(t.text, { x: cx, y, font: t.font, size: t.size, color: BLACK });
            if (t.underline) {
                this.page.drawLine({ start: { x: cx, y: y - 1.6 }, end: { x: cx + w, y: y - 1.6 }, thickness: 0.5, color: BLACK });
            }
            cx += w;
        }
    }

    drawSymbol(t: Token, x: number, y: number) {
        const s = t.size * 0.62;
        if (t.sym === "□" || t.sym === "■") {
            this.page.drawRectangle({
                x: x + 0.5, y: y - 0.3, width: s, height: s, borderWidth: 0.6, borderColor: BLACK,
                color: t.sym === "■" ? BLACK : undefined,
            });
        } else {
            const h = t.size * 0.82;
            this.page.drawSvgPath(`M ${h / 2} 0 L ${h} ${h} L 0 ${h} Z`, {
                x: x + 0.5, y: y + h - 0.8, borderColor: BLACK, borderWidth: 0.7,
            });
            this.page.drawText("!", { x: x + 0.5 + h / 2 - this.bold.widthOfTextAtSize("!", t.size * 0.7) / 2, y: y + 0.6, size: t.size * 0.7, font: this.bold });
        }
    }

    // ── блоки ──

    paragraph(segs: Seg[], o: Style & { align?: Align; before?: number; after?: number; indent?: number; bullet?: boolean; keepNext?: number } = {}) {
        const size = o.size ?? SIZE;
        const lh = size * LEAD;
        const indent = o.indent ?? 0;
        const lines = this.wrap(this.tokens(segs, o), CONTENT_W - indent);
        if (!this.atTop) this.y -= o.before ?? 0;
        this.ensure(lh * Math.min(lines.length, 2) + (o.keepNext ?? 0));
        lines.forEach((line, i) => {
            this.ensure(lh);
            this.y -= size;
            if (o.bullet && i === 0) this.page.drawText("•", { x: M.left + indent - 9, y: this.y, size, font: this.regular });
            this.drawLine(line, M.left + indent, this.y, CONTENT_W - indent, o.align ?? "justify", i === lines.length - 1);
            this.y -= lh - size;
        });
        this.y -= o.after ?? 3;
    }

    table(rows: { segs: Seg[]; bold?: boolean; shade?: boolean }[][], widthsPct: number[], minRowH = 0) {
        const widths = widthsPct.map((p) => (CONTENT_W * p) / 100);
        const lh = SIZE * LEAD;
        for (const row of rows) {
            const cells = row.map((c, i) => this.wrap(this.tokens(c.segs, { bold: c.bold }), widths[i] - CELL_PAD * 2));
            const h = Math.max(minRowH, ...cells.map((ls) => ls.filter((l) => l.length).length * lh)) + CELL_PAD * 2;
            this.ensure(h);
            let x = M.left;
            const top = this.y;
            row.forEach((c, i) => {
                this.page.drawRectangle({
                    x, y: top - h, width: widths[i], height: h,
                    borderWidth: 0.5, borderColor: LINE, color: c.shade ? SHADE : undefined,
                });
                let ly = top - CELL_PAD;
                cells[i].forEach((line) => {
                    ly -= SIZE;
                    this.drawLine(line, x + CELL_PAD, ly, widths[i] - CELL_PAD * 2, "left", true);
                    ly -= lh - SIZE;
                });
                x += widths[i];
            });
            this.y = top - h;
        }
        this.y -= 6;
    }

    signaturesHeight(rows: number) {
        return rows * (SIZE * LEAD + 2) + 12;
    }

    signatures(cols: Seg[][][]) {
        const colW = CONTENT_W / 2 - 8;
        const lh = SIZE * LEAD + 2;
        const wrapped = cols.map((lines) => lines.map((l, i) => this.wrap(this.tokens(l, { bold: i === 0 }), colW)));
        const h = Math.max(...wrapped.map((c) => c.reduce((a, ls) => a + ls.length, 0))) * lh;
        if (!this.atTop) this.y -= 8;
        this.ensure(h);
        const top = this.y;
        wrapped.forEach((col, ci) => {
            let y = top;
            const x = M.left + ci * (CONTENT_W / 2 + 8);
            col.forEach((ls) => ls.forEach((line) => {
                y -= SIZE;
                this.drawLine(line, x, y, colW, "left", true);
                y -= lh - SIZE;
            }));
        });
        this.y = top - h - 4;
    }

    decorate() {
        const n = this.pages.length;
        this.pages.forEach((p, i) => {
            const mark = "FoxFlat.com.ua";
            p.drawText(mark, { x: PAGE_W - M.right - this.regular.widthOfTextAtSize(mark, 8), y: PAGE_H - 22.5 - 8, size: 8, font: this.regular, color: GREY });
            const foot = `Сторінка ${i + 1} з ${n}  |  FoxFlat.com.ua`;
            p.drawText(foot, { x: (PAGE_W - this.regular.widthOfTextAtSize(foot, 8)) / 2, y: 20, size: 8, font: this.regular, color: GREY });
        });
    }
}

const SIGN_ROWS = 8; // назва сторони + 5 реквізитів + підпис + дата

function renderBlock(w: Writer, b: Block, d: ContractData, next?: Block) {
    // заголовок перед підписами не лишаємо сам унизу сторінки
    const keep = next?.k === "signatures" ? w.signaturesHeight(SIGN_ROWS) : 0;
    const segs = (parts: Part[]) => flatten(parts, d);
    switch (b.k) {
        case "title":
            b.lines.forEach((l, i) => w.paragraph(segs(l), { bold: true, size: 12.5, align: "center", after: i === b.lines.length - 1 ? 8 : 1 }));
            return;
        case "center":
            w.paragraph(segs(b.parts), { size: 9.5, align: "center", after: 10 });
            return;
        case "h":
            w.paragraph([{ text: b.text }], { bold: true, align: "left", before: 8, after: 4, keepNext: Math.max(keep, SIZE * LEAD * 2) });
            return;
        case "p":
            w.paragraph(segs(b.parts), { bold: b.bold, keepNext: Math.max(keep, b.bold ? SIZE * LEAD * 2 : 0) });
            return;
        case "list":
            if (b.lead) w.paragraph(segs(b.lead), { bold: b.boldLead, keepNext: SIZE * LEAD });
            b.items.forEach((it) => w.paragraph(segs(it), { indent: 18, bullet: true, after: 2 }));
            return;
        case "kv":
            w.table(b.rows.map((r) => [{ segs: [{ text: r.label }], bold: true, shade: true }, { segs: segs(r.value) }]), KV_WIDTHS);
            return;
        case "grid":
            w.table([
                b.head.map((h) => ({ segs: [{ text: h }], bold: true, shade: true })),
                ...b.rows.map((r) => r.map((c) => ({ segs: segs(c) }))),
            ], GRID_WIDTHS[b.head.length] ?? b.head.map(() => 100 / b.head.length), SIZE * LEAD);
            return;
        case "signatures":
            w.signatures((["landlord", "tenant"] as const).map((who) => [
                [{ text: PARTY_TITLES[who] }],
                ...signatureLines(who, b.date).map(segs),
            ]));
            return;
        case "pageBreak":
            if (!w.atTop) w.newPage();
            return;
    }
}

export async function contractPdf(d: ContractData, fonts: ContractFonts, variant: ContractVariant = "full"): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    doc.registerFontkit(fontkit);
    doc.setTitle(VARIANT_INFO[variant].title);
    doc.setCreator("FoxFlat.com.ua");
    doc.setProducer("FoxFlat.com.ua");
    const regular = await doc.embedFont(fonts.regular, { subset: true });
    const bold = await doc.embedFont(fonts.bold, { subset: true });
    const w = new Writer(doc, regular, bold);
    const blocks = buildDocument(d, variant);
    blocks.forEach((b, i) => renderBlock(w, b, d, blocks[i + 1]));
    w.decorate();
    return doc.save();
}

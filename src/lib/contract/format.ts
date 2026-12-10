/** Форматування значень для тексту договору: дати, сума прописом. Без залежностей, працює і в браузері, і в Node. */

const MONTHS_GEN = [
    "січня", "лютого", "березня", "квітня", "травня", "червня",
    "липня", "серпня", "вересня", "жовтня", "листопада", "грудня",
];

export interface DateParts {
    day: string; // «05»
    month: string; // «березня»
    year: string; // «2027»
}

/** "2027-03-05" → { day: "05", month: "березня", year: "2027" }; некоректна дата → null. */
export function dateParts(iso: string | undefined | null): DateParts | null {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((iso ?? "").trim());
    if (!m) return null;
    const [, y, mo, d] = m;
    const month = Number(mo);
    const day = Number(d);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    return { day: d, month: MONTHS_GEN[month - 1], year: y };
}

/** «05» березня 2027 р. — для зведених текстів (прев'ю, підказки). */
export function formatDate(iso: string | undefined | null): string | null {
    const p = dateParts(iso);
    return p ? `«${p.day}» ${p.month} ${p.year} р.` : null;
}

/** Дата закінчення: початок + N місяців − 1 день ("2027-03-01", 11 → "2028-01-31"). */
export function addMonthsMinusDay(startIso: string, months: number): string | null {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startIso);
    if (!m || !Number.isInteger(months) || months < 1 || months > 600) return null;
    const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
    // не «перескакуємо» місяць: 31 січня + 1 міс. → 28/29 лютого
    const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
    target.setUTCDate(Math.min(d.getUTCDate(), lastDay));
    target.setUTCDate(target.getUTCDate() - 1);
    return target.toISOString().slice(0, 10);
}

// ───────────── сума прописом ─────────────

const ONES_M = ["", "один", "два", "три", "чотири", "п'ять", "шість", "сім", "вісім", "дев'ять"];
const ONES_F = ["", "одна", "дві", "три", "чотири", "п'ять", "шість", "сім", "вісім", "дев'ять"];
const TEENS = ["десять", "одинадцять", "дванадцять", "тринадцять", "чотирнадцять", "п'ятнадцять",
    "шістнадцять", "сімнадцять", "вісімнадцять", "дев'ятнадцять"];
const TENS = ["", "", "двадцять", "тридцять", "сорок", "п'ятдесят", "шістдесят", "сімдесят", "вісімдесят", "дев'яносто"];
const HUNDREDS = ["", "сто", "двісті", "триста", "чотириста", "п'ятсот", "шістсот", "сімсот", "вісімсот", "дев'ятсот"];

/** Форма слова після числа: [1 гривня, 2 гривні, 5 гривень]. */
export function plural(n: number, forms: [string, string, string]): string {
    const n100 = n % 100;
    const n10 = n % 10;
    if (n100 >= 11 && n100 <= 14) return forms[2];
    if (n10 === 1) return forms[0];
    if (n10 >= 2 && n10 <= 4) return forms[1];
    return forms[2];
}

function triad(n: number, feminine: boolean): string[] {
    const out: string[] = [];
    const h = Math.floor(n / 100);
    const rest = n % 100;
    if (h) out.push(HUNDREDS[h]);
    if (rest >= 10 && rest < 20) out.push(TEENS[rest - 10]);
    else {
        const t = Math.floor(rest / 10);
        const o = rest % 10;
        if (t) out.push(TENS[t]);
        if (o) out.push((feminine ? ONES_F : ONES_M)[o]);
    }
    return out;
}

/** Ціле число прописом у жіночому роді (для гривні): 21 → «двадцять одна». До 999 999 999. */
export function numberToWordsFem(n: number): string {
    if (!Number.isInteger(n) || n < 0 || n > 999_999_999) throw new RangeError(`unsupported number: ${n}`);
    if (n === 0) return "нуль";
    const millions = Math.floor(n / 1_000_000);
    const thousands = Math.floor((n % 1_000_000) / 1000);
    const units = n % 1000;
    const words: string[] = [];
    if (millions) words.push(...triad(millions, false), plural(millions, ["мільйон", "мільйони", "мільйонів"]));
    if (thousands) words.push(...triad(thousands, true), plural(thousands, ["тисяча", "тисячі", "тисяч"]));
    if (units) words.push(...triad(units, true));
    return words.join(" ");
}

/** "15000" → «п'ятнадцять тисяч гривень»; не ціле додатне число → null. */
export function uahInWords(raw: string | undefined | null): string | null {
    const n = parseAmount(raw);
    if (n === null) return null;
    return `${numberToWordsFem(n)} ${plural(n, ["гривня", "гривні", "гривень"])}`;
}

/** "15 000" / "15000" → 15000; дробові, від'ємні, порожні → null. */
export function parseAmount(raw: string | undefined | null): number | null {
    const s = (raw ?? "").replace(/[\s ]/g, "");
    if (!/^\d{1,9}$/.test(s)) return null;
    return Number(s);
}

/** 15000 → «15 000» (нерозривний пробіл між тисячами). */
export function formatAmount(raw: string | undefined | null): string | null {
    const n = parseAmount(raw);
    // вручну, а не toLocaleString: роздільник у браузерах різний (пробіл, U+202F)
    return n === null ? null : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

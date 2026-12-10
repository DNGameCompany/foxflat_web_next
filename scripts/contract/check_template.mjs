// Звірка тексту конструктора з еталонним шаблоном docx + перевірка форматування.
//   npm run contract:check
// 1) порожня форма → текст слово в слово як у private/docs/dogovir-najmu-zhytla-shablon.docx (поля = ⟦F⟧);
// 2) сума прописом, дати, заповнений приклад.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..", "..");
const out = mkdtempSync(path.join(tmpdir(), "contract-check-"));
let failed = 0;
const fail = (msg) => { failed++; console.error("✗", msg); };
const ok = (msg) => console.log("✓", msg);
const GLUED = { "ДОГОВОРУОсновні": ["ДОГОВОРУ", "Основні"] };

try {
    execFileSync(process.execPath, [
        path.join(root, "node_modules/typescript/bin/tsc"),
        "--outDir", out, "--module", "commonjs", "--target", "es2020", "--moduleResolution", "node",
        "--strict", "--skipLibCheck", "--rootDir", path.join(root, "src/lib/contract"),
        ...["format", "data", "template", "renderText"].map((f) => path.join(root, `src/lib/contract/${f}.ts`)),
    ], { stdio: "inherit" });
    writeFileSync(path.join(out, "package.json"), '{"type":"commonjs"}');
    const require = createRequire(path.join(out, "x.js"));
    const { emptyContract } = require("./data.js");
    const { contractToText } = require("./renderText.js");
    const fmt = require("./format.js");

    // 1. дослівна звірка
    const ref = JSON.parse(execFileSync("python", [
        path.join(root, "scripts/contract/docx_tokens.py"),
        path.join(root, "private/docs/dogovir-najmu-zhytla-shablon.docx"),
    ], { encoding: "utf8", env: { ...process.env, PYTHONIOENCODING: "utf8" } }))
        // у docx заголовок і підзаголовок довідки — сусідні фрагменти без пробілу між ними
        .flatMap((tok) => GLUED[tok] ?? [tok]);
    const mine = contractToText(emptyContract(), { blank: () => " ⟦F⟧ ", cellSep: " " }).replace(/\f/g, " ").split(/\s+/).filter(Boolean);
    const n = Math.max(ref.length, mine.length);
    let at = -1;
    for (let i = 0; i < n; i++) if (ref[i] !== mine[i]) { at = i; break; }
    if (at === -1) ok(`порожня форма = шаблон docx (${ref.length} слів, ${ref.filter((t) => t === "⟦F⟧").length} полів)`);
    else fail(`розбіжність на слові ${at}:\n  шаблон: …${ref.slice(Math.max(0, at - 8), at + 8).join(" ")}\n  код:    …${mine.slice(Math.max(0, at - 8), at + 8).join(" ")}`);

    // 2. форматування
    const cases = [
        [fmt.uahInWords("1"), "одна гривня"],
        [fmt.uahInWords("2"), "дві гривні"],
        [fmt.uahInWords("11"), "одинадцять гривень"],
        [fmt.uahInWords("21"), "двадцять одна гривня"],
        [fmt.uahInWords("15000"), "п'ятнадцять тисяч гривень"],
        [fmt.uahInWords("12 500"), "дванадцять тисяч п'ятсот гривень"],
        [fmt.uahInWords("1000"), "одна тисяча гривень"],
        [fmt.uahInWords("2000002"), "два мільйони дві гривні"],
        [fmt.uahInWords("1999.50"), null],
        [fmt.formatAmount("15000"), "15 000"],
        [fmt.formatDate("2027-03-05"), "«05» березня 2027 р."],
        [fmt.addMonthsMinusDay("2027-03-01", 11), "2028-01-31"],
        [fmt.addMonthsMinusDay("2027-01-31", 1), "2027-02-27"],
        [fmt.addMonthsMinusDay("2027-03-15", 12), "2028-03-14"],
    ];
    const bad = cases.filter(([got, want]) => got !== want);
    bad.forEach(([got, want]) => fail(`очікувалось ${JSON.stringify(want)}, отримано ${JSON.stringify(got)}`));
    if (!bad.length) ok(`форматування: ${cases.length} перевірок`);

    // 3. заповнений приклад — щоб побачити текст очима
    const d = emptyContract();
    Object.assign(d, { city: "Київ", date: "2027-03-01", residents: "Петренко Олена Ігорівна, 1 особа", keys: "2", condition: "добрий" });
    Object.assign(d.landlord, { name: "Іваненко Іван Іванович", taxId: "1234567890" });
    Object.assign(d.tenant, { name: "Петренко Олена Ігорівна" });
    Object.assign(d.object, { kind: "квартира", city: "Київ", street: "Хрещатик", building: "1", apartment: "10" });
    Object.assign(d.term, { months: "11", start: "2027-03-01" });
    Object.assign(d.rent, { amount: "15000", payDay: "5", method: "transfer", iban: "UA213223130000026007233566001" });
    Object.assign(d.deposit, { amount: "15000" });
    Object.assign(d.utilities, { electricity: "tenant", internet: "included", building: "landlord" });
    d.inventory = [{ name: "Холодильник", qty: "1", state: "робочий", notes: "" }];
    const sample = contractToText(d);
    writeFileSync(path.join(tmpdir(), "contract-sample.txt"), sample);
    const expect = [
        "м. Київ «01» березня 2027 р.",
        "строком на 11 місяців, з «01» березня 2027 р. до «31» січня 2028 р.",
        "становить: 15 000 грн (п'ятнадцять тисяч гривень 00 копійок).",
        "способами: банківським переказом на р/р: IBAN UA213223130000026007233566001",
        "Тип об'єкта | квартира",
        "Електроенергія | ■ Орендар за лічильником □ включено в оренду",
        "родини: Петренко Олена Ігорівна, 1 особа. Підселення",
        "Стан Об'єкта на момент передачі: добрий.",
        "Холодильник | 1 | робочий | ",
        "за адресою: м. Київ, вул. Хрещатик, буд. 1, кв. 10.",
        "Ключі передані у кількості: 2 шт.",
    ];
    const missing = expect.filter((s) => !sample.includes(s));
    missing.forEach((s) => fail(`у заповненому прикладі немає: ${s}`));
    if (!missing.length) ok(`заповнений приклад: ${expect.length} фрагментів (${path.join(tmpdir(), "contract-sample.txt")})`);
} finally {
    rmSync(out, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);

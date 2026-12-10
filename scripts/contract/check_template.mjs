// Звірка тексту конструктора з еталонним шаблоном docx + перевірка форматування.
//   npm run contract:check
// 1) порожня форма → текст слово в слово як у private/docs/dogovir-najmu-zhytla-shablon.docx (поля = ⟦F⟧);
// 2) сума прописом, дати, заповнений приклад;
// 3) генератори: порожній Word = той самий текст, PDF збирається і має стільки ж сторінок, скільки еталонний.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..", "..");
// усередині репо, щоб скомпільований код знаходив docx / pdf-lib у node_modules
const out = path.join(root, "node_modules/.cache/contract-check");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
let failed = 0;
const fail = (msg) => { failed++; console.error("✗", msg); };
const ok = (msg) => console.log("✓", msg);
const GLUED = { "ДОГОВОРУОсновні": ["ДОГОВОРУ", "Основні"] };

try {
    execFileSync(process.execPath, [
        path.join(root, "node_modules/typescript/bin/tsc"),
        "--outDir", out, "--module", "commonjs", "--target", "es2020", "--moduleResolution", "node", "--esModuleInterop",
        "--strict", "--skipLibCheck", "--rootDir", path.join(root, "src/lib/contract"),
        ...["format", "data", "template", "renderText", "docx", "pdf"].map((f) => path.join(root, `src/lib/contract/${f}.ts`)),
    ], { stdio: "inherit" });
    writeFileSync(path.join(out, "package.json"), '{"type":"commonjs"}');
    const require = createRequire(path.join(out, "x.js"));
    const { emptyContract } = require("./data.js");
    const { contractToText } = require("./renderText.js");
    const fmt = require("./format.js");

    // 1. дослівна звірка
    const tokens = (file, ...flags) => JSON.parse(execFileSync("python", [
        path.join(root, "scripts/contract/docx_tokens.py"), file, ...flags,
    ], { encoding: "utf8", env: { ...process.env, PYTHONIOENCODING: "utf8" } }));
    const ref = tokens(path.join(root, "private/docs/dogovir-najmu-zhytla-shablon.docx"))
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
    // 4. генератори
    const { Packer } = require("docx");
    const { PDFDocument } = require("pdf-lib");
    const { contractDocument } = require("./docx.js");
    const { contractPdf } = require("./pdf.js");
    const emptyDocx = path.join(out, "empty.docx");
    writeFileSync(emptyDocx, await Packer.toBuffer(contractDocument(emptyContract())));
    const fromWord = tokens(emptyDocx, "--blanks");
    const refFlat = ref.filter((t) => t !== "•");
    if (fromWord.join(" ") === refFlat.join(" ")) ok(`Word: порожній документ = шаблон (${fromWord.length} слів)`);
    else {
        const i = fromWord.findIndex((t, k) => t !== refFlat[k]);
        fail(`Word розходиться з шаблоном на слові ${i}: …${fromWord.slice(Math.max(0, i - 6), i + 6).join(" ")}`);
    }
    await Packer.toBuffer(contractDocument(d));
    const fonts = {
        regular: readFileSync(path.join(root, "public/fonts/contract/NotoSerif-Regular.ttf")),
        bold: readFileSync(path.join(root, "public/fonts/contract/NotoSerif-Bold.ttf")),
    };
    const refPages = (await PDFDocument.load(readFileSync(path.join(root, "private/docs/dogovir-najmu-zhytla-shablon.pdf")))).getPageCount();
    for (const [name, data] of [["порожній", emptyContract()], ["заповнений", d]]) {
        const bytes = await contractPdf(data, fonts);
        const pages = (await PDFDocument.load(bytes)).getPageCount();
        if (Math.abs(pages - refPages) <= 1) ok(`PDF ${name}: ${pages} стор. (шаблон — ${refPages}), ${Math.round(bytes.length / 1024)} КБ`);
        else fail(`PDF ${name}: ${pages} стор., а в шаблоні ${refPages}`);
    }

    // простий договір: ті самі дані, 2–4 сторінки разом з актом
    const S = path.join(tmpdir(), "contract-simple");
    for (const [name, data] of [["порожній", emptyContract()], ["заповнений", d]]) {
        const text = contractToText(data, { variant: "simple" });
        if (/undefined|null|\[object/.test(text)) fail(`простий ${name}: у тексті є undefined/null`);
        const bytes = await contractPdf(data, fonts, "simple");
        const pages = (await PDFDocument.load(bytes)).getPageCount();
        writeFileSync(`${S}-${name === "порожній" ? "empty" : "filled"}.pdf`, bytes);
        writeFileSync(`${S}-${name === "порожній" ? "empty" : "filled"}.docx`, await Packer.toBuffer(contractDocument(data, "simple")));
        if (name === "порожній") writeFileSync(`${S}-empty.txt`, text);
        else writeFileSync(`${S}-filled.txt`, text);
        if (pages >= 2 && pages <= 4) ok(`простий PDF ${name}: ${pages} стор., ${Math.round(bytes.length / 1024)} КБ`);
        else fail(`простий PDF ${name}: ${pages} стор. (очікуємо 2–4)`);
    }
    const simpleFilled = contractToText(d, { variant: "simple" });
    const lost = [
        "м. Київ «01» березня 2027 р.",
        "Громадянин(ка) Іваненко Іван Іванович (далі — «Орендодавець») та громадянин(ка) Петренко Олена Ігорівна",
        "для проживання квартиру за адресою: м. Київ, вул. Хрещатик, буд. 1, кв. 10,",
        "строком на 11 місяців: з «01» березня 2027 р. до «31» січня 2028 р.",
        "грн (п'ятнадцять тисяч гривень) на місяць і сплачується",
        "не пізніше 5 числа кожного місяця: банківським переказом на р/р: IBAN UA213223130000026007233566001.",
        "Електроенергія | ■ Орендар за лічильником □ включено в оренду",
        "проживатимуть: Петренко Олена Ігорівна, 1 особа.",
        "в стані: добрий. Зауваження",
        "Холодильник | 1 | робочий | ",
    ].filter((s) => !simpleFilled.includes(s));
    if (!lost.length) ok(`простий заповнений: значення з форми на місці (${S}-filled.txt)`);
    else fail(`простий договір губить значення: ${lost.join(" | ")}`);
} finally {
    rmSync(out, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);

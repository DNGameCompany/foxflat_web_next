/**
 * Текст договору найму житла як дані — єдине джерело для прев'ю, Word і PDF конструктора.
 * Перенесено дослівно з private/docs/dogovir-najmu-zhytla-shablon.docx; звірка — scripts/contract/check_template.mjs.
 *
 * Порожнє поле друкується лінією (або своїм `alt`: лінія + підказка в дужках, як у шаблоні),
 * заповнене — значенням. Тож конструктор без даних дає той самий текст, що й порожній шаблон.
 */
import {
    ContractData, Party, PREMISES_ELEMENTS, INVENTORY_BLANK_ROWS,
    MeterUtility, BuildingFee,
} from "./data";
import { addMonthsMinusDay, dateParts, formatAmount, parseAmount, plural, uahInWords } from "./format";

// ───────────── модель ─────────────

/** Лінія для ручного заповнення; ширина — у символах «_». */
export interface Blank { blank: number }
/** Поле з реєстру FIELDS; `alt` друкується замість лінії, коли значення немає. */
export interface FieldRef { field: FieldKey; alt?: Part[] }
export type Part = string | Blank | FieldRef;

export type Block =
    | { k: "title"; lines: Part[][] } // по центру, жирний
    | { k: "center"; parts: Part[] } // по центру
    | { k: "h"; text: string } // заголовок розділу
    | { k: "p"; parts: Part[]; bold?: boolean }
    | { k: "list"; lead?: Part[]; boldLead?: boolean; items: Part[][] } // вступ, далі пункти з «•»
    | { k: "kv"; rows: { label: string; value: Part[] }[] } // таблиця «назва — значення»
    | { k: "grid"; head: string[]; rows: Part[][][] } // таблиця з шапкою
    | { k: "signatures"; date: SignDate }
    | { k: "pageBreak" };

export type SignDate = "contract" | "start" | "none";

/** Значення поля: текст, складений фрагмент (може містити лінії) або null = порожньо. */
export type Value = string | Part[] | null;

export const blank = (w: number): Blank => ({ blank: w });
export function ref(field: FieldKey, alt?: Part[]): FieldRef {
    return { field, alt };
}

const str = (s: string | undefined | null): string | null => {
    const v = (s ?? "").trim();
    return v ? v : null;
};

// ───────────── реєстр полів ─────────────

/** Усі поля шаблону. Явний список: геттери полів самі посилаються на FieldKey. */
export const FIELD_KEYS = [
    "city",
    "date.day",
    "date.month",
    "date.year",
    "start.day",
    "start.month",
    "start.year",
    "end.day",
    "end.month",
    "end.year",
    "landlord.name",
    "landlord.doc",
    "landlord.taxId",
    "landlord.phone",
    "landlord.email",
    "tenant.name",
    "tenant.doc",
    "tenant.taxId",
    "tenant.phone",
    "tenant.email",
    "object.kind",
    "object.kindAcc",
    "object.city",
    "object.street",
    "object.building",
    "object.apartment",
    "object.address",
    "object.areaTotal",
    "object.areaLiving",
    "object.rooms",
    "object.floor",
    "object.floors",
    "object.cadastral",
    "object.ownershipDoc",
    "residents",
    "term.months",
    "rent.amount",
    "rent.words",
    "rent.payDay",
    "rent.method",
    "rent.iban",
    "rent.lateDays",
    "rent.penaltyPct",
    "deposit.amount",
    "deposit.words",
    "deposit.returnDays",
    "util.electricity",
    "util.gas",
    "util.water",
    "util.internet",
    "util.building",
    "condition",
    "termination.noticeDays",
    "termination.compensation",
    "meters.elDay",
    "meters.elNight",
    "meters.gas",
    "meters.coldWater",
    "meters.hotWater",
    "keys",
] as const;

export type FieldKey = (typeof FIELD_KEYS)[number];


interface FieldDef { w: number; get: (d: ContractData) => Value }

const CHECK = "■";
export const BOX = "□";

const meter = (v: MeterUtility, tenantText: string): Value =>
    v === "tenant" ? [`${CHECK} ${tenantText} ${BOX} включено в оренду`]
        : v === "included" ? [`${BOX} ${tenantText} ${CHECK} включено в оренду`]
            : null;

const buildingFee = (v: BuildingFee): Value =>
    v === "tenant" ? [`${CHECK} Орендар ${BOX} Орендодавець`]
        : v === "landlord" ? [`${BOX} Орендар ${CHECK} Орендодавець`]
            : null;

function termEnd(d: ContractData): string | null {
    if (str(d.term.end)) return d.term.end;
    const months = Number(d.term.months);
    return d.term.start ? addMonthsMinusDay(d.term.start, months) : null;
}

const objectAddress = (d: ContractData): Value => {
    const o = d.object;
    if (![o.city, o.street, o.building, o.apartment].some((x) => str(x))) return null;
    return ["м. ", ref("object.city"), ", вул. ", ref("object.street"), ", буд. ", ref("object.building"), ", кв. ", ref("object.apartment")];
};

const partyFields = (who: "landlord" | "tenant") => {
    const p = (d: ContractData): Party => d[who];
    return {
        [`${who}.name`]: { w: 40, get: (d: ContractData) => str(p(d).name) },
        [`${who}.doc`]: { w: 30, get: (d: ContractData) => str(p(d).doc) },
        [`${who}.taxId`]: { w: 16, get: (d: ContractData) => str(p(d).taxId) },
        [`${who}.phone`]: { w: 18, get: (d: ContractData) => str(p(d).phone) },
        [`${who}.email`]: { w: 24, get: (d: ContractData) => str(p(d).email) },
    } as Record<`${typeof who}.${"name" | "doc" | "taxId" | "phone" | "email"}`, FieldDef>;
};

const dateFields = <P extends string>(prefix: P, iso: (d: ContractData) => string | null) => ({
    [`${prefix}.day`]: { w: 4, get: (d: ContractData) => dateParts(iso(d))?.day ?? null },
    [`${prefix}.month`]: { w: 13, get: (d: ContractData) => dateParts(iso(d))?.month ?? null },
    [`${prefix}.year`]: { w: 5, get: (d: ContractData) => dateParts(iso(d))?.year ?? null },
}) as Record<`${P}.${"day" | "month" | "year"}`, FieldDef>;

export const FIELDS: Record<FieldKey, FieldDef> = {
    city: { w: 20, get: (d) => str(d.city) },
    ...dateFields("date", (d) => d.date),
    ...dateFields("start", (d) => d.term.start),
    ...dateFields("end", termEnd),
    ...partyFields("landlord"),
    ...partyFields("tenant"),

    "object.kind": { w: 0, get: (d) => str(d.object.kind) },
    // знахідний відмінок для простого договору: «передає … квартиру / кімнату»
    "object.kindAcc": { w: 0, get: (d) => (d.object.kind === "квартира" ? "квартиру" : d.object.kind === "кімната" ? "кімнату" : null) },
    "object.city": { w: 12, get: (d) => str(d.object.city) },
    "object.street": { w: 12, get: (d) => str(d.object.street) },
    "object.building": { w: 3, get: (d) => str(d.object.building) },
    "object.apartment": { w: 3, get: (d) => str(d.object.apartment) },
    "object.address": { w: 40, get: objectAddress },
    "object.areaTotal": { w: 3, get: (d) => str(d.object.areaTotal) },
    "object.areaLiving": { w: 3, get: (d) => str(d.object.areaLiving) },
    "object.rooms": { w: 3, get: (d) => str(d.object.rooms) },
    "object.floor": { w: 3, get: (d) => str(d.object.floor) },
    "object.floors": { w: 3, get: (d) => str(d.object.floors) },
    "object.cadastral": { w: 32, get: (d) => str(d.object.cadastral) },
    "object.ownershipDoc": { w: 45, get: (d) => str(d.object.ownershipDoc) },
    residents: { w: 45, get: (d) => str(d.residents) },

    "term.months": {
        w: 3,
        get: (d) => {
            const n = parseAmount(d.term.months);
            return n ? `${n} ${plural(n, ["місяць", "місяці", "місяців"])}` : null;
        },
    },

    "rent.amount": { w: 8, get: (d) => formatAmount(d.rent.amount) },
    "rent.words": { w: 30, get: (d) => uahInWords(d.rent.amount) },
    "rent.payDay": { w: 3, get: (d) => str(d.rent.payDay) },
    "rent.method": {
        w: 0,
        get: (d) => {
            switch (d.rent.method) {
                case "cash": return "готівкою";
                case "transfer": return ["банківським переказом на р/р: IBAN ", ref("rent.iban")];
                case "both": return ["готівкою / банківським переказом на р/р: IBAN ", ref("rent.iban")];
                default: return null;
            }
        },
    },
    "rent.iban": { w: 29, get: (d) => str(d.rent.iban) },
    "rent.lateDays": { w: 3, get: (d) => str(d.rent.lateDays) },
    "rent.penaltyPct": { w: 4, get: (d) => str(d.rent.penaltyPct) },

    "deposit.amount": { w: 8, get: (d) => formatAmount(d.deposit.amount) },
    "deposit.words": { w: 30, get: (d) => uahInWords(d.deposit.amount) },
    "deposit.returnDays": { w: 3, get: (d) => str(d.deposit.returnDays) },

    "util.electricity": { w: 0, get: (d) => meter(d.utilities.electricity, "Орендар за лічильником") },
    "util.gas": { w: 0, get: (d) => meter(d.utilities.gas, "Орендар за лічильником") },
    "util.water": { w: 0, get: (d) => meter(d.utilities.water, "Орендар за лічильником") },
    "util.internet": { w: 0, get: (d) => meter(d.utilities.internet, "Орендар самостійно") },
    "util.building": { w: 0, get: (d) => buildingFee(d.utilities.building) },

    condition: { w: 20, get: (d) => str(d.condition) },
    "termination.noticeDays": { w: 3, get: (d) => str(d.termination.noticeDays) },
    "termination.compensation": { w: 8, get: (d) => formatAmount(d.termination.compensation) },

    "meters.elDay": { w: 8, get: (d) => str(d.meters.elDay) },
    "meters.elNight": { w: 8, get: (d) => str(d.meters.elNight) },
    "meters.gas": { w: 8, get: (d) => str(d.meters.gas) },
    "meters.coldWater": { w: 8, get: (d) => str(d.meters.coldWater) },
    "meters.hotWater": { w: 8, get: (d) => str(d.meters.hotWater) },
    keys: { w: 3, get: (d) => str(d.keys) },
};

/** Значення поля; лінія — якщо порожньо і немає alt. Рендерери викликають це для кожного FieldRef. */
export function resolve(r: FieldRef, d: ContractData): Part[] {
    const v = FIELDS[r.field].get(d);
    if (v === null) return r.alt ?? [blank(FIELDS[r.field].w)];
    return typeof v === "string" ? [v] : v;
}

/** Фрагмент для рендерерів Word/PDF: текст шаблону, введене значення (filled) або лінія. */
export type Seg = { text: string; filled?: boolean } | { blank: number };

/** Частини → плоский список фрагментів; значення, введені людиною, позначені filled. */
export function flatten(parts: Part[], d: ContractData): Seg[] {
    const out: Seg[] = [];
    const push = (s: Seg) => {
        const last = out[out.length - 1];
        // сусідні фрагменти одного типу зливаємо, щоб у Word не було сотень дрібних run-ів
        if (last && "text" in last && "text" in s && !!last.filled === !!s.filled) last.text += s.text;
        else out.push(s);
    };
    for (const p of parts) {
        if (typeof p === "string") push({ text: p });
        else if ("blank" in p) push(p);
        else {
            const v = FIELDS[p.field].get(d);
            if (v === null) flatten(p.alt ?? [blank(FIELDS[p.field].w)], d).forEach(push);
            else if (typeof v === "string") push({ text: v, filled: true });
            else flatten(v, d).forEach(push);
        }
    }
    return out;
}

/** Ширини колонок таблиць у відсотках (Word і PDF) — за кількістю колонок. */
export const GRID_WIDTHS: Record<number, number[]> = { 2: [22, 78], 3: [30, 26, 44], 4: [34, 10, 22, 34] };
export const KV_WIDTHS = [34, 66];

// ───────────── текст ─────────────

export const t = (s: TemplateStringsArray, ...v: Part[]): Part[] =>
    s.flatMap((chunk, i) => (i < v.length ? [chunk, v[i]] : [chunk])).filter((x) => x !== "");

export const dateLine = (prefix: "date" | "start" | "end"): Part[] =>
    t`«${ref(`${prefix}.day` as FieldKey)}» ${ref(`${prefix}.month` as FieldKey)} ${ref(`${prefix}.year` as FieldKey)} р.`;

export const blankDate: Part[] = t`«${blank(4)}» ${blank(13)} ${blank(5)} р.`;

/** Хто платить комунальні — однаково в повному і простому договорі. */
export const UTILITY_ROWS: { label: string; value: Part[] }[] = [
    { label: "Електроенергія", value: [ref("util.electricity", [`${BOX} Орендар за лічильником ${BOX} включено в оренду`])] },
    { label: "Газ", value: [ref("util.gas", [`${BOX} Орендар за лічильником ${BOX} включено в оренду`])] },
    { label: "Холодна/гаряча вода", value: [ref("util.water", [`${BOX} Орендар за лічильником ${BOX} включено в оренду`])] },
    { label: "Інтернет / TV", value: [ref("util.internet", [`${BOX} Орендар самостійно ${BOX} включено в оренду`])] },
    { label: "Обслуговування будинку (ОСББ/ЖЕК)", value: [ref("util.building", [`${BOX} Орендар ${BOX} Орендодавець`])] },
];

/** Показники лічильників на момент передачі. */
export const METER_ROWS: { label: string; value: Part[] }[] = [
    { label: "Електрика (день / ніч)", value: t`${ref("meters.elDay")} / ${ref("meters.elNight")} кВт·год` },
    { label: "Газ", value: t`${ref("meters.gas")} м³` },
    { label: "Холодна вода", value: t`${ref("meters.coldWater")} м³` },
    { label: "Гаряча вода", value: t`${ref("meters.hotWater")} м³` },
];

const HEAD: Block[] = [
    { k: "title", lines: [["ДОГОВІР НАЙМУ (ОРЕНДИ)"], ["ЖИТЛОВОГО ПРИМІЩЕННЯ"]] },
    { k: "center", parts: ["(типова форма відповідно до гл. 59 § 2 «Найм житла» Цивільного кодексу України)"] },
    { k: "p", parts: ["м. ", ref("city"), " ", ...dateLine("date")] },
    { k: "p", parts: t`Громадянин(ка) ${ref("landlord.name")} (надалі — «Орендодавець»), що діє від свого імені, з одного боку, та` },
    { k: "p", parts: t`громадянин(ка) ${ref("tenant.name")} (надалі — «Орендар»), з іншого боку (разом — «Сторони»),` },
    { k: "p", parts: ["уклали цей Договір найму (оренди) житлового приміщення (надалі — «Договір») про наступне:"] },
];

const SECTION_1: Block[] = [
    { k: "h", text: "1. ПРЕДМЕТ ДОГОВОРУ" },
    { k: "p", parts: ["1.1. Орендодавець передає, а Орендар приймає у строкове платне користування житлове приміщення:"] },
    {
        k: "kv",
        rows: [
            { label: "Тип об'єкта", value: [ref("object.kind", ["квартира / кімната (потрібне підкреслити)"])] },
            { label: "Адреса", value: t`м. ${ref("object.city")}, вул. ${ref("object.street")}, буд. ${ref("object.building")}, кв. ${ref("object.apartment")}` },
            { label: "Загальна площа", value: t`${ref("object.areaTotal")} кв.м, житлова площа ${ref("object.areaLiving")} кв.м` },
            { label: "Кількість кімнат", value: [ref("object.rooms")] },
            { label: "Поверх / поверховість", value: t`${ref("object.floor")} / ${ref("object.floors")}` },
            { label: "Кадастровий номер", value: [ref("object.cadastral")] },
        ],
    },
    {
        k: "p",
        parts: t`1.2. Орендодавець підтверджує, що є власником Об'єкта на підставі: ${ref("object.ownershipDoc", [
            blank(45), " (свідоцтво про право власності / витяг з Державного реєстру речових прав)",
        ])}.`,
    },
    { k: "p", parts: ["1.3. Орендодавець гарантує, що Об'єкт не перебуває під арештом, заставою, не є предметом судових спорів та не обтяжений правами третіх осіб."] },
    {
        k: "p",
        parts: t`1.4. Об'єкт передається для особистого проживання Орендаря та членів його родини: ${ref("residents", [
            blank(45), " (ПІБ, кількість осіб)",
        ])}. Підселення третіх осіб без письмової згоди Орендодавця — заборонено.`,
    },
];

const SECTION_2: Block[] = [
    { k: "h", text: "2. СТРОК ОРЕНДИ" },
    {
        k: "p",
        parts: [
            ...t`2.1. Договір укладається строком на ${ref("term.months", [blank(3), " місяців"])}, з `,
            ...dateLine("start"), " до ", ...dateLine("end"),
        ],
    },
    { k: "p", parts: ["2.2. Якщо за 30 (тридцять) календарних днів до закінчення строку жодна зі Сторін письмово не повідомила про намір припинити Договір — він вважається продовженим на той самий строк на тих самих умовах відповідно до ч. 1 ст. 764 ЦКУ."] },
    { k: "p", parts: ["2.3. Дострокове розірвання Договору Орендодавцем допускається лише з підстав, передбачених ст. 825 ЦКУ та розд. 8 цього Договору, у судовому порядку (крім випадку, коли Орендар добровільно погоджується на розірвання)."] },
];

const SECTION_3: Block[] = [
    { k: "h", text: "3. ОРЕНДНА ПЛАТА ТА ПОРЯДОК РОЗРАХУНКІВ" },
    { k: "p", parts: t`3.1. Щомісячна орендна плата становить: ${ref("rent.amount")} грн (${ref("rent.words", [blank(30), " гривень"])} 00 копійок).` },
    {
        k: "p",
        parts: t`3.2. Орендна плата сплачується щомісяця не пізніше ${ref("rent.payDay")} числа поточного місяця наступними способами: ${ref("rent.method", [
            "готівкою / банківським переказом на р/р: IBAN ", ref("rent.iban"),
        ])}`,
    },
    { k: "p", parts: ["3.3. Орендодавець підписує розписку про отримання кожного платежу або надсилає підтвердження переказу."] },
    { k: "p", parts: ["3.4. Розмір орендної плати може бути змінено не частіше ніж один раз на рік і лише за письмовою угодою Сторін. Одностороннє підвищення орендної плати — заборонено (ч. 2 ст. 762 ЦКУ)."] },
    { k: "p", parts: t`3.5. У разі прострочення оплати більше ніж на ${ref("rent.lateDays")} календарних днів Орендар сплачує пеню у розмірі ${ref("rent.penaltyPct")} % від суми боргу за кожен день прострочення.` },
];

const SECTION_4: Block[] = [
    { k: "h", text: "4. ЗАБЕЗПЕЧУВАЛЬНИЙ ПЛАТІЖ (ЗАСТАВА)" },
    { k: "p", parts: t`4.1. Орендар вносить забезпечувальний платіж у розмірі ${ref("deposit.amount")} грн (${ref("deposit.words", [blank(30), " гривень"])}) до підписання Договору.` },
    { k: "p", parts: ["4.2. Забезпечувальний платіж не є авансом та не зараховується в рахунок орендної плати."] },
    {
        k: "list",
        lead: ["4.3. Після закінчення Договору та підписання Акта прийому-передачі Об'єкт повертається Орендарю у повному розмірі, якщо відсутні:"],
        items: [
            ["прострочена заборгованість з орендної плати або комунальних платежів;"],
            ["пошкодження Об'єкта або майна, що перевищують нормальний знос."],
        ],
    },
    { k: "p", parts: t`4.4. Орендодавець зобов'язаний повернути забезпечувальний платіж протягом ${ref("deposit.returnDays")} робочих днів після підписання Акта повернення.` },
    { k: "p", parts: ["4.5. Утримання забезпечувального платежу без обґрунтованих підстав дає Орендарю право вимагати його повернення у подвійному розмірі."] },
];

const SECTION_5: Block[] = [
    { k: "h", text: "5. КОМУНАЛЬНІ ПОСЛУГИ ТА ВИТРАТИ" },
    { k: "p", parts: ["5.1. Комунальні послуги (електроенергія, газ, вода, вивіз сміття, обслуговування будинку) оплачуються:"] },
    { k: "kv", rows: UTILITY_ROWS },
    { k: "p", parts: ["5.2. При передачі Об'єкта Сторони фіксують показники всіх лічильників в Акті прийому-передачі."] },
    { k: "p", parts: ["5.3. Орендодавець зобов'язаний передати Об'єкт без заборгованостей за комунальні послуги. У разі виявлення боргів після заселення — Орендодавець зобов'язаний їх погасити протягом 10 днів."] },
];

const SECTION_6: Block[] = [
    { k: "h", text: "6. ПРАВА ТА ОБОВ'ЯЗКИ СТОРІН" },
    {
        k: "list",
        lead: ["6.1. Орендодавець зобов'язаний:"],
        boldLead: true,
        items: [
            ["передати Об'єкт у стані, придатному для проживання, разом з усім майном згідно з Описом (Додаток 1);"],
            ["не перешкоджати Орендарю у здійсненні правомірного користування Об'єктом;"],
            ["попереджати Орендаря про будь-який візит не менше ніж за 24 години, крім надзвичайних ситуацій;"],
            ["проводити капітальний ремонт за власний рахунок (ст. 776 ЦКУ);"],
            ["не підвищувати орендну плату в односторонньому порядку;"],
            ["повернути забезпечувальний платіж у строк згідно з п. 4.4."],
        ],
    },
    {
        k: "list",
        lead: ["6.2. Орендар зобов'язаний:"],
        boldLead: true,
        items: [
            ["використовувати Об'єкт виключно для проживання;"],
            ["своєчасно сплачувати орендну плату та комунальні послуги;"],
            ["утримувати Об'єкт у належному стані та не допускати погіршення понад нормальний знос;"],
            ["негайно повідомляти Орендодавця про аварії, пошкодження та інші несправності;"],
            ["не здійснювати перепланування, переобладнання або ремонт без письмової згоди Орендодавця;"],
            ["не передавати Об'єкт у суборенду без письмової згоди Орендодавця;"],
            ["при виїзді передати Об'єкт у стані, не гіршому за первісний, з урахуванням нормального зносу."],
        ],
    },
    {
        k: "list",
        lead: ["6.3. Орендар має право:"],
        boldLead: true,
        items: [
            ["на пріоритетне поновлення Договору на новий строк (ст. 777 ЦКУ);"],
            ["вимагати зменшення орендної плати у разі погіршення стану Об'єкта не з його вини;"],
            ["у будь-який час відмовитися від Договору за згодою осіб, які постійно проживають з ним, письмово попередивши Орендодавця за 3 (три) місяці, а також достроково розірвати Договір з інших підстав, передбачених ст. 825 ЦКУ та п. 8.2 цього Договору."],
        ],
    },
];

const SECTION_7: Block[] = [
    { k: "h", text: "7. СТАН ОБ'ЄКТА ТА МАЙНА" },
    { k: "p", parts: t`7.1. Стан Об'єкта на момент передачі: ${ref("condition", [blank(20), " (добрий / задовільний / потребує поточного ремонту)"])}.` },
    { k: "p", parts: ["7.2. Перелік майна, що передається разом з Об'єктом, зазначається в Описі майна (Додаток 1), який є невід'ємною частиною Договору."] },
    { k: "p", parts: ["7.3. Поточний ремонт (усунення дрібних несправностей) здійснює Орендар за власний рахунок. Капітальний ремонт — Орендодавець."] },
    { k: "p", parts: ["7.4. У разі пошкодження майна з вини Орендаря — він відшкодовує збитки за ринковою вартістю або проводить рівноцінну заміну."] },
    { k: "p", parts: ["7.5. Нормальним зносом вважається природне старіння матеріалів і обладнання за умов правомірного використання."] },
];

const SECTION_8: Block[] = [
    { k: "h", text: "8. ЗМІНА ТА РОЗІРВАННЯ ДОГОВОРУ" },
    {
        k: "list",
        lead: ["8.1. Орендодавець має право вимагати розірвання Договору в судовому порядку (ст. 825 ЦКУ), зокрема якщо Орендар:"],
        items: [
            ["прострочив сплату орендної плати більш як на 2 місяці (сторони домовилися про скорочений строк порівняно з ч. 2 ст. 825 ЦКУ);"],
            ["систематично порушує правила проживання або права сусідів;"],
            ["використовує Об'єкт не за призначенням;"],
            ["передав Об'єкт у суборенду без згоди Орендодавця;"],
            ["навмисно або через халатність погіршує стан Об'єкта."],
        ],
    },
    { k: "p", parts: ["Окремо: якщо Об'єкт є частиною будинку/квартири і Об'єкт стає необхідним Орендодавцю для проживання його самого або членів його сім'ї, Орендодавець має право вимагати розірвання Договору, попередивши Орендаря не пізніше ніж за 2 (два) місяці (ч. 3 ст. 825 ЦКУ)."] },
    {
        k: "list",
        lead: ["8.2. Орендар має право розірвати Договір достроково якщо:"],
        items: [
            ["Орендодавець не усунув суттєві несправності протягом розумного строку;"],
            ["Орендодавець систематично порушує умови Договору (наприклад, входить без попередження);"],
            ["Об'єкт виявився непридатним для проживання з незалежних від Орендаря причин."],
        ],
    },
    { k: "p", parts: t`8.3. У разі безумовної відмови від Договору (п. 6.3, ч. 1 ст. 825 ЦКУ) Орендар зобов'язаний письмово попередити Орендодавця не менше ніж за 3 (три) місяці. У разі розірвання Договору з підстав, передбачених п. 8.2 цього Договору (порушення з боку Орендодавця), Орендар зобов'язаний письмово попередити Орендодавця не менше ніж за ${ref("termination.noticeDays")} календарних днів.` },
    { k: "p", parts: t`8.4. У разі дострокового розірвання Договору Орендодавцем без підстав, передбачених п. 8.1, Орендодавець зобов'язаний відшкодувати Орендарю витрати на пошук нового житла у розмірі ${ref("termination.compensation")} грн.` },
    { k: "p", parts: ["8.5. Всі зміни до Договору вносяться виключно у письмовій формі та підписуються обома Сторонами."] },
];

const SECTIONS_9_13: Block[] = [
    { k: "h", text: "9. ВІДПОВІДАЛЬНІСТЬ СТОРІН" },
    { k: "p", parts: ["9.1. За невиконання або неналежне виконання умов Договору Сторони несуть відповідальність відповідно до чинного законодавства України та умов цього Договору."] },
    { k: "p", parts: ["9.2. Сторони звільняються від відповідальності за невиконання зобов'язань внаслідок обставин непереборної сили (форс-мажор): воєнний стан, стихійні лиха, повені тощо. Сторона, що посилається на форс-мажор, зобов'язана письмово повідомити іншу Сторону протягом 5 (п'яти) робочих днів."] },
    { k: "p", parts: ["9.3. Орендар несе повну матеріальну відповідальність за пошкодження Об'єкта або майна, заподіяне з його вини або вини осіб, що проживають разом з ним."] },
    { k: "h", text: "10. КОНФІДЕНЦІЙНІСТЬ" },
    { k: "p", parts: ["10.1. Умови цього Договору є конфіденційними. Сторони зобов'язуються не розголошувати його зміст третім особам без взаємної письмової згоди, крім випадків, передбачених законом."] },
    { k: "h", text: "11. ВИРІШЕННЯ СПОРІВ" },
    { k: "p", parts: ["11.1. Всі спори, що виникають з цього Договору або у зв'язку з ним, вирішуються шляхом переговорів між Сторонами."] },
    { k: "p", parts: ["11.2. У разі недосягнення згоди спір передається на розгляд до суду за місцезнаходженням Об'єкта відповідно до законодавства України."] },
    { k: "h", text: "12. ОБРОБКА ПЕРСОНАЛЬНИХ ДАНИХ" },
    { k: "p", parts: ["12.1. Сторони надають одна одній згоду на обробку персональних даних виключно з метою виконання цього Договору відповідно до Закону України «Про захист персональних даних»."] },
    { k: "h", text: "13. ПРИКІНЦЕВІ ПОЛОЖЕННЯ" },
    { k: "p", parts: ["13.1. Договір набирає чинності з моменту його підписання обома Сторонами та діє до повного виконання Сторонами своїх зобов'язань."] },
    { k: "p", parts: ["13.2. Договір складено у двох примірниках, що мають однакову юридичну силу, — по одному для кожної зі Сторін."] },
    {
        k: "list",
        lead: ["13.3. Невід'ємними частинами Договору є:"],
        items: [
            ["Додаток 1 — Опис майна та стан Об'єкта на момент передачі;"],
            ["Додаток 2 — Акт прийому-передачі Об'єкта (при заселенні);"],
            ["Додаток 3 — Акт повернення Об'єкта (при виселенні)."],
        ],
    },
    { k: "p", parts: ["13.4. У питаннях, не врегульованих цим Договором, Сторони керуються нормами Цивільного кодексу України, зокрема гл. 59 § 1 «Найм (оренда)» (ст. 759–786) та § 2 «Найм житла» (ст. 810–826), а також іншими актами чинного законодавства України."] },
    { k: "h", text: "14. РЕКВІЗИТИ ТА ПІДПИСИ СТОРІН" },
    { k: "signatures", date: "contract" },
];

const cell = (s: string): Part[] => (s.trim() ? [s.trim()] : []);

/** Таблиця «Майно, що передається»: заповнені рядки + порожні для ручного запису. */
export function inventoryGrid(d: ContractData, blankRows = INVENTORY_BLANK_ROWS): Block {
    const filled = d.inventory.filter((r) => [r.name, r.qty, r.state, r.notes].some((x) => x.trim()));
    return {
        k: "grid",
        head: ["Найменування", "К-сть", "Стан", "Примітки"],
        rows: [
            ...filled.map((r) => [cell(r.name), cell(r.qty), cell(r.state), cell(r.notes)]),
            ...Array.from({ length: blankRows }, () => [[], [], [], []] as Part[][]),
        ],
    };
}

/** Таблиця «Стан приміщення». */
export function premisesGrid(d: ContractData): Block {
    return {
        k: "grid",
        head: ["Елемент", "Стан", "Примітки"],
        rows: PREMISES_ELEMENTS.map((e) => [[e], cell(d.premises[e]?.state ?? ""), cell(d.premises[e]?.notes ?? "")]),
    };
}

function annex1(d: ContractData): Block[] {
    return [
        { k: "pageBreak" },
        { k: "title", lines: [["ДОДАТОК 1"], ["ОПИС МАЙНА ТА СТАН ОБ'ЄКТА"], ["до Договору найму (оренди) від ", ...dateLine("date")]] },
        { k: "p", bold: true, parts: ["Стан приміщення:"] },
        premisesGrid(d),
        { k: "p", bold: true, parts: ["Майно, що передається:"] },
        inventoryGrid(d),
        { k: "p", parts: ["(порожні рядки — для ручного запису додаткового майна)"] },
        { k: "p", bold: true, parts: ["Показники лічильників на момент передачі:"] },
        { k: "kv", rows: METER_ROWS },
        { k: "p", parts: ["Майно та стан Об'єкта перевірено. Претензій не маємо."] },
        { k: "signatures", date: "contract" },
    ];
}

const ANNEX_2: Block[] = [
    { k: "pageBreak" },
    { k: "title", lines: [["ДОДАТОК 2"], ["АКТ ПРИЙОМУ-ПЕРЕДАЧІ ОБ'ЄКТА"], ["(при заселенні)"]] },
    { k: "p", parts: ["Дата: ", ...dateLine("start"), " м. ", ref("city")] },
    { k: "p", parts: t`Ми, що нижче підписалися, підтверджуємо, що Орендодавець ${ref("landlord.name")} передав, а Орендар ${ref("tenant.name")} прийняв у тимчасове користування Об'єкт за адресою: ${ref("object.address")}.` },
    { k: "p", parts: t`Стан Об'єкта відповідає умовам Договору. Ключі передані у кількості: ${ref("keys")} шт. Претензій немає.` },
    { k: "signatures", date: "start" },
];

const ANNEX_3: Block[] = [
    { k: "pageBreak" },
    { k: "title", lines: [["ДОДАТОК 3"], ["АКТ ПОВЕРНЕННЯ ОБ'ЄКТА"], ["(при виселенні)"]] },
    { k: "p", parts: ["Дата: ", ...blankDate, " м. ", ref("city")] },
    { k: "p", parts: t`Ми, що нижче підписалися, підтверджуємо, що Орендар ${ref("tenant.name")} повернув Орендодавцю ${ref("landlord.name")} Об'єкт за адресою: ${ref("object.address")}. Стан Об'єкта при поверненні:` },
    {
        k: "kv",
        rows: [
            "Загальний стан",
            "Пошкодження (за наявності)",
            "Майно (наявність згідно з Дод. 1)",
            "Комунальна заборгованість",
            "Показники лічильників",
        ].map((label) => ({ label, value: [] })),
    },
    { k: "p", parts: t`Ключі повернені у кількості: ${blank(3)} шт.` },
    { k: "p", parts: t`Забезпечувальний платіж: ${BOX} повернуто у сумі ${blank(8)} грн ${BOX} утримано частково / повністю (підстава: ${blank(25)}).` },
    { k: "p", parts: t`Претензії Сторін: ${BOX} відсутні ${BOX} є (перелічити): ${blank(40)}` },
    { k: "signatures", date: "none" },
];

const LEGAL_NOTE: Block[] = [
    { k: "pageBreak" },
    { k: "title", lines: [["ПРАВОВА ДОВІДКА ДО ДОГОВОРУ"]] },
    { k: "center", parts: ["Основні норми ЦКУ, що регулюють оренду житла (для довідки)"] },
    {
        k: "grid",
        head: ["Стаття ЦКУ", "Зміст"],
        rows: [
            ["Ст. 759–760", "Поняття договору найму, сторони"],
            ["Ст. 762", "Розмір та порядок внесення плати — не може змінюватись в односторонньому порядку"],
            ["Ст. 764", "Автоматичне продовження договору, якщо Сторони не заперечують"],
            ["Ст. 769", "Право Орендаря на проживання членів сім'ї"],
            ["Ст. 776", "Капітальний ремонт — обов'язок Орендодавця"],
            ["Ст. 777", "Переважне право Орендаря на поновлення договору"],
            ["Ст. 825", "Розірвання договору найму житла — підстави для Орендаря (безумовна відмова за 3 міс.) та для Орендодавця (через суд)"],
            ["Ст. 826", "Правові наслідки розірвання — виселення за рішенням суду без надання іншого житла"],
            ["Ст. 785", "Обов'язки Орендаря при поверненні Об'єкта"],
        ].map((row) => row.map((c) => [c])),
    },
    { k: "p", bold: true, parts: ["⚠ Цей шаблон є зразком і не замінює юридичну консультацію. Рекомендуємо перевірити договір у юриста перед підписанням."] },
    { k: "center", parts: ["Шаблон надано безкоштовно сервісом FoxFlat.com.ua — моніторинг нових оголошень про оренду квартир"] },
];

/** Весь документ: договір, додатки 1–3, правова довідка. */
export function buildContract(d: ContractData): Block[] {
    return [
        ...HEAD, ...SECTION_1, ...SECTION_2, ...SECTION_3, ...SECTION_4, ...SECTION_5,
        ...SECTION_6, ...SECTION_7, ...SECTION_8, ...SECTIONS_9_13,
        ...annex1(d), ...ANNEX_2, ...ANNEX_3, ...LEGAL_NOTE,
    ];
}

// ───────────── підписи ─────────────

export const SIGNATURE_ROWS = [
    ["ПІБ", "name"],
    ["Паспорт", "doc"],
    ["РНОКПП", "taxId"],
    ["Тел.", "phone"],
    ["Email", "email"],
] as const;

/** Рядки блоку підпису однієї сторони: «ПІБ: …», …, «Підпис: ____», дата. */
export function signatureLines(who: "landlord" | "tenant", date: SignDate): Part[][] {
    const rows: Part[][] = SIGNATURE_ROWS.map(([label, key]) => [`${label}: `, ref(`${who}.${key}` as FieldKey)]);
    rows.push(["Підпис: ", blank(20)]);
    rows.push(date === "contract" ? dateLine("date") : date === "start" ? dateLine("start") : blankDate);
    return rows;
}

export const PARTY_TITLES = { landlord: "ОРЕНДОДАВЕЦЬ", tenant: "ОРЕНДАР" } as const;

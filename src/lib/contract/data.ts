/**
 * Дані, які людина вводить у конструкторі договору.
 * Усі значення — рядки, як в інпутах; порожній рядок означає «лишити лінію для ручного заповнення».
 * Дані сторін (ПІБ, документ, РНОКПП) — персональні: не надсилати на сервер і в аналітику.
 */

export interface Party {
    name: string; // ПІБ
    doc: string; // паспорт / ID-картка: серія, номер, ким і коли виданий
    taxId: string; // РНОКПП
    phone: string;
    email: string;
}

export type ObjectKind = "" | "квартира" | "кімната";
export type PayMethod = "" | "cash" | "transfer" | "both";
export type MeterUtility = "" | "tenant" | "included"; // Орендар за лічильником / включено в оренду
export type BuildingFee = "" | "tenant" | "landlord";
export type Condition = "" | "добрий" | "задовільний" | "потребує поточного ремонту";

export interface PremisesRow {
    state: string;
    notes: string;
}

export interface InventoryRow {
    name: string;
    qty: string;
    state: string;
    notes: string;
}

export interface ContractData {
    city: string; // місце укладення
    date: string; // дата укладення, YYYY-MM-DD

    landlord: Party;
    tenant: Party;

    object: {
        kind: ObjectKind;
        city: string;
        street: string;
        building: string;
        apartment: string;
        areaTotal: string;
        areaLiving: string;
        rooms: string;
        floor: string;
        floors: string;
        cadastral: string;
        ownershipDoc: string; // п. 1.2 — підстава права власності
    };
    residents: string; // п. 1.4 — ПІБ, кількість осіб

    term: {
        months: string;
        start: string; // YYYY-MM-DD
        end: string; // YYYY-MM-DD; порожньо → рахується з start + months
    };

    rent: {
        amount: string;
        payDay: string; // не пізніше N числа
        method: PayMethod;
        iban: string;
        lateDays: string; // п. 3.5
        penaltyPct: string; // п. 3.5
    };

    deposit: {
        amount: string;
        returnDays: string; // п. 4.4, робочих днів
    };

    utilities: {
        electricity: MeterUtility;
        gas: MeterUtility;
        water: MeterUtility;
        internet: MeterUtility;
        building: BuildingFee;
    };

    condition: Condition; // п. 7.1

    termination: {
        noticeDays: string; // п. 8.3
        compensation: string; // п. 8.4, грн
    };

    /** Додаток 1, «Стан приміщення»: ключ — елемент із PREMISES_ELEMENTS. */
    premises: Record<string, PremisesRow>;
    /** Додаток 1, «Майно, що передається». */
    inventory: InventoryRow[];

    meters: {
        elDay: string;
        elNight: string;
        gas: string;
        coldWater: string;
        hotWater: string;
    };

    keys: string; // Додаток 2, кількість ключів
}

/** Рядки «Стан приміщення» з шаблону — фіксовані. */
export const PREMISES_ELEMENTS = [
    "Стіни / стеля",
    "Підлога",
    "Вікна / двері",
    "Сантехніка",
    "Електрика",
    "Опалення / бойлер",
] as const;

/** Стандартний перелік майна з шаблону; людина може змінити, видалити й додати рядки. */
export const DEFAULT_INVENTORY = [
    "Холодильник",
    "Пральна машина",
    "Плита / духовка",
    "Мікрохвильова піч",
    "Телевізор",
    "Кондиціонер",
    "Диван / крісла",
    "Ліжко / матрац",
    "Шафи / комоди",
    "Стіл / стільці",
    "Роутер / інтернет",
];

/** Скільки порожніх рядків лишати під переліком майна для ручного запису. */
export const INVENTORY_BLANK_ROWS = 6;

const emptyParty = (): Party => ({ name: "", doc: "", taxId: "", phone: "", email: "" });

export function emptyContract(): ContractData {
    return {
        city: "",
        date: "",
        landlord: emptyParty(),
        tenant: emptyParty(),
        object: {
            kind: "", city: "", street: "", building: "", apartment: "",
            areaTotal: "", areaLiving: "", rooms: "", floor: "", floors: "",
            cadastral: "", ownershipDoc: "",
        },
        residents: "",
        term: { months: "", start: "", end: "" },
        rent: { amount: "", payDay: "", method: "", iban: "", lateDays: "", penaltyPct: "" },
        deposit: { amount: "", returnDays: "" },
        utilities: { electricity: "", gas: "", water: "", internet: "", building: "" },
        condition: "",
        termination: { noticeDays: "", compensation: "" },
        premises: Object.fromEntries(PREMISES_ELEMENTS.map((e) => [e, { state: "", notes: "" }])),
        inventory: DEFAULT_INVENTORY.map((name) => ({ name, qty: "", state: "", notes: "" })),
        meters: { elDay: "", elNight: "", gas: "", coldWater: "", hotWater: "" },
        keys: "",
    };
}

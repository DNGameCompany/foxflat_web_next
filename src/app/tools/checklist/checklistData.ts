// Дані чеклиста огляду квартири

export interface ChecklistItem {
    id: string;
    text: string;
    critical: boolean;
    link?: { label: string; href: string };
}

export interface ChecklistSection {
    id: string;
    title: string;
    items: ChecklistItem[];
}

/** 1 — «Все гаразд», 2 — «Є проблема». Відсутній ключ — ще не перевірено. */
export type ItemState = 1 | 2;
export type Checked = Record<string, ItemState>;

export const SECTIONS: ChecklistSection[] = [
    {
        id: "docs",
        title: "Документи",
        items: [
            { id: "d1", text: "Паспорт власника збігається з договором", critical: true },
            { id: "d2", text: "Перевірено витяг з реєстру прав власності", critical: true },
            { id: "d3", text: "Квартира не під арештом і не в заставі", critical: true },
            { id: "d4", text: "Власник один — або присутні всі співвласники", critical: true },
            { id: "d5", text: "Немає боргів за комунальні (попросіть квитанції)", critical: false },
            { id: "d6", text: "Дізнались про наявність прописаних осіб", critical: false },
        ],
    },
    {
        id: "space",
        title: "Приміщення",
        items: [
            { id: "s1", text: "Стіни та стеля — без цвілі, підтікань, тріщин", critical: true },
            { id: "s2", text: "Підлога — рівна, без скрипу і відшарувань", critical: false },
            { id: "s3", text: "Вікна та підвіконня — без зазорів і конденсату", critical: false },
            { id: "s4", text: "Двері закриваються щільно, замки працюють", critical: false },
            { id: "s5", text: "Немає стороннього запаху (цигарки, сирість, тварини)", critical: false },
            { id: "s6", text: "Рівень шуму з вулиці і сусідів прийнятний", critical: false },
            { id: "s7", text: "Природне освітлення достатнє", critical: false },
        ],
    },
    {
        id: "utilities",
        title: "Комунікації",
        items: [
            { id: "u1", text: "Електрика — всі розетки і вимикачі в робочому стані", critical: true },
            { id: "u2", text: "Водопостачання — тиск є, немає патьоків під раковиною", critical: true },
            { id: "u3", text: "Каналізація — зливи не засмічені, немає запаху", critical: true },
            { id: "u4", text: "Газ (якщо є) — кран перекривається, немає запаху", critical: true },
            { id: "u5", text: "Опалення — радіатори рівномірно гріють", critical: false, link: { label: "Калькулятор вартості оренди", href: "/tools/calculator" } },
            { id: "u6", text: "Бойлер / колонка — перевірили температуру гарячої води", critical: false },
            { id: "u7", text: "Лічильники наявні і зафіксовані показники", critical: false },
            { id: "u8", text: "Інтернет — перевірили швидкість або дізнались провайдера", critical: false },
        ],
    },
    {
        id: "appliances",
        title: "Техніка та меблі",
        items: [
            { id: "a6", text: "Зробили фото/відео всієї техніки і меблів", critical: true },
            { id: "a1", text: "Холодильник — увімкнений і охолоджує", critical: false },
            { id: "a2", text: "Пральна машина — запустили тест-цикл", critical: false },
            { id: "a3", text: "Плита / духовка — всі конфорки працюють", critical: false },
            { id: "a4", text: "Кондиціонер — увімкнули, дує холодним / теплим", critical: false },
            { id: "a5", text: "Меблі — без серйозних пошкоджень, ящики відкриваються", critical: false },
        ],
    },
    {
        id: "building",
        title: "Будинок і двір",
        items: [
            { id: "b1", text: "Є укриття або підвал поряд", critical: true },
            { id: "b2", text: "Під'їзд і ліфт у нормальному стані", critical: false },
            { id: "b3", text: "Паркінг або місце для авто (якщо потрібно)", critical: false },
            { id: "b4", text: "Найближча зупинка / метро в межах комфортної ходьби", critical: false },
            { id: "b5", text: "Магазини, аптека, школа поруч", critical: false },
            { id: "b6", text: "Сусіди не викликають підозр (поговорили в під'їзді)", critical: false },
        ],
    },
    {
        id: "contract",
        title: "Умови договору",
        items: [
            { id: "c1", text: "Ціна оренди зафіксована і не може змінюватись в односторонньому порядку", critical: true, link: { label: "Договір оренди — шаблон", href: "/docs/dogovir-orendy" } },
            { id: "c2", text: "Умови повернення застави прописані чітко", critical: true },
            { id: "c3", text: "Строк оренди і умови дострокового розірвання вказані", critical: true },
            { id: "c5", text: "Підписали Акт прийому-передачі з описом майна", critical: true },
            { id: "c6", text: "Отримали копію договору на руки", critical: true },
            { id: "c4", text: "Хто платить за що (комунальні, ремонт) — розписано", critical: false },
        ],
    },
];

/**
 * Приводить збережений стан до нового формату.
 * Старі версії зберігали { id: true } — це відповідає «Все гаразд».
 */
export function normalizeChecked(raw: unknown): Checked {
    const out: Checked = {};
    if (!raw || typeof raw !== "object") return out;
    for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
        if (v === true || v === 1) out[id] = 1;
        else if (v === 2) out[id] = 2;
    }
    return out;
}

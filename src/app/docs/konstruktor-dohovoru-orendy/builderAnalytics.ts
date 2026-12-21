/**
 * Аналітика конструктора: лише кількості й номери кроків, жодних введених значень.
 * Усі події — категорія contract_builder; параметри див. README у коментарі до track().
 */
import * as gTag from "@/lib/gtag";
import { DEFAULT_INVENTORY, emptyContract, type ContractData } from "@/src/lib/contract/data";

export const GA_CATEGORY = "contract_builder";

/** Які частини даних належать якому кроку (для підрахунку заповнених полів). */
type Section = "parties" | "object" | "terms" | "conditions" | "inventory";
const SECTION_KEYS: Record<Section, (keyof ContractData)[]> = {
    parties: ["city", "date", "landlord", "tenant"],
    object: ["object", "residents"],
    terms: ["term", "rent", "deposit"],
    conditions: ["utilities", "condition", "termination"],
    inventory: ["premises", "inventory", "meters", "keys"],
};

/** Скільки «листків» відрізняється від порожньої форми. */
function countLeaves(value: unknown, base: unknown): number {
    if (typeof value === "string") return value.trim() && value !== base ? 1 : 0;
    if (value && typeof value === "object" && !Array.isArray(value)) {
        const b = (base && typeof base === "object" ? base : {}) as Record<string, unknown>;
        return Object.entries(value as Record<string, unknown>).reduce((n, [k, v]) => n + countLeaves(v, b[k]), 0);
    }
    return 0;
}

/** Майно: рахуємо заповнені клітинки, стандартні назви з шаблону не рахуються. */
function countInventory(rows: ContractData["inventory"]): number {
    return rows.reduce((n, r) => {
        const customName = r.name.trim() && !DEFAULT_INVENTORY.includes(r.name.trim()) ? 1 : 0;
        return n + customName + [r.qty, r.state, r.notes].filter((x) => x.trim()).length;
    }, 0);
}

export function filledInSection(d: ContractData, s: Section): number {
    const empty = emptyContract();
    return SECTION_KEYS[s].reduce(
        (n, k) => n + (k === "inventory" ? countInventory(d.inventory) : countLeaves(d[k], empty[k])),
        0,
    );
}

export function fillStats(d: ContractData) {
    const sections = Object.keys(SECTION_KEYS) as Section[];
    const per = sections.map((s) => filledInSection(d, s));
    return {
        filled_fields: per.reduce((a, b) => a + b, 0),
        filled_steps: per.filter((n) => n > 0).length,
    };
}

export const isSection = (id: string): id is Section => id in SECTION_KEYS;

/**
 * Події:
 *  builder_start            перша зміна поля за візит              step_number
 *  builder_draft_restored   відкрили сторінку з чернеткою          filled_fields, filled_steps
 *  builder_step_view        перейшли на крок                       step_number, ui_source (next|back|stepper|clear),
 *                                                                  from_step, from_step_filled
 *  builder_preview_open     відкрили прев'ю на телефоні            step_number, filled_fields, filled_steps
 *  builder_download_click   натиснули «Завантажити»                format, step_number, filled_fields, filled_steps
 *  builder_download_success / builder_download_error  те саме
 *  builder_clear            «Очистити»                             step_number, filled_fields
 *  builder_role_select      обрали «хто ви в договорі»             role (landlord|tenant|agent|unknown), step_number
 *                           role також додається до builder_start, builder_draft_restored і builder_download_*
 *  builder_variant_select   обрали «повний / простий»               variant (full|simple), step_number
 *                           variant також додається до builder_start, builder_draft_restored і builder_download_*
 *  builder_prefill_applied  форма заповнена сумами з калькулятора  placement, filled_fields, filled_steps
 *  builder_entry_click      клік у конструктор з іншої сторінки    placement (header, header_menu, footer, footer_mobile,
 *                           (src/components/ContractBuilderLink)    home_tools, calc_card, checklist_card, article_card,
 *                                                                  contract_wait_modal, contract_page_card,
 *                                                                  simple_contract_card)
 */
export function track(action: string, label: string, params: Record<string, string | number> = {}) {
    gTag.event({ action, category: GA_CATEGORY, label, params });
}

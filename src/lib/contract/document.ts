/** Який договір збирати: повний (9 сторінок, як шаблон на сайті) чи простий (2–3 сторінки). */
import type { ContractData } from "./data";
import { buildContract, type Block } from "./template";
import { buildSimpleContract } from "./templateSimple";

export type ContractVariant = "full" | "simple";

export const VARIANT_INFO: Record<ContractVariant, { title: string; file: string }> = {
    full: { title: "Договір найму (оренди) житлового приміщення", file: "dogovir-najmu-zhytla" },
    simple: { title: "Договір оренди квартири (простий)", file: "prostyi-dohovir-orendy-kvartyry" },
};

export function buildDocument(d: ContractData, variant: ContractVariant = "full"): Block[] {
    return variant === "simple" ? buildSimpleContract(d) : buildContract(d);
}

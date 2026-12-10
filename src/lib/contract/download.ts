/**
 * Завантаження заповненого договору в браузері. Усе генерується на пристрої людини:
 * дані сторін нікуди не надсилаються. Бібліотеки docx / pdf-lib і шрифти підвантажуються
 * лише в момент натискання, тож на швидкість сторінки конструктора не впливають.
 */
import type { ContractData } from "./data";
import { VARIANT_INFO, type ContractVariant } from "./document";

export type ContractFormat = "pdf" | "docx";

const FONT_URLS = {
    regular: "/fonts/contract/NotoSerif-Regular.ttf",
    bold: "/fonts/contract/NotoSerif-Bold.ttf",
} as const;

async function fetchFont(url: string): Promise<ArrayBuffer> {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`font ${url}: ${res.status}`);
    return res.arrayBuffer();
}

export async function buildContractFile(d: ContractData, format: ContractFormat, variant: ContractVariant = "full"): Promise<Blob> {
    if (format === "docx") {
        const { contractDocxBlob } = await import("./docx.js");
        return contractDocxBlob(d, variant);
    }
    const [{ contractPdf }, regular, bold] = await Promise.all([
        import("./pdf.js"),
        fetchFont(FONT_URLS.regular),
        fetchFont(FONT_URLS.bold),
    ]);
    const bytes = await contractPdf(d, { regular, bold }, variant);
    return new Blob([bytes as BlobPart], { type: "application/pdf" });
}

export async function downloadContract(d: ContractData, format: ContractFormat, variant: ContractVariant = "full"): Promise<void> {
    const blob = await buildContractFile(d, format, variant);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${VARIANT_INFO[variant].file}.${format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

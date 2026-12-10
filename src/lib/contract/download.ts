/**
 * Завантаження заповненого договору в браузері. Усе генерується на пристрої людини:
 * дані сторін нікуди не надсилаються. Бібліотеки docx / pdf-lib і шрифти підвантажуються
 * лише в момент натискання, тож на швидкість сторінки конструктора не впливають.
 */
import type { ContractData } from "./data";

export type ContractFormat = "pdf" | "docx";

const FILE_NAME = "dogovir-najmu-zhytla";
const FONT_URLS = {
    regular: "/fonts/contract/NotoSerif-Regular.ttf",
    bold: "/fonts/contract/NotoSerif-Bold.ttf",
} as const;

async function fetchFont(url: string): Promise<ArrayBuffer> {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`font ${url}: ${res.status}`);
    return res.arrayBuffer();
}

export async function buildContractFile(d: ContractData, format: ContractFormat): Promise<Blob> {
    if (format === "docx") {
        const { contractDocxBlob } = await import("./docx.js");
        return contractDocxBlob(d);
    }
    const [{ contractPdf }, regular, bold] = await Promise.all([
        import("./pdf.js"),
        fetchFont(FONT_URLS.regular),
        fetchFont(FONT_URLS.bold),
    ]);
    const bytes = await contractPdf(d, { regular, bold });
    return new Blob([bytes as BlobPart], { type: "application/pdf" });
}

export async function downloadContract(d: ContractData, format: ContractFormat): Promise<void> {
    const blob = await buildContractFile(d, format);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${FILE_NAME}.${format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

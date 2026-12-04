// PDF-звіт калькулятора. Логіка й тексти перенесені без змін з RentalCalculatorClient.
import { FIELDS, MONTH_NAMES, fmt, pluralizeMonths } from "./calcData";

// Кешуємо шрифт на рівні модуля, щоб не тягнути його з мережі при кожному експорті PDF
let cachedFontBase64: string | null = null;

export interface PdfReportInput {
    values: Record<string, number>;
    monthly: number;
    overpay: number;
    overpayPct: string;
    heatingSeasonMonths: number;
    isHeatingNow: boolean;
    isCustomAgentFee: boolean;
    customAgentFeePct: number;
    agentFee: number;
    depositMul: number;
    deposit: number;
    agent: number;
    moveIn: number;
    rentalMonths: number;
    currentMonthIndex: number;
    heatingMonthsInPeriod: number;
    periodRecurring: number;
    periodTotal: number;
}

export async function generatePdfReport(d: PdfReportInput) {
    // Безпечний динамічний імпорт jspdf для уникнення проблем із SSR
    const { jsPDF } = await import("jspdf");

    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
    });

    const dateStr = new Date().toLocaleDateString("uk-UA");

    // Шрифт вантажимо з мережі лише один раз за сесію, далі використовуємо кеш
    if (!cachedFontBase64) {
        const response = await fetch("/fonts/Roboto-Regular.ttf");
        if (!response.ok) {
            throw new Error("FONT_NOT_FOUND");
        }
        const blob = await response.blob();

        const reader = new FileReader();
        await new Promise<void>((resolve, reject) => {
            reader.onloadend = () => resolve();
            reader.onerror = () => reject(new Error("FONT_READ_FAILED"));
            reader.readAsDataURL(blob);
        });

        cachedFontBase64 = (reader.result as string).split(",")[1];
    }

    doc.addFileToVFS("Roboto-Regular.ttf", cachedFontBase64);
    doc.addFont("Roboto-Regular.ttf", "Roboto", "normal");
    doc.setFont("Roboto", "normal");

    doc.setFillColor(249, 115, 22);
    doc.rect(0, 0, 210, 35, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text("FOXFLAT : РОЗРАХУНОК ВАРТОСТІ ОРЕНДИ", 15, 15);

    doc.setFontSize(10);
    doc.text(`Дата генерації: ${dateStr} | Telegram: @FoxFlat_bot`, 15, 25);

    doc.setFillColor(245, 245, 245);
    doc.rect(15, 45, 180, 25, "F");

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(11);
    doc.text("РЕАЛЬНА ВАРТІСТЬ НА МІСЯЦЬ:", 20, 53);
    doc.setFontSize(16);
    doc.setTextColor(249, 115, 22);
    doc.text(`${fmt(d.monthly)} грн / міс.`, 20, 63);

    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(`+${d.overpayPct}% до ціни з оголошення (+${fmt(d.overpay)} грн)`, 120, 60);

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(13);
    doc.text("1. Щомісячні витрати (деталізація):", 15, 85);

    doc.setFontSize(10);
    let currentY = 95;

    FIELDS.forEach(f => {
        doc.setDrawColor(230, 230, 230);
        doc.line(15, currentY + 2, 195, currentY + 2);

        const label = f.id === "heating"
            ? `${f.label} (сезон ~${d.heatingSeasonMonths} міс/рік${d.isHeatingNow ? ", враховано в сумі зараз" : ", зараз не в сумі"})`
            : f.label;

        doc.text(label, 15, currentY);
        doc.text(`${fmt(d.values[f.id])} грн`, 165, currentY);
        currentY += 10;
    });

    currentY += 5;
    doc.setFontSize(13);
    doc.text("2. Витрати при заселенні (одноразово):", 15, currentY);
    currentY += 10;

    doc.setFontSize(10);

    const agentFeeLabel = d.isCustomAgentFee ? `${d.customAgentFeePct}%` : `${d.agentFee * 100}%`;
    const moveInRowsPdf = [
        ["Перший місяць (оренда)", d.values.rent],
        [`Застава (депозит х${d.depositMul})`, d.deposit],
        [`Комісія рієлтора (${agentFeeLabel})`, d.agent]
    ];

    moveInRowsPdf.forEach(([lbl, val]) => {
        doc.setDrawColor(230, 230, 230);
        doc.line(15, currentY + 2, 195, currentY + 2);
        doc.text(lbl as string, 15, currentY);
        doc.text(`${fmt(val as number)} грн`, 165, currentY);
        currentY += 10;
    });

    doc.setFillColor(254, 242, 242);
    doc.rect(15, currentY - 5, 180, 12, "F");
    doc.text("РАЗОМ ДЛЯ ЗАСЕЛЕННЯ:", 20, currentY + 2);
    doc.text(`${fmt(d.moveIn)} грн`, 165, currentY + 2);

    currentY += 20;
    doc.setFontSize(13);
    doc.text(`3. Розрахунок на ${d.rentalMonths} ${pluralizeMonths(d.rentalMonths)} оренди (від ${MONTH_NAMES[d.currentMonthIndex]}):`, 15, currentY);
    currentY += 10;

    doc.setFontSize(10);
    doc.text(`Оренда + комуналка за період (опалення враховано за ${d.heatingMonthsInPeriod} з ${d.rentalMonths} міс.):`, 15, currentY);
    doc.text(`${fmt(d.periodRecurring)} грн`, 165, currentY);
    currentY += 8;

    doc.text("ПОВНА ВАРТІСТЬ ЗА ПЕРІОД (з урахуванням заселення):", 15, currentY);
    doc.text(`${fmt(d.periodTotal)} грн`, 165, currentY);

    doc.setDrawColor(249, 115, 22);
    doc.setLineWidth(0.5);
    doc.line(15, 272, 195, 272);
    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.text("Моніторинг нових оголошень про оренду квартир — foxflat.com.ua", 15, 280);

    doc.save(`foxflat-zvit-${d.values.rent}uan.pdf`);
}

// PDF-експорт та імпорт чеклиста (логіка перенесена з ChecklistClient)
import { SECTIONS, normalizeChecked, type Checked } from "./checklistData";

// Унікальний маркер FoxFlat для ідентифікації PDF
const FOXFLAT_MARKER = "FOXFLAT_CHECKLIST_V1";


// ─── PDF Export ───────────────────────────────────────────────────────────────

export async function exportToPdf(checked: Checked) {
    const { jsPDF } = await import("jspdf");

    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

    // ── Завантаження шрифту Roboto для підтримки кирилиці ──
    // Використовуємо лише Roboto-Regular для всього тексту (bold викликає fallback на helvetica без кирилиці)
    let robotoLoaded = false;
    try {
        const response = await fetch("/fonts/Roboto-Regular.ttf");
        if (!response.ok) throw new Error("Font not found");
        const blob = await response.blob();
        const reader = new FileReader();
        await new Promise<void>((resolve, reject) => {
            reader.onloadend = () => resolve();
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
        const fontBase64 = (reader.result as string).split(",")[1];
        doc.addFileToVFS("Roboto-Regular.ttf", fontBase64);
        doc.addFont("Roboto-Regular.ttf", "Roboto", "normal");
        // Реєструємо той самий файл як "bold" — щоб виклики setFont("Roboto","bold") не падали
        doc.addFont("Roboto-Regular.ttf", "Roboto", "bold");
        robotoLoaded = true;
    } catch (e) {
        console.warn("Roboto font not found, falling back to helvetica. Cyrillic may not render.", e);
    }

    // Хелпер для встановлення шрифту
    const setFont = (style: "normal" | "bold" = "normal") => {
        if (robotoLoaded) {
            doc.setFont("Roboto", style);
        } else {
            doc.setFont("helvetica", style);
        }
    };

    const W = 210;
    const MARGIN = 16;
    const contentW = W - MARGIN * 2;
    let y = 0;

    // ── Кольори ──
    const BG        = [15, 15, 15]   as [number, number, number];
    const CARD      = [24, 24, 24]   as [number, number, number];
    const ORANGE    = [249, 115, 22] as [number, number, number];
    const WHITE     = [255, 255, 255] as [number, number, number];
    const DIM       = [120, 120, 120] as [number, number, number];
    const DIMMER    = [60, 60, 60]   as [number, number, number];
    const RED_BG    = [40, 20, 20]   as [number, number, number];
    const RED_TEXT  = [220, 80, 80]  as [number, number, number];
    const GREEN_BG  = [20, 40, 20]   as [number, number, number];
    const GREEN_TEXT= [80, 200, 120] as [number, number, number];

    const allItemIds   = SECTIONS.flatMap(s => s.items.map(i => i.id));
    const doneCount    = allItemIds.filter(id => checked[id]).length;
    const totalItems   = allItemIds.length;
    const totalPct     = Math.round((doneCount / totalItems) * 100);
    const criticalIds  = SECTIONS.flatMap(s => s.items.filter(i => i.critical).map(i => i.id));
    const criticalDone = criticalIds.filter(id => checked[id] === 1).length;
    const allCritical  = criticalDone === criticalIds.length;

    const pageH = 297;

    const newPage = () => {
        doc.addPage();
        // фон
        doc.setFillColor(...BG);
        doc.rect(0, 0, W, pageH, "F");
        y = MARGIN;
    };

    const ensureSpace = (needed: number) => {
        if (y + needed > pageH - MARGIN) newPage();
    };

    // ── Сторінка 1: фон ──
    doc.setFillColor(...BG);
    doc.rect(0, 0, W, pageH, "F");
    y = MARGIN;

    const now = new Date();
    const dateStr = now.toLocaleDateString("uk-UA", { day: "2-digit", month: "2-digit", year: "numeric" });

    // ── Header: логотип + бренд-пілюля + дата ──
    const LOGO_SIZE = 14;
    try {
        const logoResp = await fetch("/images/logo.png");
        if (logoResp.ok) {
            const logoBlob = await logoResp.blob();
            const logoReader = new FileReader();
            await new Promise<void>((res, rej) => {
                logoReader.onloadend = () => res();
                logoReader.onerror = rej;
                logoReader.readAsDataURL(logoBlob);
            });
            const logoBase64 = logoReader.result as string;
            doc.addImage(logoBase64, "PNG", MARGIN, y, LOGO_SIZE, LOGO_SIZE);
        }
    } catch {
        // Логотип не знайдено — пропускаємо
    }

    // Бренд-пілюля праворуч від логотипу
    const brandX = MARGIN + LOGO_SIZE + 3;
    doc.setFillColor(...ORANGE);
    doc.roundedRect(brandX, y + 3, 28, 8, 2, 2, "F");
    setFont("bold");
    doc.setFontSize(7);
    doc.setTextColor(...BG);
    doc.text("FOXFLAT", brandX + 14, y + 8.2, { align: "center" });

    // Дата — праворуч
    setFont("normal");
    doc.setFontSize(7);
    doc.setTextColor(...DIM);
    doc.text(`Згенеровано ${dateStr}`, W - MARGIN, y + 8.2, { align: "right" });

    y += LOGO_SIZE + 8; // більший відступ після шапки

    // Заголовок
    setFont("bold");
    doc.setFontSize(20);
    doc.setTextColor(...WHITE);
    doc.text("Чеклист огляду квартири", MARGIN, y);
    y += 8;

    setFont("normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...DIM);
    doc.text("Перевірте кожен пункт перед підписанням договору оренди", MARGIN, y);
    y += 12;

    // ── Розділювач ──
    doc.setDrawColor(...DIMMER);
    doc.setLineWidth(0.3);
    doc.line(MARGIN, y, W - MARGIN, y);
    y += 8;

    // ── Прогрес картка ──
    const progressCardH = 22;
    doc.setFillColor(...CARD);
    doc.roundedRect(MARGIN, y, contentW, progressCardH, 3, 3, "F");
    doc.setDrawColor(...ORANGE);
    doc.setLineWidth(0.4);
    doc.roundedRect(MARGIN, y, contentW, progressCardH, 3, 3, "S");

    setFont("bold");
    doc.setFontSize(16);
    doc.setTextColor(...ORANGE);
    doc.text(`${totalPct}%`, MARGIN + 6, y + 13);

    setFont("normal");
    doc.setFontSize(8);
    doc.setTextColor(...WHITE);
    doc.text(`Виконано ${doneCount} з ${totalItems} пунктів`, MARGIN + 22, y + 10);

    doc.setFontSize(7);
    doc.setTextColor(...DIM);
    doc.text(`Критичні: ${criticalDone}/${criticalIds.length}`, MARGIN + 22, y + 16);

    const barX = MARGIN + contentW - 70;
    const barW = 62;
    const barY = y + 10;
    doc.setFillColor(...DIMMER);
    doc.roundedRect(barX, barY, barW, 3, 1, 1, "F");
    if (totalPct > 0) {
        doc.setFillColor(...ORANGE);
        doc.roundedRect(barX, barY, barW * totalPct / 100, 3, 1, 1, "F");
    }

    y += progressCardH + 6;

    // ── Critical summary — ВГОРІ, одразу після прогресу ──
    const summaryH = 22;
    if (allCritical) {
        doc.setFillColor(...GREEN_BG);
        doc.setDrawColor(...GREEN_TEXT);
    } else {
        doc.setFillColor(...RED_BG);
        doc.setDrawColor(...RED_TEXT);
    }
    doc.setLineWidth(0.4);
    doc.roundedRect(MARGIN, y, contentW, summaryH, 3, 3, "FD");

    setFont("bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...(allCritical ? GREEN_TEXT : RED_TEXT));
    doc.text(
        allCritical
            ? `Критичні пункти виконано: ${criticalDone}/${criticalIds.length}`
            : `Критичних пунктів не виконано: ${criticalIds.length - criticalDone}`,
        MARGIN + 5, y + 9
    );

    setFont("normal");
    doc.setFontSize(7);
    doc.setTextColor(...DIM);
    const summaryText = allCritical
        ? "Всi обов'язкові пункти виконано. Можна переходити до підписання договору."
        : "Не підписуй договір, поки не перевірив всі пункти з позначкою «критично».";
    doc.text(summaryText, MARGIN + 5, y + 17);

    y += summaryH + 8;

    // ── Секції ──
    for (const section of SECTIONS) {
        const sectionDone  = section.items.filter(i => checked[i.id]).length;
        const sectionTotal = section.items.length;
        const sectionPct   = Math.round((sectionDone / sectionTotal) * 100);
        const complete     = sectionPct === 100;

        // Висота секції: header(14) + items(8 кожен) + padding(6)
        const sectionH = 14 + section.items.length * 8 + 6;
        ensureSpace(sectionH);

        // Картка секції
        doc.setFillColor(...CARD);
        doc.roundedRect(MARGIN, y, contentW, sectionH, 3, 3, "F");
        if (complete) {
            doc.setDrawColor(...ORANGE);
            doc.setLineWidth(0.4);
        } else {
            doc.setDrawColor(40, 40, 40);
            doc.setLineWidth(0.3);
        }
        doc.roundedRect(MARGIN, y, contentW, sectionH, 3, 3, "S");

        // Заголовок секції
        setFont("bold");
        doc.setFontSize(9);
        doc.setTextColor(...WHITE);
        doc.text(section.title, MARGIN + 5, y + 8);

        // % статус праворуч
        setFont("bold");
        doc.setFontSize(7.5);
        doc.setTextColor(complete ? ORANGE[0] : DIM[0], complete ? ORANGE[1] : DIM[1], complete ? ORANGE[2] : DIM[2]);
        doc.text(complete ? "Виконано" : `${sectionPct}%`, W - MARGIN - 5, y + 8, { align: "right" });

        // Лінія під заголовком
        doc.setDrawColor(40, 40, 40);
        doc.setLineWidth(0.2);
        doc.line(MARGIN + 5, y + 11, W - MARGIN - 5, y + 11);

        let itemY = y + 17;

        for (const item of section.items) {
            const isDone = checked[item.id] === 1;
            const isProblem = checked[item.id] === 2;

            // Checkbox квадрат
            if (isDone) {
                doc.setFillColor(...ORANGE);
                doc.roundedRect(MARGIN + 5, itemY - 3.5, 4.5, 4.5, 0.8, 0.8, "F");
                // Галочка
                doc.setDrawColor(...BG);
                doc.setLineWidth(0.7);
                doc.line(MARGIN + 6.2, itemY - 1.3, MARGIN + 7, itemY - 0.2);
                doc.line(MARGIN + 7, itemY - 0.2, MARGIN + 8.8, itemY - 3.2);
            } else {
                doc.setDrawColor(70, 70, 70);
                doc.setFillColor(...CARD);
                doc.setLineWidth(0.3);
                doc.roundedRect(MARGIN + 5, itemY - 3.5, 4.5, 4.5, 0.8, 0.8, "FD");
            }

            // Текст пункту
            setFont("normal");
            doc.setFontSize(7.5);
            doc.setTextColor(
                isDone ? DIM[0] : WHITE[0],
                isDone ? DIM[1] : WHITE[1],
                isDone ? DIM[2] : WHITE[2]
            );

            const maxTextW = contentW - 18 - ((item.critical && !isDone) || isProblem ? 18 : 0);
            const lines = doc.splitTextToSize(item.text, maxTextW);
            doc.text(lines[0], MARGIN + 12, itemY);

            // "проблема" / "критично" бейдж
            if (isProblem) {
                doc.setFillColor(...RED_BG);
                doc.setDrawColor(...RED_TEXT);
                doc.setLineWidth(0.2);
                doc.roundedRect(W - MARGIN - 17, itemY - 3.5, 14, 4.5, 1, 1, "FD");
                setFont("bold");
                doc.setFontSize(5.5);
                doc.setTextColor(...RED_TEXT);
                doc.text("ПРОБЛЕМА", W - MARGIN - 10, itemY - 0.5, { align: "center" });
            } else if (item.critical && !isDone) {
                doc.setFillColor(...RED_BG);
                doc.setDrawColor(...RED_TEXT);
                doc.setLineWidth(0.2);
                doc.roundedRect(W - MARGIN - 17, itemY - 3.5, 14, 4.5, 1, 1, "FD");
                setFont("bold");
                doc.setFontSize(5.5);
                doc.setTextColor(...RED_TEXT);
                doc.text("КРИТИЧНО", W - MARGIN - 10, itemY - 0.5, { align: "center" });
            }

            itemY += 8;
        }

        y += sectionH + 4;
    }

    ensureSpace(10);
    y += 4;

    // ── Footer ──
    doc.setDrawColor(...DIMMER);
    doc.setLineWidth(0.2);
    doc.line(MARGIN, y, W - MARGIN, y);
    y += 5;

    setFont("normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...DIMMER);
    doc.text("foxflat.com.ua — Telegram-бот для пошуку квартир без посередників", MARGIN, y);
    doc.text(`${dateStr}`, W - MARGIN, y, { align: "right" });

    // ── Вбудовуємо стан чеклиста в metadata (Keywords) ──
    const stateJson = JSON.stringify(checked);
    const encoded   = btoa(encodeURIComponent(stateJson));
    doc.setProperties({
        title:    "FoxFlat — Чеклист огляду квартири",
        subject:  `${FOXFLAT_MARKER}:${encoded}`,
        author:   "FoxFlat",
        keywords: `foxflat,checklist,${FOXFLAT_MARKER}`,
        creator:  "foxflat.com.ua",
    });

    doc.save(`foxflat-checklist-${dateStr.replace(/\./g, "-")}.pdf`);
}

// ─── PDF Import ───────────────────────────────────────────────────────────────

export async function importFromPdf(file: File): Promise<Checked | null> {
    try {
        const { PDFDocument } = await import("pdf-lib");
        const arrayBuffer = await file.arrayBuffer();
        const pdfDoc      = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
        const subject     = pdfDoc.getSubject() ?? "";

        if (!subject.startsWith(`${FOXFLAT_MARKER}:`)) return null;

        const encoded  = subject.slice(FOXFLAT_MARKER.length + 1);
        const stateJson = decodeURIComponent(atob(encoded));
        return normalizeChecked(JSON.parse(stateJson));
    } catch {
        return null;
    }
}

import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

const FORMATS = {
    pdf: {
        file: "dogovir-najmu-zhytla-shablon.pdf",
        type: "application/pdf",
        name: "dogovir-najmu-zhytla.pdf",
    },
    docx: {
        file: "dogovir-najmu-zhytla-shablon.docx",
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        name: "dogovir-najmu-zhytla.docx",
    },
} as const;

export async function GET(req: NextRequest) {
    // простий захист від прямих запитів «збоку»
    const referer = req.headers.get("referer") ?? "";
    const origin = req.headers.get("origin") ?? "";
    const host = req.headers.get("host") ?? "";

    const allowed =
        referer.includes(host) ||
        origin.includes(host) ||
        process.env.NODE_ENV === "development";

    if (!allowed) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // ?format=docx — версія для Word, за замовчуванням PDF
    const format = req.nextUrl.searchParams.get("format") === "docx" ? FORMATS.docx : FORMATS.pdf;

    try {
        const filePath = path.join(process.cwd(), "private", "docs", format.file);
        const buffer = await readFile(filePath);

        return new NextResponse(buffer, {
            status: 200,
            headers: {
                "Content-Type": format.type,
                "Content-Disposition": `attachment; filename="${format.name}"`,
                "Cache-Control": "no-store",
                "X-Content-Type-Options": "nosniff",
            },
        });
    } catch {
        return NextResponse.json({ error: "File not found" }, { status: 404 });
    }
}

"use client";

import { useState } from "react";
import Link from "next/link";
import ContractBuilderLink from "@/src/components/ContractBuilderLink";
import { buttonClass } from "@/src/components/ui/Button";
import * as gTag from "@/lib/gtag";
import { emptyContract } from "@/src/lib/contract/data";
import { downloadContract, type ContractFormat } from "@/src/lib/contract/download";

/** Картка завантаження порожнього бланка. Файл збирається в браузері тим самим кодом, що й у конструкторі. */
export default function SimpleContractDownload() {
    const [busy, setBusy] = useState<ContractFormat | null>(null);
    const [error, setError] = useState(false);

    const download = async (format: ContractFormat) => {
        if (busy) return;
        setBusy(format);
        setError(false);
        try {
            await downloadContract(emptyContract(), format, "simple");
            // та сама подія, що й у повного договору; варіанти розрізняє variant
            gTag.event({
                action: "download_contract_template",
                category: "contract_page",
                label: format === "docx" ? "Word simple download" : "PDF simple download",
                params: { format, variant: "simple", method: "auto", delivery: "blob", ui_source: "main_button" },
            });
        } catch (e) {
            console.error("simple contract:", e);
            setError(true);
        } finally {
            setBusy(null);
        }
    };

    return (
        <div className="bg-peach-tint lg:bg-surface lg:border lg:border-line rounded-[22px] lg:rounded-[24px] lg:shadow-card p-[18px] lg:p-6 flex flex-col gap-3.5">
            <div className="flex flex-col gap-0.5">
                <span className="text-[13px] font-bold text-accent-text">Безкоштовно · без реєстрації</span>
                <h2 className="m-0 text-lg lg:text-[19px] font-bold leading-[1.3]">Простий договір оренди квартири</h2>
                <span className="text-sm text-muted">3 сторінки · Формат A4</span>
            </div>
            <button type="button" disabled={!!busy} onClick={() => download("pdf")} className={buttonClass("primary", "lg", "w-full")}>
                {busy === "pdf" ? "Формуємо PDF…" : "Завантажити PDF"}
            </button>
            <button type="button" disabled={!!busy} onClick={() => download("docx")} className={buttonClass("secondary", "lg", "w-full")}>
                {busy === "docx" ? "Формуємо Word…" : "Завантажити Word"}
            </button>
            {error && (
                <p role="alert" className="m-0 text-sm text-[#B42318]">
                    Не вдалося сформувати файл. Перевірте з&apos;єднання й спробуйте ще раз.
                </p>
            )}
            <p className="m-0 text-[13px] leading-snug text-muted">
                ⚠ Це зразок, а не юридична консультація. Перед підписанням радимо показати договір юристу.
            </p>
            <div className="flex flex-col gap-3 pt-3.5 border-t border-line/70">
                <ContractBuilderLink placement="simple_contract_card" variant="simple" className={buttonClass("secondary", "md", "w-full text-[15px]")}>
                    Заповнити онлайн
                </ContractBuilderLink>
                <Link
                    href="/docs/dogovir-orendy"
                    onClick={() => gTag.event({ action: "click_contract_variant_link", category: "contract_page", label: "to_full" })}
                    className="self-center text-[15px] text-accent-text-2 hover:text-accent-text underline underline-offset-2"
                >
                    Повний договір — 9 сторінок
                </Link>
            </div>
        </div>
    );
}

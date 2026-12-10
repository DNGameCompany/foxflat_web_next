"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import * as gTag from "@/lib/gtag";
import { buttonClass } from "@/src/components/ui/Button";
import ContractBuilderLink from "@/src/components/ContractBuilderLink";

export type ContractFormat = "pdf" | "docx";

const FORMAT_INFO: Record<ContractFormat, string> = {
    pdf: "PDF, 9 сторінок.",
    docx: "Word (.docx), можна редагувати.",
};

const SURVEY_KEY = "foxflat-lawyer-survey";

/** Місце під рекламу. Поки партнера немає — заглушка з пропозицією розміщення. */
function AdPlaceholder({ compact = false }: { compact?: boolean }) {
    return (
        <div className={`border border-dashed border-line-strong rounded-2xl bg-page flex ${compact ? "flex-col gap-1 p-4 text-center" : "gap-3.5 items-center p-4 md:p-5"}`}>
            <div className="flex-1 flex flex-col gap-0.5">
                <span className="text-xs text-subtle">Реклама</span>
                <span className="text-[15px] font-medium">Тут може бути ваша реклама</span>
                {!compact && <span className="text-[13px] text-muted">Розкажіть про свій сервіс орендарям, які щойно завантажили договір.</span>}
            </div>
            <Link href="/contacts" className="text-sm font-medium text-accent-text-2 hover:text-accent-text underline underline-offset-2 shrink-0">
                Розмістити рекламу
            </Link>
        </div>
    );
}

function Overlay({ children, onClose, labelledBy }: { children: ReactNode; onClose?: () => void; labelledBy: string }) {
    const boxRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        boxRef.current?.focus();
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && onClose) onClose(); };
        window.addEventListener("keydown", onKey);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener("keydown", onKey);
        };
    }, [onClose]);

    return (
        <div className="fixed inset-0 z-[200] bg-ink/50 flex items-end md:items-center justify-center md:p-4" onClick={onClose}>
            <div
                ref={boxRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={labelledBy}
                tabIndex={-1}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full md:max-w-[660px] max-h-[92vh] overflow-y-auto bg-surface rounded-t-[28px] md:rounded-block p-5 md:p-8 shadow-card outline-none focus-visible:outline-none"
            >
                {children}
            </div>
        </div>
    );
}

/* ───────────── Очікування (10 с) ───────────── */

export function DownloadWaitModal({
    secondsLeft, showManualFallback, onManual,
}: { secondsLeft: number; showManualFallback: boolean; onManual: () => void }) {
    const uid = useId();
    return (
        <Overlay labelledBy={`${uid}-t`}>
            <div className="flex flex-col items-center text-center gap-2">
                <div className="w-14 h-14 rounded-full bg-peach-tint text-accent-text flex items-center justify-center mb-2">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
                    </svg>
                </div>
                <p id={`${uid}-t`} className="m-0 text-xl font-bold">Готуємо ваш файл</p>
                <p className="m-0 text-[15px] text-muted leading-relaxed">Зачекайте кілька секунд — документ формується.</p>
                <p className="m-0 mt-1 flex items-center gap-2 text-sm text-subtle" aria-live="polite">
                    <span aria-hidden="true" className="w-3 h-3 rounded-full border-2 border-line-strong border-t-accent animate-spin" />
                    {secondsLeft > 0 ? `завантаження почнеться через ${secondsLeft} с…` : "завантажуємо…"}
                </p>
                {showManualFallback && (
                    <button type="button" onClick={onManual} className="mt-1 text-sm font-medium text-accent-text-2 hover:text-accent-text underline underline-offset-2">
                        Завантаження не почалось? Натисніть сюди
                    </button>
                )}
            </div>
            <div className="mt-6 bg-peach-tint rounded-2xl p-4 flex flex-col gap-2.5 text-center">
                <span className="text-[15px] font-bold">Хочете одразу з вашими даними?</span>
                <span className="text-[13px] text-muted">Заповніть договір онлайн — імена, адреса, суми та дати вже будуть у файлі.</span>
                <ContractBuilderLink placement="contract_wait_modal" className={buttonClass("primary", "sm", "self-center")}>
                    Заповнити онлайн
                </ContractBuilderLink>
            </div>
            <div className="mt-3">
                <AdPlaceholder compact />
            </div>
        </Overlay>
    );
}

/* ───────────── Після завантаження ───────────── */

function ActionRow({
    icon, title, badge, text, action, highlight = false,
}: { icon: ReactNode; title: string; badge?: string; text: string; action: ReactNode; highlight?: boolean }) {
    return (
        <div className={`rounded-[20px] p-4 md:p-5 flex flex-wrap md:flex-nowrap gap-3 md:gap-4 items-center ${highlight ? "bg-peach-tint" : "border border-line"}`}>
            <span aria-hidden="true" className={`w-11 h-11 md:w-12 md:h-12 shrink-0 rounded-[14px] flex items-center justify-center ${highlight ? "bg-surface text-accent-text-2" : "bg-page text-ink"}`}>
                {icon}
            </span>
            <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                <span className="text-base md:text-[17px] font-bold leading-snug">
                    {title}
                    {badge && <span className="ml-2 align-[2px] text-xs font-medium text-muted bg-page rounded-md px-1.5 py-0.5">{badge}</span>}
                </span>
                <span className="text-sm md:text-[15px] text-muted leading-snug">{text}</span>
            </div>
            <div className="w-full md:w-auto">{action}</div>
        </div>
    );
}

export function AfterDownloadModal({
    format, onClose, onRetry,
}: { format: ContractFormat; onClose: () => void; onRetry: () => void }) {
    const uid = useId();
    const [answer, setAnswer] = useState<"yes" | "no" | null>(null);
    const [alreadyAnswered, setAlreadyAnswered] = useState(false);

    useEffect(() => {
        try { if (localStorage.getItem(SURVEY_KEY)) setAlreadyAnswered(true); } catch {}
    }, []);

    const answerSurvey = (v: "yes" | "no") => {
        setAnswer(v);
        gTag.event({ action: "lawyer_survey", category: "contract_page", label: v === "yes" ? "yes_300_500" : "no", params: { format } });
        try { localStorage.setItem(SURVEY_KEY, v); } catch {}
    };

    const rowBtn = (primary: boolean) => buttonClass(primary ? "primary" : "secondary", "sm", "w-full md:w-auto whitespace-nowrap");

    return (
        <Overlay labelledBy={`${uid}-t`} onClose={onClose}>
            <button type="button" onClick={onClose} aria-label="Закрити"
                    className="absolute top-4 right-4 md:top-6 md:right-6 w-11 h-11 rounded-full bg-page hover:bg-line flex items-center justify-center text-ink text-xl">
                ✕
            </button>

            <div className="flex gap-3.5 items-center pr-12">
                <span aria-hidden="true" className="w-12 h-12 md:w-14 md:h-14 shrink-0 rounded-full bg-[#E6F4EC] text-[#1F7A4A] flex items-center justify-center">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                </span>
                <div className="flex flex-col gap-0.5">
                    <p className="m-0 text-lg md:text-xl font-bold">Договір завантажено</p>
                    <p className="m-0 text-sm md:text-[15px] text-muted">
                        {FORMAT_INFO[format]} Не почалося?{" "}
                        <button type="button" onClick={onRetry} className="font-medium text-ink underline underline-offset-2 hover:text-accent-text-2">
                            Завантажити ще раз
                        </button>
                    </p>
                </div>
            </div>

            <p className="m-0 mt-3 text-sm md:text-[15px] text-muted">Роздрукуйте у двох примірниках і заповніть разом з другою стороною.</p>

            <h2 id={`${uid}-t`} className="m-0 mt-6 mb-4 text-[22px] md:text-[28px] font-bold leading-tight">Що варто зробити перед підписанням</h2>

            <div className="flex flex-col gap-3">
                <ActionRow
                    highlight
                    icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s7-3.5 7-9V5l-7-3-7 3v7c0 5.5 7 9 7 9z" /><path d="M9 12l2 2 4-4" /></svg>}
                    title="Перевірте власника квартири"
                    text="Витяг з реєстру покаже власника, арешти й обтяження."
                    action={
                        <Link href="/blog/yak-perevirty-vlasnyka-kvartyry-pered-orendoyu" className={rowBtn(true)}
                              onClick={() => gTag.event({ action: "after_download_click", category: "contract_page", label: "check_owner", params: { format } })}>
                            Перевірити
                        </Link>
                    }
                />
                <ActionRow
                    icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11l9-7 9 7v9H3z" /></svg>}
                    title="Тут може бути ваша реклама"
                    badge="Реклама"
                    text="Розкажіть про свій сервіс орендарям, які щойно завантажили договір."
                    action={
                        <Link href="/contacts" className={rowBtn(false)}
                              onClick={() => gTag.event({ action: "after_download_click", category: "contract_page", label: "ad_placeholder", params: { format } })}>
                            Розмістити
                        </Link>
                    }
                />
                <ActionRow
                    icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>}
                    title="Ще шукаєте квартиру?"
                    text="Бот надсилає нові оголошення в Telegram."
                    action={
                        <a href="https://t.me/FoxFlat_bot?start=website_contract" target="_blank" rel="noopener noreferrer" className={rowBtn(false)}
                           data-ga-placement="contract_after_download">
                            Запустити
                        </a>
                    }
                />
            </div>

            {!alreadyAnswered && (
                <div className="mt-5 bg-page rounded-[20px] p-4 md:p-6 flex flex-col gap-3.5" aria-live="polite">
                    {answer ? (
                        <p className="m-0 text-base md:text-[17px] font-medium">Дякуємо! Ваша відповідь допоможе нам зробити сервіс кращим.</p>
                    ) : (
                        <>
                            <p className="m-0 text-base md:text-lg font-medium">Хотіли б, щоб юрист перевірив цей договір перед підписанням?</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                <button type="button" onClick={() => answerSurvey("yes")}
                                        className="h-[52px] rounded-btn bg-ink text-white font-medium text-base hover:bg-[#33333F]">
                                    Так, за 300–500 грн
                                </button>
                                <button type="button" onClick={() => answerSurvey("no")} className={buttonClass("secondary", "md", "font-medium")}>
                                    Ні, не потрібно
                                </button>
                            </div>
                        </>
                    )}
                </div>
            )}

            <p className="m-0 mt-5 text-center text-sm text-muted">Шаблон безкоштовний і таким залишиться.</p>
        </Overlay>
    );
}

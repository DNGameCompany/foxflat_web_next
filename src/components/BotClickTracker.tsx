"use client";

import { useEffect } from "react";
import { event } from "@/lib/gtag";

const BOT_LINK = 'a[href*="t.me/foxflat_bot" i]';

/**
 * Один трекер для всіх посилань на @FoxFlat_bot (шапка, hero, міста, футер, блог, інструменти).
 * Подія: telegram_bot_click; placement = data-ga-placement посилання,
 * інакше значення ?start=… (website_header, website_kyiv тощо). Сторінку GA4 додає сам (page_location).
 * Тому на самих посиланнях onClick для кліку в бота не потрібен.
 */
export default function BotClickTracker() {
    useEffect(() => {
        const onClick = (e: MouseEvent) => {
            if (window.location.pathname.startsWith("/admin")) return;
            const link = (e.target as Element | null)?.closest?.(BOT_LINK) as HTMLAnchorElement | null;
            if (!link) return;
            let start = "";
            try {
                start = new URL(link.href).searchParams.get("start") ?? "";
            } catch {}
            const placement = link.dataset.gaPlacement || start || "unknown";
            event({ action: "telegram_bot_click", category: "bot", label: placement, params: { placement, start_param: start } });
        };
        document.addEventListener("click", onClick, { capture: true });
        return () => document.removeEventListener("click", onClick, { capture: true });
    }, []);

    return null;
}

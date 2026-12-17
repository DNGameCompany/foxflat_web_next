"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { pageView } from "@/lib/gtag";

/**
 * page_view для переходів усередині сайту: App Router не перезавантажує сторінку, тож GA4 сам їх не бачить.
 * Перший перегляд надсилає gtag('config') у layout.tsx, тут — лише наступні.
 */
export default function PageViewTracker() {
    const pathname = usePathname();
    const prev = useRef<{ pathname: string; href: string } | null>(null);

    useEffect(() => {
        const last = prev.current;
        if (last?.pathname === pathname) return;
        prev.current = { pathname, href: window.location.href };
        if (last && !pathname.startsWith("/admin")) pageView(last.href);
    }, [pathname]);

    return null;
}

export const GA_ID = "G-Q0P6Y748W1"

/** Додаткові параметри події. Щоб побачити їх у звітах GA4, параметр треба зареєструвати як спеціальний параметр (рівень «Подія»). */
export type EventParams = Record<string, string | number | undefined> & {
    // GA4 трактує ці параметри як джерело трафіку й перезаписує ними атрибуцію сесії.
    // Для «звідки клік» у межах сторінки використовуй ui_source / placement.
    source?: never
    medium?: never
    campaign?: never
}

// Перегляд сторінки після переходу без перезавантаження (див. PageViewTracker)
export const pageView = (referrer: string) => {
    if (typeof window !== "undefined" && typeof window.gtag === "function" && process.env.NODE_ENV === "production") {
        window.gtag("event", "page_view", {
            page_location: window.location.href,
            page_referrer: referrer,
            page_title: document.title,
        })
    }
}

// Відправка подій у GA4
export const event = ({
                          action,
                          category,
                          label,
                          value,
                          params,
                      }: {
    action: string
    category: string
    label: string
    value?: number
    params?: EventParams
}) => {
    if (typeof window !== "undefined" && typeof window.gtag === "function" && process.env.NODE_ENV === "production") {
        window.gtag("event", action, {
            ...params,
            event_category: category,
            event_label: label,
            value,
        })
    }
}

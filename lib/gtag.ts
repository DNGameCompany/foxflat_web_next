export const GA_ID = "G-Q0P6Y748W1"

/** Додаткові параметри події. Щоб побачити їх у звітах GA4, параметр треба зареєструвати як спеціальний параметр (рівень «Подія»). */
export type EventParams = Record<string, string | number | undefined>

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

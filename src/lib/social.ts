/** Офіційні акаунти FoxFlat: футер і sameAs у JSON-LD організації. */
export const SOCIAL_LINKS = [
    { network: "instagram", label: "Instagram", href: "https://www.instagram.com/foxflat.bot/" },
    { network: "tiktok", label: "TikTok", href: "https://www.tiktok.com/@foxflat" },
] as const;

/** sameAs для Organization: бот + соцмережі. */
export const ORGANIZATION_SAME_AS = ["https://t.me/FoxFlat_bot", ...SOCIAL_LINKS.map((s) => s.href)];

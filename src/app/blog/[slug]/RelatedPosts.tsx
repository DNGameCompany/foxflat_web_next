// app/blog/[slug]/RelatedPosts.tsx — «Читайте також» під статтею
import Link from "next/link";

const CATEGORY_LABEL = {
    tips: "Поради",
    news: "Новини",
    guide: "Гайд",
} as const;

interface RelatedPost {
    slug: string;
    title: string;
    category: keyof typeof CATEGORY_LABEL;
    created_at: string;
    read_time: number;
}

const COUNT = 3;

/** Теми за slug: статті однієї теми радять одна одну. */
const TOPICS = [
    /-(kyievi|lvovi|odesi|dnipri|kharkovi|poltavi|vinnytsi|zaporizhzhia)-/,
    /dohovir|dogovir|depozyt|vyselenni|vlasnyka|shakhraiiv|akt-/,
];

const topicOf = (slug: string) => TOPICS.findIndex((t) => t.test(slug));

/**
 * Три наступні статті тієї самої теми по колу: на кожну статтю ведуть рівно три посилання,
 * і жодна не лишається без них. Якщо в темі замало статей, коло йде через увесь блог.
 */
function pickRelated(posts: RelatedPost[], currentSlug: string): RelatedPost[] {
    const ordered = [...posts].sort(
        (a, b) => a.created_at.localeCompare(b.created_at) || a.slug.localeCompare(b.slug)
    );
    const sameTopic = ordered.filter((p) => topicOf(p.slug) === topicOf(currentSlug));
    const ring = sameTopic.length > COUNT ? sameTopic : ordered;
    const at = ring.findIndex((p) => p.slug === currentSlug);
    return [...ring.slice(at + 1), ...ring.slice(0, Math.max(at, 0))].slice(0, COUNT);
}

async function getPublishedPosts(): Promise<RelatedPost[]> {
    try {
        const res = await fetch("https://api.foxflat.com.ua/blog/posts?published=true", { next: { revalidate: 3600 } });
        if (!res.ok) return [];
        return await res.json();
    } catch {
        return [];
    }
}

export default async function RelatedPosts({ currentSlug }: { currentSlug: string }) {
    const posts = pickRelated(await getPublishedPosts(), currentSlug);
    if (posts.length === 0) return null;

    return (
        <section aria-labelledby="related-title" className="mt-12">
            <h2 id="related-title" className="m-0 mb-4 text-[22px] md:text-[26px] leading-tight font-bold">Читайте також</h2>
            <ul className="m-0 p-0 list-none grid grid-cols-1 md:grid-cols-3 gap-3">
                {posts.map((post) => (
                    <li key={post.slug}>
                        <Link
                            href={`/blog/${post.slug}`}
                            className="group h-full bg-surface border border-line rounded-2xl p-4 flex flex-col justify-between gap-2 no-underline text-ink hover:text-ink hover:border-line-strong"
                        >
                            <span className="text-base font-bold leading-snug group-hover:text-accent-text-2">{post.title}</span>
                            <span className="text-[13px] text-subtle">
                                {CATEGORY_LABEL[post.category] ?? post.category} · {post.read_time} хв
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}

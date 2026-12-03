// app/blog/[slug]/BlogSidebar.tsx
import Link from "next/link";
import type { TocItem } from "./page";

const CATEGORY_LABEL = {
    tips: "Поради",
    news: "Новини",
    guide: "Гайд",
} as const;

type Category = keyof typeof CATEGORY_LABEL;

interface SidebarPost {
    slug: string;
    title: string;
    category: Category;
    created_at: string;
    read_time: number;
    cover_image?: string;
}

async function getLatestPosts(excludeSlug: string): Promise<SidebarPost[]> {
    try {
        const res = await fetch(
            `https://api.foxflat.com.ua/blog/posts?published=true&limit=6`,
            { next: { revalidate: 300 } }
        );
        if (!res.ok) return [];
        const posts: SidebarPost[] = await res.json();
        return posts.filter((p) => p.slug !== excludeSlug).slice(0, 5);
    } catch {
        return [];
    }
}

export default async function BlogSidebar({ currentSlug, toc }: { currentSlug: string; toc: TocItem[] }) {
    const posts = await getLatestPosts(currentSlug);

    return (
        <aside className="w-full flex flex-col gap-6">
            {toc.length > 1 && (
                <nav aria-labelledby="toc-title" className="bg-surface border border-line rounded-card p-5">
                    <p id="toc-title" className="m-0 mb-2 text-[15px] font-bold">У цій статті</p>
                    <ol className="m-0 p-0 list-none flex flex-col">
                        {toc.map((t) => (
                            <li key={t.id}>
                                <a href={`#${t.id}`}
                                   className="block py-2 text-sm leading-snug text-muted no-underline hover:text-accent-text-2">
                                    {t.text}
                                </a>
                            </li>
                        ))}
                    </ol>
                </nav>
            )}

            {posts.length > 0 && (
                <div className="flex flex-col gap-2.5">
                    <p className="m-0 text-[15px] font-bold">Останні статті</p>
                    {posts.map((post) => (
                        <Link
                            key={post.slug}
                            href={`/blog/${post.slug}`}
                            className="group bg-surface border border-line rounded-2xl p-4 flex flex-col gap-1 no-underline text-ink hover:text-ink hover:border-line-strong"
                        >
                            <span className="text-[15px] font-bold leading-snug line-clamp-3 group-hover:text-accent-text-2">{post.title}</span>
                            <span className="text-[13px] text-subtle">
                                {CATEGORY_LABEL[post.category] ?? post.category} · {post.read_time} хв
                            </span>
                        </Link>
                    ))}
                </div>
            )}
        </aside>
    );
}

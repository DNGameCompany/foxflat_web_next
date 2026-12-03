import Link from "next/link";

const CATEGORY_LABEL = {
    tips:  "Поради",
    news:  "Новини",
    guide: "Гайд",
} as const;

type Category = keyof typeof CATEGORY_LABEL;

interface Post {
    slug: string;
    title: string;
    excerpt: string;
    category: Category;
    created_at: string;
    read_time: number;
    cover_image?: string;
}

// Кольори заглушок обкладинок, якщо картинки немає
const COVERS = ["#FFE3D6", "#E9E8F0", "#FFF1EA"];

export default function BlogPreviewFoxFlat({ posts }: { posts: Post[] }) {
    if (posts.length === 0) return null;

    return (
        <section className="max-w-container mx-auto px-4 md:px-6 pt-14 md:pt-[72px] flex flex-col gap-7">
            <div className="flex flex-wrap gap-3 justify-between items-end">
                <div className="flex flex-col gap-2">
                    <h2 className="m-0 text-[26px] md:text-[34px] font-bold tracking-[-0.01em] leading-tight">Статті та поради з оренди квартир в Україні</h2>
                    <p className="m-0 text-base md:text-[17px] text-muted">Поради, гайди та новини про оренду квартир в Україні</p>
                </div>
                <Link href="/blog" className="text-base font-bold text-ink hover:text-accent-text-2 underline underline-offset-2">
                    Всі статті →
                </Link>
            </div>

            <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-4">
                {posts.map((post, i) => (
                    <li key={post.slug}>
                        <Link
                            href={`/blog/${post.slug}`}
                            className="group h-full bg-surface border border-line rounded-card overflow-hidden no-underline text-ink hover:text-ink flex flex-col hover:shadow-card transition-shadow"
                        >
                            {post.cover_image ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={post.cover_image} alt={post.title} loading="lazy" className="h-[140px] w-full object-cover" />
                            ) : (
                                <div aria-hidden="true" className="h-[140px]" style={{ background: COVERS[i % COVERS.length] }} />
                            )}
                            <div className="p-5 flex flex-col gap-2">
                                <span className="text-[13px] text-subtle">
                                    <span className="font-medium text-accent-text">{CATEGORY_LABEL[post.category] ?? "Стаття"}</span> · {post.read_time} хв
                                </span>
                                <h3 className="m-0 text-lg font-bold leading-[1.4] group-hover:text-accent-text">{post.title}</h3>
                                <p className="m-0 text-[15px] leading-[1.55] text-muted line-clamp-3">{post.excerpt}</p>
                            </div>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}

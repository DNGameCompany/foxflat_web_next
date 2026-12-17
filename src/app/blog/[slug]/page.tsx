// app/blog/[slug]/page.tsx — SSR
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import BlogPost from "./BlogPost.client";
import BlogSidebar from "./BlogSidebar";
import RelatedPosts from "./RelatedPosts";
import HeaderFoxFlat from "@/src/components/HeaderFoxFlat";
import FooterFoxFlat from "@/src/components/FooterFoxFlat";

export const revalidate = 3600;

export type TocItem = { id: string; text: string };

/** Додає id до <h2> у HTML статті й збирає з них зміст («У цій статті»). */
function withHeadingIds(content: string): { html: string; toc: TocItem[] } {
    const toc: TocItem[] = [];
    const html = content.replace(/<h2(\s[^>]*)?>([\s\S]*?)<\/h2>/gi, (_m, attrs = "", inner: string) => {
        const existing = /\sid=["']([^"']+)["']/i.exec(attrs)?.[1];
        const id = existing ?? `section-${toc.length + 1}`;
        const text = inner.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").trim();
        if (text) toc.push({ id, text });
        return existing ? `<h2${attrs}>${inner}</h2>` : `<h2${attrs} id="${id}">${inner}</h2>`;
    });
    return { html, toc };
}

export interface PostFull {
    slug: string;
    title: string;
    excerpt: string;
    content: string;
    category: "tips" | "news" | "guide";
    created_at: string;
    updated_at?: string;
    read_time: number;
    cover_image?: string;
}

async function getPost(slug: string): Promise<PostFull | null> {
    try {
        const res = await fetch(
            `https://api.foxflat.com.ua/blog/posts/${slug}`,
            { next: { revalidate: 3600 } }
        );
        if (!res.ok) return null;
        return res.json();
    } catch {
        return null;
    }
}

export async function generateMetadata(
    { params }: { params: Promise<{ slug: string }> }
): Promise<Metadata> {
    const { slug } = await params;
    const post = await getPost(slug);
    if (!post) return {};
    return {
        title: `${post.title} — FoxFlat Blog`,
        description: post.excerpt,
        alternates: { canonical: `https://foxflat.com.ua/blog/${post.slug}` },
        robots: { index: true, follow: true },
        openGraph: {
            title: post.title,
            description: post.excerpt,
            url: `https://foxflat.com.ua/blog/${post.slug}`,
            siteName: 'FoxFlat',
            locale: 'uk_UA',
            type: 'article',
            ...(post.cover_image ? { images: [{ url: post.cover_image, width: 1200, height: 630 }] } : {}),
        },
    };
}

export default async function BlogPostPage(
    { params }: { params: Promise<{ slug: string }> }
) {
    const { slug } = await params;
    const post = await getPost(slug);
    if (!post) notFound();

    const postUrl = `https://foxflat.com.ua/blog/${post.slug}`;

    // шлях Головна → Блог → Стаття; FAQPage не додаємо, доки у статтях немає справжнього блоку FAQ
    const breadcrumbSchema = {
        '@type': 'BreadcrumbList',
        '@id': `${postUrl}#breadcrumb`,
        itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Головна', item: 'https://foxflat.com.ua/' },
            { '@type': 'ListItem', position: 2, name: 'Блог', item: 'https://foxflat.com.ua/blog' },
            { '@type': 'ListItem', position: 3, name: post.title, item: postUrl },
        ],
    };

    const articleSchema = {
        '@type': 'Article',
        '@id': `${postUrl}#article`,
        headline: post.title,
        description: post.excerpt,
        datePublished: post.created_at,
        dateModified: post.updated_at ?? post.created_at,
        author: { '@type': 'Organization', name: 'FoxFlat', url: 'https://foxflat.com.ua' },
        publisher: {
            '@type': 'Organization',
            name: 'FoxFlat',
            url: 'https://foxflat.com.ua',
            logo: { '@type': 'ImageObject', url: 'https://foxflat.com.ua/images/logo.png', width: 544, height: 459 },
        },
        mainEntityOfPage: { '@type': 'WebPage', '@id': postUrl, breadcrumb: { '@id': `${postUrl}#breadcrumb` } },
        ...(post.cover_image ? { image: post.cover_image } : {}),
    };

    // "<" екрануємо: заголовок і опис приходять з API і не мають закривати <script>
    const jsonLd = JSON.stringify({ '@context': 'https://schema.org', '@graph': [breadcrumbSchema, articleSchema] }).replace(/</g, '\\u003c');

    const { html, toc } = withHeadingIds(post.content);

    return (
        <div className="min-h-screen w-full flex flex-col bg-page-mobile md:bg-page text-ink">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: jsonLd }}
            />
            <HeaderFoxFlat />
            <main className="relative w-full text-ink">
                <div className="max-w-container mx-auto px-4 md:px-6 pt-4 md:pt-7 pb-14 md:pb-[72px]">
                    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,760px)_300px] lg:justify-between lg:items-start">
                        <div className="min-w-0">
                            <BlogPost post={post} html={html} toc={toc} />
                            <RelatedPosts currentSlug={slug} />
                        </div>
                        <div className="hidden lg:block sticky top-24">
                            <BlogSidebar currentSlug={slug} toc={toc} />
                        </div>
                    </div>
                </div>
            </main>
            <FooterFoxFlat />
        </div>
    );
}
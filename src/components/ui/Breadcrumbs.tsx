import Link from 'next/link';

export type Crumb = { name: string; href?: string };

/**
 * Видимі хлібні крихти. Назви мають збігатися з BreadcrumbList у JSON-LD сторінки.
 * Останній пункт — поточна сторінка, без посилання.
 */
export default function Breadcrumbs({ items, className = '' }: { items: Crumb[]; className?: string }) {
    return (
        <nav aria-label="Ви тут" className={`text-sm text-subtle ${className}`}>
            <ol className="flex flex-wrap items-center gap-x-1.5">
                {items.map((c, i) => {
                    const last = i === items.length - 1;
                    return (
                        <li key={c.name} className="flex items-center gap-x-1.5">
                            {c.href && !last ? (
                                <Link href={c.href} className="text-muted hover:text-accent-text-2 underline underline-offset-2">{c.name}</Link>
                            ) : (
                                <span aria-current={last ? 'page' : undefined}>{c.name}</span>
                            )}
                            {!last && <span aria-hidden="true">›</span>}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}

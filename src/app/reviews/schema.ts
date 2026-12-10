import { Review } from './page';

export function generateReviewsSchema(reviews: Review[]) {
    const avgRating =
        reviews.length > 0
            ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
            : '5.0';

    return {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: 'FoxFlat Telegram Bot',
        description:
            'Telegram-бот FoxFlat для моніторингу нових оголошень про оренду квартир.',
        brand: 'FoxFlat',
        ...(reviews.length > 0 ? {
            aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: avgRating,
                reviewCount: reviews.length,
                bestRating: '5',
                worstRating: '1',
            },
        } : {}),
        review: reviews.map((r) => ({
            '@type': 'Review',
            author: r.name,
            reviewBody: r.text,
            reviewRating: {
                '@type': 'Rating',
                ratingValue: r.rating,
                bestRating: '5',
                worstRating: '1',
            },
            datePublished: r.date ?? undefined,
        })),
    };
}

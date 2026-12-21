/** @type {import('next-sitemap').IConfig} */
module.exports = {
    siteUrl: 'https://foxflat.com.ua',
    generateRobotsTxt: true,
    generateIndexSitemap: false,
    sitemapSize: 1000,
    changefreq: 'weekly',
    priority: 0.8,
    // Час білду — не дата зміни сторінки: Google перестає довіряти lastmod, якщо він міняється з кожним деплоєм.
    // Тому lastmod лише там, де відома справжня дата (статті з API); статичні сторінки й міста — без нього.
    autoLastmod: false,

    additionalPaths: async () => {
        const cities = [
            'kyiv', 'lviv', 'odesa', 'kharkiv', 'dnipro', 'zaporizhzhia',
            'vinnytsia', 'mykolaiv', 'chernihiv', 'poltava', 'cherkasy',
            'sumy', 'zhytomyr', 'rivne', 'lutsk', 'ternopil', 'khmelnytskyi',
            'kropyvnytskyi', 'uzhhorod', 'ivano-frankivsk', 'chernivtsi', 'kherson',
        ].map((slug) => ({
            loc: `/misto/${slug}`,
            changefreq: 'monthly',
            priority: 0.7,
        }));

        // Блог — тягнемо опубліковані пости з API
        let blogPaths = [];
        try {
            const res = await fetch(
                'https://api.foxflat.com.ua/blog/posts?published=true&limit=100'
            );
            const posts = await res.json();
            blogPaths = posts.map((post) => ({
                loc: `/blog/${post.slug}`,
                changefreq: 'monthly',
                priority: 0.6,
                lastmod: post.updated_at || post.created_at,
            }));
        } catch (e) {
            console.warn('[sitemap] Не вдалось завантажити блог-пости:', e.message);
        }

        // /blog змінюється, коли змінюється якась стаття
        const blogLastmod = blogPaths.map((p) => p.lastmod).filter(Boolean).sort().pop();

        return [
            // Блог індексна сторінка
            {
                loc: '/blog',
                changefreq: 'weekly',
                priority: 0.8,
                ...(blogLastmod && { lastmod: blogLastmod }),
            },
            ...cities,
            ...blogPaths,
        ];
    },

    exclude: [
        '/admin',
        '/admin/*',
        '/legal/*',
        '/order-confirmation',
    ],

    robotsTxtOptions: {
        policies: [
            {
                userAgent: '*',
                allow: ['/', '/reviews', '/misto/*', '/contacts', '/blog', '/blog/*'],
                disallow: [
                    '/admin/',
                    '/admin/*',
                    '/legal/',
                    '/legal/*',
                    '/order-confirmation',
                    // файл договору віддається лише зі сторінки (без referer — 403), Google там робити нічого;
                    // увесь /api/ не закриваємо: запити можуть бути потрібні для рендеру сторінок
                    '/api/download-contract',
                ],
            },
        ],
        host: 'https://foxflat.com.ua',
    },
};
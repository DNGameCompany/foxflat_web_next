// app/contacts/page.tsx

import ClientContacts from './ClientContacts';
import FooterFoxFlat from '@/src/components/FooterFoxFlat';

interface PageData {
    title: string;
    description: string;
    telegramLink: string;
}

export const metadata = {
    title: 'Контакти FoxFlat — Telegram, підтримка',
    description:
        'Зв’яжіться з командою FoxFlat через Telegram. Ми допоможемо з орендою квартир, відповіддю на запитання чи співпрацею.',
    keywords: ['foxflat', 'контакти', 'telegram', 'оренда квартир', 'зв’язатися', 'підтримка'],
    robots: {
        index: true,
        follow: true,
    },
    openGraph: {
        title: 'Контакти FoxFlat — Telegram, підтримка',
        description:
            'Напишіть нам у Telegram. Підтримка FoxFlat завжди на зв’язку.',
        url: 'https://foxflat.com.ua/contacts',
        siteName: 'FoxFlat',
        images: [
            {
                url: '/og-image.png', // Додай цю картинку у public/
                width: 1200,
                height: 630,
                alt: 'Контакти FoxFlat',
            },
        ],
        locale: 'uk_UA',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Контакти FoxFlat',
        description: 'Зв’яжіться з нами через Telegram.',
        images: ['/og-image.png'],
    },
    alternates: {
        canonical: 'https://foxflat.com.ua/contacts',
    },
};

export default async function ContactsPage() {
    const pageData: PageData = {
        title: 'Контакти FoxFlat',
        description:
            'Зв’яжіться з нашою командою для підтримки, запитів чи співпраці через Telegram.',
        telegramLink: 'https://t.me/FoxFlatSupport',
    };

    return (
        <div className="min-h-screen w-full flex flex-col bg-page-mobile md:bg-page text-ink">
            <ClientContacts pageData={pageData} />
            <FooterFoxFlat />
        </div>
    );
}

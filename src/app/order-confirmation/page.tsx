import ClientThankYou from './ClientThankYou';
import FooterFoxFlat from '@/src/components/FooterFoxFlat';

export const metadata = {
    title: 'Дякуємо за оплату!',
    description: 'Ваш платіж успішно оброблено. Доступ до функцій FoxFlat буде активовано автоматично.',
    keywords: 'foxflat, оплата, telegram, оренда квартир',
    icons: {
        icon: '/favicon.ico',
    },
};

interface PageData {
    title: string;
    description: string;
    telegramLink: string;
    imageSrc: string;
    imageAlt: string;
}

export default function ThankYouPage() {
    const pageData: PageData = {
        title: 'Дякуємо за оплату!',
        description: 'Ваш платіж успішно оброблено. Доступ до функцій FoxFlat буде активовано автоматично.',
        telegramLink: 'https://t.me/FoxFlat_bot',
        imageSrc: '/images/foxflat-logo.png',
        imageAlt: 'Логотип FoxFlat',
    };

    return (
        <div className="min-h-screen w-full flex flex-col bg-page-mobile md:bg-page text-ink">
            <ClientThankYou pageData={pageData} />
            <FooterFoxFlat />
        </div>
    );
}

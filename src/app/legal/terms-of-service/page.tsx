import ClientPublicOffer from './ClientPublicOffer';
import FooterFoxFlat from '@/src/components/FooterFoxFlat';

export const metadata = {
    title: 'Договір публічної оферти',
    description: 'Договір публічної оферти для використання Telegram-бота FoxFlat, який визначає умови надання інформаційних послуг.',
    keywords: 'foxflat, договір оферти, telegram-бот, оренда квартир',
    icons: {
        icon: '/favicon.ico',
    },
};

interface PageData {
    title: string;
    description: string;
    lastUpdated: string;
    supportTelegram: string;
    offerUrl: string;
    botUrl: string;
    aupUrl: string;
    privacyPolicyUrl: string;
    executorDetails: {
        name: string;
        rnokpp: string;
        bankAccount: string;
    };
}

export default async function TermsOfServicePage() {
    const pageData: PageData = {
        title: 'Договір публічної оферти',
        description:
            'Договір публічної оферти для використання Telegram-бота FoxFlat, який визначає умови надання інформаційних послуг.',
        lastUpdated: '7 жовтня 2026 року', // постав реальну дату публікації
        supportTelegram: 'https://t.me/FoxFlatSupport',
        offerUrl: 'https://foxflat.com.ua/legal/terms-of-service',
        botUrl: 'https://t.me/FoxFlat_bot',
        aupUrl: 'https://foxflat.com.ua/legal/acceptable-use-policy',
        privacyPolicyUrl: 'https://foxflat.com.ua/legal/privacy-policy',
        executorDetails: {
            name: 'ФОП Айдогдиєв Дмитро Романович',
            rnokpp: '3646203653',
            bankAccount: 'UA643220010000026007320089293',
        },
    };

    return (
        <div className="min-h-screen w-full flex flex-col bg-page-mobile md:bg-page text-ink">
            <ClientPublicOffer pageData={pageData} />
            <FooterFoxFlat />
        </div>
    );
}
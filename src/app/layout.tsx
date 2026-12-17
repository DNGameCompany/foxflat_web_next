import './globals.css'
import type { Metadata } from 'next'
import Script from "next/script";
import { Roboto } from 'next/font/google';
import MobileTabBar from '@/src/components/MobileTabBar';
import BotClickTracker from '@/src/components/BotClickTracker';
import PageViewTracker from '@/src/components/PageViewTracker';

const roboto = Roboto({
    weight: ['400', '500', '700'],
    subsets: ['latin', 'cyrillic'],
    display: 'swap',
    variable: '--font-roboto',
});

export const metadata: Metadata = {
    metadataBase: new URL('https://foxflat.com.ua'),
    title: 'FoxFlat — Telegram-бот, який сповіщає про нові оголошення оренди квартир',
    description: 'FoxFlat — Telegram-бот, який надсилає нові оголошення про оренду квартир за твоїми фільтрами у 22 містах України. Моніторинг платформ — кожні 15 хвилин.',
}

export default function RootLayout({
                                       children,
                                   }: {
    children: React.ReactNode
}) {
    return (
        <html lang="uk" className={roboto.variable}>
        <body>
            {process.env.NODE_ENV === "production" && (
                <>
                    <Script
                        src="https://www.googletagmanager.com/gtag/js?id=G-Q0P6Y748W1"
                        strategy="afterInteractive"
                    />
                    <Script id="ga-script" strategy="afterInteractive">
                        {`
                        window.dataLayer = window.dataLayer || [];
                        function gtag(){dataLayer.push(arguments);}
                        gtag('js', new Date());
                        gtag('config', 'G-Q0P6Y748W1');
                    `}
                    </Script>
                </>
            )}
            {children}
            <MobileTabBar />
            <BotClickTracker />
            <PageViewTracker />
        </body>
        </html>
    )
}

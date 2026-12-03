'use client';

import HeaderFoxFlat from '@/src/components/HeaderFoxFlat';
import Breadcrumbs from '@/src/components/ui/Breadcrumbs';
import { buttonClass } from '@/src/components/ui/Button';
import * as gTag from '@/lib/gtag';

interface PageData {
    title: string;
    description: string;
    telegramLink: string;
}

interface ClientContactsProps {
    pageData: PageData;
}

const contacts = [
    {
        key: 'support',
        icon: (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
        ),
        label: 'Telegram підтримка',
        value: '@foxflat_support',
        href: 'https://t.me/FoxFlatSupport',
        desc: 'Відповідаємо протягом кількох годин',
        action: 'Написати',
        primary: true,
    },
    {
        key: 'bot',
        icon: (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
        ),
        label: 'Telegram бот',
        value: '@FoxFlat_bot',
        href: 'https://t.me/FoxFlat_bot?start=website',
        desc: 'Запусти бота і знаходь квартири',
        action: 'Запустити бота',
        primary: false,
    },
];

export default function ClientContacts({ pageData }: ClientContactsProps) {
    return (
        <main className="relative w-full text-ink">
            <HeaderFoxFlat />

            <div className="max-w-container mx-auto px-4 md:px-6 pt-4 md:pt-7 pb-14 md:pb-[72px] flex flex-col gap-6 md:gap-9">
                <div className="flex flex-col gap-5">
                    <Breadcrumbs items={[{ name: 'Головна', href: '/' }, { name: 'Контакти' }]} />
                    <div className="flex flex-col gap-3 max-w-[760px]">
                        <h1 className="m-0 text-[32px] md:text-[48px] leading-[1.1] font-bold tracking-[-0.02em]">{pageData.title}</h1>
                        <p className="m-0 text-base md:text-[19px] leading-[1.6] text-muted">{pageData.description}</p>
                    </div>
                </div>

                <div className="grid gap-3 md:gap-5 md:grid-cols-2 max-w-[1080px]">
                    {contacts.map((c) => (
                        <div key={c.key}
                             className={`bg-surface border border-line rounded-block p-5 md:p-7 flex flex-col gap-2 ${c.primary ? 'shadow-card' : ''}`}>
                            <span aria-hidden="true"
                                  className={`w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center mb-2 ${c.primary ? 'bg-peach-tint text-accent-text-2' : 'bg-page text-ink'}`}>
                                {c.icon}
                            </span>
                            <span className="text-[15px] font-medium text-muted">{c.label}</span>
                            <span className="text-2xl md:text-[28px] font-bold leading-tight break-words">{c.value}</span>
                            {c.primary ? (
                                <span className="self-start text-[15px] font-medium text-[#1F7A4A] bg-[#E6F4EC] rounded-full px-3 py-1">{c.desc}</span>
                            ) : (
                                <span className="text-base text-muted">{c.desc}</span>
                            )}
                            <a href={c.href} target="_blank" rel="noopener noreferrer"
                               onClick={() => gTag.event({ action: 'contact_click', category: 'contacts_page', label: c.key })}
                               aria-label={`${c.action}: ${c.label} ${c.value}`}
                               className={buttonClass(c.primary ? 'primary' : 'secondary', 'lg', 'w-full mt-4')}>
                                {c.action}
                            </a>
                        </div>
                    ))}

                    <div className="md:col-span-2 bg-peach-tint rounded-block px-5 md:px-8 py-5 md:py-7 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-col gap-1">
                            <h2 className="m-0 text-xl md:text-2xl font-bold">Готовий спробувати FoxFlat?</h2>
                            <p className="m-0 text-base text-muted">Запусти бота і отримуй нові квартири першим</p>
                        </div>
                        <a href="https://t.me/FoxFlat_bot?start=website_contacts" target="_blank" rel="noopener noreferrer"
                           onClick={() => gTag.event({ action: 'click_telegram_bot', category: 'contacts_page', label: 'cta' })}
                           className={buttonClass('primary', 'lg', 'w-full sm:w-auto px-7')}>
                            Запустити бота
                        </a>
                    </div>
                </div>
            </div>
        </main>
    );
}

'use client';

import Image from 'next/image';
import HeaderFoxFlat from '@/src/components/HeaderFoxFlat';
import { buttonClass } from '@/src/components/ui/Button';

interface PageData {
    title: string;
    description: string;
    telegramLink: string;
    imageSrc: string;
    imageAlt: string;
}

interface ClientThankYouProps {
    pageData: PageData;
}

export default function ClientThankYou({ pageData }: ClientThankYouProps) {
    return (
        <main className="relative w-full flex-1 flex flex-col text-ink">
            <HeaderFoxFlat />
            <div className="flex-1 flex items-center justify-center px-4 md:px-6 py-12 md:py-20">
                <div className="bg-surface border border-line rounded-block shadow-card p-7 md:p-10 max-w-md w-full text-center flex flex-col items-center gap-4">
                    <span className="relative w-20 h-20 rounded-full bg-peach-tint flex items-center justify-center">
                        <Image src={pageData.imageSrc} alt={pageData.imageAlt} width={52} height={62} className="object-contain" />
                        <span aria-hidden="true" className="absolute -right-1 -bottom-1 w-8 h-8 rounded-full bg-[#1F7A4A] border-[3px] border-white flex items-center justify-center">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                                <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </span>
                    </span>
                    <h1 className="m-0 text-[26px] md:text-[30px] font-bold leading-tight">{pageData.title}</h1>
                    <p className="m-0 text-base md:text-lg leading-[1.6] text-muted">{pageData.description}</p>
                    <a href={pageData.telegramLink} className={buttonClass('primary', 'lg', 'w-full mt-2')}>
                        Повернутись до бота
                    </a>
                </div>
            </div>
        </main>
    );
}

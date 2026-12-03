'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { faqs } from './faqData';

export default function FaqFoxFlat() {
    const [open, setOpen] = useState(0);
    const uid = useId();

    return (
        <section className="max-w-container mx-auto px-4 md:px-6 pt-14 md:pt-[72px] flex flex-wrap gap-6 md:gap-10">
            <div className="flex-[1_1_280px] flex flex-col gap-3">
                <h2 className="m-0 text-[26px] md:text-[34px] font-bold tracking-[-0.01em] leading-tight">Часті запитання про FoxFlat</h2>
                <p className="m-0 text-base leading-[1.55] text-muted">
                    Не знайшов відповідь?{' '}
                    <a href="https://t.me/FoxFlatSupport" target="_blank" rel="noopener noreferrer" className="font-bold text-ink hover:text-accent-text-2 underline underline-offset-2">
                        Напиши в підтримку
                    </a>
                </p>
            </div>

            <div className="flex-[999_1_560px] min-w-0 flex flex-col gap-2.5">
                {faqs.map((item, i) => {
                    const isOpen = open === i;
                    const btnId = `${uid}-q-${i}`;
                    const panelId = `${uid}-a-${i}`;
                    return (
                        <div key={item.q} className="bg-surface border border-line rounded-2xl">
                            <h3 className="m-0">
                                <button
                                    id={btnId}
                                    type="button"
                                    aria-expanded={isOpen}
                                    aria-controls={panelId}
                                    onClick={() => setOpen(isOpen ? -1 : i)}
                                    className="w-full min-h-[60px] px-5 py-4 flex justify-between items-center gap-4 text-left text-base md:text-[17px] font-bold text-ink rounded-2xl"
                                >
                                    <span>{item.q}</span>
                                    <span aria-hidden="true" className="text-[22px] font-medium text-subtle shrink-0">{isOpen ? '−' : '+'}</span>
                                </button>
                            </h3>
                            {/* Відповідь завжди в DOM (hidden): текст FAQPage з JSON-LD має бути на сторінці */}
                            <div id={panelId} role="region" aria-labelledby={btnId} hidden={!isOpen} className="px-5 pb-[18px] text-base leading-[1.6] text-muted">
                                <p className="m-0">{item.a}</p>
                                {item.type === 'calculator' && item.href && item.linkText && (
                                    <Link href={item.href} className="inline-block mt-3 font-medium text-accent-text-2 hover:text-accent-text underline underline-offset-4">
                                        {item.linkText}
                                    </Link>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}

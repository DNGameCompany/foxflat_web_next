import Link from 'next/link';
import type { ReactNode } from 'react';
import ContractBuilderLink, { BUILDER_PATH } from '@/src/components/ContractBuilderLink';

interface ResourceItem {
    title: string;
    description: string;
    href: string;
    cta: string;
    icon: string;      // path для десктопної іконки
    mobileIcon: ReactNode;
}

const resources: ResourceItem[] = [
    {
        title: 'Калькулятор реальної вартості',
        description: 'Порахуй повну вартість оренди з урахуванням комісій і депозиту',
        href: '/tools/calculator',
        cta: 'Порахувати',
        icon: 'M6 3h12v18H6zM9 7h6M9 12h1M14 12h1M9 16h1M14 16h1',
        mobileIcon: (
            <span className="w-[34px] h-[34px] rounded-[9px] bg-accent flex items-end justify-center gap-[3px] pb-[7px]">
                <span className="w-[5px] h-[9px] bg-ink" /><span className="w-[5px] h-4 bg-ink" /><span className="w-[5px] h-3 bg-ink" />
            </span>
        ),
    },
    {
        title: 'Чек-лист огляду квартири',
        description: 'На що звернути увагу перед підписанням договору',
        href: '/tools/checklist',
        cta: 'Відкрити чек-лист',
        icon: 'M4 6l2 2 3-3M4 13l2 2 3-3M12 7h8M12 14h8M12 20h8',
        mobileIcon: (
            <span className="w-[34px] h-[34px] rounded-[9px] bg-ink flex items-center justify-center">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FF6833" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            </span>
        ),
    },
    {
        title: 'Договір оренди — шаблон',
        description: 'Безкоштовний шаблон договору оренди квартири за ЦКУ',
        href: '/docs/dogovir-orendy',
        cta: 'Завантажити PDF',
        icon: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',
        mobileIcon: (
            <span className="w-[34px] h-[34px] rounded-[9px] bg-peach flex items-center justify-center">
                <span className="w-3.5 h-[18px] bg-white border-2 border-ink" />
            </span>
        ),
    },
    {
        title: 'Конструктор договору',
        description: 'Заповніть договір оренди онлайн і завантажте готовий PDF або Word',
        href: BUILDER_PATH,
        cta: 'Заповнити онлайн',
        icon: 'M6 3h9l4 4v14H6zM14 3v5h5M9 17l1-3 5-5 2 2-5 5z',
        mobileIcon: (
            <span className="w-[34px] h-[34px] rounded-[9px] bg-peach-tint flex items-center justify-center">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B8461C" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20l1.5-4.5L16 5l3 3L8.5 18.5z" /></svg>
            </span>
        ),
    },
];

const itemClass = `group flex gap-3 items-center px-3.5 py-3 min-h-14 no-underline text-ink hover:text-ink
                   md:h-full md:flex-col md:items-start md:gap-2.5 md:p-6 md:bg-surface md:border md:border-line md:rounded-card md:hover:shadow-card md:transition-shadow`;

function ItemBody({ item }: { item: ResourceItem }) {
    return (
        <>
            <span aria-hidden="true" className="shrink-0 md:hidden">{item.mobileIcon}</span>
            <span aria-hidden="true" className="hidden md:flex w-12 h-12 rounded-btn-lg bg-peach-tint items-center justify-center">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#B8461C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={item.icon} /></svg>
            </span>
            <span className="flex-1 flex flex-col md:gap-2.5">
                <h3 className="m-0 text-base md:text-[19px] font-bold">{item.title}</h3>
                <span className="text-[13px] text-subtle md:text-base md:leading-[1.55] md:text-muted">{item.description}</span>
            </span>
            <span className="hidden md:block mt-1 text-base font-bold text-accent-text-2 group-hover:underline">{item.cta} →</span>
            <span aria-hidden="true" className="md:hidden text-subtle text-xl">›</span>
        </>
    );
}

export default function ResourcesStripFoxFlat() {
    return (
        <section id="tools" className="max-w-container mx-auto px-4 md:px-6 pt-14 md:pt-[72px] flex flex-col gap-4 md:gap-7">
            <div className="flex flex-col gap-2">
                <h2 className="m-0 text-[26px] md:text-[34px] font-bold tracking-[-0.01em]">Корисно при оренді</h2>
                <p className="m-0 text-base md:text-[17px] text-muted">Безкоштовні інструменти та документи для орендарів</p>
            </div>

            {/* Один список: на мобільній — рядки як у застосунку, з md — картки */}
            <ul className="bg-surface rounded-2xl overflow-hidden md:bg-transparent md:rounded-none md:overflow-visible md:grid md:grid-cols-[repeat(auto-fit,minmax(280px,1fr))] md:gap-4">
                {resources.map((item) => (
                    <li key={item.href} className="border-t border-[#EEEEF2] first:border-t-0 md:border-0">
                        {item.href === BUILDER_PATH ? (
                            <ContractBuilderLink placement="home_tools" className={itemClass}>
                                <ItemBody item={item} />
                            </ContractBuilderLink>
                        ) : (
                            <Link href={item.href} className={itemClass}>
                                <ItemBody item={item} />
                            </Link>
                        )}
                    </li>
                ))}
            </ul>
        </section>
    );
}

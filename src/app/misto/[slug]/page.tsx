// app/misto/[slug]/page.tsx

import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import HeaderFoxFlat from '@/src/components/HeaderFoxFlat';
import FooterFoxFlat from '@/src/components/FooterFoxFlat';
import Link from 'next/link';
import CityMap from './CityMap';
import Breadcrumbs from '@/src/components/ui/Breadcrumbs';
import { buttonClass } from '@/src/components/ui/Button';

export const revalidate = 86400; // ISR — раз на добу

const cities: Record<string, { name: string; nameGen: string; region: string }> = {
    kyiv:             { name: 'Київ',            nameGen: 'Києві',           region: 'Київська область' },
    lviv:             { name: 'Львів',           nameGen: 'Львові',          region: 'Львівська область' },
    odesa:            { name: 'Одеса',           nameGen: 'Одесі',           region: 'Одеська область' },
    kharkiv:          { name: 'Харків',          nameGen: 'Харкові',         region: 'Харківська область' },
    dnipro:           { name: 'Дніпро',          nameGen: 'Дніпрі',          region: 'Дніпропетровська область' },
    zaporizhzhia:     { name: 'Запоріжжя',       nameGen: 'Запоріжжі',       region: 'Запорізька область' },
    vinnytsia:        { name: 'Вінниця',         nameGen: 'Вінниці',         region: 'Вінницька область' },
    mykolaiv:         { name: 'Миколаїв',        nameGen: 'Миколаєві',       region: 'Миколаївська область' },
    chernihiv:        { name: 'Чернігів',        nameGen: 'Чернігові',       region: 'Чернігівська область' },
    poltava:          { name: 'Полтава',         nameGen: 'Полтаві',         region: 'Полтавська область' },
    cherkasy:         { name: 'Черкаси',         nameGen: 'Черкасах',        region: 'Черкаська область' },
    sumy:             { name: 'Суми',            nameGen: 'Сумах',           region: 'Сумська область' },
    zhytomyr:         { name: 'Житомир',         nameGen: 'Житомирі',        region: 'Житомирська область' },
    rivne:            { name: 'Рівне',           nameGen: 'Рівному',         region: 'Рівненська область' },
    lutsk:            { name: 'Луцьк',           nameGen: 'Луцьку',          region: 'Волинська область' },
    ternopil:         { name: 'Тернопіль',       nameGen: 'Тернополі',       region: 'Тернопільська область' },
    khmelnytskyi:     { name: 'Хмельницький',    nameGen: 'Хмельницькому',   region: 'Хмельницька область' },
    kropyvnytskyi:    { name: 'Кропивницький',   nameGen: 'Кропивницькому',  region: 'Кіровоградська область' },
    uzhhorod:         { name: 'Ужгород',         nameGen: 'Ужгороді',        region: 'Закарпатська область' },
    'ivano-frankivsk':{ name: 'Івано-Франківськ',nameGen: 'Івано-Франківську',region: 'Івано-Франківська область' },
    chernivtsi:       { name: 'Чернівці',        nameGen: 'Чернівцях',       region: 'Чернівецька область' },
    kherson:          { name: 'Херсон',          nameGen: 'Херсоні',         region: 'Херсонська область' },
};

/** Дата, на яку взято медіани з lun.ua/stat/rent/<місто>. */
const LUN_DATE = '28.12.2026';

/** Ціна: діапазон "8 000–31 800 грн/міс" або одна медіана ЛУН "18 100 грн/міс". */
type CityContent = {
    price1br: string;
    price2br: string;
    districts: string[];
    tip: string;
};

const cityContent: Record<string, CityContent> = {
    kyiv: {
        price1br: '8 000–31 800 грн/міс',
        price2br: '18 000–35 000 грн/міс',
        districts: ['Шевченківський', 'Печерський', 'Подільський', 'Голосіївський', 'Дарницький', 'Деснянський', 'Оболонський', 'Солом\'янський'],
        tip: 'Центральні райони (Печерськ, Шевченківський) — найдорожчі. Лівий берег (Дарниця, Деснянський) пропонує значно доступніші варіанти при гарній транспортній доступності. Попит на оренду в Києві стабільно високий, тому нові оголошення розлітаються за години.',
    },
    lviv: {
        price1br: '22 800–27 400 грн/міс',
        price2br: '27 000–34 200 грн/міс',
        districts: ['Шевченківський', 'Личаківський', 'Залізничний', 'Сихівський', 'Франківський', 'Галицький'],
        tip: 'Львів — одне з найдорожчих міст України для оренди. Центр та Личаківський район ціняться за атмосферу, Сихів — популярний серед сімей завдяки розвиненій інфраструктурі. Попит перевищує пропозицію, особливо у 1-кімнатних квартирах.',
    },
    odesa: {
        price1br: '7 000–15 000 грн/міс',
        price2br: '12 000–24 000 грн/міс',
        districts: ['Приморський', 'Київський', 'Хаджибейський', 'Пересипський'],
        tip: 'В Одесі ціни суттєво варіюються залежно від близькості до моря та центру. Приморський район — найдорожчий. Хаджибейський (колишній Малиновський) та Пересипський (колишній Суворовський) пропонують доступніші варіанти для тривалої оренди.',
    },
    kharkiv: {
        price1br: '6 000–12 000 грн/міс',
        price2br: '10 000–18 000 грн/міс',
        districts: ['Шевченківський', 'Київський', 'Немишлянський', 'Новобаварський', 'Холодногірський', 'Слобідський'],
        tip: 'Харків має широкий вибір квартир у різних цінових категоріях. Шевченківський район — найпопулярніший серед студентів та молоді. Новобаварський та Немишлянський — добрий вибір для сімей.',
    },
    dnipro: {
        price1br: '7 000–14 000 грн/міс',
        price2br: '12 000–22 000 грн/міс',
        districts: ['Центральний', 'Амур-Нижньодніпровський', 'Індустріальний', 'Лівобережний', 'Новокодацький', 'Соборний'],
        tip: 'Центральний район Дніпра — найбільш затребуваний, Соборний і Лівобережний пропонують компромісний варіант. Ринок оренди активний — нові якісні пропозиції з\'являються щодня.',
    },
    zaporizhzhia: {
        price1br: '5 000–10 000 грн/міс',
        price2br: '8 000–15 000 грн/міс',
        districts: ['Олександрівський', 'Заводський', 'Комунарський', 'Хортицький', 'Шевченківський'],
        tip: 'Запоріжжя пропонує одні з найдоступніших цін серед великих міст України. Олександрівський та Хортицький райони — найбільш популярні для оренди серед переселенців та місцевих мешканців.',
    },
    vinnytsia: {
        price1br: '16 000 грн/міс',
        price2br: '18 000 грн/міс',
        districts: ['Замостянський', 'Ленінський', 'Старомістський', 'Тяжилівка'],
        tip: 'Вінниця — комфортне місто з розвиненою інфраструктурою. Центральні мікрорайони цінуються за близькість до ділового центру, нові мікрорайони — за сучасне планування та парковки.',
    },
    mykolaiv: {
        price1br: '5 000–9 000 грн/міс',
        price2br: '8 000–14 000 грн/міс',
        districts: ['Центральний', 'Заводський', 'Корабельний', 'Інгульський'],
        tip: 'Миколаїв пропонує доступне житло з достатньо розвиненою інфраструктурою. Центральний та Інгульський райони — найбільш зручні для проживання та пересування містом.',
    },
    chernihiv: {
        price1br: '4 500–8 500 грн/міс',
        price2br: '7 000–13 000 грн/міс',
        districts: ['Деснянський', 'Новозаводський', 'Центр'],
        tip: 'Чернігів — затишне місто з невисокими цінами на оренду. Центральна частина та Деснянський район найбільш популярні. Попит активізувався через приплив переселенців.',
    },
    poltava: {
        price1br: '13 000 грн/міс',
        price2br: '15 000 грн/міс',
        districts: ['Центр', 'Подільський', 'Шевченківський', 'Київський'],
        tip: 'Полтава — зручне для проживання місто з хорошою транспортною мережею. Центр та Шевченківський район — найпопулярніші. Доступне житло переважно у нових мікрорайонах.',
    },
    cherkasy: {
        price1br: '15 000 грн/міс',
        price2br: '18 000 грн/міс',
        districts: ['Центр', 'Митниця', 'Придніпровський', 'Новомикільський'],
        tip: 'Черкаси — обласний центр на Дніпрі. Центральний район і набережна — найбажаніші локації. Для економного бюджету підходять Придніпровський та Новомикільський райони.',
    },
    sumy: {
        price1br: '4 500–8 000 грн/міс',
        price2br: '7 000–12 000 грн/міс',
        districts: ['Центр', 'Ковпаківський', 'Зарічний'],
        tip: 'Суми мають доступний ринок оренди з достатнім вибором квартир. Центр міста та Ковпаківський район найбільш затребувані серед орендарів.',
    },
    zhytomyr: {
        price1br: '13 500 грн/міс',
        price2br: '14 500 грн/міс',
        districts: ['Центр', 'Богунський', 'Корольовський'],
        tip: 'У Житомирі ціни на 1-кімнатні квартири близькі до київських. Богунський і Корольовський райони популярні серед сімей, центр — серед молоді та студентів.',
    },
    rivne: {
        price1br: '13 500 грн/міс',
        price2br: '13 300 грн/міс',
        districts: ['Центр', 'Північний', 'Ювілейний', 'Мотель'],
        tip: 'Рівне активно приймає переселенців, тому попит на оренду зріс. Центр і Ювілейний мікрорайон найпопулярніші. Вибір достатній, але якісні квартири розходяться швидко.',
    },
    lutsk: {
        price1br: '18 100 грн/міс',
        price2br: '18 000 грн/міс',
        districts: ['Центр', 'Кічкарівка', 'Вишків', 'ПМК'],
        tip: 'Луцьк — компактне місто з хорошою інфраструктурою. Центр і Кічкарівка — найпопулярніші райони. Після 2022 року попит на оренду суттєво зріс.',
    },
    ternopil: {
        price1br: '18 100 грн/міс',
        price2br: '20 400 грн/міс',
        districts: ['Центр', 'Аляска', 'Дружба', 'Канада'],
        tip: 'Тернопіль — університетське місто з активним ринком оренди. Студентські квартали розташовані поблизу вузів. Мікрорайони "Канада" та "Дружба" популярні серед сімей.',
    },
    khmelnytskyi: {
        price1br: '15 000 грн/міс',
        price2br: '16 000 грн/міс',
        districts: ['Центр', 'Раківка', 'Гречани', 'Озерна'],
        tip: 'Хмельницький активно розвивається, попит на оренду стабільний. Центр і Раківка — найбільш запитані локації. Нові мікрорайони пропонують сучасні квартири за розумними цінами.',
    },
    kropyvnytskyi: {
        price1br: '10 000 грн/міс',
        price2br: '13 000 грн/міс',
        districts: ['Центр', 'Фортечний', 'Подільський'],
        tip: 'У Кропивницькому ціни нижчі, ніж у більшості обласних центрів. Центр і Фортечний район — найзручніші для мешкання. Хороший вибір для бюджетної оренди.',
    },
    uzhhorod: {
        price1br: '29 400 грн/міс',
        price2br: '40 000 грн/міс',
        districts: ['Центр', 'Нове місто', 'Радванка', 'Шахта'],
        tip: 'Ужгород — найдорожче місто Закарпаття завдяки близькості до кордону з ЄС. Центр та Нове місто — найбажаніші локації. Попит стабільно перевищує пропозицію.',
    },
    'ivano-frankivsk': {
        price1br: '22 600 грн/міс',
        price2br: '25 000 грн/міс',
        districts: ['Центр', 'Пасічна', 'Бам', 'Каскад'],
        tip: 'Івано-Франківськ активно зростає і залучає переселенців. Центр і Пасічна — найпопулярніші для оренди. Вибір новобудов більший ніж у більшості обласних центрів.',
    },
    chernivtsi: {
        price1br: '19 400 грн/міс',
        price2br: '22 600 грн/міс',
        districts: ['Центр', 'Проспект', 'Першотравневий', 'Роша'],
        tip: 'Чернівці — красиве університетське місто з активним ринком оренди. Центр та район Проспекту найбільш популярні. Попит на якісні квартири суттєво зріс після 2022 року.',
    },
    kherson: {
        price1br: '3 500–7 000 грн/міс',
        price2br: '5 500–10 000 грн/міс',
        districts: ['Дніпровський', 'Корабельний', 'Суворовський'],
        tip: 'Херсон має невисокі ціни порівняно з іншими обласними центрами. Ринок оренди невеликий, тому нових оголошень може бути небагато: FoxFlat надішле їх, щойно вони зʼявляться на платформах і пройдуть твої фільтри.',
    },
};

/** Райони з явною ціновою характеристикою в тексті-пораді міста (tip). */
const districtTags: Record<string, Record<string, 'high' | 'low'>> = {
    kyiv: { 'Шевченківський': 'high', 'Печерський': 'high', 'Дарницький': 'low', 'Деснянський': 'low' },
    odesa: { 'Приморський': 'high', 'Хаджибейський': 'low', 'Пересипський': 'low' },
    cherkasy: { 'Придніпровський': 'low', 'Новомикільський': 'low' },
};

const isMedian = (price: string) => !price.includes('–');

/** "18 100 грн/міс" → "близько 18 100 грн/міс"; діапазон лишається як є. */
const priceText = (price: string) => (isMedian(price) ? `близько ${price}` : price);

/** Місто з прийменником: «в Одесі», «у Києві». */
const inCity = (nameGen: string) => `${/^[АЕЄИІЇОУЮЯ]/.test(nameGen) ? 'в' : 'у'} ${nameGen}`;

/** "12 000–22 000 грн/міс" → [12000, 22000]; медіана "18 100 грн/міс" → [18100, 18100] */
function parseRange(range: string): [number, number] {
    const [a, b] = range.replace(/грн\/міс/, '').split('–').map((x) => Number(x.replace(/\D/g, '')));
    return [a, b ?? a];
}

/** Спільна шкала для обох карток: верх 2-кімнатних (для медіани — із запасом 25 %), округлений до 10 000 вгору (мінімум 20 000). */
function scaleMax(c: CityContent): number {
    return Math.max(20000, Math.ceil((parseRange(c.price2br)[1] * (isMedian(c.price2br) ? 1.25 : 1)) / 10000) * 10000);
}

const fmtUah = (n: number) => n.toLocaleString('uk-UA').replace(/ /g, ' ');

function PriceCard({ label, range, scaleMax: max }: { label: string; range: string; scaleMax: number }) {
    const [lo, hi] = parseRange(range);
    return (
        <div className="bg-surface border border-line rounded-card px-5 md:px-7 py-5 md:py-6 flex flex-col gap-3">
            <span className="text-[15px] md:text-base text-muted">{label}</span>
            <p className="m-0 flex items-baseline gap-2 flex-wrap">
                <span className="text-2xl md:text-[32px] font-bold tracking-[-0.01em]">{priceText(range).replace(/\s*грн\/міс/, '')}</span>
                <span className="text-base text-muted">грн/міс</span>
            </p>
            <div aria-hidden="true" className="flex flex-col gap-1.5 mt-1">
                <div className="relative h-2 rounded-full bg-[#F3F0EE]">
                    {lo === hi ? (
                        <span className="absolute top-1/2 w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent"
                              style={{ left: `${(lo / max) * 100}%` }} />
                    ) : (
                        <span className="absolute inset-y-0 rounded-full bg-accent/80"
                              style={{ left: `${(lo / max) * 100}%`, width: `${((hi - lo) / max) * 100}%` }} />
                    )}
                </div>
                <div className="flex justify-between text-xs text-subtle">
                    <span>0</span><span>{fmtUah(max / 2)}</span><span>{fmtUah(max)} грн</span>
                </div>
            </div>
        </div>
    );
}

export async function generateStaticParams() {
    return Object.keys(cities).map((slug) => ({ slug }));
}

// Допоміжна функція: акуратно обрізає рядок по межі слова, без розриву посеред слова
function truncateAtWord(text: string, maxLength: number): string {
    if (text.length <= maxLength) return text;
    const truncated = text.slice(0, maxLength);
    const lastSpace = truncated.lastIndexOf(' ');
    return (lastSpace > 0 ? truncated.slice(0, lastSpace) : truncated).trim();
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const { slug } = await params;
    const city = cities[slug];
    if (!city) return {};

    const content = cityContent[slug];

    // priceFrom: "4 000–7 500 грн/міс" -> "4 000 грн"
    const priceFrom = content
        ? `${content.price1br.split('–')[0].trim()} грн`
        : null;

    const median = content && isMedian(content.price1br) ? content.price1br : null;

    const title = median
        ? `Оренда квартир ${inCity(city.nameGen)}: 1-кімнатна ~${median.replace('/міс', '')} — FoxFlat`
        : priceFrom
        ? `Оренда квартир ${inCity(city.nameGen)} від ${priceFrom} — FoxFlat`
        : `Оренда квартир ${inCity(city.nameGen)} через Telegram — FoxFlat`;

    // Хук: перше речення з tip, акуратно обрізане до ~60 символів по межі слова
    const rawHook = content?.tip.split('.')[0]?.trim();
    const hook = rawHook ? truncateAtWord(rawHook, 60) : null;

    const description = median
        ? `Оренда квартир ${inCity(city.nameGen)}: 1-кімнатна зазвичай близько ${median} (ЛУН, ${LUN_DATE}). Бот моніторить платформи й надсилає нові оголошення в Telegram.`
        : (content && hook)
        ? `${hook}. 1-кімнатні: ${content.price1br}. Бот надсилає нові оголошення в Telegram за твоїми фільтрами — безкоштовний старт.`
        : `FoxFlat надсилає нові оголошення про оренду квартир ${inCity(city.nameGen)} в Telegram за твоїми фільтрами. Безкоштовний старт.`;

    return {
        title,
        description,
        keywords: [
            `оренда квартир ${city.name}`,
            `оренда квартир ${city.name} телеграм`,
            `зняти квартиру ${city.name}`,
            `знайти квартиру ${city.name}`,
            `нові оголошення оренда ${city.name}`,
            `telegram бот оренда ${city.name}`,
            `оренда ${city.name} бот`,
            `житло ${city.name}`,
            `${city.region} оренда квартир`,
        ],
        alternates: { canonical: `https://foxflat.com.ua/misto/${slug}` },
        openGraph: {
            title,
            description,
            url: `https://foxflat.com.ua/misto/${slug}`,
            siteName: 'FoxFlat',
            locale: 'uk_UA',
            type: 'website',
            images: [{ url: 'https://foxflat.com.ua/og-image.png', width: 1200, height: 630 }],
        },
    };
}

export default async function CityPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const city = cities[slug];
    if (!city) notFound();

    const content = cityContent[slug] ?? null;
    const otherCities = Object.entries(cities)
        .filter(([s]) => s !== slug);

    const jsonLd = [
        {
            '@context': 'https://schema.org',
            '@type': 'WebPage',
            name: `Нові оголошення про оренду квартир ${inCity(city.nameGen)} — FoxFlat`,
            description: `Нові оголошення про оренду квартир ${inCity(city.nameGen)} в Telegram за твоїми фільтрами.`,
            url: `https://foxflat.com.ua/misto/${slug}`,
            breadcrumb: {
                '@type': 'BreadcrumbList',
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Головна', item: 'https://foxflat.com.ua/' },
                    { '@type': 'ListItem', position: 2, name: city.name, item: `https://foxflat.com.ua/misto/${slug}` },
                ],
            },
        },
        {
            '@context': 'https://schema.org',
            '@type': 'Service',
            name: `Сповіщення про нові оголошення оренди ${inCity(city.nameGen)} — FoxFlat`,
            description: `Telegram-бот, який надсилає нові оголошення про оренду квартир ${inCity(city.nameGen)} за твоїми фільтрами. Моніторинг платформ — кожні 15 хвилин.`,
            url: `https://foxflat.com.ua/misto/${slug}`,
            provider: {
                '@type': 'Organization',
                name: 'FoxFlat',
                url: 'https://foxflat.com.ua',
            },
            areaServed: {
                '@type': 'City',
                name: city.name,
                containedInPlace: {
                    '@type': 'AdministrativeArea',
                    name: city.region,
                },
            },
            serviceType: 'Сповіщення про нові оголошення оренди',
            offers: {
                '@type': 'Offer',
                price: '0',
                priceCurrency: 'UAH',
                description: 'Безкоштовний тариф. Преміум — 99 грн на 7 днів або 199 грн на місяць.',
            },
        },
    ];

    const bot = `https://t.me/FoxFlat_bot?start=website_${slug}`;
    const tags = districtTags[slug] ?? {};

    return (
        <div className="min-h-screen w-full flex flex-col bg-page-mobile md:bg-page text-ink">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <main className="relative w-full text-ink">
                <HeaderFoxFlat />

                <div className="max-w-container mx-auto px-4 md:px-6 pt-4 md:pt-7 pb-14 md:pb-[72px] flex flex-col gap-12 md:gap-16">
                    {/* Hero */}
                    <section className="flex flex-col gap-5">
                        <Breadcrumbs items={[{ name: 'Головна', href: '/' }, { name: city.name }]} />
                        <div className="grid grid-cols-1 gap-5 lg:gap-12 lg:grid-cols-[minmax(0,1fr)_440px] lg:items-start">
                            <div className="min-w-0 flex flex-col gap-4 md:gap-5">
                                <h1 className="m-0 break-words text-[30px] md:text-[48px] leading-[1.1] font-bold tracking-[-0.02em]">
                                    Оренда квартир {inCity(city.nameGen)}
                                </h1>
                                <p className="m-0 text-base md:text-[19px] leading-[1.6] text-muted max-w-[640px]">
                                    FoxFlat стежить за популярними платформами і надсилає в Telegram нові оголошення
                                    про оренду {inCity(city.nameGen)} за твоїми фільтрами. Моніторинг платформ — кожні 15 хвилин.
                                </p>
                                <ul className="m-0 p-0 list-none grid grid-cols-3 gap-2 md:gap-3 max-w-[560px] order-last lg:order-none">
                                    {[
                                        { num: '15 хв', label: 'Інтервал моніторингу платформ' },
                                        { num: '0 грн', label: 'Безкоштовний старт' },
                                        { num: '24/7', label: 'Моніторинг оголошень' },
                                    ].map((st) => (
                                        <li key={st.num} className="bg-surface border border-line rounded-2xl px-3 md:px-4 py-3 md:py-4 flex flex-col gap-1">
                                            <span className="text-xl md:text-2xl font-bold">{st.num}</span>
                                            <span className="text-xs md:text-sm text-muted leading-snug">{st.label}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="bg-surface border border-line rounded-[24px] shadow-card p-5 md:p-7 flex flex-col gap-4">
                                <div className="-mx-2 md:-mx-3 -mt-1 rounded-2xl bg-page">
                                    <CityMap slug={slug} name={city.name} />
                                </div>
                                {content && (
                                    <p className="m-0 text-[15px] text-muted">
                                        Типово для 1-кімнатних: <span className="font-medium text-ink whitespace-nowrap">{priceText(content.price1br)}</span>
                                    </p>
                                )}
                                <a href={bot} target="_blank" rel="noopener noreferrer"
                                   className={buttonClass('primary', 'lg', 'w-full !h-auto min-h-14 py-3 !whitespace-normal leading-snug text-base md:text-[17px] gap-2 text-center')}>
                                    Отримувати оголошення {inCity(city.nameGen)}
                                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                                        <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                </a>
                                <p className="m-0 text-[13px] leading-[1.5] text-subtle text-center">
                                    Це бот-сповіщувач, а не каталог: лише нові оголошення, без архіву й перегляду бази.
                                </p>
                            </div>
                        </div>
                    </section>

                    {content && (
                        <>
                            {/* Ціни */}
                            <section className="flex flex-col gap-4 md:gap-5">
                                <div className="flex flex-col gap-2.5 max-w-[820px]">
                                    <h2 className="m-0 text-2xl md:text-[34px] leading-tight font-bold">Ціни на оренду квартир {inCity(city.nameGen)}</h2>
                                    <p className="m-0 text-base md:text-[17px] leading-[1.65] text-muted">{content.tip}</p>
                                </div>
                                <div className="grid gap-3 md:gap-4 md:grid-cols-2">
                                    <PriceCard label="1-кімнатна квартира" range={content.price1br} scaleMax={scaleMax(content)} />
                                    <PriceCard label="2-кімнатна квартира" range={content.price2br} scaleMax={scaleMax(content)} />
                                </div>
                                <p className="m-0 text-sm text-subtle">{isMedian(content.price1br)
                                    ? `Орієнтовні ціни за даними ЛУН на ${LUN_DATE}.`
                                    : 'Орієнтовні ціни за оголошеннями на платформах.'}</p>
                            </section>

                            {/* Райони */}
                            <section className="flex flex-col gap-4 md:gap-5">
                                <div className="flex flex-col gap-2">
                                    <h2 className="m-0 text-2xl md:text-[34px] leading-tight font-bold">Популярні райони для оренди {/^(В|Льв)/.test(city.nameGen) ? 'у' : 'в'} {city.nameGen}</h2>
                                    <div className="flex flex-wrap justify-between items-baseline gap-x-6 gap-y-1">
                                        <p className="m-0 text-base md:text-[17px] text-muted">
                                            Бот надсилає оголошення з усіх районів міста. Фільтр за районом доступний у Premium.
                                        </p>
                                        <Link href="/#price" className="text-base font-medium text-accent-text-2 hover:text-accent-text underline underline-offset-2">
                                            Про Premium →
                                        </Link>
                                    </div>
                                </div>
                                <ul className="m-0 p-0 list-none grid grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-3">
                                    {content.districts.map((d) => {
                                        const tag = tags[d];
                                        return (
                                            <li key={d} className="bg-surface border border-line rounded-2xl px-4 md:px-5 py-3.5 md:py-[18px] min-h-[64px] md:min-h-[86px] flex flex-col items-start gap-1.5">
                                                <span className="text-[15px] md:text-[17px] font-medium">{d}</span>
                                                {tag && (
                                                    <span className={`text-xs font-medium rounded-full px-2 py-0.5 ${tag === 'high' ? 'bg-peach-tint text-accent-text' : 'bg-[#E6F4EC] text-[#1F7A4A]'}`}>
                                                        {tag === 'high' ? 'Дорожче' : 'Доступніше'}
                                                    </span>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </section>
                        </>
                    )}

                    {/* Як це працює */}
                    <section className="flex flex-col gap-4 md:gap-6">
                        <h2 className="m-0 text-2xl md:text-[34px] leading-tight font-bold">Як працює FoxFlat {inCity(city.nameGen)}</h2>
                        <ol className="m-0 p-0 list-none grid gap-3 md:gap-4 lg:grid-cols-3">
                            {[
                                { n: '01', t: 'Запусти бота', d: <>Відкрий <a href={bot} target="_blank" rel="noopener noreferrer" className="text-accent-text-2 hover:text-accent-text underline underline-offset-2">@FoxFlat_bot</a> у Telegram</> },
                                { n: '02', t: 'Налаштуй фільтри', d: `${city.name} підставиться автоматично, бо ти перейшов з цієї сторінки. Залишилось вказати ціну та кількість кімнат. Район і поверх доступні в Premium.` },
                                { n: '03', t: 'Отримуй нові оголошення', d: `Бот моніторить платформи кожні 15 хвилин і надсилає нові оголошення ${inCity(city.nameGen)}, що підходять під твої фільтри. Якщо нових немає, сповіщень не буде. Для зв'язку з автором переходиш за посиланням на сайт, де було опубліковано оголошення.` },
                            ].map((step) => (
                                <li key={step.n} className="bg-surface border border-line rounded-card p-5 md:p-7 flex flex-col gap-2.5">
                                    <span aria-hidden="true" className="w-10 h-10 rounded-full bg-peach-tint text-accent-text text-[15px] font-bold flex items-center justify-center mb-1">{step.n}</span>
                                    <h3 className="m-0 text-lg md:text-xl font-bold">{step.t}</h3>
                                    <p className="m-0 text-[15px] md:text-base leading-[1.6] text-muted">{step.d}</p>
                                </li>
                            ))}
                        </ol>
                    </section>

                    {/* Інші міста */}
                    <section className="flex flex-col gap-4">
                        <h2 className="m-0 text-xl md:text-2xl font-bold">Інші міста</h2>
                        <ul className="m-0 p-0 list-none flex flex-wrap gap-2">
                            {otherCities.map(([s, c]) => (
                                <li key={s}>
                                    <Link href={`/misto/${s}`}
                                          className="inline-flex items-center min-h-11 px-4 rounded-full bg-surface border border-line text-[15px] font-medium text-ink hover:border-accent hover:text-accent-text-2 transition-colors">
                                        {c.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>
            </main>
            <FooterFoxFlat />
        </div>
    );
}
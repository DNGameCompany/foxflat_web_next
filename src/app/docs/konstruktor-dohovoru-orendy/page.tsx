import { Metadata } from "next";
import Link from "next/link";
import FooterFoxFlat from "@/src/components/FooterFoxFlat";
import ContractBuilderClient from "./ContractBuilderClient";

const SITE_URL = "https://foxflat.com.ua";
const PAGE_URL = `${SITE_URL}/docs/konstruktor-dohovoru-orendy`;
const TEMPLATE_URL = `${SITE_URL}/docs/dogovir-orendy`;
const OG_IMAGE = `${SITE_URL}/og-dogovir.png`;

// Сторінка цілиться на «заповнити онлайн / заповнений / конструктор»; загальні запити «договір оренди квартири (зразок, шаблон)»
// лишаються за /docs/dogovir-orendy — тому в title немає «шаблон» і «зразок», а звідси є посилання на шаблон.
const TITLE = "Заповнити договір оренди квартири онлайн — PDF і Word | FoxFlat";
const DESCRIPTION =
    "Конструктор договору оренди квартири: впишіть сторони, адресу, ціну й строк — і завантажте заповнений договір у PDF або Word. Повний чи простий варіант. Безкоштовно, дані не надсилаються на сервер.";

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: PAGE_URL },
    openGraph: {
        title: TITLE,
        description: DESCRIPTION,
        url: PAGE_URL,
        siteName: "FoxFlat",
        images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "Договір оренди квартири FoxFlat" }],
        locale: "uk_UA",
        type: "website",
    },
    twitter: {
        card: "summary_large_image",
        title: TITLE,
        description: DESCRIPTION,
        images: [OG_IMAGE],
    },
};

const STEPS_TEXT = [
    "Оберіть варіант: повний договір (9 сторінок) або простий (3 сторінки).",
    "Заповніть дані сторін, адресу й характеристики квартири, ціну, заставу, строк і комунальні платежі. У перегляді одразу видно, як це виглядатиме в договорі.",
    "Завантажте файл у PDF — для друку — або у Word, якщо хочете ще щось змінити. Роздрукуйте у двох примірниках і підпишіть.",
];

const faqs = [
    {
        q: "Чи надсилаються мої дані на сервер?",
        a: "Ні. Договір збирається у вашому браузері: імена, паспортні дані, РНОКПП і адреса не передаються на сервер FoxFlat і не потрапляють в аналітику.",
    },
    {
        q: "Чим простий договір відрізняється від повного?",
        a: "Повний — 9 сторінок: договір найму, опис майна, акт прийому-передачі, акт повернення і довідка з нормами Цивільного кодексу. Простий — до 3 сторінок: коротші формулювання, без правової довідки й окремого акта повернення, але на тих самих нормах гл. 59 ЦКУ. Дані однакові, тож між варіантами можна перемикатися без повторного заповнення.",
    },
    {
        q: "Що робити, якщо якихось даних ще немає?",
        a: "Залиште поле порожнім: у файлі на його місці буде лінія, яку можна заповнити від руки під час підписання.",
    },
    {
        q: "Чи збережеться заповнене, якщо закрити сторінку?",
        a: "Так, чернетка зберігається в цьому браузері на цьому пристрої. На іншому пристрої або після очищення даних браузера її не буде. Кнопка «Очистити» видаляє чернетку.",
    },
    {
        q: "Чи можна виправити договір після завантаження?",
        a: "Так: завантажте договір у форматі Word і відредагуйте його в Word або Google Docs. PDF зручніший для друку, але редагувати його складніше.",
    },
];

export default function ContractBuilderPage() {
    const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "BreadcrumbList",
                "@id": `${PAGE_URL}#breadcrumb`,
                itemListElement: [
                    { "@type": "ListItem", position: 1, name: "Головна", item: `${SITE_URL}/` },
                    { "@type": "ListItem", position: 2, name: "Договір оренди", item: TEMPLATE_URL },
                    { "@type": "ListItem", position: 3, name: "Конструктор договору", item: PAGE_URL },
                ],
            },
            {
                "@type": "WebPage",
                "@id": `${PAGE_URL}#webpage`,
                url: PAGE_URL,
                name: TITLE,
                description: DESCRIPTION,
                inLanguage: "uk-UA",
                isPartOf: { "@id": `${SITE_URL}/#website` },
                breadcrumb: { "@id": `${PAGE_URL}#breadcrumb` },
                mainEntity: { "@id": `${PAGE_URL}#app` },
            },
            {
                // без рейтингу: відгуків про конструктор немає, вигадувати їх не можна
                "@type": "WebApplication",
                "@id": `${PAGE_URL}#app`,
                name: "Конструктор договору оренди квартири FoxFlat",
                url: PAGE_URL,
                applicationCategory: "BusinessApplication",
                operatingSystem: "Будь-який сучасний браузер",
                inLanguage: "uk-UA",
                isAccessibleForFree: true,
                offers: { "@type": "Offer", price: "0", priceCurrency: "UAH" },
                publisher: { "@id": `${SITE_URL}/#organization` },
            },
            {
                "@type": "FAQPage",
                "@id": `${PAGE_URL}#faq`,
                // ті самі питання, що й у видимому FAQ
                mainEntity: faqs.map((f) => ({
                    "@type": "Question",
                    name: f.q,
                    acceptedAnswer: { "@type": "Answer", text: f.a },
                })),
            },
        ],
    };

    return (
        <div className="min-h-screen w-full flex flex-col bg-page-mobile md:bg-page text-ink">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
            <ContractBuilderClient
                intro={
                    <div className="flex flex-col gap-2.5 max-w-[720px]">
                        <h1 className="m-0 text-[28px] md:text-[40px] leading-[1.15] font-bold tracking-[-0.01em]">
                            Конструктор договору оренди квартири
                        </h1>
                        <p className="m-0 text-base md:text-lg leading-[1.6] text-muted">
                            Заповніть дані сторін, квартири й умов — і завантажте готовий договір з описом майна та актами у PDF або Word.
                        </p>
                    </div>
                }
                below={
                    <div className="flex flex-col gap-10 md:gap-12 pt-6 md:pt-10">
                        <section className="grid gap-4 lg:grid-cols-2">
                            <div className="bg-surface border border-line rounded-card p-6 flex flex-col gap-3">
                                <h2 className="m-0 text-xl font-bold">Як заповнити договір оренди онлайн</h2>
                                <ol className="m-0 pl-5 list-decimal marker:text-accent-text marker:font-bold flex flex-col gap-2 text-[15px] leading-[1.65] text-muted">
                                    {STEPS_TEXT.map((s) => <li key={s}>{s}</li>)}
                                </ol>
                            </div>
                            <div className="bg-surface border border-line rounded-card p-6 flex flex-col gap-3">
                                <h2 className="m-0 text-xl font-bold">Заповнений договір чи порожній бланк</h2>
                                <p className="m-0 text-[15px] leading-[1.65] text-muted">
                                    Конструктор підставляє ваші дані в той самий текст, що й наш типовий договір найму за гл. 59 Цивільного
                                    кодексу України: ПІБ, адресу, суму оренди й застави прописом, дати. Виходить акуратний документ без
                                    виправлень від руки.
                                </p>
                                <p className="m-0 text-[15px] leading-[1.65] text-muted">
                                    Якщо зручніше заповнювати на папері,{" "}
                                    <Link href="/docs/dogovir-orendy" className="text-ink underline decoration-line-strong underline-offset-2 hover:text-accent-text-2">
                                        завантажте порожній шаблон договору оренди
                                    </Link>{" "}
                                    або{" "}
                                    <Link href="/docs/prostyi-dohovir-orendy" className="text-ink underline decoration-line-strong underline-offset-2 hover:text-accent-text-2">
                                        простий на 3 сторінки
                                    </Link>{" "}
                                    у PDF чи Word.
                                </p>
                            </div>
                        </section>

                        <section className="flex flex-col gap-4">
                            <h2 className="m-0 text-2xl md:text-[28px] font-bold">Питання про конструктор</h2>
                            <div className="flex flex-col gap-2.5">
                                {faqs.map((f) => (
                                    <details key={f.q} className="group bg-surface border border-line rounded-2xl">
                                        <summary className="min-h-[58px] px-5 py-3.5 flex justify-between items-center gap-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                                            <h3 className="m-0 text-base md:text-[17px] font-medium">{f.q}</h3>
                                            <span aria-hidden="true" className="text-[22px] text-subtle shrink-0 group-open:rotate-45 transition-transform">+</span>
                                        </summary>
                                        <p className="m-0 px-5 pb-[18px] text-base leading-[1.6] text-muted">{f.a}</p>
                                    </details>
                                ))}
                            </div>
                        </section>
                    </div>
                }
            />
            <FooterFoxFlat />
        </div>
    );
}

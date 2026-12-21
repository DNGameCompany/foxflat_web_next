import { Metadata } from "next";
import Link from "next/link";
import HeaderFoxFlat from "@/src/components/HeaderFoxFlat";
import FooterFoxFlat from "@/src/components/FooterFoxFlat";
import Breadcrumbs from "@/src/components/ui/Breadcrumbs";
import BuilderPreview from "@/src/app/docs/konstruktor-dohovoru-orendy/BuilderPreview";
import { emptyContract } from "@/src/lib/contract/data";
import SimpleContractDownload from "./SimpleContractDownload";

const SITE_URL = "https://foxflat.com.ua";
const PAGE_URL = `${SITE_URL}/docs/prostyi-dohovir-orendy`;
const FULL_PATH = "/docs/dogovir-orendy";
const OG_IMAGE = `${SITE_URL}/og-dogovir.png`;

// Сторінка цілиться на «простий договір оренди квартири»; загальні запити й «типовий зразок» лишаються за /docs/dogovir-orendy.
const TITLE = "Простий договір оренди квартири — скачати безкоштовно PDF і Word";
const DESCRIPTION =
    "Простий договір оренди квартири на 3 сторінки: сторони, ціна, строк, застава, комунальні та акт прийому-передачі. Скачайте бланк у PDF або Word безкоштовно, без реєстрації.";

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: PAGE_URL },
    robots: { index: true, follow: true },
    openGraph: {
        title: TITLE,
        description: DESCRIPTION,
        url: PAGE_URL,
        siteName: "FoxFlat",
        images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "Договір оренди квартири FoxFlat" }],
        locale: "uk_UA",
        type: "website",
    },
    twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [OG_IMAGE] },
};

const COMPARISON: { label: string; simple: string; full: string }[] = [
    { label: "Обсяг", simple: "3 сторінки", full: "9 сторінок" },
    { label: "Акт прийому-передачі й опис майна", simple: "є, одним додатком", full: "є, окремими додатками" },
    { label: "Окремий акт повернення", simple: "немає", full: "є" },
    { label: "Пеня за прострочення", simple: "немає", full: "є" },
    { label: "Компенсація, якщо власник розриває договір без підстав", simple: "немає", full: "є" },
    { label: "Довідка з нормами ЦКУ", simple: "немає", full: "є" },
];

const faqs = [
    {
        q: "Чи має простий договір юридичну силу?",
        a: "Так. Чинність залежить не від обсягу, а від того, чи узгоджені умови та чи підписали договір обидві сторони. Бланк спирається на гл. 59 ЦКУ, але є зразком і не замінює консультацію юриста.",
    },
    {
        q: "Що обов'язково заповнити?",
        a: "Дані сторін, адресу, суму й день оплати, строк, заставу та хто платить комунальні. В акті — показники лічильників, ключі та стан квартири.",
    },
    {
        q: "Чи можна обійтися без акта прийому-передачі?",
        a: "Радимо не пропускати: акт фіксує стан квартири й майна при заселенні та допомагає повернути заставу.",
    },
    {
        q: "За скільки попереджати про виїзд?",
        a: "За простим договором орендар письмово попереджає за 3 місяці (ч. 1 ст. 825 ЦКУ). Коротший строк можна погодити письмово.",
    },
];

const linkClass = "text-ink underline decoration-line-strong underline-offset-2 hover:text-accent-text-2";

export default function SimpleContractPage() {
    const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "BreadcrumbList",
                "@id": `${PAGE_URL}#breadcrumb`,
                itemListElement: [
                    { "@type": "ListItem", position: 1, name: "Головна", item: `${SITE_URL}/` },
                    { "@type": "ListItem", position: 2, name: "Договір оренди", item: `${SITE_URL}${FULL_PATH}` },
                    { "@type": "ListItem", position: 3, name: "Простий договір", item: PAGE_URL },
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
                mainEntity: { "@id": `${PAGE_URL}#document` },
            },
            {
                "@type": "DigitalDocument",
                "@id": `${PAGE_URL}#document`,
                name: "Простий договір оренди квартири",
                url: PAGE_URL,
                encodingFormat: [
                    "application/pdf",
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                ],
                inLanguage: "uk-UA",
                isAccessibleForFree: true,
                publisher: { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: "FoxFlat", url: `${SITE_URL}/` },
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
            <main className="relative w-full text-ink">
                <HeaderFoxFlat />

                <div className="max-w-container mx-auto px-4 md:px-6 pt-4 md:pt-7 pb-14 md:pb-[72px] flex flex-col gap-10 md:gap-12">
                    <div className="flex flex-col gap-5">
                        <Breadcrumbs
                            items={[
                                { name: "Головна", href: "/" },
                                { name: "Договір оренди", href: FULL_PATH },
                                { name: "Простий договір" },
                            ]}
                        />
                        <div className="flex flex-col gap-2.5 max-w-[820px]">
                            <h1 className="m-0 text-[28px] md:text-[40px] leading-[1.15] font-bold tracking-[-0.01em]">Простий договір оренди квартири</h1>
                            <p className="m-0 text-base md:text-lg leading-[1.6] text-muted">
                                Короткий бланк на 3 сторінки: договір і акт прийому-передачі з описом майна. Роздрукуйте й
                                заповніть від руки або впишіть дані онлайн.
                            </p>
                        </div>

                        <div className="grid gap-5 lg:gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
                            <aside aria-label="Завантаження" className="lg:col-start-2 lg:sticky lg:top-24">
                                <SimpleContractDownload />
                            </aside>
                            <section aria-label="Перегляд договору" className="lg:col-start-1 lg:row-start-1 min-w-0 bg-surface border border-line rounded-[22px] md:rounded-card shadow-card overflow-hidden">
                                {/* текст бланка — у HTML сторінки; tabIndex: прокрутка з клавіатури */}
                                <div tabIndex={0} role="region" aria-label="Текст бланка" className="overflow-y-auto max-h-[460px] lg:max-h-[640px] px-4 py-5 md:px-10 md:py-9">
                                    <BuilderPreview data={emptyContract()} variant="simple" />
                                </div>
                            </section>
                        </div>
                    </div>

                    <section className="flex flex-col gap-4">
                        <h2 className="m-0 text-2xl md:text-[28px] font-bold">Простий чи повний: який обрати</h2>
                        <div className="bg-surface border border-line rounded-card overflow-hidden">
                            <table className="w-full table-fixed border-collapse text-left text-[14px] md:text-base">
                                <colgroup>
                                    <col className="w-[44%] md:w-1/2" />
                                    <col />
                                    <col />
                                </colgroup>
                                <thead>
                                    <tr className="bg-page">
                                        <td className="px-3 md:px-6 py-3" />
                                        <th scope="col" className="px-2 md:px-6 py-3 font-bold">Простий</th>
                                        <th scope="col" className="px-2 md:px-6 py-3 font-bold">Повний</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {COMPARISON.map((r) => (
                                        <tr key={r.label} className="border-t border-line align-top">
                                            <th scope="row" className="px-3 md:px-6 py-3 font-medium break-words">{r.label}</th>
                                            <td className="px-2 md:px-6 py-3 text-muted">{r.simple}</td>
                                            <td className="px-2 md:px-6 py-3 text-muted">{r.full}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <p className="m-0 max-w-[820px] text-base leading-[1.65] text-muted">
                            Простий підійде, якщо умови звичайні й ви про все домовилися. Якщо квартира дорога, з технікою, або ви
                            хочете прописати пеню й компенсацію, беріть{" "}
                            <Link href={FULL_PATH} className={linkClass}>повний договір оренди квартири</Link>.
                        </p>
                    </section>

                    <section className="bg-peach-tint rounded-card p-6 flex flex-col gap-2.5">
                        <h2 className="m-0 text-xl font-bold">Шаблон — це зразок, не заміна юриста</h2>
                        <p className="m-0 max-w-[820px] text-[15px] leading-[1.65] text-[#3D3D4D]">
                            Бланк складено за нормами глави 59 Цивільного кодексу України для звичайної оренди квартири між двома
                            людьми. Він не враховує особливостей вашої ситуації. Якщо у квартири кілька власників, вона в іпотеці
                            або ви домовилися про нестандартні умови, покажіть заповнений договір юристу до підписання.
                        </p>
                    </section>

                    <section className="flex flex-col gap-4">
                        <h2 className="m-0 text-2xl md:text-[28px] font-bold">Часті запитання</h2>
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
                        <p className="m-0 text-[15px] text-muted">
                            Читайте також:{" "}
                            <Link href="/blog/depozyt-pry-orendi-kvartyry-yak-povernuty" className={linkClass}>
                                Депозит при оренді квартири: навіщо потрібен і як повернути
                            </Link>
                        </p>
                    </section>
                </div>
            </main>
            <FooterFoxFlat />
        </div>
    );
}

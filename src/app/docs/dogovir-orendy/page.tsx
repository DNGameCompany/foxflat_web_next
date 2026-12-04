import { Metadata } from "next";
import RentalContractClient from "./RentalContractClient";
import FooterFoxFlat from "@/src/components/FooterFoxFlat";
import { DOC_SECTIONS, faqs } from "./contractData";

const SITE_URL = "https://foxflat.com.ua";
const PAGE_URL = `${SITE_URL}/docs/dogovir-orendy`;
const OG_IMAGE = `${SITE_URL}/og-dogovir.png`;
const PDF_PATH = "/api/download-contract";
// перша публікація шаблону і останнє оновлення (додано Word-версію)
const DATE_PUBLISHED = "2026-08-06";
const DATE_MODIFIED = "2026-12-03";

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: "Договір оренди квартири 2026 — типовий зразок PDF і Word | FoxFlat",
    description:
        "Типовий зразок договору оренди квартири у PDF і Word — безкоштовно, без реєстрації. Договір найму за ЦКУ, опис майна, акти прийому-передачі та повернення.",
    alternates: {
        canonical: PAGE_URL,
    },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
        },
    },
    openGraph: {
        title: "Договір оренди квартири — безкоштовний шаблон PDF і Word | FoxFlat",
        description:
            "9 сторінок: договір найму, опис майна, акт прийому-передачі, акт повернення та правова довідка з посиланнями на ЦКУ. Завантажте й заповніть за 10 хвилин.",
        url: PAGE_URL,
        siteName: "FoxFlat",
        images: [
            {
                url: OG_IMAGE,
                width: 1200,
                height: 630,
                alt: "Шаблон договору оренди квартири FoxFlat — сторінка завантаження PDF",
            },
        ],
        locale: "uk_UA",
        type: "website",
    },
    twitter: {
        card: "summary_large_image",
        title: "Договір оренди квартири — безкоштовний шаблон PDF і Word | FoxFlat",
        description:
            "Типова форма договору найму житла за гл. 59 ЦКУ, з додатками та актами. Безкоштовно.",
        images: [OG_IMAGE],
    },
};

export default function RentalContractPage() {
    const jsonLdData = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Organization",
                "@id": `${SITE_URL}/#organization`,
                name: "FoxFlat",
                url: `${SITE_URL}/`,
                logo: `${SITE_URL}/images/logo.png`,
                sameAs: ["https://t.me/FoxFlat_bot"],
            },
            {
                "@type": "WebSite",
                "@id": `${SITE_URL}/#website`,
                url: `${SITE_URL}/`,
                name: "FoxFlat",
                publisher: { "@id": `${SITE_URL}/#organization` },
                inLanguage: "uk-UA",
            },
            {
                "@type": "BreadcrumbList",
                "@id": `${PAGE_URL}#breadcrumb`,
                itemListElement: [
                    {
                        "@type": "ListItem",
                        position: 1,
                        name: "Головна",
                        item: `${SITE_URL}/`,
                    },
                    {
                        "@type": "ListItem",
                        position: 2,
                        name: "Договір оренди",
                        item: PAGE_URL,
                    },
                ],
            },
            {
                "@type": "WebPage",
                "@id": `${PAGE_URL}#webpage`,
                url: PAGE_URL,
                name: metadata.title as string,
                inLanguage: "uk-UA",
                isPartOf: { "@id": `${SITE_URL}/#website` },
                breadcrumb: { "@id": `${PAGE_URL}#breadcrumb` },
                mainEntity: { "@id": `${PAGE_URL}#document` },
                datePublished: DATE_PUBLISHED,
                dateModified: DATE_MODIFIED,
            },
            {
                "@type": "DigitalDocument",
                "@id": `${PAGE_URL}#document`,
                name: "Договір найму (оренди) житлового приміщення — типова форма",
                url: PAGE_URL,
                // файл віддається лише зі сторінки (перевірка referer), тому contentUrl не вказуємо
                encodingFormat: [
                    "application/pdf",
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                ],
                inLanguage: "uk-UA",
                isAccessibleForFree: true,
                datePublished: DATE_PUBLISHED,
                dateModified: DATE_MODIFIED,
                publisher: { "@id": `${SITE_URL}/#organization` },
                about: "Найм житла відповідно до гл. 59 § 2 Цивільного кодексу України",
                hasPart: DOC_SECTIONS.map((s) => ({ "@type": "CreativeWork", name: s.title, description: s.desc })),
            },
            {
                "@type": "FAQPage",
                "@id": `${PAGE_URL}#faq`,
                // ті самі питання, що й у видимому FAQ — розмітка має збігатися з текстом на сторінці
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
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdData) }}
            />

            <RentalContractClient pdfUrl={PDF_PATH} />

            <FooterFoxFlat />
        </div>
    );
}
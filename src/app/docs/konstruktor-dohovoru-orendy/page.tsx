import { Metadata } from "next";
import FooterFoxFlat from "@/src/components/FooterFoxFlat";
import ContractBuilderClient from "./ContractBuilderClient";

const SITE_URL = "https://foxflat.com.ua";
const PAGE_URL = `${SITE_URL}/docs/konstruktor-dohovoru-orendy`;

// Робочі тексти. SEO-обгортку (title, description, текст, FAQ, schema, sitemap) додамо окремим етапом після погодження;
// до того сторінка закрита від індексації.
export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: "Конструктор договору оренди квартири онлайн | FoxFlat",
    description:
        "Заповніть договір оренди квартири онлайн і завантажте готовий PDF або Word: договір найму, опис майна, акти прийому-передачі та повернення. Безкоштовно, дані не покидають браузер.",
    alternates: { canonical: PAGE_URL },
    robots: { index: false, follow: true },
};

export default function ContractBuilderPage() {
    return (
        <div className="min-h-screen w-full flex flex-col bg-page-mobile md:bg-page text-ink">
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
            />
            <FooterFoxFlat />
        </div>
    );
}

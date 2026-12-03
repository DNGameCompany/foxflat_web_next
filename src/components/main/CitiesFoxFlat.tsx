import Link from "next/link";
import { CITIES } from "./cities";

export default function CitiesFoxFlat() {
    return (
        <section className="max-w-container mx-auto px-4 md:px-6 py-14 md:py-[72px] flex flex-col gap-5">
            <div className="flex flex-col gap-2">
                <h2 className="m-0 text-2xl md:text-[26px] font-bold">Оренда квартир по всій Україні</h2>
                <p className="m-0 text-base text-muted">FoxFlat працює у 22 містах — знайди квартиру у своєму місті за лічені хвилини</p>
            </div>
            <ul className="flex flex-wrap gap-2">
                {CITIES.map((city) => (
                    <li key={city.slug}>
                        <Link
                            href={`/misto/${city.slug}`}
                            className="inline-flex items-center min-h-11 text-[15px] font-medium no-underline text-ink hover:text-accent-text bg-surface border border-line hover:border-peach rounded-full px-4 transition-colors"
                        >
                            {city.name}
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}

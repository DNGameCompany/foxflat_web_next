const features = [
    {
        title: "Нові оголошення без ручного пошуку",
        description: "Бот моніторить платформи кожні 15 хвилин і надсилає нові квартири, що підходять під твої фільтри. Якщо нових немає, сповіщень не буде.",
    },
    {
        title: "Налаштуй один раз",
        description: "Вкажи місто, ціну та кількість кімнат — бот запамʼятає і надсилатиме лише те, що підходить. У Premium також район, площа та поверх.",
    },
    {
        title: "Не треба оновлювати сайти",
        description: "Бот сам стежить за платформами, а ти отримуєш нові оголошення в Telegram. Щоб звʼязатися з автором, переходиш за посиланням на сайт, де було опубліковано оголошення.",
    },
    {
        title: "Працює цілодобово",
        description: "FoxFlat стежить за оголошеннями 24/7, навіть вночі та у вихідні, поки ти займаєшся своїми справами.",
    },
    {
        title: "Бот, а не каталог",
        description: "FoxFlat не зберігає архів і не має бази для перегляду. Він надсилає лише нові оголошення, які зʼявилися після налаштування фільтрів.",
    },
    {
        title: "Прямо в Telegram",
        description: "Нові оголошення приходять просто в чат. Без зайвих застосунків і реєстрації на сайтах.",
    },
];

export default function FeatureFoxFlat() {
    return (
        <section className="max-w-container mx-auto px-4 md:px-6 pt-14 md:pt-[72px]">
            <div className="bg-surface border border-line rounded-block p-6 md:p-10 flex flex-col gap-7">
                <div className="flex flex-col gap-2">
                    <h2 className="m-0 text-2xl md:text-[30px] font-bold leading-tight">Як FoxFlat допомагає не пропустити квартиру</h2>
                    <p className="m-0 text-base leading-[1.6] text-muted max-w-[720px]">
                        FoxFlat стежить за популярними платформами у 22 містах України і надсилає тобі нові оголошення за твоїми фільтрами.
                    </p>
                </div>
                <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-x-10 gap-y-7">
                    {features.map((f) => (
                        <li key={f.title} className="flex gap-3.5 items-start">
                            <span aria-hidden="true" className="w-10 h-10 shrink-0 rounded-btn bg-peach-tint flex items-center justify-center">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#B8461C" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                                </svg>
                            </span>
                            <div className="flex flex-col gap-1">
                                <h3 className="m-0 text-[17px] font-bold">{f.title}</h3>
                                <p className="m-0 text-base leading-[1.55] text-muted">{f.description}</p>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}

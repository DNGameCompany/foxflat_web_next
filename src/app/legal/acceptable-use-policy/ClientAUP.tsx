'use client';

import { motion } from 'framer-motion';
import HeaderFoxFlat from '@/src/components/HeaderFoxFlat';
import FooterFoxFlat from '@/src/components/FooterFoxFlat';

interface PageData {
    title: string;
    lastUpdated: string;
}

interface ClientAUPProps {
    pageData: PageData;
}

export default function ClientAUP({ pageData }: ClientAUPProps) {
    return (
        <main className="relative w-full text-ink">
            <HeaderFoxFlat />
            <motion.section
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="relative max-w-[900px] mx-auto px-4 md:px-6 pt-6 md:pt-10 pb-14 md:pb-[72px]"
            >
                <h1 className="text-[30px] md:text-[44px] leading-[1.15] font-bold tracking-[-0.02em] text-ink mb-3">
                    {pageData.title}
                </h1>
                <p className="text-sm text-subtle mb-6 md:mb-8">
                    Останнє оновлення: {pageData.lastUpdated}
                </p>

                <section className="space-y-8 break-words bg-surface border border-line rounded-block p-5 md:p-10 text-[#3D3D4D] text-base md:text-[17px] leading-[1.7] [&_p]:mb-3 [&_p:last-child]:mb-0 [&_strong]:text-ink">
                    <div>
                        <h2 className="text-xl md:text-2xl font-bold text-ink leading-snug mb-3">1. Загальні положення</h2>
                        <p>
                            Ця Політика прийнятного використання (далі — «Політика») регламентує правила
                            взаємодії користувача (далі — «Користувач») з Telegram-ботом FoxFlat (далі —
                            «Бот»), який надає інформаційні послуги з моніторингу оголошень про оренду квартир
                            та надсилання сповіщень про нові оголошення. Власник і оператор Бота далі
                            іменується «Виконавець».
                        </p>
                        <p>
                            Користуючись Ботом, ви погоджуєтесь із цією Політикою. Якщо ви не погоджуєтесь —
                            припиніть використання сервісу.
                        </p>
                    </div>

                    <div>
                        <h2 className="text-xl md:text-2xl font-bold text-ink leading-snug mb-3">2. Характер сервісу</h2>
                        <ul className="list-disc list-inside space-y-1">
                            <li>
                                Бот не є агентством нерухомості, каталогом чи платформою для публікації оголошень.
                                Він надсилає Користувачу нові оголошення, опубліковані на сторонніх платформах, за
                                фільтрами, які Користувач налаштував самостійно.
                            </li>
                            <li>
                                Бот не зберігає архів оголошень для перегляду і не надає доступу до раніше
                                опублікованих оголошень.
                            </li>
                            <li>
                                Виконавець не гарантує повноту, точність і актуальність оголошень, а також
                                швидкість їх надходження: вони залежать від роботи сторонніх платформ і
                                налаштувань тарифу.
                            </li>
                            <li>
                                Виконавець не є стороною угод між Користувачем та авторами оголошень і не
                                несе відповідальності за такі угоди. Для зв&#39;язку з автором Користувач переходить
                                на сайт, де було опубліковано оголошення.
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h2 className="text-xl md:text-2xl font-bold text-ink leading-snug mb-3">3. Заборонене використання</h2>
                        <p className="mb-2">Користувачу забороняється:</p>
                        <ul className="list-disc list-inside space-y-1">
                            <li>передавати свій Telegram-акаунт або доступ до Бота третім особам;</li>
                            <li>
                                здійснювати автоматизований доступ до Бота (наприклад, через парсери, скрипти,
                                боти, емулятори);
                            </li>
                            <li>
                                копіювати, відтворювати, публікувати або поширювати контент Бота без письмової
                                згоди Виконавця;
                            </li>
                            <li>
                                втручатись у роботу сервісу або намагатися обійти технічні обмеження (наприклад,
                                ліміти безкоштовного тарифу);
                            </li>
                            <li>використовувати Бот для незаконної, шахрайської або аморальної діяльності;</li>
                            <li>передавати або продавати активну передплату іншим особам.</li>
                        </ul>
                    </div>

                    <div>
                        <h2 className="text-xl md:text-2xl font-bold text-ink leading-snug mb-3">4. Відповідальність</h2>
                        <ul className="list-disc list-inside space-y-1">
                            <li>
                                У разі порушення цієї Політики Виконавець залишає за собою право заблокувати
                                доступ до Бота без попередження.
                            </li>
                            <li>
                                Кошти, сплачені за підписку, у такому випадку не повертаються.
                            </li>
                            <li>
                                Виконавець може видалити дані Користувача без збереження резервної копії.
                            </li>
                            <li>
                                Виконавець залишає за собою право вжити юридичних заходів у межах чинного
                                законодавства України.
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h2 className="text-xl md:text-2xl font-bold text-ink leading-snug mb-3">5. Зміни до Політики</h2>
                        <p>
                            FoxFlat може змінювати цю Політику без попереднього узгодження з Користувачем.
                            Актуальна версія завжди доступна на цій сторінці сайту, дата останнього оновлення
                            вказана вгорі.
                        </p>
                    </div>
                </section>
            </motion.section>
            <FooterFoxFlat />
        </main>
    );
}
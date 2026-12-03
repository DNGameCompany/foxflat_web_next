'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp, FirestoreError } from 'firebase/firestore';
import { Review } from '@/src/app/reviews/page';
import { buttonClass } from '@/src/components/ui/Button';

const MIN_TEXT_LENGTH = 10;
const MAX_TEXT_LENGTH = 500;

interface AddReviewFormProps {
    onNewReview: (review: Review) => void;
}

function StarButton({ index, rating, onRate }: { index: number; rating: number; onRate: (i: number) => void }) {
    const [hovered, setHovered] = useState(0);
    const active = hovered ? index <= hovered : index <= rating;

    return (
        <button
            type="button"
            role="radio"
            aria-checked={rating === index}
            onClick={() => onRate(index)}
            onMouseEnter={() => setHovered(index)}
            onMouseLeave={() => setHovered(0)}
            aria-label={`${index} з 5`}
            className="w-11 h-11 md:w-12 md:h-12 flex items-center justify-center rounded-full transition-transform duration-150 hover:scale-110"
        >
            <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
                <path
                    d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z"
                    fill={active ? "#F2A33A" : "#DCD7D3"}
                />
            </svg>
        </button>
    );
}

export default function AddReviewForm({ onNewReview }: AddReviewFormProps) {
    const [name, setName] = useState('');
    const [text, setText] = useState('');
    const [rating, setRating] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        const trimmedName = name.trim();
        const trimmedText = text.trim();

        if (!trimmedName || !trimmedText || rating < 1) {
            setError('Будь ласка, заповніть усі поля та оберіть оцінку');
            return;
        }
        if (trimmedText.length < MIN_TEXT_LENGTH) {
            setError(`Відгук закороткий, мінімум ${MIN_TEXT_LENGTH} символів`);
            return;
        }
        if (trimmedText.length > MAX_TEXT_LENGTH) {
            setError(`Відгук занадто довгий, максимум ${MAX_TEXT_LENGTH} символів`);
            return;
        }

        setLoading(true);

        try {
            const docRef = await addDoc(collection(db, 'reviews'), {
                name: trimmedName, text: trimmedText, rating, date: serverTimestamp(),
            });

            onNewReview({ id: docRef.id, name: trimmedName, text: trimmedText, rating, date: new Date().toISOString() });

            setName('');
            setText('');
            setRating(0);
            setSuccess(true);
            setTimeout(() => setSuccess(false), 4000);
        } catch (err) {
            console.error(err);
            const code = (err as FirestoreError)?.code;
            if (code === 'permission-denied') {
                setError('Немає прав для додавання відгуку. Спробуйте пізніше.');
            } else if (code === 'unavailable' || code === 'deadline-exceeded') {
                setError('Немає з’єднання з сервером. Перевірте інтернет і спробуйте ще раз.');
            } else if (code === 'resource-exhausted') {
                setError('Забагато запитів. Спробуйте трохи пізніше.');
            } else {
                setError('Сталася помилка при додаванні відгуку. Спробуйте ще раз.');
            }
        } finally {
            setLoading(false);
        }
    };

    const fieldCls = "w-full px-4 rounded-btn border border-line-strong bg-surface text-base text-ink placeholder:text-subtle focus:outline-none focus:border-accent transition-colors";

    return (
        <form onSubmit={handleSubmit} noValidate className="bg-surface border border-line rounded-[24px] lg:shadow-card p-5 md:p-7 flex flex-col gap-4">
            <div className="flex flex-col gap-1">
                <h2 className="m-0 text-xl md:text-[22px] font-bold">Поділись своїм досвідом</h2>
                <p className="m-0 text-[15px] text-muted">Залишити відгук · Поділись досвідом використання FoxFlat</p>
            </div>

            <AnimatePresence>
                {success && (
                    <motion.p
                        role="status"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="m-0 flex items-center gap-2.5 px-4 py-3 rounded-btn bg-[#E6F4EC] text-[#1F7A4A] text-[15px] font-medium"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
                            <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        Дякуємо! Відгук успішно додано.
                    </motion.p>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {error && (
                    <motion.p
                        role="alert"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="m-0 text-sm text-[#B42318] bg-[#FDECEA] px-4 py-3 rounded-btn"
                    >
                        {error}
                    </motion.p>
                )}
            </AnimatePresence>

            <label className="flex flex-col gap-1.5">
                <span className="text-[15px] font-medium">Ім&#39;я</span>
                <input
                    type="text"
                    placeholder="Ваше ім'я"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={100}
                    autoComplete="given-name"
                    className={`${fieldCls} h-12`}
                    required
                />
            </label>

            <div className="flex flex-col gap-1">
                <span id="review-rating-label" className="text-[15px] font-medium">Оцінка</span>
                <div role="radiogroup" aria-labelledby="review-rating-label" className="flex items-center -ml-1.5">
                    {[1, 2, 3, 4, 5].map((i) => (
                        <StarButton key={i} index={i} rating={rating} onRate={setRating} />
                    ))}
                    {rating > 0 && (
                        <span className="ml-2 text-sm text-muted font-medium">
                            {['', 'Погано', 'Так собі', 'Непогано', 'Добре', 'Відмінно'][rating]}
                        </span>
                    )}
                </div>
            </div>

            <label className="flex flex-col gap-1.5">
                <span className="text-[15px] font-medium">Відгук</span>
                <textarea
                    placeholder="Розкажи про свій досвід..."
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    rows={5}
                    maxLength={MAX_TEXT_LENGTH}
                    className={`${fieldCls} py-3 resize-y min-h-[120px] leading-relaxed`}
                    required
                />
                <span
                    className={`self-end text-[13px] tabular-nums ${
                        text.length >= MAX_TEXT_LENGTH
                            ? 'text-[#B42318]'
                            : text.length > MAX_TEXT_LENGTH * 0.9
                                ? 'text-accent-text-2'
                                : 'text-subtle'
                    }`}
                >
                    {text.length} / {MAX_TEXT_LENGTH}
                </span>
            </label>

            <button
                type="submit"
                disabled={loading}
                className={buttonClass('primary', 'lg', 'w-full text-base md:text-[17px] gap-2.5')}
            >
                {loading ? (
                    <>
                        <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" strokeOpacity="0.25" />
                            <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                        Надсилання...
                    </>
                ) : (
                    'Надіслати відгук'
                )}
            </button>
        </form>
    );
}
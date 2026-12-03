/**
 * Вигадані демо-оголошення для анімації hero. Не реальні дані.
 * x/y — координати міста на крапковій мапі (кадр 1440×840).
 */
export const DEMO_LISTINGS = [
    { city: 'Київ',          x: 672, y: 261, title: '2-кімнатна квартира', addr: 'Київ, Шевченківський р-н',     price: '18 500', area: '54 м² · поверх 7/16' },
    { city: 'Черкаси',       x: 746, y: 336, title: '1-кімнатна квартира', addr: 'Черкаси, Соснівський р-н',     price: '10 000', area: '38 м² · поверх 3/5' },
    { city: 'Одеса',         x: 682, y: 554, title: '1-кімнатна квартира', addr: 'Одеса, Приморський р-н',       price: '12 500', area: '41 м² · поверх 9/12' },
    { city: 'Кропивницький', x: 756, y: 404, title: '2-кімнатна квартира', addr: 'Кропивницький, Фортечний р-н', price: '9 000',  area: '52 м² · поверх 4/9' },
    { city: 'Миколаїв',      x: 743, y: 518, title: '1-кімнатна квартира', addr: 'Миколаїв, Центральний р-н',    price: '9 500',  area: '36 м² · поверх 2/5' },
] as const;

export const MOBILE_DEMO_LISTINGS = [
    { city: 'Київ',  title: '2-кімнатна квартира', district: 'Шевченківський р-н', price: '18 500' },
    { city: 'Одеса', title: '1-кімнатна квартира', district: 'Приморський р-н',    price: '12 500' },
    { city: 'Львів', title: '1-кімнатна квартира', district: 'Франківський р-н',   price: '13 000' },
] as const;

export const shortTitle = (title: string) => title.replace('-кімнатна квартира', '-кімн.');

export function prefersReducedMotion() {
    return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

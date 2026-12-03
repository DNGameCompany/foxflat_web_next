import Link from 'next/link';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary';
export type ButtonSize = 'sm' | 'md' | 'lg';

const BASE =
    'inline-flex items-center justify-center gap-2 font-bold no-underline whitespace-nowrap ' +
    'transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed';

const VARIANTS: Record<ButtonVariant, string> = {
    // Текст на помаранчевому — ink (контраст), не білий
    primary: 'bg-accent text-ink hover:bg-[#FF7B4D] hover:text-ink',
    secondary: 'bg-surface text-ink border border-line-strong hover:border-ink hover:text-ink',
};

const SIZES: Record<ButtonSize, string> = {
    sm: 'h-11 px-[18px] text-[15px] rounded-btn',       // 44px — шапка
    md: 'h-[52px] px-[22px] text-base rounded-btn-lg',  // 52px — стандарт
    lg: 'h-14 px-7 text-[17px] rounded-btn-lg',         // 56px — hero / заклики
};

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', extra = '') {
    return `${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${extra}`.trim();
}

type Common = { variant?: ButtonVariant; size?: ButtonSize; className?: string; children: ReactNode };

/** Посилання у вигляді кнопки. Зовнішні URL (http…) відкриваються в новій вкладці. */
export function ButtonLink({
    href,
    variant,
    size,
    className = '',
    children,
    ...rest
}: Common & { href: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'className'>) {
    const cls = buttonClass(variant, size, className);
    if (/^https?:\/\//.test(href)) {
        return (
            <a href={href} target="_blank" rel="noopener noreferrer" className={cls} {...rest}>
                {children}
            </a>
        );
    }
    return (
        <Link href={href} className={cls} {...rest}>
            {children}
        </Link>
    );
}

export function Button({
    variant,
    size,
    className = '',
    children,
    type = 'button',
    ...rest
}: Common & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'>) {
    return (
        <button type={type} className={buttonClass(variant, size, className)} {...rest}>
            {children}
        </button>
    );
}

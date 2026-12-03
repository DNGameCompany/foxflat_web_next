import type { HTMLAttributes, ReactNode } from 'react';

export const cardClass = 'bg-surface border border-line rounded-card shadow-card';

type Props = {
    as?: 'div' | 'article' | 'section' | 'li' | 'aside';
    className?: string;
    children: ReactNode;
} & Omit<HTMLAttributes<HTMLElement>, 'className'>;

export default function Card({ as: Tag = 'div', className = '', children, ...rest }: Props) {
    return (
        <Tag className={`${cardClass} ${className}`.trim()} {...rest}>
            {children}
        </Tag>
    );
}

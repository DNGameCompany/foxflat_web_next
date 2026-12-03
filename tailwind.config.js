/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            // ── Дизайн-токени редизайну (design/foxflat-redesign-handoff/README.md) ──
            colors: {
                accent: {
                    DEFAULT: '#FF6833', // головні кнопки, активні стани
                    soft: '#FFE8DC',    // активна вкладка мобільної панелі
                },
                ink: '#22222E',         // основний текст, футер, текст на помаранчевих кнопках
                peach: {
                    DEFAULT: '#FFB49A', // заголовки колонок футера
                    tint: '#FFF1EA',    // бейджі, підсвічені елементи
                },
                page: {
                    DEFAULT: '#FAF8F6', // фон сторінки (десктоп)
                    mobile: '#F4F2F0',  // фон мобільної версії
                },
                surface: '#FFFFFF',
                line: {
                    DEFAULT: '#EFEBE8', // рамки карток
                    strong: '#D9D4D0',  // рамка другорядних кнопок
                },
                muted: '#5B5B6B',       // другорядний текст
                subtle: '#6E6E80',      // третинний текст, підписи
                'accent-text': {
                    DEFAULT: '#8A3A17', // посилання/акцент на світлому (контраст ≥ 4.5:1)
                    2: '#B8461C',
                },
                footer: {
                    text: '#C9C6CF',
                    muted: '#A9A6B2',
                    line: '#3A3A48',
                    panel: '#2A2A37',
                    chip: '#2E2E3B',
                },
            },
            fontFamily: {
                sans: ['var(--font-roboto)', 'Roboto', 'system-ui', 'sans-serif'],
            },
            borderRadius: {
                btn: '12px',
                'btn-lg': '14px',
                card: '20px',
                block: '28px',
                'block-lg': '32px',
            },
            boxShadow: {
                card: '0 12px 32px rgba(34,34,46,0.06)',
                tabbar: '0 10px 30px rgba(34,34,46,0.14), 0 1px 3px rgba(34,34,46,0.08)',
            },
            maxWidth: {
                // 1200px вмісту + 2×24px падінгу (у макетах content-box)
                container: '1248px',
            },
            animation: {
                pulsePromo: 'pulsePromo 2.5s infinite',
            },
            keyframes: {
                pulsePromo: {
                    '0%, 100%': {
                        transform: 'scale(1)',
                        boxShadow: '0 0 0 rgba(251,146,60, 0)',
                    },
                    '50%': {
                        transform: 'scale(1.03)',
                        boxShadow: '0 0 30px rgba(251,146,60, 0.4)',
                    },
                },
            },
        },
    },
    plugins: [],
};

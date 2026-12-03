/* eslint-disable @next/next/no-img-element */

// Крапкова мапа України з головної (public/images/hero-ua-dots.svg, 1440×840).
// Координати міст — ті самі точки, що на мапі (група #FFC2AB у SVG).
const CITY_DOTS: Record<string, [number, number]> = {
    kyiv: [672, 261],
    lviv: [358, 306],
    odesa: [682, 554],
    kharkiv: [948, 295],
    dnipro: [891, 408],
    zaporizhzhia: [895, 453],
    vinnytsia: [573, 351],
    mykolaiv: [743, 518],
    kherson: [773, 542],
    chernihiv: [709, 184],
    poltava: [867, 324],
    cherkasy: [746, 336],
    sumy: [879, 227],
    zhytomyr: [582, 276],
    rivne: [465, 249],
    lutsk: [421, 239],
    ternopil: [434, 327],
    khmelnytskyi: [501, 337],
    kropyvnytskyi: [756, 404],
    uzhhorod: [274, 396],
    'ivano-frankivsk': [391, 374],
    chernivtsi: [451, 420],
};

// Вирізаємо з полотна лише Україну (крапки займають x 274–1128, y 120–696)
const VB = { x: 230, y: 96, w: 940, h: 636 };
const SRC = { w: 1440, h: 840 };

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

/** Мапа з підсвіченим поточним містом. Декоративна — для скрінрідерів прихована. */
export default function CityMap({ slug, name }: { slug: string; name: string }) {
    const dot = CITY_DOTS[slug];
    if (!dot) return null;
    const left = pct(dot[0] - VB.x, VB.w);
    const top = pct(dot[1] - VB.y, VB.h);
    // мітку з назвою ставимо ліворуч від точки, якщо місто на сході
    const labelLeft = dot[0] > 860;

    return (
        <div aria-hidden="true" className="relative w-full overflow-hidden [clip-path:inset(0_round_16px)] select-none" style={{ aspectRatio: `${VB.w} / ${VB.h}` }}>
            <img
                src="/images/hero-ua-dots.svg"
                alt=""
                className="absolute max-w-none"
                style={{
                    width: pct(SRC.w, VB.w),
                    height: pct(SRC.h, VB.h),
                    left: pct(-VB.x, VB.w),
                    top: pct(-VB.y, VB.h),
                }}
            />
            <div className="absolute w-0 h-0" style={{ left, top }}>
                <span className="ff-ring" />
                <span className="absolute -left-[7px] -top-[7px] w-[14px] h-[14px] rounded-full bg-accent border-2 border-white shadow-[0_2px_8px_rgba(255,104,51,0.45)]" />
                <span
                    className={`absolute -top-[13px] whitespace-nowrap text-xs font-bold bg-surface rounded-lg px-2 py-[3px] shadow-[0_2px_8px_rgba(34,34,46,0.12)] ${
                        labelLeft ? "right-[14px]" : "left-[14px]"
                    }`}
                >
                    {name}
                </span>
            </div>
        </div>
    );
}

import { BrandLogo } from "@/src/components/BrandLogo";

const LANDING_LINKS = [
  {
    title: "퍼펙트 로드",
    hint: "세 삽으로 1,000kg에 도전",
    action: "QR로 퍼펙트 로드 입장",
    href: "https://ykyard.up.railway.app/play",
    image: "/images/landing/qr-scoop.webp?v=qr3",
    tone: "scoop",
  },
  {
    title: "YK건기 최후의 현장(TD)",
    hint: "장비를 지키며 기지를 방어",
    action: "QR로 최후의 현장 입장",
    href: "https://ykyard.up.railway.app/login",
    image: "/images/landing/qr-defense.webp?v=qr3",
    tone: "defense",
  },
] as const;

export function LandingHero({
  bodyClass,
  titleClass,
}: {
  bodyClass?: string;
  titleClass?: string;
}) {
  return (
    <main className={`yk-qr-landing${bodyClass ? ` ${bodyClass}` : ""}`}>
      <picture className="yk-qr-bg">
        <source media="(max-width: 820px)" srcSet="/images/landing/qr-world-mobile.webp?v=qr3" />
        <img src="/images/landing/qr-world.webp?v=qr3" alt="" />
      </picture>
      <div className="yk-qr-stage">
        <header className={`yk-qr-brand${titleClass ? ` ${titleClass}` : ""}`}>
          <h1>
            <BrandLogo variant="white" className="yk-qr-logo" />
            <span>Games</span>
          </h1>
        </header>
        <div className="yk-qr-panels">
          {LANDING_LINKS.map((card) => (
            <section key={card.href} className={`yk-qr-card is-${card.tone}`}>
              <h2 className={titleClass}>{card.title}</h2>
              <p className="yk-qr-hint">{card.hint}</p>
              <a href={card.href} className="yk-qr-code" aria-label={`${card.title} 바로가기`}>
                <img src={card.image} alt={`${card.title} QR코드`} width={768} height={768} />
              </a>
              <a href={card.href} className="yk-qr-action">
                {card.action}
              </a>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}

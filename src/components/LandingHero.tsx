const LANDING_LINKS = [
  {
    title: "신의 한 삽",
    href: "https://ykyard.up.railway.app/play",
    image: "/images/landing/scoop-qr.webp?v=qr2",
  },
  {
    title: "YK 타워디펜스",
    href: "https://ykyard.up.railway.app/login",
    image: "/images/landing/defense-qr.webp?v=qr2",
  },
] as const;

export function LandingHero() {
  return (
    <main className="yk-qr-landing">
      {LANDING_LINKS.map((card) => (
        <section key={card.href} className="yk-qr-card">
          <a href={card.href} className="yk-qr-poster" aria-label={`${card.title} 바로가기`}>
            <img src={card.image} alt={`${card.title} QR코드`} />
          </a>
          <a href={card.href}>
            {card.href.split("/").map((part, index, parts) => (
              <span key={`${card.href}-${index}`}>
                {index === 0 ? part : `/${part}`}
                {index < parts.length - 1 ? <wbr /> : null}
              </span>
            ))}
          </a>
        </section>
      ))}
    </main>
  );
}

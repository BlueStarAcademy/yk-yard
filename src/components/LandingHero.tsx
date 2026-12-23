import QRCode from "qrcode";

const LANDING_LINKS = [
  {
    title: "행사용",
    href: "https://ykyard.up.railway.app/play",
  },
  {
    title: "YK타워디펜스",
    href: "https://ykyard.up.railway.app/login",
  },
] as const;

export async function LandingHero() {
  const cards = await Promise.all(
    LANDING_LINKS.map(async (item) => ({
      ...item,
      qr: await QRCode.toDataURL(item.href, {
        errorCorrectionLevel: "M",
        margin: 1,
        width: 320,
        color: { dark: "#1f2937", light: "#ffffff" },
      }),
    })),
  );

  return (
    <main className="yk-qr-landing">
      {cards.map((card) => (
        <section key={card.href} className="yk-qr-card">
          <h1>{card.title}</h1>
          <a href={card.href}>{card.href}</a>
          <a href={card.href} className="yk-qr-code" aria-label={`${card.title} QR코드`}>
            <img src={card.qr} alt={`${card.title} QR코드`} width={240} height={240} />
          </a>
        </section>
      ))}
    </main>
  );
}

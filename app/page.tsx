import Link from "next/link";
import { BrandLogo } from "@/src/components/BrandLogo";
import { BRAND_LINEUP, COMPANY } from "@/src/lib/company";

export default function HomePage() {
  return (
    <main className="yk-shell mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 px-4 py-6">
      <header className="yk-panel flex items-center justify-between px-4 py-3">
        <BrandLogo />
        <span className="text-sm font-black text-[var(--yk-blue)]">YK BASE</span>
      </header>

      <section className="yk-panel px-5 py-5">
        <p className="text-xs font-black tracking-wide text-[var(--yk-red)]">YK건기 공식 캐주얼 게임</p>
        <h1 className="mt-2 text-3xl font-black leading-tight">작은 마당에서 시작하는 YK 기지</h1>
        <p className="mt-3 text-sm leading-6">{COMPANY.tagline}</p>
        <p className="mt-2 text-sm leading-6 text-slate-700">{COMPANY.intro}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {COMPANY.stats.map((stat) => (
            <div key={stat.label} className="rounded-2xl border-2 border-slate-800 bg-white px-3 py-2">
              <div className="text-lg font-black text-[var(--yk-red)]">{stat.value}</div>
              <div className="text-xs font-bold">{stat.label}</div>
            </div>
          ))}
        </div>
        <div className="mt-5 flex flex-col gap-2">
          <Link href="/login" className="yk-btn yk-btn-red flex items-center justify-center">
            기지 시작하기
          </Link>
          <a
            href={COMPANY.homepage}
            target="_blank"
            rel="noreferrer"
            className="yk-btn yk-btn-blue flex items-center justify-center"
          >
            YK건기 홈페이지
          </a>
        </div>
      </section>

      <section className="yk-panel px-5 py-5">
        <h2 className="text-lg font-black">YK건기 글로벌 라인업</h2>
        <p className="mt-1 text-sm text-slate-700">{COMPANY.subIntro}</p>
        <div className="mt-3 grid gap-2">
          {BRAND_LINEUP.map((brand) => (
            <article key={brand.id} className="rounded-2xl border-2 border-slate-800 bg-white px-3 py-2">
              <div className="flex items-baseline justify-between gap-2">
                <strong>
                  {brand.brandKo} · {brand.brandEn}
                </strong>
                <span className="text-xs font-bold text-[var(--yk-blue)]">{brand.category}</span>
              </div>
              <p className="text-xs text-slate-600">{brand.highlight}</p>
              <p className="text-sm">{brand.blurb}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="yk-panel mb-4 px-5 py-5">
        <h2 className="text-lg font-black">원스톱 서비스</h2>
        <div className="mt-3 grid gap-2">
          {COMPANY.services.map((service) => (
            <div key={service.title} className="rounded-2xl bg-white px-3 py-2">
              <strong>{service.title}</strong>
              <p className="text-sm text-slate-700">{service.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

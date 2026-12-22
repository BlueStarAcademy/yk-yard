import Link from "next/link";
import { BrandLogo } from "@/src/components/BrandLogo";
import { BRAND_LINEUP, COMPANY } from "@/src/lib/company";

const BRAND_STRIP = ["얀마", "존디어", "마니또", "빌트겐", "보겔", "겔", "햄", "클래만"];

export default function HomePage() {
  return (
    <main className="yk-shell mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-4 py-5">
      <header className="yk-panel flex items-center justify-between gap-2 px-4 py-3">
        <BrandLogo />
        <a
          href={COMPANY.homepage}
          target="_blank"
          rel="noreferrer"
          className="yk-home-link"
        >
          YK건기 홈페이지
        </a>
      </header>

      <section className="yk-landing-hero yk-panel px-5 py-6 text-center">
        <p className="text-xs font-black tracking-wide text-[var(--yk-red)]">YK건기 공식 캐주얼 게임</p>
        <h1 className="mt-2 text-[2rem] font-black leading-tight text-[var(--yk-ink)]">
          YK건기
          <span className="mt-1 block text-[1.65rem] text-[var(--yk-blue)]">브랜드 캐주얼 게임</span>
        </h1>
        <p className="mx-auto mt-3 max-w-[18rem] rounded-full border-2 border-slate-800 bg-[var(--yk-blue)] px-3 py-1.5 text-xs font-black text-white">
          8개 브랜드 장비로 즐기는 미니게임 챌린지
        </p>
        <p className="mt-3 text-sm leading-6 text-slate-700">{COMPANY.tagline}</p>
        <div className="mt-5 flex flex-col gap-2">
          <Link href="/login" className="yk-btn flex items-center justify-center text-lg">
            게임 시작
          </Link>
          <div className="grid grid-cols-2 gap-2">
            <Link href="/login" className="yk-btn yk-btn-blue flex items-center justify-center text-sm">
              월간 랭킹
            </Link>
            <Link href="/login" className="yk-btn yk-btn-purple flex items-center justify-center text-sm">
              기지 안내
            </Link>
          </div>
        </div>
        <p className="mt-4 rounded-full border-2 border-slate-800 bg-[#fffdf6] px-3 py-2 text-[11px] font-black">
          {BRAND_STRIP.join(" · ")}
        </p>
      </section>

      <section className="yk-panel px-5 py-5">
        <h2 className="text-lg font-black">작은 마당에서 시작하는 YK 기지</h2>
        <p className="mt-2 text-sm leading-6 text-slate-700">{COMPANY.intro}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {COMPANY.stats.map((stat) => (
            <div key={stat.label} className="rounded-2xl border-2 border-slate-800 bg-white px-3 py-2">
              <div className="text-lg font-black text-[var(--yk-red)]">{stat.value}</div>
              <div className="text-xs font-bold">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="yk-panel px-5 py-5">
        <h2 className="text-lg font-black">YK건기 글로벌 라인업</h2>
        <p className="mt-1 text-sm text-slate-700">{COMPANY.subIntro}</p>
        <p className="mt-1 text-sm text-slate-700">기지에서는 얀마로 시작하고, 미션을 완료할 때마다 다음 브랜드가 들어옵니다.</p>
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

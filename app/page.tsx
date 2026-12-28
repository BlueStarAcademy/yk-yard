import { Black_Han_Sans, Jua } from "next/font/google";
import { LandingHero } from "@/src/components/LandingHero";

const jua = Jua({
  weight: "400",
  display: "swap",
  fallback: ["Malgun Gothic", "Apple SD Gothic Neo", "sans-serif"],
});

const title = Black_Han_Sans({
  weight: "400",
  display: "swap",
  fallback: ["Malgun Gothic", "Apple SD Gothic Neo", "sans-serif"],
});

export default function HomePage() {
  return <LandingHero bodyClass={jua.className} titleClass={title.className} />;
}

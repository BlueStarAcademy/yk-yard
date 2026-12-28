import type { Metadata } from "next";
import { Black_Han_Sans, Jua } from "next/font/google";
import { ExhibitionPlay } from "@/src/components/ExhibitionPlay";

export const metadata: Metadata = {
  title: "퍼펙트 로드 | YK건기 Games",
  description: "세 삽으로 1,000kg에 도전하는 퍼펙트 로드",
};

const jua = Jua({
  weight: "400",
  display: "swap",
});

const title = Black_Han_Sans({
  weight: "400",
  display: "swap",
});

export default function PlayPage() {
  return <ExhibitionPlay fontClass={jua.className} titleClass={title.className} />;
}

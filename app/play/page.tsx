import { Black_Han_Sans, Jua } from "next/font/google";
import { ExhibitionPlay } from "@/src/components/ExhibitionPlay";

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

import { LOGOS } from "@/src/lib/company";

export function BrandLogo({
  variant = "black",
  className = "h-10 w-auto",
}: {
  variant?: "black" | "white";
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={variant === "white" ? LOGOS.ykWhite : LOGOS.ykBlack}
      alt="YK건기"
      className={className}
    />
  );
}
